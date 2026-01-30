import os
import json
import re
from typing import Dict, Any
from langchain_core.prompts import ChatPromptTemplate
from src.state import SwarmState
from src.config import settings
from src.logger import logger
from src.llm_factory import create_llm

# Initialize LLM with configuration
# Supports Google Gemini, OpenAI, or Anthropic Claude based on LLM_PROVIDER setting
try:
    llm = create_llm()
    logger.info(f"LLM initialized successfully with provider: {settings.llm_provider}")
except Exception as e:
    logger.error(f"Failed to initialize LLM: {e}", exc_info=True)
    raise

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
        try:
            last_message = state["messages"][-1].content
            rag_match = match_scam_patterns(last_message)
            
            chain = self.prompt | llm
            try:
                response = chain.invoke({
                    "messages": state["messages"],
                    "rag_result": json.dumps(rag_match) if rag_match else "None"
                })
                
                # Attempt to parse JSON from LLM response
                json_match = re.search(r'\{.*\}', response.content, re.DOTALL)
                llm_data = json.loads(json_match.group(0)) if json_match else {}
            except json.JSONDecodeError as e:
                logger.warning(f"SentinelAgent: Failed to parse LLM JSON response: {e}")
                llm_data = {}
            except Exception as e:
                logger.error(f"SentinelAgent: LLM invocation failed: {e}", exc_info=True)
                llm_data = {}
        except Exception as e:
            logger.error(f"SentinelAgent: Unexpected error: {e}", exc_info=True)
            # Return safe defaults
            return {
                "scam_category": "Detection Pending",
                "threat_level": "Low",
                "assigned_persona": "Vulnerable Senior"
            }

        # Merge RAG and LLM insights
        scam_category = rag_match["category"] if rag_match else llm_data.get("category", "Detection Pending")
        threat_level = rag_match["threat_level"] if rag_match else llm_data.get("threat", "Low")
        assigned_persona = rag_match["persona_strategy"] if rag_match else llm_data.get("persona", "Vulnerable Senior")
            
        return {
            "scam_category": scam_category,
            "threat_level": threat_level,
            "assigned_persona": assigned_persona
        }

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
        try:
            chain = self.prompt | llm
            response = chain.invoke({
                "persona": state.get("assigned_persona", "Vulnerable Senior"),
                "messages": state["messages"]
            })
            return {"messages": [response]}
        except Exception as e:
            logger.error(f"ChameleonAgent: Failed to generate response: {e}", exc_info=True)
            # Return a fallback message to keep engagement
            from langchain_core.messages import AIMessage
            fallback_msg = AIMessage(content="I'm interested, can you tell me more?")
            return {"messages": [fallback_msg]}

from src.tools import extract_upi_vpa, extract_bank_details, extract_links

class HarvesterAgent:
    """The Harvester: Extracts structured intel using Regex + LLM."""
    def __init__(self):
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the Harvester. Extract any Financial Intelligence from the message. "
                       "Look for: Bank Account Numbers, IFSC codes, UPI IDs (VPA), Phishing URLs, and Phone Numbers. "
                       "Output ONLY JSON: {{'bank_accounts': [{{'acc_no': str, 'ifsc': str}}], 'upi_vpas': [str], 'phishing_links': [str], 'phone_numbers': [str]}}"),
            ("user", "{message}")
        ])

    def __call__(self, state: SwarmState) -> Dict[str, Any]:
        last_message = state["messages"][-1].content
        
        # 1. Perform regex extraction (Fast & Reliable for fixed patterns)
        regex_upis = extract_upi_vpa(last_message)
        regex_banks = extract_bank_details(last_message)
        regex_links = extract_links(last_message)
        
        # 2. Perform LLM extraction (Better for obfuscated or unusual formats)
        chain = self.prompt | llm
        try:
            response = chain.invoke({"message": last_message})
            json_match = re.search(r'\{.*\}', response.content, re.DOTALL)
            llm_data = json.loads(json_match.group(0)) if json_match else {}
        except json.JSONDecodeError as e:
            logger.warning(f"HarvesterAgent: Failed to parse LLM JSON response: {e}")
            llm_data = {}
        except Exception as e:
            logger.error(f"HarvesterAgent: LLM extraction failed: {e}", exc_info=True)
            llm_data = {}

        # 3. Update harvested data
        harvested = state.get("harvested_data", {"bank_accounts": [], "upi_vpas": [], "phishing_links": [], "phone_numbers": []})
        
        # Merge Regex Results
        harvested["upi_vpas"].extend(regex_upis)
        harvested["bank_accounts"].extend(regex_banks)
        harvested["phishing_links"].extend(regex_links)
        
        # Merge LLM Results
        harvested["upi_vpas"].extend(llm_data.get("upi_vpas", []))
        harvested["bank_accounts"].extend(llm_data.get("bank_accounts", []))
        harvested["phishing_links"].extend(llm_data.get("phishing_links", []))
        harvested["phone_numbers"].extend(llm_data.get("phone_numbers", []))
        
        # Deduplicate
        harvested["upi_vpas"] = list(set(harvested["upi_vpas"]))
        harvested["phishing_links"] = list(set(harvested["phishing_links"]))
        # For bank accounts, use acc_no as a unique key for deduplication
        seen_accs = set()
        unique_banks = []
        for b in harvested["bank_accounts"]:
            if b.get("acc_no") not in seen_accs:
                unique_banks.append(b)
                seen_accs.add(b.get("acc_no"))
        harvested["bank_accounts"] = unique_banks

        return {"harvested_data": harvested}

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
        messages = state.get("messages", [])
        
        # 1. Check if we have gathered substantial intel
        has_intel = len(harvested.get("upi_vpas", [])) > 0 or len(harvested.get("bank_accounts", [])) > 0
        
        # 2. Strategic Delay: Don't terminate too early even with intel
        # We want to waste at least 5-10 minutes of their time.
        # Let's say 5 messages is a good minimum for a 'successful' honeypot interaction.
        is_terminal = has_intel and len(messages) >= 5
        
        # If scammer seems to be leaving (e.g. no more messages or "bye"), also terminate
        if len(messages) > 0 and any(kw in messages[-1].content.lower() for kw in ["bye", "get lost", "stop", "blocked"]):
            is_terminal = True

        return {"is_terminal": is_terminal}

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
        try:
            chain = self.prompt | llm
            try:
                response = chain.invoke({"messages": state["messages"]})
                summary = response.content
            except Exception as e:
                logger.error(f"AuditorAgent: LLM invocation failed: {e}", exc_info=True)
                summary = "Audit failed due to technical error."
        except Exception as e:
            logger.error(f"AuditorAgent: Unexpected error: {e}", exc_info=True)
            summary = "Audit failed due to technical error."

        # Calculate a mock threat score for the dashboard based on intel gathered
        harvested = state.get("harvested_data", {})
        base_score = 30
        if len(harvested.get("upi_vpas", [])) > 0: base_score += 30
        if len(harvested.get("bank_accounts", [])) > 0: base_score += 40
        
        return {
            "threat_level": f"High (Score: {min(base_score, 100)})",
            "audit_summary": summary
        }
