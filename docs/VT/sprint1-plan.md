# Volatility Translator — Sprint 1 Plan (Ingestion + Vector Store)

Duration: Week 1–3 (3 weeks)
Goal: Deliver a working ingestion pipeline and prototype RAG retrieval stack that supports basic generation flows.

---

## Sprint Objectives
1. Connect to approved knowledge base and ingest an initial corpus (50–200 docs).  
2. Set up vector DB and embedding service; produce and store embeddings with metadata.  
3. Implement a `POST /retrieve` endpoint that returns top-K retrievals with metadata.  
4. Add basic Data Quality checks and metadata validation.  
5. Create end-to-end test that goes from ingest → retrieve → prompt composition (mock) → generate (mock response).  

---

## Tasks & Owners
- Task A: Project kickoff & design review (1 day) — Owner: Product / Tech lead
- Task B: Provision infra (Pinecone trial + embedding provider + secret store) (1–2 days) — Owner: Infra
- Task C: Implement ingestion service (fetch KB docs, metadata extraction, versioning) (3 days) — Owner: Backend dev
- Task D: Embeddings & vector write (3 days) — Owner: Backend dev
- Task E: Implement `/retrieve` API and retriever config (2 days) — Owner: Backend dev
- Task F: Data Quality checks (freshness, completeness) and alerting (2 days) — Owner: Data engineer
- Task G: Tests & CI (unit + integration) (2 days) — Owner: QA/dev
- Task H: Documentation + runbook for ingestion & retrieval (1 day) — Owner: Tech writer

---

## Definition of Done (DoD)
- Ingestion service successfully ingests corpus and stores metadata (document count & last_ingested timestamp).  
- Vector DB contains embeddings with source_id metadata and can return top-K retrievals reproducibly.  
- `/retrieve` returns consistent retrievals for a set of sample queries and includes `source_id` and `snippet`.  
- Basic DQ checks are in place and trigger alerts (or create tasks) when thresholds are breached.  
- End-to-end demo run and documented steps for QA/compliance review.

---

## Risks & Mitigations
- Risk: KB content includes PII or restricted content.  
  - Mitigation: Run a pre-ingest scan for PII and mark/strip sensitive content; keep an exclusion list for docs that cannot be used.
- Risk: Embedding costs accumulate on large corpora.  
  - Mitigation: Start with sampled corpus and embed incrementally; use batching and caching.
- Risk: Vector DB mis-configuration leads to poor retrievals.  
  - Mitigation: Start with default similarity metric and tune with small test set; log scoring and retrieval traces.

---

## Deliverables
- `docs/VT/sprint1-plan.md` (this doc)  
- Working ingestion job + test dataset in git + sample retrievals  
- `/retrieve` API with sample requests and expected responses  
- Runbook and acceptance demo checklist

---

## Next Sprint (preview)
Sprint 2 will focus on NLG template system, safety filters, and a basic `/generate` flow wired to a vendor LLM in `draft-for-review` mode.

