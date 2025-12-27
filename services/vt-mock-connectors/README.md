# VT Mock Connectors

This folder contains a minimal mock connector service for Sprint 1 integration tests. It exposes simple HTTP endpoints to simulate Portfolio, Market Data, and KB ingest responses.

Run (node):
- Install: `npm install`
- Start: `npm start` (defaults to port 4020)

Endpoints:
- GET /mock/portfolio/{client_id}
- GET /mock/market?ticker_list=SPY,AAPL
- POST /mock/kb/ingest (accepts a KB doc payload and returns source_id)

Notes
- The service is intentionally simple and includes test fixtures for DQ and PII scanning.
- Use this service in early E2E tests until vendor connectors are implemented.
