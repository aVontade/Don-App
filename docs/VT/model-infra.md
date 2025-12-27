# Volatility Translator — Model & Infrastructure Recommendations

## Summary
This document recommends a pragmatic model and infrastructure stack for the VT MVP, balancing rapid delivery, safety/compliance, and future extensibility.

---

## MVP Recommendation (fast pilot)
- Vector DB: **Pinecone (managed)** — low operational overhead, good SDKs, PB-scale and built-in metadata support.
- Embeddings: **OpenAI embeddings (or Cohere)** — best-in-class quality for English, simple integration; can swap later.
- LLM: **Azure OpenAI / OpenAI GPT-4o/4o-mini** (vendor-hosted) — high quality, predictable latency, enterprise support and compliance options.
- Orchestration: **Serverless functions / small containerized services** behind APIs (e.g., AWS Lambda or ECS / GCP Cloud Run) for ingestion, retrieval, generation, and safety checks.
- Secrets & infra: **AWS Secrets Manager / Azure KeyVault** for credentials, **VPC/private endpoints** for traffic to vector DB.

Why this stack? Rapid integration, mature SDKs, low dev ops, enterprise SLAs and simple roadmap to scale—ideal for an 8–10 week pilot.

---

## Alternatives & When to Choose Them
- Self-hosted LLMs (Llama 2 / Mistral on private infra)
  - Pros: data residency and lower per-token cost at scale; full control.  
  - Cons: heavy ops, model maintenance, bigger safety-safety engineering burden.  
  - Choose if regulatory / data residency constraints or vendor lock concerns are critical.

- Vector DB alternatives: **Weaviate**, **Milvus**, **pgvector**
  - Weaviate is feature-rich (semantic search modules and built-in metadata); Milvus is strong for large scale; pgvector is low-cost and useful if you want to keep everything in Postgres.

- Embeddings alternatives: **Hugging Face** / **Sentence-Transformers** for on-premise embeddings when privacy rules forbid sending content to third-party embedding APIs.

---

## Security & Compliance Notes 🔐
- Use read-only service credentials for portfolio connectors. Enforce least privilege.
- Use VPC PrivateLink or Private Endpoints to communicate with the vector DB and embedding/LLM endpoints. Avoid public egress for PII-containing requests.
- Mask PII before sending any client-specific information to third-party models unless explicitly permitted; use hashed client IDs in logs and retention of PII only in approved stores.
- Keep full retrieval traces and prompts in an immutable, access-controlled audit store for regulatory review.

---

## Cost & Latency Trade-offs
- Vendor LLMs: higher per-token cost but lower ops and faster time-to-market.
- Self-hosted models: lower token cost at scale but higher infra/engineering cost and longer lead time.
- Vector DB: managed options (Pinecone) are more expensive than self-hosted but dramatically faster to stand up and maintain.

---

## Observability & SLAs
- Track latency for retrieval and generation separately (target: retrieval <200ms, generation end-to-end <1.5s for short messages in pilot).
- Monitor safety flag rates, error rates, and queue time for human reviews.

---

## Acceptance Criteria for Model & Infra Choice
- Successful prototype: ingest KB docs, create embeddings, run retrievals, and generate template-based messages in an end-to-end test.
- Safety controls: static filters and at least one classifier run successfully on 100 sample outputs (safety flags <5%).
- Security: end-to-end data flow passes an internal security checklist (read-only keys, PII masking, audit logs).

---

## Next Steps (quick checklist)
- Onboard trial accounts: Pinecone + OpenAI (or Azure OpenAI) pilot accounts.  
- Implement a small prototype that: ingests 50 KB docs, creates embeddings, supports POST /retrieve, POST /generate (using template).  
- Run a compliance sample review with 50 generated messages.


