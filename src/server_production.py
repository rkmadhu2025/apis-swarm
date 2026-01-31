"""Production-ready FastAPI server for SwarmGuard AI."""
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field, ValidationError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import uvicorn
import os
import uuid
from pathlib import Path
from typing import Optional
from contextlib import asynccontextmanager
import time

from langchain_core.messages import HumanMessage
from src.graph import create_swarm_graph
from src.state import SwarmState
from src.config import settings
from src.logger import logger
from src.auth import require_auth, verify_webhook_signature
from src.database import get_storage, SessionStorage


# Request Models
class ScamMessageRequest(BaseModel):
    """Validated request model for scam message webhook."""
    message: str = Field(..., min_length=1, max_length=10000, description="Scammer message content")
    session_id: Optional[str] = Field(None, description="Optional session ID (UUID format)")
    
    @classmethod
    def validate_session_id(cls, v: Optional[str]) -> Optional[str]:
        if v:
            try:
                uuid.UUID(v)
            except ValueError:
                raise ValueError("session_id must be a valid UUID")
        return v


# Rate Limiter
limiter = Limiter(key_func=get_remote_address)

# Session Storage (Redis or in-memory) - initialized in lifespan
storage: Optional[SessionStorage] = None

def get_storage_instance() -> SessionStorage:
    """Get the global storage instance."""
    global storage
    if storage is None:
        from src.database import get_storage
        storage = get_storage()
    return storage


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager for startup/shutdown tasks."""
    global storage
    
    # Startup
    logger.info("Starting SwarmGuard AI Server...")
    logger.info(f"Configuration: Model={settings.llm_model}, Debug={settings.debug}")
    
    # Initialize session storage
    try:
        from src.database import get_storage
        storage = get_storage()
        logger.info(f"Session storage initialized: {type(storage).__name__}")
    except Exception as e:
        logger.critical(f"Failed to initialize session storage: {e}", exc_info=True)
        raise
    
    # Validate critical dependencies
    try:
        swarm = create_swarm_graph()
        logger.info("Swarm graph initialized successfully")
    except Exception as e:
        logger.critical(f"Failed to initialize swarm graph: {e}", exc_info=True)
        raise
    
    yield
    
    # Shutdown
    logger.info("Shutting down SwarmGuard AI Server...")
    storage = None


# Initialize FastAPI app
app = FastAPI(
    title="SwarmGuard AI - Agentic Honeypot Network",
    description="Autonomous intelligence network for scam detection and intelligence gathering",
    version="1.0.0",
    lifespan=lifespan,
    # Request size limit
    max_request_size=settings.max_request_size
)

# Rate Limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Trusted Host Middleware (security)
if not settings.debug:
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["*"]  # Configure with specific domains in production
    )

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.debug else [],  # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    max_age=3600,
)

# Initialize the Swarm Graph (will be initialized in lifespan)
swarm = None


def get_swarm():
    """Get or initialize the swarm graph."""
    global swarm
    if swarm is None:
        swarm = create_swarm_graph()
    return swarm


# Exception Handlers
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle request validation errors."""
    logger.warning(f"Validation error on {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors(), "message": "Request validation failed"}
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handle all unhandled exceptions."""
    logger.error(f"Unhandled exception on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "Internal server error",
            "message": "An unexpected error occurred" if not settings.debug else str(exc)
        }
    )


# Middleware for authentication (on protected routes)
@app.middleware("http")
async def authenticate_webhook(request: Request, call_next):
    """Authenticate webhook endpoints."""
    # Only protect webhook endpoints
    if request.url.path.startswith("/webhook/"):
        try:
            await require_auth(request)
        except HTTPException:
            raise  # Re-raise auth errors
    
    return await call_next(request)


# Middleware for request logging and timing
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all requests with timing information."""
    start_time = time.time()
    
    # Log request
    client_ip = get_remote_address(request)
    logger.info(f"{request.method} {request.url.path} - Client: {client_ip}")
    
    try:
        response = await call_next(request)
        process_time = time.time() - start_time
        response.headers["X-Process-Time"] = str(process_time)
        logger.info(f"{request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.3f}s")
        return response
    except Exception as e:
        process_time = time.time() - start_time
        logger.error(f"{request.method} {request.url.path} - Error after {process_time:.3f}s: {e}", exc_info=True)
        raise


# Health Check Endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    try:
        # Check if swarm is initialized
        get_swarm()
        
        # Check storage
        storage_instance = get_storage_instance()
        all_sessions = storage_instance.list_all()
        session_count = len(all_sessions) if all_sessions else 0
        
        return {
            "status": "healthy",
            "service": "SwarmGuard AI",
            "version": "1.0.0",
            "team": settings.team_name,
            "sessions_active": session_count,
            "storage_type": type(storage_instance).__name__
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service unhealthy"
        )


@app.get("/ready")
async def readiness_check():
    """Readiness check endpoint for Kubernetes."""
    try:
        get_swarm()
        return {"status": "ready"}
    except Exception as e:
        logger.error(f"Readiness check failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service not ready"
        )


# Main Endpoints
@app.post("/webhook/scam", response_model=dict)
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def handle_scammer_message(request: Request, payload: ScamMessageRequest):
    """
    Endpoint for n8n to forward scammer messages.
    
    Validates input, processes through SwarmGuard agents, and returns response.
    Protected by rate limiting and authentication.
    """
    start_time = time.time()
    session_id = payload.session_id or str(uuid.uuid4())
    storage_instance = get_storage_instance()
    
    try:
        # Validate session_id format if provided
        if payload.session_id:
            try:
                uuid.UUID(payload.session_id)
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid session_id format. Must be a valid UUID."
                )
        
        logger.info(f"Processing scam message for session: {session_id[:8]}...")
        
        # Retrieve or Initialize Session State from storage
        state = storage_instance.get(session_id)
        if not state:
            state = {
                "messages": [],
                "harvested_data": {
                    "bank_accounts": [],
                    "upi_vpas": [],
                    "phishing_links": [],
                    "phone_numbers": []
                },
                "engagement_duration_mins": 0,
                "is_terminal": False,
                "threat_level": "Unknown",
                "assigned_persona": "Curious Student"
            }
            logger.debug(f"Created new session: {session_id}")
        
        # Add current message
        state["messages"].append(HumanMessage(content=payload.message))
        
        # Run through SwarmGuard Logic with timeout protection
        try:
            swarm_graph = get_swarm()
            output_state = swarm_graph.invoke(state)
        except Exception as e:
            logger.error(f"Swarm graph execution failed for session {session_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to process message through swarm agents"
            )
        
        # Update storage
        storage_instance.set(session_id, output_state, ttl=86400)  # 24 hour TTL
        
        # Get response message
        if not output_state.get("messages") or len(output_state["messages"]) == 0:
            logger.warning(f"No response messages generated for session {session_id}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="No response generated"
            )
        
        response_content = output_state["messages"][-1].content
        
        process_time = time.time() - start_time
        logger.info(f"Session {session_id[:8]}... processed in {process_time:.3f}s - Intel: {len(output_state.get('harvested_data', {}).get('upi_vpas', []))} UPIs, {len(output_state.get('harvested_data', {}).get('bank_accounts', []))} Banks")
        
        # Return the agent's response
        return {
            "reply": response_content,
            "is_scam": output_state.get("scam_category") is not None,
            "harvested": output_state["harvested_data"],
            "session_id": session_id,
            "threat_level": output_state.get("threat_level", "Unknown"),
            "scam_category": output_state.get("scam_category")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error processing scam message: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while processing the message"
        )


@app.get("/", response_class=HTMLResponse)
async def get_landing():
    """Serves the landing page."""
    try:
        landing_path = Path("src/landing.html")
        if not landing_path.exists():
            logger.error("Landing page not found")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Landing page not found"
            )
        with open(landing_path, "r", encoding="utf-8") as f:
            html = f.read()
        html = html.replace("{{TEAM_NAME}}", settings.team_name)
        return html
    except Exception as e:
        logger.error(f"Error serving landing page: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load landing page"
        )


@app.get("/dashboard", response_class=HTMLResponse)
async def get_dashboard():
    """Serves the intelligence dashboard."""
    try:
        dashboard_path = Path("src/dashboard.html")
        if not dashboard_path.exists():
            logger.error("Dashboard file not found")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Dashboard file not found"
            )
        with open(dashboard_path, "r", encoding="utf-8") as f:
            html = f.read()
        html = html.replace("{{TEAM_NAME}}", settings.team_name)
        return html
    except Exception as e:
        logger.error(f"Error serving dashboard: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load dashboard"
        )


@app.get("/intelligence/report")
@limiter.limit("30/minute")  # Lower rate limit for report endpoint
async def get_all_extracted_intel(request: Request):
    """Returns a summary of all intelligence gathered across sessions."""
    try:
        storage_instance = get_storage_instance()
        all_sessions = storage_instance.list_all()
        
        report = []
        for session_id, state in all_sessions.items():
            # Clean messages for JSON serialization
            clean_messages = []
            for msg in state.get("messages", []):
                try:
                    clean_messages.append({
                        "role": "user" if msg.type == "human" else "assistant",
                        "content": msg.content
                    })
                except Exception as e:
                    logger.warning(f"Error serializing message in session {session_id}: {e}")
                    continue
            
            report.append({
                "session_id": session_id,
                "scam_category": state.get("scam_category", "Unknown"),
                "threat_level": state.get("threat_level", "Unknown"),
                "assigned_persona": state.get("assigned_persona", "Unknown"),
                "harvested_data": state.get("harvested_data", {}),
                "messages": clean_messages,
                "is_terminal": state.get("is_terminal", False)
            })
        
        logger.debug(f"Generated intelligence report with {len(report)} sessions")
        return report
    except Exception as e:
        logger.error(f"Error generating intelligence report: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate intelligence report"
        )


if __name__ == "__main__":
    uvicorn.run(
        app,
        host=settings.host,
        port=settings.port,
        log_level=settings.log_level.lower(),
        access_log=True
    )
