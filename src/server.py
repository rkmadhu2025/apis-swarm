from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
import uvicorn
import os
from langchain_core.messages import HumanMessage
from src.graph import create_swarm_graph
from src.state import SwarmState
import uuid

app = FastAPI(title="SwarmGuard AI n8n Webhook Listener")

# Initialize the Swarm Graph
swarm = create_swarm_graph()

# In-memory storage for session states (use Redis/SQL in production)
sessions = {}

@app.post("/webhook/scam")
async def handle_scammer_message(request: Request):
    """
    Endpoint for n8n to forward Mock Scammer API messages.
    Expected JSON: {"message": "...", "session_id": "optional-uuid"}
    """
    data = await request.json()
    scammer_msg = data.get("message", "")
    session_id = data.get("session_id", str(uuid.uuid4()))

    # Retrieve or Initialize Session State
    if session_id not in sessions:
        sessions[session_id] = {
            "messages": [],
            "harvested_data": {"bank_accounts": [], "upi_vpas": [], "phishing_links": [], "phone_numbers": []},
            "engagement_duration_mins": 0,
            "is_terminal": False,
            "threat_level": "Unknown",
            "assigned_persona": "Curious Student"
        }

    # Add current message
    state = sessions[session_id]
    state["messages"].append(HumanMessage(content=scammer_msg))

    # Run through SwarmGuard Logic
    output_state = swarm.invoke(state)
    
    # Update local state
    sessions[session_id] = output_state

    # Return the agent's response to n8n to send back to Scammer API
    return {
        "reply": output_state["messages"][-1].content,
        "is_scam": output_state.get("scam_category") is not None,
        "harvested": output_state["harvested_data"],
        "session_id": session_id
    }

@app.get("/", response_class=HTMLResponse)
async def get_dashboard():
    """Serves the intelligence dashboard."""
    with open("src/dashboard.html", "r") as f:
        return f.read()

@app.get("/intelligence/report")
async def get_all_extracted_intel():
    """Returns a summary of all intelligence gathered across sessions."""
    report = []
    for session_id, state in sessions.items():
        # Clean messages for JSON serialization
        clean_messages = []
        for msg in state.get("messages", []):
            clean_messages.append({"role": "user" if msg.type == "human" else "assistant", "content": msg.content})
        
        report.append({
            "session_id": session_id,
            "scam_category": state.get("scam_category", "Unknown"),
            "threat_level": state.get("threat_level", "Unknown"),
            "assigned_persona": state.get("assigned_persona", "Unknown"),
            "harvested_data": state.get("harvested_data", {}),
            "messages": clean_messages,
            "is_terminal": state.get("is_terminal", False)
        })
    return report

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
