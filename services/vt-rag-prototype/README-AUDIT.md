Audit persistence

This prototype supports two modes of audit persistence:

- Postgres (recommended for durable storage): set the `DATABASE_URL` environment variable to a Postgres connection string (e.g., `postgres://user:pass@host:5432/dbname`). The service will run an automatic `CREATE TABLE IF NOT EXISTS` migration on startup and store audit events in a `audit` table (columns: id, event, message_id, client_hash, payload JSONB, created_at).

- JSONL fallback (default): if `DATABASE_URL` is not set, audit events will be written to `services/vt-rag-prototype/data/audit.log` as append-only JSON lines for durability.

Notes:
- The audit adapter is implemented in `lib/audit.js` and exposes `appendAudit(entry)` and `queryAudit({from,to})`.
- To verify Postgres mode, set `DATABASE_URL`, restart the service, and check the `audit` table; the service logs any migration or DB errors to stderr.
