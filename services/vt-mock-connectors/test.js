const fetch = require('node-fetch');

async function run() {
  const res = await fetch('http://localhost:4020/mock/portfolio/client_001');
  const data = await res.json();
  console.log('portfolio', data.client_id, 'holdings', data.holdings.length);

  const m = await fetch('http://localhost:4020/mock/market?ticker_list=SPY,AAPL');
  console.log('market', await m.json());

  const ingest = await fetch('http://localhost:4020/mock/kb/ingest', { method: 'POST', body: JSON.stringify({ title: 'Test', content: 'During downturns...', author: 'Research' }), headers: { 'Content-Type': 'application/json' } });
  console.log('ingest', await ingest.json());
}

run().catch(e => { console.error(e); process.exit(1) });
