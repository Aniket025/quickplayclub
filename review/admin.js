const $ = id => document.getElementById(id);
const el = (tag, cls, content) => { const e = document.createElement(tag); if (cls) e.className = cls; if (content !== undefined) e.textContent = content; return e; };

async function call(data = {}) {
  const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const out = await r.json();
  $('error').textContent = out.error || '';
  if (!r.ok) return;
  const { totals, games, browsers } = out;
  $('totals').textContent = `${totals.browsers} browsers opened a game · ${totals.played} played · ${totals.returned} came back on another day · ${totals.fresh} new today`;
  table(games, browsers);
  list('requests', out.requests, x => [`${x.title} (${x.status})`, `${x.how} · From: ${x.who || 'no name'} · ${x.contact}`], x => [
    ['Approve', { action: 'request', id: x.id, status: 'approved' }], ['Reject', { action: 'request', id: x.id, status: 'rejected' }], ['Delete', { action: 'delete', table: 'requests', id: x.id }]]);
  list('builders', out.builders, x => [`${x.name} · ${x.handle} (${x.status})`, `Wants to ${x.kind}: ${x.about} ${x.link}${x.credit ? ' · Credit: ' + x.credit : ''}`], x => [
    ['Approve', () => { const credit = prompt('What should the board say they helped with?', x.credit || ''); return credit === null ? null : { action: 'builder', id: x.id, status: 'approved', credit }; }],
    ['Reject', { action: 'builder', id: x.id, status: 'rejected', credit: '' }], ['Delete', { action: 'delete', table: 'builders', id: x.id }]]);
}

// Dates arrive as 2026-12-28.
const nice = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function table(games, rows) {
  const line = (tag, cells) => { const tr = el('tr'); tr.append(...cells.map(c => el(tag, '', c))); return tr; };
  const head = line('th', ['Player', 'Device code', 'First seen', 'Last seen', 'Days', ...games.map(g => g.name), '']);
  $('browsers').replaceChildren(head, ...rows.map(b => {
    const tr = line('td', [b.nick || 'Has not played', b.code, nice(b.first), nice(b.last), b.days, ...games.map(g => b.played[g.id] || 0)]);
    const last = el('td'), hide = el('button', 'vote', 'Hide');
    hide.onclick = () => { if (confirm('Hide this browser from the boards and these figures?')) call({ action: 'hide', player: b.id }); };
    if (b.nick) last.append(hide);
    tr.append(last);
    return tr;
  }));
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
