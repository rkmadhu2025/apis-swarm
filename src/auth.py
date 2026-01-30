"""Authentication and authorization utilities."""
from fastapi import Request, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from src.config import settings
from src.logger import logger

security = HTTPBearer(auto_error=False)


async def verify_api_key(request: Request) -> bool:
    """
    Verify API key from request headers or query parameters.
    
    Args:
        request: FastAPI request object
        
    Returns:
        True if API key is valid, False otherwise
    """
    # Check Authorization header
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        api_key = auth_header.replace("Bearer ", "")
        if api_key == settings.webhook_secret:
            return True
    
    # Check X-API-Key header
    api_key = request.headers.get("X-API-Key")
    if api_key and api_key == settings.webhook_secret:
        return True
    
    # Check query parameter (less secure, but useful for webhooks)
    api_key = request.query_params.get("api_key")
    if api_key and api_key == settings.webhook_secret:
        return True
    
    return False


async def require_auth(request: Request) -> None:
    """
    Middleware function to require authentication.
    Raises HTTPException if authentication fails.
    """
    if not settings.webhook_secret:
        # If no secret is configured, allow access (development mode)
        logger.warning("No WEBHOOK_SECRET configured - allowing unauthenticated access")
        return
    
    if not await verify_api_key(request):
        logger.warning(f"Unauthorized access attempt from {request.client.host if request.client else 'unknown'}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
            headers={"WWW-Authenticate": "Bearer"},
        )


def verify_webhook_signature(payload: bytes, signature: str, secret: str) -> bool:
    """
    Verify webhook signature (HMAC-SHA256).
    
    Args:
        payload: Request body as bytes
        signature: Signature from X-Webhook-Signature header
        secret: Webhook secret
        
    Returns:
        True if signature is valid
    """
    import hmac
    import hashlib
    
    if not signature or not secret:
        return False
    
    # Remove 'sha256=' prefix if present
    if signature.startswith("sha256="):
        signature = signature[7:]
    
    # Calculate expected signature
    expected_signature = hmac.new(
        secret.encode(),
        payload,
        hashlib.sha256
    ).hexdigest()
    
    # Constant-time comparison
    return hmac.compare_digest(expected_signature, signature)
