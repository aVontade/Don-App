const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(bodyParser.json());
// Serve static review UI at /review
app.use('/review', express.static(path.join(__dirname, 'public', 'review')));
// Explicit route to serve index (helps with dev fetches to /review)
app.get('/review', (req, res) => res.sendFile(path.join(__dirname, 'public', 'review', 'index.html')));

// Simple in-memory doc store with term-frequency vectors
const docs = []; // { source_id, title, content, tf, norm }

function tokenize(text){
  return (text || '')
    .toLowerCase()
    .split(/\W+/)
    .filter(w => w.length > 2);
}

function tfMap(tokens){
  const m = {};
  for(const t of tokens){ m[t] = (m[t]||0) + 1 }
  return m;
}

function dotProduct(a, b){
  let s = 0;
  for(const k of Object.keys(a)) if(b[k]) s += a[k]*b[k];
  return s;
}

function norm(tf){
  let s = 0;
  for(const v of Object.values(tf)) s += v*v;
  return Math.sqrt(s);
}

app.post('/ingest', (req, res) => {
  const doc = req.body;
  if(!doc || !doc.content) return res.status(400).json({ error: 'invalid_doc' });
  const tokens = tokenize(doc.content);
  const tf = tfMap(tokens);
  const n = norm(tf);
  docs.push({ source_id: doc.source_id || ('local_'+(docs.length+1)), title: doc.title || '', content: doc.content, tf, norm: n, metadata: doc.metadata || {} });
  return res.json({ status: 'ok', docs_count: docs.length });
});

app.post('/seed-from-mock', async (req, res) => {
  try{
    const r = await fetch('http://localhost:4020/mock/kb');
    if(!r.ok) return res.status(500).json({ error: 'failed_fetch_mock_kb' });
    const items = await r.json();
    for(const it of items){
      const tokens = tokenize(it.content);
      const tf = tfMap(tokens);
      const n = norm(tf);
      docs.push({ source_id: it.source_id, title: it.title, content: it.content, tf, norm: n, metadata: { author: it.author, version: it.version } });
    }
    return res.json({ status: 'seeded', count: items.length, total_docs: docs.length });
  }catch(e){
    console.error(e);
    return res.status(500).json({ error: 'exception' });
  }
});

app.post('/retrieve', (req, res) => {
  const { query, top_k } = req.body || {};
  if(!query) return res.status(400).json({ error: 'missing_query' });
  const qtokens = tokenize(query);
  const qtf = tfMap(qtokens);
  const qnorm = norm(qtf);
  const scores = docs.map(d => {
    const dp = dotProduct(d.tf, qtf);
    const denom = (d.norm * qnorm) || 1;
    const score = dp/denom;
    return { source_id: d.source_id, title: d.title, snippet: d.content.slice(0,240), score };
  });
  scores.sort((a,b) => b.score - a.score);
  const k = Math.max(1, Math.min( (top_k||3), scores.length));
  return res.json({ retrievals: scores.slice(0,k) });
});

// Basic safety helpers
function containsAdvisoryLanguage(text){
  const advisory = ['buy','sell','recommend','suggest','should','will','guarantee','forecast','expect','probability','percent','%'];
  const re = new RegExp('\\b(' + advisory.join('|') + ')\\b','i');
  return re.test(text);
}

function containsPII(text){
  const hasEmail = /\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b/i.test(text);
  const hasAccountNum = /\\b\\d{8,}\\b/.test(text);
  return hasEmail || hasAccountNum;
}

// Mock LLM stub: rewrite text to neutral tone by removing/adapting advisory language
function rewriteToNeutral(text){
  if(!text) return text;
  // Mapping of problematic tokens -> safer alternatives (avoid advisory keywords)
  const map = {
    '\\bshould\\b': 'often',
    '\\brecommend\\b': 'note',
    '\\bsuggest\\b': 'note',
    '\\bbuy\\b': 'purchase',
    '\\bsell\\b': 'liquidate',
    '\\bwill\\b': 'may',
    '\\bguarantee\\b': 'cannot guarantee',
    '\\bforecast\\b': 'outlook',
    '\\bexpect\\b': 'there is an expectation',
    '\\bprobability\\b': 'chance',
    '%': ' percent',
    '\\bpercent\\b': 'figure'
  };
  let out = text;
  for(const [k,v] of Object.entries(map)){
    const re = new RegExp(k, 'ig');
    out = out.replace(re, v);
  }
  // Remove any standalone advisory sentences that still contain 'advisory' words
  const sentences = out.split(/(?<=[.!?])\\s+/);
  const filtered = sentences.filter(s => !containsAdvisoryLanguage(s));
  return filtered.join(' ').replace(/\s+/g,' ').trim();
}

// Expose a mock LLM endpoint
app.post('/llm/mock', (req, res) => {
  const { prompt, instructions } = req.body || {};
  const paraphrase = rewriteToNeutral(prompt || instructions || '');
  return res.json({ model: 'mock-llm', output: paraphrase });
});

// --- Audit adapter (Postgres if configured, otherwise JSONL fallback) ---
const audit = require('./lib/audit');
(async ()=>{ try{ await audit.initPg(); }catch(e){ console.error('audit init failed', e); } })();

app.get('/audit/export', async (req,res)=>{
  const from = req.query.from; const to = req.query.to;
  try{
    const entries = await audit.queryAudit({ from, to });
    return res.json({ entries });
  }catch(e){
    console.error('audit export failed', e); return res.status(500).json({ error: 'failed' });
  }
});

// Compose a simple draft message from retrievals and masked context
app.post('/generate', async (req, res) => {
  const { client_hash, retrievals, context, template_type='summary', mode='draft-for-review' } = req.body || {};
  if(!retrievals || retrievals.length === 0) return res.status(400).json({ error: 'no_retrievals' });

  const citations = retrievals.map((r, i) => `${i+1}. (${r.source_id}) ${r.snippet}`).join('\n\n');
  const goal = context && context.portfolio_snapshot && context.portfolio_snapshot.goal ? `Client goal: ${context.portfolio_snapshot.goal.type} (target ${context.portfolio_snapshot.goal.target_date})` : '';
  const opening = 'This explanation is provided by the Volatility Translator AI and is for educational context only.';

  let body = '';
  if(template_type === 'reassurance'){
    body += 'Short-term market movements are common. Focus on your long-term plan and goals.';
  } else {
    body += 'Here is a brief, plain-language explanation based on firm-approved materials:';
  }

  let text = `${opening}\n\n${body}\n\nRelevant sources and excerpts:\n${citations}\n\n${goal}\n\nIf you have questions, please contact your advisor.`;

  // Run basic safety checks
  const flags = [];
  if(containsAdvisoryLanguage(text)) flags.push({ type: 'advisory_language', reason: 'contains advisory terms' });
  if(containsPII(text)) flags.push({ type: 'pii_detected', reason: 'possible PII in text' });

  const message_id = 'msg_' + Date.now();

  // Audit entry for generation
  await audit.appendAudit({ event: 'generate', message_id, client_hash, retrievals, draft: { text }, mode, flags });

  if(mode === 'auto-send'){
    // If safe, return ready-to-send
    if(flags.length === 0){
      const draft = { text, status: 'auto_ready', flags: [] };
      await audit.appendAudit({ event: 'auto_send_ready', message_id, client_hash, draft });
      return res.json({ message_id, draft });
    }
    // Attempt automatic rewrite using mock LLM
    const rewritten = rewriteToNeutral(text);
    const newFlags = [];
    if(containsAdvisoryLanguage(rewritten)) newFlags.push({ type: 'advisory_language', reason: 'still contains advisory terms after rewrite' });
    if(containsPII(rewritten)) newFlags.push({ type: 'pii_detected', reason: 'possible PII after rewrite' });
    if(newFlags.length === 0){
      const draft = { text: rewritten, status: 'auto_rewritten_ok', flags: [] };
      await audit.appendAudit({ event: 'auto_rewrite_ok', message_id, client_hash, draft });
      return res.json({ message_id, draft });
    } else {
      const draft = { text: rewritten, status: 'route_to_human', flags: newFlags };
      await audit.appendAudit({ event: 'auto_rewrite_failed', message_id, client_hash, draft });
      return res.json({ message_id, draft });
    }
  }

  const status = flags.length ? 'flagged' : 'ok';

  const draft = { text, status, flags };
  await audit.appendAudit({ event: 'draft_for_review', message_id, client_hash, draft });

  // Return draft for review; in production this would persist to DB and route to review queue
  return res.json({ message_id, draft });
});

app.post('/safety/check', (req, res) => {
  const { text } = req.body || {};
  if(!text) return res.status(400).json({ error: 'missing_text' });
  const flags = [];
  if(containsAdvisoryLanguage(text)) flags.push('advisory_language');
  if(containsPII(text)) flags.push('pii_detected');
  return res.json({ is_safe: flags.length === 0, flags });
});

// --- Message persistence & simple review queue (file-backed prototype) ---
const fs = require('fs');
const DATA_DIR = path.join(__dirname, 'data');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
if(!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
let messagesStore = {};
try {
  if(fs.existsSync(MESSAGES_FILE)) messagesStore = JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8') || '{}');
} catch(e){ console.error('Failed to load messages file', e); messagesStore = {}; }

function persistMessages(){
  try{
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messagesStore, null, 2));
  }catch(e){ console.error('Failed to persist messages', e); }
}

app.post('/messages', async (req, res) => {
  const { message_id, client_hash, draft, delivery_channel } = req.body || {};
  const id = message_id || ('msg_' + Date.now());
  const now = new Date().toISOString();
  // Determine status: auto-ready statuses become 'ready', flagged become 'pending_review'
  let status = 'pending_review';
  if(draft && (draft.status === 'ok' || draft.status === 'auto_ready' || draft.status === 'auto_rewritten_ok')) status = 'ready';

  const entry = {
    message_id: id,
    client_hash: client_hash || null,
    draft: draft || null,
    delivery_channel: delivery_channel || null,
    status,
    flags: (draft && draft.flags) || [],
    created_at: now,
    approved_by: null,
    approved_at: null,
    delivered: false,
    delivered_at: null
  };

  messagesStore[id] = entry;
  persistMessages();
  await audit.appendAudit({ event: 'persist_message', message_id: id, client_hash, entry });

  // If draft was auto-ready or auto-rewritten, simulate delivery and update persisted record
  if(draft && (draft.status === 'auto_ready' || draft.status === 'auto_rewritten_ok')){
    entry.delivered = true;
    entry.delivered_at = new Date().toISOString();
    entry.status = 'delivered';
    persistMessages();
    await audit.appendAudit({ event: 'deliver_simulated', message_id: id, client_hash });
    await audit.appendAudit({ event: 'persist_update', message_id: id, client_hash, updated: entry });
  }

  // If ready, we could auto-queue for delivery; for prototype we just persist
  return res.json({ status: 'persisted', message: entry });
});

app.get('/messages/:id', (req, res) => {
  const id = req.params.id;
  const m = messagesStore[id];
  if(!m) return res.status(404).json({ error: 'not_found' });
  return res.json(m);
});

app.get('/review/queue', (req, res) => {
  const pending = Object.values(messagesStore).filter(m => m.status === 'pending_review' || m.status === 'route_to_human' || (m.flags && m.flags.length > 0));
  return res.json({ queue: pending });
});

app.post('/messages/:id/approve', async (req, res) => {
  const id = req.params.id;
  const { approved_by } = req.body || {};
  const m = messagesStore[id];
  if(!m) return res.status(404).json({ error: 'not_found' });
  m.approved_by = approved_by || 'auto-approver';
  m.approved_at = new Date().toISOString();
  m.status = 'approved';
  persistMessages();
  await audit.appendAudit({ event: 'approve', message_id: id, approved_by: m.approved_by, client_hash: m.client_hash });
  // Not delivering in prototype; mark and return
  return res.json({ status: 'approved', message: m });
});

app.post('/messages/:id/reject', async (req, res) => {
  const id = req.params.id;
  const { reason } = req.body || {};
  const m = messagesStore[id];
  if(!m) return res.status(404).json({ error: 'not_found' });
  m.status = 'rejected';
  m.reject_reason = reason || null;
  persistMessages();
  await audit.appendAudit({ event: 'reject', message_id: id, client_hash: m.client_hash, reason: m.reject_reason });
  return res.json({ status: 'rejected', message: m });
});

app.post('/messages/:id/deliver', (req, res) => {
  const id = req.params.id;
  const m = messagesStore[id];
  if(!m) return res.status(404).json({ error: 'not_found' });
  m.delivered = true;
  m.delivered_at = new Date().toISOString();
  m.status = 'delivered';
  persistMessages();
  appendAudit({ event: 'deliver', message_id: id, client_hash: m.client_hash, delivered_at: m.delivered_at });
  return res.json({ status: 'delivered', message: m });
});

app.get('/status', (req, res) => res.json({ status: 'ok', docs: docs.length, messages: Object.keys(messagesStore).length }));

const port = process.env.PORT || 5030;
app.listen(port, () => console.log('vt-rag-prototype listening on', port));
