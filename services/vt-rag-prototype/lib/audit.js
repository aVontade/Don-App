const fs = require('fs');
const path = require('path');

const usePg = !!process.env.DATABASE_URL;
let pgClient = null;

async function initPg(){
  if(!usePg) return;
  const { Client } = require('pg');
  pgClient = new Client({ connectionString: process.env.DATABASE_URL });
  await pgClient.connect();
  // Ensure table exists
  await pgClient.query(`
    CREATE TABLE IF NOT EXISTS audit (
      id BIGSERIAL PRIMARY KEY,
      event TEXT NOT NULL,
      message_id TEXT,
      client_hash TEXT,
      payload JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

const AUDIT_FILE = path.join(__dirname, '..', 'data', 'audit.log');

async function appendAudit(entry){
  const e = { ...entry, created_at: new Date().toISOString() };
  if(usePg){
    try{
      const payload = { ...e };
      const event = payload.event || null;
      const message_id = payload.message_id || null;
      const client_hash = payload.client_hash || null;
      // Insert event with payload
      await pgClient.query('INSERT INTO audit(event, message_id, client_hash, payload, created_at) VALUES($1,$2,$3,$4,$5)', [event, message_id, client_hash, payload, e.created_at]);
    }catch(err){
      console.error('Failed to append audit to Postgres', err);
      // Fallback to writing to JSONL so we don't lose entries
      try{ fs.appendFileSync(AUDIT_FILE, JSON.stringify(e) + '\n'); }catch(e){ console.error('Also failed to append to file', e); }
    }
    return;
  }
  // JSONL fallback (synchronous to ensure durability for prototype)
  try{
    const dir = path.dirname(AUDIT_FILE);
    if(!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(AUDIT_FILE, JSON.stringify(e) + '\n');
  }catch(err){
    console.error('Failed to append audit entry', err);
  }
}

async function queryAudit({ from, to } = {}){
  if(usePg){
    try{
      let q = 'SELECT event, message_id, client_hash, payload, created_at FROM audit WHERE 1=1';
      const params = [];
      let idx = 1;
      if(from){ q += ` AND created_at >= $${idx++}`; params.push(new Date(from).toISOString()); }
      if(to){ q += ` AND created_at <= $${idx++}`; params.push(new Date(to).toISOString()); }
      q += ' ORDER BY created_at ASC';
      const res = await pgClient.query(q, params);
      return res.rows.map(r => ({ event: r.event, message_id: r.message_id, client_hash: r.client_hash, created_at: r.created_at, ...r.payload }));
    }catch(err){
      console.error('Failed to query Postgres audit', err);
      return [];
    }
  }

  try{
    if(!fs.existsSync(AUDIT_FILE)) return [];
    const data = fs.readFileSync(AUDIT_FILE, 'utf8');
    const rows = data.split('\n').filter(Boolean).map(r => JSON.parse(r));
    return rows.filter(p=>{
      if(from && new Date(p.created_at) < new Date(from)) return false;
      if(to && new Date(p.created_at) > new Date(to)) return false;
      return true;
    });
  }catch(err){
    console.error('audit export failed', err);
    return [];
  }
}

module.exports = { initPg, appendAudit, queryAudit, usePg };
