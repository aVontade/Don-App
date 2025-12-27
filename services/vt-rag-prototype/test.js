const fetch = require('node-fetch');

async function run(){
  console.log('Seeding from mock KB...');
  let seed = await fetch('http://localhost:5030/seed-from-mock', { method: 'POST' });
  console.log('seed status', seed.status);
  let seedBody = await seed.json();
  console.log(seedBody);
  // If nothing seeded, push a sample KB doc and seed again
  if(!seedBody || seedBody.count === 0){
    console.log('No KB docs found in mock; ingesting sample doc and retrying...');
    await fetch('http://localhost:4020/mock/kb/ingest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'How to think about volatility', author: 'Research Team', version: 'v1', publish_date: '2024-11-01', doc_type: 'educational_article', content: 'During market downturns, short-term volatility is often driven by liquidity and sentiment rather than changes in long-term fundamentals. Investors should focus on long-term goals.' }) });
    seed = await fetch('http://localhost:5030/seed-from-mock', { method: 'POST' });
    seedBody = await seed.json();
    console.log('seed after ingest', seedBody);
  }

  console.log('Retrieving for "volatility downturn"');
  const ret = await fetch('http://localhost:5030/retrieve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: 'volatility downturn', top_k: 3 }) });
  const body = await ret.json();
  console.log('retrievals', body.retrievals);

  console.log('Generating draft message (draft-for-review)');
  const gen = await fetch('http://localhost:5030/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_hash: 'sha256:abc123', retrievals: body.retrievals, context: { portfolio_snapshot: { goal: { type: 'retirement', target_date: '2045-08-01' } } }, template_type: 'reassurance', mode: 'draft-for-review' }) });
  const genBody = await gen.json();
  console.log('generate result', genBody);

  console.log('Running safety check on the generated draft');
  const check = await fetch('http://localhost:5030/safety/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: genBody.draft.text }) });
  console.log('safety', await check.json());

  console.log('Attempting auto-send (auto-safety rewrite)');
  const auto = await fetch('http://localhost:5030/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_hash: 'sha256:abc123', retrievals: body.retrievals, context: { portfolio_snapshot: { goal: { type: 'retirement', target_date: '2045-08-01' } } }, template_type: 'reassurance', mode: 'auto-send' }) });
  const autoBody = await auto.json();
  console.log('auto-send result', autoBody);

  // Persist the flagged draft (if any) and the auto-rewritten draft into the message store
  console.log('Persisting flagged draft (if present)...');
  if(genBody && genBody.draft){
    const persist = await fetch('http://localhost:5030/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message_id: genBody.message_id, client_hash: 'sha256:abc123', draft: genBody.draft }) });
    console.log('persisted flagged draft', await persist.json());
  }

  console.log('Persisting auto-send draft...');
  if(autoBody && autoBody.draft){
    const persist2 = await fetch('http://localhost:5030/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message_id: autoBody.message_id, client_hash: 'sha256:abc123', draft: autoBody.draft }) });
    const persisted = await persist2.json();
    console.log('persisted auto draft', persisted);

    console.log('If auto-draft is ready, deliver it (simulate)');
    if(persisted.message && persisted.message.status === 'ready'){
      const deliver = await fetch(`http://localhost:5030/messages/${persisted.message.message_id}/deliver`, { method: 'POST' });
      console.log('deliver result', await deliver.json());
    }
  }

  // Check review queue and approve the flagged message if present
  console.log('Checking review queue...');
  const q = await fetch('http://localhost:5030/review/queue');
  const queueBody = await q.json();
  console.log('queue', queueBody);
  if(queueBody.queue && queueBody.queue.length > 0){
    const toApprove = queueBody.queue[0];
    console.log('Approving message', toApprove.message_id);
    const app = await fetch(`http://localhost:5030/messages/${toApprove.message_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approved_by: 'compliance_bot' }) });
    console.log('approve result', await app.json());
  }

  // --- Validation checks: audit entries and delivery status ---
  console.log('Validating audit entries...');
  const auditRes = await fetch('http://localhost:5030/audit/export');
  const auditBody = await auditRes.json();
  const entries = auditBody.entries || [];
  function foundEvent(eName, mId){ return entries.some(e => e.event === eName && e.message_id === mId); }

  if(!foundEvent('persist_message', autoBody.message_id)) throw new Error('Missing persist_message audit for auto draft');
  if(!(foundEvent('deliver_simulated', autoBody.message_id) || foundEvent('deliver', autoBody.message_id))) throw new Error('Missing delivery audit for auto draft');
  console.log('Audit entries for auto draft present');

  // Verify persisted auto message is delivered
  const msgRes = await fetch(`http://localhost:5030/messages/${autoBody.message_id}`);
  const msg = await msgRes.json();
  console.log('auto message persisted status', msg.status, 'delivered:', msg.delivered);
  if(!msg.delivered) throw new Error('Auto message was not delivered as expected');

  // Verify approve audit exists for flagged message (if approved)
  if(queueBody.queue && queueBody.queue.length > 0){
    const approvedEvent = entries.some(e => e.event === 'approve' && e.message_id === queueBody.queue[0].message_id);
    if(!approvedEvent) throw new Error('Missing approve audit for flagged message');
    console.log('Approve audit entry exists');
  }

  console.log('All validations passed');
}

run().catch(e=>{ console.error(e); process.exit(1) });
