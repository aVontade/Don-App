# Volatility Translator — Requirements

## Summary
This document translates the Agentic AI Constitution into concrete functional and non-functional requirements, acceptance criteria, and test cases for the Volatility Translator (VT) MVP.

---

## Core Requirements (mapped from Constitution)

### 1. Mission & Messaging
- Requirement: Messages must reinforce long-term investment strategy and reduce short-term reactivity.
- Acceptance Criteria:
  - 100 scenario-based sample messages (covering volatility ranges) reviewed and approved by Compliance & Communications.
  - ≥90% of evaluated messages score >=4/5 on "goal reinforcement" by human reviewers.

### 2. Transparency
- Requirement: Every message must include the explicit disclaimer.
- Acceptance Criteria: Messages include the exact line: `This explanation is provided by the Volatility Translator AI and is for educational context only.`

### 3. Non-Advisory
- Requirement: Messages must not provide buy/sell recommendations or forward-looking guarantees.
- Acceptance Criteria: Safety filter blocks outputs containing verbs such as "buy", "sell", "recommend", or explicit probability forecasts.

### 4. Accuracy & Source Integrity
- Requirement: RAG over firm's approved knowledge base + real-time market data; retrievals must be traceable to source IDs.
- Acceptance Criteria: Every response includes citations (source ID + snippet reference); spot checks show ≥95% factual correctness.

### 5. Personalization
- Requirement: Tailor content to client's portfolio and long-term goals; use read-only client data.
- Acceptance Criteria: Messages include 1–2 lines referencing the client's goal or portfolio context (PII masked). Human reviewers validate relevance for sample set.

### 6. Bias Mitigation & Tone
- Requirement: Maintain neutral, calm, long-term focused tone.
- Acceptance Criteria: Tone classifier flags <5% of outputs; flagged outputs blocked and routed to human review.

### 7. Data Governance & Security
- Requirement: Read-only access to datasets; PII redaction; no client data written into model training.
- Acceptance Criteria: Connector keys are read-only; security design reviewed and approved; logs redact PII.

### 8. Human-in-the-Loop & Approvals
- Requirement: Template changes must be approved by Compliance + Communications via UI.
- Acceptance Criteria: Templates show `approved_by`, `approved_at`, and `version` metadata before activation.

### 9. Feedback & Audit Trail
- Requirement: Client feedback mechanism with tagging; immutable logs for each generated message (inputs, retrieval traces, model output).
- Acceptance Criteria: Feedback stored and triaged; logs retained per regulatory retention policy (confirm with legal).

---

## Test Plans
- Unit tests for safety filters (blocklist, regex, token-based checks).
- End-to-end tests: ingestion→retrieval→NLG→safety→logging for 20 scenarios.
- Manual compliance review: weekly sample audit of generated messages.
- Bias audits: automated tone checks + human review on flagged items.

---

## Minimum Viable Product Definition
- Read-only connectors for market data & portfolio data (sanitized)
- Vector store for firm-approved knowledge base with metadata & citations
- RAG-powered NLG with template system + safety filters
- Human approval workflow for templates
- Logging and immutable audit store for generated messages
- Feedback capture & triage UI

Estimated time to pilot: 8–10 weeks (see roadmap in parent repo task list).

---

## Open Questions
- Retention period for logs (legal/regulatory requirement).
- LLM hosting preference (vendor-hosted vs. customer-managed).
- Who owns and maintains the approved knowledge base content?

---

## Owners & Next Steps
- Owner (draft): Product & Compliance
- Next: Expand architecture to full component diagram and define API contracts.
