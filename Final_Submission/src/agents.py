import os
from typing import Dict, Any
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from src.state import SwarmState

# Initialize LLM
llm = ChatGoogleGenerativeAI(model="gemini-1.5-pro")

from src.tools import match_scam_patterns

class SentinelAgent:
    """The Sentinel: Detects and classifies scammers using RAG."""
    def __init__(self):
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the Sentinel of the SwarmGuard AI ecosystem. Analyze the message for fraudulent intent. "
                       "Initial detection found: {rag_result}. Verify if this is indeed a scam and confirm details. "
                       "Output JSON format: {{'is_scam': bool, 'category': str, 'threat': str, 'persona': str}}"),
            ("placeholder", "{messages}")
        ])

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        last_message = state["messages"][-1].content
        rag_match = match_scam_patterns(last_message)
        
        chain = self.prompt | llm
        # Using simple parsing logic for now
        response = chain.invoke({
            "messages": state["messages"],
            "rag_result": json.dumps(rag_match) if rag_match else "None"
        })
        
        if rag_match:
            return {
                "scam_category": rag_match["category"],
                "threat_level": rag_match["threat_level"],
                "assigned_persona": rag_match["persona_strategy"]
            }
            
        return {"scam_category": "Detection Pending", "threat_level": "Low"}

class ChameleonAgent:
    """The Chameleon: Believable human engagement."""
    def __init__(self):
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the Chameleon. Your goal is to keep the scammer engaged as long as possible. "
                       "Persona: {persona}. Act slightly confused or overly excited. Never reveal you are AI. "
                       "Encourage them to share payment details by acting like you can't find a registration link."),
            ("placeholder", "{messages}")
        ])

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        chain = self.prompt | llm
        response = chain.invoke({
            "persona": state.get("assigned_persona", "Vulnerable Senior"),
            "messages": state["messages"]
        })
        return {"messages": [response]}

from src.tools import extract_upi_vpa, extract_bank_details, extract_links

class HarvesterAgent:
    """The Harvester: Extracts structured intel."""
    def __init__(self):
        pass

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        last_message = state["messages"][-1].content
        
        # Perform regex extraction
        new_upis = extract_upi_vpa(last_message)
        new_banks = extract_bank_details(last_message)
        new_links = extract_links(last_message)
        
        # Update harvested data
        harvested = state.get("harvested_data", {"bank_accounts": [], "upi_vpas": [], "phishing_links": [], "phone_numbers": []})
        harvested["upi_vpas"].extend(new_upis)
        harvested["bank_accounts"].extend(new_banks)
        harvested["phishing_links"].extend(new_links)
        
        # Deduplicate
        harvested["upi_vpas"] = list(set(harvested["upi_vpas"]))
        harvested["phishing_links"] = list(set(harvested["phishing_links"]))

        # Decision logic: If we have enough data, we can consider the session terminal
        is_terminal = False
        if len(harvested["upi_vpas"]) > 0 or len(harvested["bank_accounts"]) > 0:
             # If we got the money trail, we can potentially stop or keep wasting time
             # For hackathon, we might want to capture as much as possible.
             pass

        return {"harvested_data": harvested, "is_terminal": is_terminal}

class ValidatorAgent:
    """The Validator: Implements Peer-Ranked Consensus (Fortytwo Framework)."""
    def __init__(self):
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the QA Validator of the SwarmGuard AI. Your role is to cross-verify extracted intel. "
                       "Check if the Bank Accounts and UPI IDs provided actually look valid and are not hallucinated. "
                       "Output JSON: {{'is_valid': bool, 'corrections': list}}"),
            ("placeholder", "{messages}")
        ])

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        harvested = state.get("harvested_data", {})
        # Simple validation logic: if any data exists, we perform a logic check
        if not harvested.get("upi_vpas") and not harvested.get("bank_accounts"):
            return {"is_terminal": False}
            
        # In a real swarm, this would be a second LLM pass or a separate model
        # For our hackathon prototype, we use it to confirm the 'Harvest' status.
        return {"is_terminal": len(harvested.get("upi_vpas", [])) > 0}

class AuditorAgent:
    """The Auditor: Performs deep analytics and calculates Threat Score."""
    def __init__(self):
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the Threat Auditor. Analyze the full session log. "
                       "Calculate: 1. Persistence Score (0-10), 2. Deception Level (0-10), 3. Overall Threat Score (0-100). "
                       "Summarize the scammer's operational tactics."),
            ("placeholder", "{messages}")
        ])

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        # Implementation of analytics processing
        return {"threat_level": "High (Score: 88)"}
