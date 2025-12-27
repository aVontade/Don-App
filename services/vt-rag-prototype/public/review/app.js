async function fetchQueue(){
  const res = await fetch('/review/queue'.replace('/review',''), { method: 'GET' });
  // Note: server serves queue at /review/queue; since static files are served under /review, requests to /review/queue will be proxied to /review/queue by browser; using absolute path so it works from file server
  const q = await fetch('/review/queue').then(r=>r.json());
  return q.queue || [];
}

function renderQueue(items){
  const ul = document.getElementById('queueList');
  ul.innerHTML = '';
  if(items.length === 0){
    const li = document.createElement('li'); li.textContent = 'No items in review queue'; ul.appendChild(li); return;
  }
  for(const it of items){
    const li = document.createElement('li');
    li.textContent = `${it.message_id} — ${it.status} — flags:${(it.flags||[]).map(f=>f.type).join(',')}`;
    li.onclick = () => showMessage(it.message_id);
    ul.appendChild(li);
  }
}

async function showMessage(id){
  const res = await fetch(`/messages/${id}`);
  const body = await res.json();
  document.getElementById('empty').classList.add('hidden');
  const m = document.getElementById('message'); m.classList.remove('hidden');
  document.getElementById('msgId').textContent = body.message_id;
  document.getElementById('msgText').textContent = body.draft.text;
  document.getElementById('msgStatus').textContent = body.status;
  document.getElementById('msgFlags').textContent = (body.flags||[]).map(f=>f.type).join(', ');
  setupActions(body);
}

function setupActions(body){
  const approve = document.getElementById('approve');
  const reject = document.getElementById('reject');
  const deliver = document.getElementById('deliver');
  const result = document.getElementById('actionResult');
  approve.onclick = async () => {
    result.textContent = 'Approving...';
    const r = await fetch(`/messages/${body.message_id}/approve`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ approved_by: 'compliance_ui' }) });
    const j = await r.json(); result.textContent = 'Approved';
    refresh();
  }
  reject.onclick = async () => {
    const reason = prompt('Rejection reason (optional)');
    result.textContent = 'Rejecting...';
    const r = await fetch(`/messages/${body.message_id}/reject`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ reason }) });
    const j = await r.json(); result.textContent = 'Rejected';
    refresh();
  }
  deliver.onclick = async () => {
    result.textContent = 'Delivering...';
    const r = await fetch(`/messages/${body.message_id}/deliver`, { method: 'POST' });
    const j = await r.json(); result.textContent = 'Delivered';
    refresh();
  }
}

async function refresh(){
  const items = await fetchQueue();
  renderQueue(items);
}

window.onload = () => {
  document.getElementById('refresh').onclick = refresh;
  refresh();
}
