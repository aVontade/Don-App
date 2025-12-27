# VT — Data Access & Privacy

## Purpose
Define data access patterns, privacy controls, PII handling, retention, and audit requirements for the Volatility Translator (VT).

---

## Data Sources (in-scope)
- Market Data: indices, prices, economic indicators, timestamps.
- Client Portfolio Snapshots: holdings, market values, performance metrics, risk profile, advisor assignment.
- Client Goals: high-level goal metadata (target amount, date, priority) — **no raw PII in prompts**.
- Approved Knowledge Base: research articles, FAQs, educational content, investment philosophy docs.

---

## Access Principles
- Least privilege: connectors use **read-only** credentials with narrowly scoped permissions.
- Defense in depth: network controls (VPC, PrivateLink), secret management (KeyVault/Secrets Manager), and tenant isolation.
- Explicit consent: clients must opt into receiving educational messages (track opt-in metadata).

---

## Authentication & RBAC
- Use OAuth2 service accounts or short-lived tokens for service-to-service auth.
- Scopes:
  - `vt.read` — read-only access to portfolio & market snapshots
  - `vt.retrieve` — read KB
  - `vt.write` — write messages/logs
  - `vt.approve` — template approvals (Compliance)
- Audit: all service accounts must be listed in an access control register with owner and business justification.

---

## PII Handling & Masking Rules
- Define PII: full names, emails, phone numbers, account numbers, national IDs.
- Masking at ingress:
  - Replace explicit PII with placeholders before any downstream processing or prompt assembly, e.g., `{{CLIENT_FIRST_NAME}}`, `{{ACCOUNT_HASH}}`.
  - Use a reversible, access-controlled mapping within a secure data store if re-identification is required for ops; otherwise use salted SHA-256 hashes for `client_hash` value.
- Prompt rule: **never** include raw PII in prompts sent to third-party LLMs unless legally allowable and explicitly approved.

---

## Data Minimization & Purpose Limitation
- Only include fields strictly required for personalization in prompts (e.g., risk profile, high-level holdings summary, goal date). Avoid sending full holdings lists when summary suffices.
- For retention purposes, store only the minimal metadata required for auditing (client_hash, scenario_id, retrieval source_ids) alongside retrieval traces.

---

## Retention & Audit
- Message logs & retrieval traces: retention period confirmed as **5 years** (per product decision).  
- Logs stored in an immutable store (write-once), with access controls and an auditor role.  
- Provide tools to export audit bundles for regulatory review (range-based exports).

---

## Data Quality & Validation
- Data Quality checks at ingestion:
  - Freshness: market data staleness < X minutes (configurable).
  - Completeness: portfolio snapshot must include risk profile and at least X% of holdings metadata (ticker, market_value); otherwise flag for fallback.
  - Schema validation: reject malformed snapshots and raise operator alerts.

---

## Allowed Operations & Prohibitions
- Allowed: read-only retrieval of portfolio and market snapshots, anonymized or masked client attributes, retrieval of approved KB documents.
- Prohibited: storing client PII in third-party LLM prompts, training core LLM on client data, exporting raw PII to vendor logs.

---

## Logging & Observability
- Log entries (masked) include: `message_id`, `client_hash`, `scenario_id`, `timestamp`, `retrieval_source_ids`, `safety_flags`, `approved_by`.
- Access to raw mapping (to re-identify salted hashes) requires explicit approvals and is logged as a high-sensitivity audit event.

---

## Testing & Acceptance Criteria
- Unit tests for masking functions (no PII tokens left in prompt payloads).
- Integration tests for connectors verifying read-only access and correct mapping to internal schema.
- DQ tests: inject synthetic missing fields and confirm pipeline flags as expected.
- Compliance review: sample of 50 messages must show no PII in prompts or third-party calls.

---

## Approvals & Owners
- Data access policy owner: Security/Infra.
- Privacy owner: Legal & Compliance.
- Operational owner for connectors: Backend team.

---

## Next Steps
- Confirm retention period with Legal (recommend 7 years).  
- Create connector onboarding checklists and environment access request templates.  
- Implement masking and prompt-sanitization middleware as a library (unit-tested).