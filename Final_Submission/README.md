# SwarmGuard AI: Final Level 1 & 2 Submission Package

## 📜 Overview

SwarmGuard AI is an **autonomous agentic honeypot** ecosystem built for the Agentic Honey-Pot hackathon challenge. Our design follows the **Autonomous Swarm Architecture**, shifting scam defense from passive blocking to active, intelligent counter-engagement and data extraction.

---

## 📂 Submission Contents

### 🏛️ 1. Design & Protocol

- **`SwarmGuard_AI_Master_Design_A_to_Z.md`**: The complete technical blueprint covering vision, MDP framework, and swarm consensus.
- **`SwarmGuard_Design_Proposal.md`**: Official hackathon design proposal summary.
- **`architecture_diagram.png`**: High-tech visual representation of the agent swarm and data flow.
- **`agent_specs.md`**: Detailed system prompts and operational logic for all specialized agents (Sentinel, Chameleon, Harvester, Reporter).

### ⚙️ 2. Implementation Core

- **`implementation_plan.md`**: Technical roadmap and technology stack integration (n8n, LangGraph, MCP).
- **`src/`**: Modular Python source code implementing the LangGraph state machine, worker agents, and webhook server.
- **`n8n_honeypot_workflow.json`**: Ready-to-import n8n orchestration workflow.

### 🧪 3. Validation & Testing

- **`test_system.sh`**: One-click end-to-end simulation script to demonstrate detection and extraction logic.

---

## 🛠️ Quick Start Guide

1. **Setup Environment**:

   ```bash
   pip install -r requirements.txt
   export GOOGLE_API_KEY="your_google_api_key_here"
   ```

2. **Run End-to-End Simulation**:

   ```bash
   ./test_system.sh
   ```

3. **Verify Intelligence**:
   The simulation will log extracted Bank and UPI details to the console and `extracted_intel.json`.

---

## 🏆 Innovation Points

- **Level 5 Autonomy**: Full cycle engagement without human intervention.
- **High Retention**: Targeted 44-minute engagement loops to waste massive scammer resources.
- **Industrial Extraction**: Real-time harvesting of payment trail infrastructure for immediate response.

**Submitted by:** Rajkumar Madhu
**Hackathon Level:** 2 - Implementation Complete
