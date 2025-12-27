const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(bodyParser.json());

// Simple in-memory store for fixtures
const portfolios = {
  'client_001': {
    client_id: 'client_001',
    client_hash: 'sha256:abc123',
    as_of: new Date().toISOString(),
    holdings: [
      { ticker: 'SPY', shares: 100, market_value: 42000, weight: 0.21 },
      { ticker: 'AAPL', shares: 50, market_value: 7800, weight: 0.04 }
    ],
    performance: { '1d': -0.6, 'ytd': -6.2, '1y': 4.5 },
    risk_profile: { risk_tolerance: 'moderate' },
    goal: { type: 'retirement', target_date: '2045-08-01', target_amount: 1000000 }
  }
};

const market = {
  'SPY': { ticker: 'SPY', price: 420.0, timestamp: new Date().toISOString() },
  'AAPL': { ticker: 'AAPL', price: 156.0, timestamp: new Date().toISOString() }
};

const kb = {};

app.get('/mock/portfolio/:clientId', (req, res) => {
  const id = req.params.clientId;
  if (!portfolios[id]) return res.status(404).json({ error: 'not_found' });
  return res.json(portfolios[id]);
});

app.get('/mock/market', (req, res) => {
  const tickers = (req.query.ticker_list || '').split(',').map(t => t.trim()).filter(Boolean);
  const result = tickers.map(t => market[t]).filter(Boolean);
  return res.json(result);
});

app.post('/mock/kb/ingest', (req, res) => {
  const doc = req.body;
  if (!doc || !doc.content) return res.status(400).json({ error: 'invalid_doc' });
  const id = 'kb_' + uuidv4();
  kb[id] = { ...doc, source_id: id, ingested_at: new Date().toISOString() };
  return res.json({ source_id: id, status: 'ingested' });
});

// Return all ingested KB docs
app.get('/mock/kb', (req, res) => {
  const items = Object.values(kb);
  return res.json(items);
});

// Simple DQ and PII scan endpoints for testing
app.post('/mock/scan/pii', (req, res) => {
  const text = req.body.text || '';
  // very simple PII heuristic
  const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text);
  const hasAccountNum = /\b\d{8,}\b/.test(text);
  return res.json({ has_pii: hasEmail || hasAccountNum, details: { hasEmail, hasAccountNum } });
});

app.listen(4020, () => console.log('vt-mock-connectors listening on port 4020'));
