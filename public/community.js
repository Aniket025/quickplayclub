// Votes, forms and what the leaderboards page shares with them. Only what a player chooses to send goes to the server.
const $ = id => document.getElementById(id);
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const mine = { ...read('qpc-community') };
mine.me ||= crypto.randomUUID();
const save = () => { try { localStorage.setItem('qpc-community', JSON.stringify(mine)); } catch {} };
if ($('preview')) $('preview').hidden = !['localhost', '127.0.0.1'].includes(location.hostname);

const dots = $('dots');
if (dots) for (let i = 0; i < 12; i++) { const d = document.createElement('i'); d.style.animationDelay = (i * 7 % 12) / 6 + 's'; dots.append(d); }

const el = (tag, cls, content) => { const e = document.createElement(tag); if (cls) e.className = cls; if (content !== undefined) e.textContent = content; return e; };
async function send(data) {
  const r = await fetch('/api/community/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    .catch(() => null);
  if (r?.ok) return '';
  return (await r?.json().catch(() => null))?.error || 'Could not reach us. Check your connection and try again.';
}
const today = new Date().toLocaleDateString('en-CA');
const load = (more = '') => fetch(`/api/community/?me=${mine.me}&day=${today}${more}`).then(r => r.ok ? r.json() : null).catch(() => null);

function voteButton(b, info) {
  let n = info?.n || 0, on = Boolean(info?.mine), busy = false;
  const show = () => { b.setAttribute('aria-pressed', on); b.textContent = `▲ ${on ? 'Voted' : 'Vote'} · ${n}`; };
  b.onclick = async () => {
    if (busy) return;
    busy = true;
    const error = await send({ action: 'vote', me: mine.me, idea: b.dataset.idea, on: !on });
    busy = false;
    if (error) return void (b.textContent = error);
    on = !on; n += on ? 1 : -1; show();
  };
  show();
}
if ($('ideas')) {
  save();
  load().then(data => {
    const counts = Object.fromEntries((data?.votes || []).map(v => [v.idea, v]));
    (data?.requests || []).forEach(r => {
      const card = el('article', 'card'), art = el('div', 'art', '💡'), body = el('div', 'txt'), button = el('button', 'vote');
      art.style.cssText = 'background:linear-gradient(135deg,#f59e0b,#ef4444);font-size:58px';
      button.dataset.idea = 'r' + r.id;
      body.append(el('span', 'tag soon', 'Requested'), el('h3', '', r.title), el('p', '', r.how), button);
      card.append(art, body);
      $('ideas').append(card);
    });
    document.querySelectorAll('button[data-idea]').forEach(b => voteButton(b, counts[b.dataset.idea]));
  });
}

// Accepts an email address or a phone number of 8 to 15 digits.
const contact = document.querySelector('input[name=contact]');
if (contact) contact.oninput = () => {
  const v = contact.value.trim(), digits = v.replace(/\D/g, '').length;
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^\+?[\d\s()-]+$/.test(v) && digits >= 8 && digits <= 15);
  contact.setCustomValidity(ok ? '' : 'Enter a phone number or an email address.');
};

const forms = { ask: 'request', join: 'join' };
for (const [name, action] of Object.entries(forms)) {
  const form = $(name);
  if (!form) continue;
  form.onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector('button'), problem = form.querySelector('[role=alert]');
    button.disabled = true;
    const error = await send({ ...data, action, agree: data.agree === 'on' });
    button.disabled = false;
    problem.textContent = error;
    if (!error) form.replaceWith(el('p', 'done', '✅ Got it. We will read it and get back to you.'));
  };
}
