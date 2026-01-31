from langgraph.graph import StateGraph, END
from src.state import SwarmState
from src.agents import SentinelAgent, ChameleonAgent, HarvesterAgent, ValidatorAgent, AuditorAgent

def create_swarm_graph():
    workflow = StateGraph(SwarmState)

    # Initialize agents
    sentinel = SentinelAgent()
    chameleon = ChameleonAgent()
    harvester = HarvesterAgent()
    validator = ValidatorAgent()
    auditor = AuditorAgent()

    # Add Nodes
    workflow.add_node("sentinel", sentinel)
    workflow.add_node("chameleon", chameleon)
    workflow.add_node("harvester", harvester)
    workflow.add_node("validator", validator)
    workflow.add_node("auditor", auditor)

    # Define Edges
    workflow.set_entry_point("sentinel")
    
    workflow.add_edge("sentinel", "chameleon")
    workflow.add_edge("chameleon", "harvester")
    workflow.add_edge("harvester", "validator")
    
    # Conditional edge to decide if we continue or perform final audit
    def route_after_validation(state: SwarmState):
        if state.get("is_terminal", False):
            return "auditor"
        return "chameleon" # Loop back for more engagement

    workflow.add_conditional_edges("validator", route_after_validation)
    
    workflow.add_edge("auditor", END)

    return workflow.compile()
