# VT — Connector Specifications

This document provides technical connector specs and sample payloads for the three primary connector types required for VT.

---

## 1) Portfolio Connector (Read-only)

### Purpose
Fetch client portfolio snapshot for personalization and goal-based messaging.

### Auth & Scope
- OAuth2 service account with `vt.read` scope; present short-lived JWTs.
- Network: access from VT service subnet only; use VPC peering or PrivateLink.

### Endpoint (example)
- GET /api/v1/clients/{client_id}/portfolio?as_of={ISO8601}

### Sample Response (partial)
{
  "client_id": "acct_abc123",
  "client_hash": "sha256:...",
  "as_of": "2025-12-27T09:00:00Z",
  "holdings": [
    { "ticker": "SPY", "shares": 100, "market_value": 42000, "weight": 0.21 },
    { "ticker": "AAPL", "shares": 50, "market_value": 7800, "weight": 0.04 }
  ],
  "performance": { "1d": -0.6, "ytd": -6.2, "1y": 4.5 },
  "risk_profile": { "risk_tolerance": "moderate" },
  "goal": { "type": "retirement", "target_date": "2045-08-01", "target_amount": 1000000 }
}

### Freshness & Error Handling
- Frequency: snapshots refreshed at least daily; for event-driven scenarios retrieve most recent snapshot.
- Staleness threshold: if snapshot age > 24h, flag DQ warning and fallback to cached snapshot.
- Errors: 4xx responses logged and alerted; 5xx retried with exponential backoff up to 3 attempts.

### DQ Checks
- Presence of `risk_profile` and `goal`.  
- Tickers validated against master security registry; missing tickers flagged.

---

## 2) Market Data Connector

### Purpose
Provide live market indicators for triggering scenarios and context injection.

### Auth & Scope
- API key with `vt.read` scope; restrict IP addresses.

### Endpoints
- GET /v1/quotes?ticker_list=SPY,AAPL
- GET /v1/indices/{index}/history?range=1d

### Response Requirements
- Price, timestamp, currency, volume (where available).
- Latency: <1s for typical queries; staleness check (acceptable window configurable per data type).

### Rate Limits & Backoff
- Respect vendor rate limits. Implement caching layer for high-frequency queries.

---

## 3) Knowledge Base Ingest Connector

### Purpose
Ingest firm-approved educational content into VT KB for embeddings and retrieval.

### Auth & Scope
- Service account with `vt.read` for source CMS or S3 bucket read access.

### Ingest Contract
- Source content must include: `source_id`, `title`, `author`, `version`, `publish_date`, `doc_type`, `content`.
- Pre-ingest: run PII scan; docs with PII flagged for manual review.

### Sample Ingest Item
{
  "source_id": "kb_001",
  "title": "How to Think About Volatility",
  "author": "Research Team",
  "version": "v1",
  "publish_date": "2024-11-01",
  "doc_type": "educational_article",
  "content": "During market downturns, short-term volatility is often driven by..."
}

---

## Common Connector Requirements
- Timeouts: default 10s, adjustable per connector.  
- Circuit breaker: stop calls to failing connectors after N consecutive errors and alert ops.  
- Observability: emit metrics (success rate, latency, errors) and traces to central observability system.
- Secrets: store in KeyVault/Secrets Manager and rotate on schedule.

---

## Connector Testing Checklist
- Authentication: verify tokens are scoped properly and access is read-only.
- Data correctness: map sample responses to internal schema and validate fields.
- DQ tests: simulate missing fields / stale data and confirm correct alerting behaviors.
- Security: confirm no PII is present in prompt payloads and that raw PII stays in secure store only.

---

## Next Steps
- Implement connector wrappers with standardized interfaces (e.g., `fetchPortfolio(client_id)`, `fetchMarketSnapshot(tickers)`, `ingestKBDocument(doc)`).
- Build test harness and sample mock endpoints to use in Sprint 1 integration tests.