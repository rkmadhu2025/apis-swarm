# SwarmGuard AI: Project Design Proposal

**Agentic Honeypot for Scam Detection & Intelligence Extraction**

## 1. Vision & Strategy

SwarmGuard AI transforms traditional passive defense into **Active Counter-Intelligence**. By leveraging an autonomous swarm of specialized AI agents, we engage scammers in high-fidelity dialogue to waste their time and extract critical operational intelligence (Bank Accounts, UPI IDs, Phishing Infrastructure).

## 2. Technical Architecture

The system is built on a decentralized, event-driven framework:

* **Orchestration (n8n)**: Manages webhooks from the Mock Scammer API and logs final interaction reports.
* **Intelligence Engine (LangGraph)**: A state-machine that manages the conversation flow using cyclic loops for "Catch and Release" or "Bait and Extract" logic.
* **Knowledge Base (RAG)**: A repository of known scam templates (Job Scams, FedEx Scams, Customs Scams) used for instant classification.
* **Action Layer (MCP Tools)**: Secure tools for URL sandboxing and structured data logging.

## 3. The Swarm Model

Based on the **Autonomous Swarm Architecture**, four specialized agents operate in consensus:

1. **The Sentinel**: Uses RAG to detect scam intent and ensure conversation safety.
2. **The Chameleon**: Generates believable, context-aware human personas to engage the scammer.
3. **The Harvester**: A background task that extracts structured data entities (UPI, Bank Details).
4. **The Chronicler**: Maintains the session memory and updates the system on new scam tactics discovered.

## 4. Decision Engine (MDP Framework)

SwarmGuard treats every interaction as a **Markov Decision Process**, choosing actions that maximize "Reward" (Intelligence Yield):

* **Allow**: Progress the conversation to build trust.
* **Delay**: Simulate human hesitation to waste scammer time.
* **Block**: Terminate if a high-risk system exploit is attempted.
* **Insult/Confuse**: Perform reverse Turing tests to frustrate automated bots.

## 5. Intelligence Output Schema

Extracted data is delivered in the following structured JSON format:

```json
{
  "session_id": "UUID",
  "scam_category": "string",
  "extracted_intelligence": {
    "upi_vpa": ["string"],
    "bank_accounts": [{"acc_no": "string", "ifsc": "string"}],
    "phishing_links": ["url"],
    "scammer_identity": "string"
  },
  "metrics": {
    "engagement_duration_seconds": 0,
    "threat_level": "High/Medium/Low"
  }
}
```

## 6. Implementation Timeline

1. **Level 1 (Current)**: Architecture Design & Problem Selection [COMPLETED]
2. **Level 2**: Integration with Mock Scammer API & LangGraph Loop Construction.
3. **Level 3**: RAG loading & Performance Optimization.
4. **Level 4**: Global Intelligence Dashboard & Reporting.
