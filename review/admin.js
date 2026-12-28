const $ = id => document.getElementById(id);
const el = (tag, cls, content) => { const e = document.createElement(tag); if (cls) e.className = cls; if (content !== undefined) e.textContent = content; return e; };

async function call(data = {}) {
  const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const out = await r.json();
  $('error').textContent = out.error || '';
  if (!r.ok) return;
  $('visits').textContent = 'Real traffic: ' + (out.visits.map(v => `${v.game}: ${v.people} unique visitors, ${v.opens} visits`).join(', ') || 'none yet');
  $('visits').textContent += ' · Games played: ' + (out.plays.map(p => `${p.game}: ${p.plays} by ${p.players} people`).join(', ') || 'none yet');
  list('requests', out.requests, x => [`${x.title} (${x.status})`, `${x.how} · From: ${x.who || 'no name'} · ${x.contact}`], x => [
    ['Approve', { action: 'request', id: x.id, status: 'approved' }], ['Reject', { action: 'request', id: x.id, status: 'rejected' }], ['Delete', { action: 'delete', table: 'requests', id: x.id }]]);
  list('builders', out.builders, x => [`${x.name} · ${x.handle} (${x.status})`, `Wants to ${x.kind}: ${x.about} ${x.link}${x.credit ? ' · Credit: ' + x.credit : ''}`], x => [
    ['Approve', () => { const credit = prompt('What should the board say they helped with?', x.credit || ''); return credit === null ? null : { action: 'builder', id: x.id, status: 'approved', credit }; }],
    ['Reject', { action: 'builder', id: x.id, status: 'rejected', credit: '' }], ['Delete', { action: 'delete', table: 'builders', id: x.id }]]);
  list('players', out.players, x => [x.nick, x.played + ' played'], x => [['Hide', { action: 'hide', player: x.id }]]);
}

function list(id, rows, words, buttons) {
  $(id).replaceChildren(...rows.map(x => {
    const li = el('li', 'rank'), mid = el('span'), [title, detail] = words(x);
    mid.append(el('b', '', title), el('small', '', detail));
    li.append(el('span'), mid);
    for (const [label, data] of buttons(x)) {
      const b = el('button', 'vote', label);
      b.onclick = () => { if (label === 'Delete' && !confirm('Delete this for good?')) return; const d = typeof data === 'function' ? data() : data; if (d) call(d); };
      li.append(b);
    }
    return li;
  }));
  if (!rows.length) $(id).replaceChildren(el('li', 'rank', 'Nothing yet.'));
}

call();
