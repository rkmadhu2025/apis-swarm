# SwarmGuard AI: Agentic Honey-Pot Implementation Plan

## Problem Statement Selection

**Problem Statement:** 2) Agentic Honey-Pot for Scam Detection & Intelligence Extraction

## Core Objectives

1. **Autonomous Detection**: Identify scam triggers in incoming messages.
2. **Adaptive Persona Engagement**: Maintain a believable dialogue to keep the scammer engaged.
3. **Intelligence Extraction**: Structured harvesting of bank details, UPI IDs, and phishing URLs.
4. **Structured JSON Output**: Standardized reporting of extracted intelligence.

## Technical Architecture

The SwarmGuard AI system uses an **event-driven, state-machine architecture** designed for high-fidelity engagement and structured extraction.

### 🧱 System Components

1. **Orchestration Layer (n8n)**:
    * Acts as the **External Gateway**.
    * Manages the lifecycle of a scam session (Trigger -> Workflow -> Reporting).
    * Handles API authentication and rate limiting for the Mock Scammer API.

2. **State Management Layer (LangGraph)**:
    * Implements a **Cyclic Graph** for the conversation.
    * Maintains a `State` object containing:
        * `messages`: Full chat history.
        * `persona_state`: Current emotional tone/closeness of the persona.
        * `harvested_data`: A buffer for UPI/Bank details found so far.
    * **Nodes**:
        * `sentinel_node`: Decides if the conversation should continue or if a threat is detected.
        * `persona_node`: Generates the believable response using the **LLM**.
        * `extractor_node`: Specifically scans the latest response for target intel.

3. **Knowledge & Action Layer (RAG & MCP)**:
    * **RAG (Retrieval-Augmented Generation)**: Uses a vector database of common scam tactics (e.g., "Indigo Job Scam", "FedEx Parcel Scam") to help the agent recognize the scam's script early.
    * **MCP Tools (Model Context Protocol)**:
        * `url_verify_tool`: Checks links against phishing blacklists.
        * `intelligence_db_tool`: Securely logs extracted UPI IDs.
        * `callback_tool`: Sends updates back to n8n to sync states.

4. **Inference Layer (LLM)**:
    * **Gemini Pro**: Powers the reasoning and creative persona generation.

---

## 📈 Visual Architecture Diagram

[Architecture Diagram will be generated as an artifact]

---

## 🔁 Workflow Detail

1. **Webhook Trigger**: Scammer API -> n8n.
2. **RAG Context**: Search for matching scam scripts based on the first few messages.
3. **LangGraph Loop**:
    * **Step 3.1**: LLM analyzes context + RAG.
    * **Step 3.2**: LLM uses **Chameleon Persona** to respond.
    * **Step 3.3**: **Extractor** pulls structured details.
    * **Step 3.4**: If detail missing -> Loop back to 3.1.
4. **Final JSON**: reporter_node compiles the `harvested_data` and returns to n8n.

## Planned Data Structure (JSON)

```json
{
  "scam_id": "UUID",
  "threat_level": "High/Medium/Low",
  "persona_used": "Name/Alias",
  "extracted_intel": {
    "bank_details": {
       "account_number": "string",
       "bank_name": "string",
       "ifsc_code": "string"
    },
    "upi_ids": ["string"],
    "phishing_links": ["string"],
    "associated_numbers": ["string"]
  },
  "conversation_summary": "string",
  "engagement_duration_minutes": 0
}
```

## Next Steps

1. **Bootstrap Environment**: Set up directory structure and initial scripts.
2. **Mock API Integration**: Hook into the provided Mock Scammer API.
3. **Prompt Engineering**: Develop robust system prompts for the Chameleon and Harvester agents.
