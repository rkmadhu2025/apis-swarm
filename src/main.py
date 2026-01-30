import sys
import os
from langchain_core.messages import HumanMessage
from src.graph import create_swarm_graph

def run_honeypot_test():
    """Runs a local simulation of the SwarmGuard AI Honeypot."""
    
    # Check if API Key exists
    if not os.getenv("GOOGLE_API_KEY"):
        print("Error: GOOGLE_API_KEY environment variable is not set.")
        return

    swarm = create_swarm_graph()
    
    # Input simulation: A scammer message
    scammer_input = "Hi! We have a job for you. Earn 5000 a day. Click: http://scam-link.tk"
    
    initial_state = {
        "messages": [HumanMessage(content=scammer_input)],
        "harvested_data": {"bank_accounts": [], "upi_vpas": [], "phishing_links": [], "phone_numbers": []},
        "engagement_duration_mins": 0,
        "is_terminal": False,
        "threat_level": "Unknown"
    }

    print("--- Starting SwarmGuard AI Honeypot Simulation ---")
    final_output = swarm.invoke(initial_state)
    
    print("\n--- Final Extracted Intelligence ---")
    print(final_output.get("harvested_data"))
    print("\n--- Final Agent Response ---")
    print(final_output["messages"][-1].content)

if __name__ == "__main__":
    run_honeypot_test()
