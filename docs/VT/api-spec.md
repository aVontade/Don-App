# Volatility Translator — API Specification (Draft)

## Authentication
- Bearer token (OAuth2 service account). Suggested scopes:
  - `vt.read` - read-only data (portfolio, market).
  - `vt.write` - create messages, logs.
  - `vt.approve` - template approvals (Compliance scope).
  - `vt.admin` - admin ops.

---

## Endpoints

### Health
- GET /health
  - Response: { status: "ok", version: "x.y.z", uptime_seconds }

### Events & Triggers
- POST /events
  - Purpose: Submit a trigger event (e.g., volatility threshold crossed).
  - Body: { event_type: string, event_time: ISO8601, payload: object }
  - Response: { event_id }

### Retrieval & RAG
- POST /retrieve
  - Purpose: Query KB for top-N retrievals for prompt composition.
  - Body: { query: string, top_k: number, filters?: object }
  - Response: { retrievals: [{ source_id, snippet, score, metadata }] }

### Generation
- POST /generate
  - Purpose: Generate message draft using prompt template and retrievals.
  - Body:
    {
      client_hash: string,
      template_id?: string,
      template_version?: string,
      retrievals: [ { source_id, snippet } ],
      context: { scenario, market_snapshot, portfolio_snapshot_masked },
      mode: "draft-for-review" | "auto-send",
      tone: "neutral" | "reassuring"
    }
  - Response:
    { message_id, draft: { text, metadata: { safety_score, retrieval_trace } } }

### Safety Check (standalone)
- POST /safety/check
  - Body: { text: string }
  - Response: { is_safe: boolean, flags: [ { type, reason } ] }

### Message Lifecycle
- POST /messages
  - Purpose: Persist generated message and route for review/delivery.
  - Body: { message_id, client_hash, draft, delivery_channel, send_after?: ISO8601 }
  - Response: { message_id, status }

- GET /messages/{message_id}
  - Response: full message object, retrieval trace, approvals, delivery metadata.

### Templates
- GET /templates
  - Query templates, versions, statuses.
- POST /templates
  - Create a new template (author: comms); requires `vt.write`.
  - Body: { name, content, category, example_inputs }
- PATCH /templates/{id}
  - Update template. Changes require re-approval if content altered.
- POST /templates/{id}/approve
  - Body: { approved_by: string, approved_at: ISO8601, notes?: string }
  - Requires `vt.approve` scope.

### Feedback
- POST /feedback
  - Body: { message_id, client_hash, tag: "confusing" | "inaccurate" | "concern", comments?: string }
  - Response: { feedback_id, status }

### Logs & Audit
- GET /logs/{message_id}
  - Returns immutable record for message including retrievals, prompt, model_output, safety_flags, approvals.
- GET /audit/export?from=...&to=...
  - Returns export bundle for regulatory audit.

---

## Schemas (Samples)

Message Draft (partial):
{
  "message_id": "msg_abc123",
  "client_hash": "sha256:...",
  "template_id": "tpl_summary_v1",
  "draft": {
    "text": "This explanation is provided by the Volatility Translator AI and is for educational context only. ...",
    "safety_score": 0.98,
    "retrieval_trace": [ {"source_id":"kb_001","snippet":"...","score":0.93} ]
  }
}

Retrieval Item (partial):
{
  "source_id": "kb_001",
  "doc_type": "educational_article",
  "snippet": "During market downturns, short-term volatility is often driven by...",
  "score": 0.93,
  "metadata": { "author": "Research Team", "version": "v1" }
}

Log Entry (partial):
{
  "message_id": "msg_abc123",
  "client_hash": "sha256:...",
  "scenario_id": "vol_2025_12_26_down6pct",
  "prompt": "...",
  "retrievals": [ ... ],
  "model_output": "...",
  "safety_flags": [ { "type": "tone-alarmist", "reason": "uses urgent language" } ],
  "approved_by": null,
  "approved_at": null,
  "delivered": false
}

---

## Error Handling & Retries
- Standard 4xx/5xx pattern. 5xx responses to be retried with exponential backoff (up to 3 attempts) for transient errors.  
- Poison messages placed into a dead-letter queue with operator alerting.

---

## Notes & Next Steps
- Add precise OpenAPI / Swagger definitions and JSON schema validation.  
- Add example cURL commands for each endpoint and a Postman collection for QA.  
- Define RBAC and service account onboarding process with clear audit trail.
