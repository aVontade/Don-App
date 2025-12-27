# Volatility Translator — Architecture (Scaffold)

## Overview
This document outlines a high-level architecture for the Volatility Translator (VT) MVP. It focuses on data sources, ingestion, the RAG pipeline, NLG, human-in-the-loop workflows, and logging/audit.

---

## High-Level Components
- Data Sources
  - Real-time market data (e.g., price feeds, indices, economic indicators)
  - Client portfolio holdings & performance (read-only)
  - Firm-approved educational content / investment philosophy
- Ingestion & ETL
  - Scheduled and event-driven ingestion
  - Metadata extraction, content versioning, provenance tagging
- Vector Store & RAG
  - Embedding service
  - Vector DB with source metadata (source_id, timestamp, author)
  - Retriever with configurable recall/precision params
- NLG & Safety Layer
  - Prompt templates and dynamic context builder
  - Safety filters (blocklists, regex, classifier for "advisory language")
- Human Approval & Templates UI
  - Template authoring, versioning, and approval workflow for Compliance & Communications
- Logging & Audit
  - Immutable message store (input, retrievals, prompt, model output, metadata)
  - PII redaction and hashed identifiers
- Monitoring & Observability
  - Health metrics, usage, latency, A/B metrics on messaging outcomes
- Deployment
  - Secure secret management, read-only tokens for data sources
  - Option: vendor-hosted LLM vs. private-hosted model

---

## Example Data Flow
1. Event: Market volatility triggers scenario rule (e.g., S&P down 6% YTD)
2. Data fetch: Retrieve client portfolio snapshot + relevant market indicators
3. Retrieval: Query vector DB for top-3 educational content documents + citations
4. Prompt build: Insert client-context (masked), retrieval snippets, tone & safety constraints
5. LLM generation: Produce draft message
6. Safety checks: run tone classifier, check blocklists; if flagged, route to human review
7. Logging: store all request/response artifacts with provenance
8. Delivery: send message via selected delivery channel (email, in-app) with disclaimer

---

## Diagram (Mermaid)

```mermaid
flowchart LR
  subgraph Sources
    MarketData[Market Data]
    Portfolio[Portfolio Data (read-only)]
    Knowledge[Approved Knowledge Base]
  end
  MarketData --> Ingest
  Portfolio --> Ingest
  Knowledge --> Ingest
  Ingest --> VectorDB
  VectorDB --> Retriever
  Retriever --> PromptBuilder
  PromptBuilder --> LLM
  LLM --> Safety
  Safety -->|ok| Logger
  Safety -->|flagged| HumanReview
  Logger --> Archive
  HumanReview --> Approve[Approve?]
  Approve --> Logger
  Approve --> Delivery
  Logger --> AuditStore

```

---

## Security & Privacy Considerations
- Use read-only credentials for portfolio connectors.
- PII redaction at ingestion and masking in prompts.
- Ensure retrieval metadata includes verifiable source IDs for auditing.

---

## Next Steps
1. Convert this scaffold into a detailed component diagram with interface contracts.
2. Choose vector DB, embedding service, and LLM provider options.
3. Define SLA for latency and audit retention policy.
