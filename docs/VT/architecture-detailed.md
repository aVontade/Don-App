# Volatility Translator — Detailed Architecture

## Overview
This document expands the architecture scaffold to detailed components, interfaces, data contracts, and operational concerns — with emphasis on education-first UX, transparency, and data quality (per ManagerWatch™ survey insights).

---

## Goals & Design Principles
- Education-first: messages should be clear, contextualized, and designed to increase investor understanding. Templates are classified by intent (summary, explainer, reassurance, next-steps pointers).
- Transparent & Traceable: every explanation must include provenance (source IDs) and a visible AI disclosure.
- Data Quality & Auditability: ingestion validates freshness and completeness; retrievals include metadata for audits.
- Safety & Non-Advisory: block advisory language; route flagged items to human review (Compliance).

---

## Components (detailed)

### 1) Event & Triggering Layer
- Function: detect trigger events (volatility thresholds, large portfolio drawdowns, scheduled reports) and enqueue workflows.
- Inputs: market feed events, scheduled jobs, external webhooks.
- API: `POST /events` (see API spec)

### 2) Data Ingestion & Validation
- Sources: market data, portfolio snapshots (read-only), approved content corpus.
- Tasks: fetch, normalize, annotate metadata (source_id, timestamp, author, version), run data quality checks.
- DQ checks include freshness (max staleness), completeness thresholds (e.g., no missing tickers), and schema validation.
- Fail behavior: emit alerts to operations channel, fallback to cached snapshot where safe.

### 3) Knowledge Base & Vector Store
- Embeddings: generate embeddings for approved content and incoming docs with versioned embedding model.
- Vector DB: store vectors with metadata (source_id, doc_type, one-line summary, embedding_version).
- Retrieval: configurable retriever (top-K, hybrid search with BM25 + vector) with explainability metadata (score breakdown).

### 4) Context Builder & Prompt Composer
- Collects: event context, client snapshot (masked), top-N retrievals (with citations), tone template, safety constraints.
- Masking: replace PII with placeholders (e.g., {{CLIENT_FIRST_NAME}}, {{ACCOUNT_HASH}}) before sending to model.
- Limits: enforce token budget; if exceeded, apply summarization to retrieval snippets.

### 5) NLG Engine & Template System
- Template types: `summary`, `explainer`, `reassurance`, `goal-reinforcement`, `next-steps pointer` (non-advisory).
- Template versioning: each template has `id`, `version`, `author`, `approved_by`, `approved_at`.
- Generation modes: `draft-for-review` (routes to human review) and `auto-send` (only for low-risk scenarios with pre-approved templates).

### 6) Safety & Compliance Layer
- Static filters: blocklist / regex for disallowed phrases ("buy", "sell", "recommend", forecasts like "will" with %).
- Classifiers: tone classifier (neutral vs alarmist), hallucination detector, and sensitivity classifier.
- Decision outcomes: `send`, `block-and-rewrite`, `route-to-human`.

### 7) Human Review & Approval Workflow
- UI: authors (Comms) create/modify templates; Compliance approves templates; approvals are auditable.
- Message review queue: flagged messages go to Compliance queue with context and suggested edits.
- Approvals API: `POST /templates/{id}/approve` with `approved_by` metadata.

### 8) Messaging & Delivery
- Channels: email, in-app notifications, advisor dashboards (advisor must be looped in for certain scenarios).
- Delivery metadata: delivery_channel, delivery_status, retries, delivered_at.
- Delivery rules: client opt-in/opt-out preferences respected; advisor notification when specified.

### 9) Logging, Audit & Archive
- Immutable message logs: store input (masked), retrieval traces, prompt, model output, safety_flags, approval metadata, delivery metadata.
- Log schema (summary):
  - message_id, client_hash, scenario_id, prompt_id, retrievals[{source_id, snippet, score}], model_output, safety_flags[], approved_by, approved_at, delivered_at, retention_policy
- Archive: immutable storage with versioning; compliance export tools.

### 10) Monitoring & Observability
- Metrics: latency, success rate, safety flag rate, human-review queue time, user feedback scores (understanding/trust), A/B metrics on behavioral outcomes.
- Alerts: abnormal safety flag rates, ingestion failures, credential expiration.

---

## Dataflow (Detailed Mermaid)

```mermaid
flowchart LR
  subgraph Sources
    MD[Market Data]
    PF[Portfolio Data]
    KB[Knowledge Base]
  end
  MD -->|events| EventTrigger
  EventTrigger --> Queue
  Queue --> Ingest
  PF --> Ingest
  KB --> Ingest
  Ingest --> DQ[Data Quality Checks]
  DQ --> VectorDB
  VectorDB --> Retriever
  Retriever --> ContextBuilder
  ContextBuilder --> PromptComposer
  PromptComposer --> NLG
  NLG --> Safety
  Safety -->|ok| Logger
  Safety -->|flagged| HumanReview
  Logger --> Archive
  HumanReview --> Approve
  Approve --> Logger
  Approve --> Delivery
  Logger --> AuditStore

```

---

## Security & Privacy Notes
- Connector auth: use short-lived service credentials with read-only scopes.
- Secrets: store in enterprise secret manager; rotate keys on schedule.
- PII handling: mask at ingress, never include raw PII in prompts; store PII only in secured data stores with restricted access.

---

## Acceptance Criteria (linked to survey findings)
- Educational impact: Pilot clients must report a measurable increase in "understanding" in post-interaction surveys (target: +20% relative improvement in self-reported understanding).  
- Transparency: All messages contain the AI disclosure; retrievals include source citations visible to advisors/auditors.  
- Data Quality: Ingestion pipeline detects and auto-alerts on source staleness or >5% missing fields across client snapshots.
- Trust & Opt-In: Opt-in rates for educational messages >40% in pilot cohort; low complaint rate (<1% of messages triggered feedback tag "concern").

---

## Next Steps
1. Convert this into a component diagram for architecture review.  
2. Finalize API contracts and begin model/infra selection (vector DB, embedding provider, LLM options).  
3. Draft implementation plan for Sprint 1 (ingestion + vector store).


