# SwarmGuard AI: The Agentic Scam-Honeypot Ecosystem

## 🚀 A-to-Z Project Design Specifications

**Hackathon Problem Statement:** 2) Agentic Honey-Pot for Scam Detection & Intelligence Extraction
**Architectural Framework:** Autonomous Swarm Architecture (Level 5 Autonomic Honeypot)

---

## 1. Vision and Problem Statement

Traditional scam prevention is passive and static. **SwarmGuard AI** shifts the paradigm to **Active Counter-Intelligence**. Instead of blocking scammers, our ecosystem engages them autonomously using a "Smart Swarm" of agents.

**Goals:**

1. **Disruption**: Occupy scammer resources (time/compute) for 44+ minutes.
2. **Intel Extraction**: Harvest Bank Accounts, UPI IDs, and Phishing URLs in real-time.
3. **Autonomous Defence**: Detect and neutralize threats without human intervention.

---

## 2. The Swarm Architecture (Meritocratic Consensus)

Following the decentralized swarm framework, the system is divided into four specialized agent roles that operate in a feedback loop.

### 🛡️ Agent A: The Sentinel (Scrutinizer)

- **Primary Role**: Detection.
- **Logic**: Uses **RAG (Retrieval-Augmented Generation)** to compare incoming messages with a database of known scam templates (Indigo Job Scan, FedEx Parcel Scam, etc.).
- **Output**: Detects scam intent and assigns a "Threat Category."

### 🎭 Agent B: The Chameleon (Persona Engine)

- **Primary Role**: Engagement.
- **Logic**: Generates a believable human victim persona.
- **Tactic**: Play "Overwhelmed student" or "Confused senior." Uses natural typos and emotional responses to build trust with the scammer.

### ⛏️ Agent C: The Harvester (Extraction Node)

- **Primary Role**: Data Intelligence.
- **Logic**: Scans conversation text using NER (Named Entity Recognition).
- **Tools**: Uses **MCP (Model Context Protocol)** tools to log extracted UPI IDs, Bank details, and verify phishing links.

### 📄 Agent D: The Chronicler (Memory & Reporting)

- **Primary Role**: Learning & Closure.
- **Logic**: Records the entire interaction path. When a terminal state is reached (scammer quits or data extracted), it generates the required **Structured JSON**.

---

## 3. Decision Engine: The MDP Framework

Engagement is treated as a **Markov Decision Process (MDP)**. For every scammer input, the swarm evaluates the state and chooses a response to maximize "Intelligence Yield":

| Action | Intent |
| :--- | :--- |
| **ALLOW** | Proceed with chat to build rapport. |
| **DELAY** | Simulate network lag or human hesitation to waste time. |
| **BLOCK** | Immediate stop if a system exploit is detected. |
| **INSULT/CONFUSE** | Frustrate automated bots through reverse Turing tests. |

---

## 4. Technical Tech Stack

- **Orchestration**: **n8n** (Webhook gateway & high-level workflow).
- **State Machine**: **LangGraph** (Cyclic reasoning loops for agents).
- **LLM Brain**: **Gemini 1.5 Pro / Flash** (Context awareness and reasoning).
- **Interaction Layer**: **MCP Tools** (Standardized access to external data tools).
- **Intelligence Protocol**: **Agent-to-Agent (A2A)** messaging for swarm consensus.

---

## 5. Simple Scenario Walkthrough

1. **Trigger**: Scammer says: *"You won ₹1 Lakh! Click here to pay ₹1000 tax."*
2. **Sentinel**: Checks RAG, flags as "Lottery Scam" (Confidence 0.98).
3. **Chameleon**: Plays "Excited Winner" persona -> *"OMG really?! How do I get my money?!"*
4. **Scammer**: *"Send ₹1000 to upi: verify@okicici"*
5. **Harvester**: Uses **MCP tool** to log `verify@okicici` to the intelligence database.
6. **Reporter**: Generates final report and disconnects scammer.

---

## 6. Output Intelligence Schema (JSON)

```json
{
  "session_uuid": "SG-99812-AF",
  "threat": "High",
  "scam_type": "Advance Fee Fraud",
  "extracted_data": {
    "bank_details": null,
    "upi_vpa": ["verify@okicici"],
    "phishing_infrastructure": ["http://fake-tneb-bill.com"]
  },
  "operational_metrics": {
    "scammer_time_wasted_mins": 45.2,
    "confidence_score": 1.0
  }
}
```

---

## 7. Implementation Roadmap (A to Z)

- **Phase 1-Design (Current)**: Finalize worker prompts and MDP logic.
- **Phase 2-Automation**: Build n8n Webhook listeners and Scammer API hooks.
- **Phase 3-Reasoning**: Deploy LangGraph state machine with Sentinel and Chameleon nodes.
- **Phase 4-Extraction**: Implement MCP-based Data Harvester for structured logging.
- **Phase 5-Audit**: Final quality check of JSON schemas and error handling.
