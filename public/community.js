// Leaderboards, votes and forms. Only what a player chooses to send goes to the server.
const $ = id => document.getElementById(id);
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const mine = { ...read('qpc-community') };
let area = ''; // '' shows the whole world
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
const load = () => fetch(`/api/community/?me=${mine.me}&day=${today}${game ? '&game=' + game : ''}`).then(r => r.ok ? r.json() : null).catch(() => null);

function row(list, place, name, note, value, me) {
  const li = el('li', me ? 'rank me' : 'rank'), mid = el('span', '', name);
  mid.append(el('small', '', note));
  li.append(el('span', '', ['🥇', '🥈', '🥉'][place] || place + 1), mid, el('b', '', value));
  list.append(li);
}
const note = (list, message) => list.replaceChildren(el('li', 'rank', message));

// The daily board on show. A game appears here once games.js gives it levels.
let data, game, shown;
const boardGames = () => Object.keys(GAMES).filter(g => Object.keys(GAMES[g].levels).length);
function pick(id) {
  game = id;
  const levels = Object.keys(GAMES[game].levels);
  shown = levels[Math.floor(levels.length / 2)]; // the middle level
  const button = (key, value, label) => { const b = el('button', 'vote', label); b.dataset[key] = value; b.setAttribute('aria-pressed', value === game); return b; };
  $('which').hidden = boardGames().length < 2;
  $('which').replaceChildren(...boardGames().flatMap(g => [button('game', g, GAMES[g].name), ' ']));
  $('levels').replaceChildren(...levels.flatMap(l => [button('level', l, GAMES[game].levels[l]), ' ']));
  $('boardName').textContent = GAMES[game].name;
  $('boardPlay').href = GAMES[game].path;
}
function scores() {
  const board = data?.scores?.[shown];
  document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === shown));
  if (!board) return note($('scores'), 'The board could not be loaded. Try again soon.');
  $('scores').replaceChildren();
  document.querySelectorAll('#areas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.area === area));
  const list = area ? board.regions?.[area] || [] : board.top;
  list.forEach((r, i) => row($('scores'), i, r.me ? r.nick + ' (you)' : r.nick, [CONTINENTS[r.continent], GAMES[game].note].filter(Boolean).join(' · '), GAMES[game].points ? r.score.toLocaleString() : r.score.toFixed(1) + '%', r.me));
  if (!list.length) note($('scores'), `Nobody ${area ? 'from ' + CONTINENTS[area] + ' ' : ''}yet today. Be the first.`);
}
// Which continent is playing most this week.
function race() {
  const most = Math.max(1, ...(data?.race || []).map(r => r.n));
  $('race').replaceChildren(...(data?.race || []).map(r => {
    const li = el('li', 'bar'), fill = el('i');
    fill.style.width = Math.round(100 * r.n / most) + '%';
    const track = el('span'); track.append(fill);
    li.append(el('span', '', CONTINENTS[r.continent]), track, el('b', '', r.n));
    return li;
  }));
  if (!data?.race?.length) note($('race'), 'No games yet this week.');
}
async function boards() {
  const selected = game;
  const response = await load();
  if (selected !== game) return;
  data = response;
  scores();
  race();
  $('builders').replaceChildren();
  const games = Object.values(GAMES), only = games.length === 1 ? games[0].name : 'All games';
  row($('builders'), 0, 'Quick Play Club team', only, games.length === 1 ? '1 game' : games.length + ' games');
  if (!data) return note($('players'), 'The board could not be loaded. Try again soon.');
  const box = $('nick').elements.nick;
  box.value = mine.nick || ''; box.placeholder = data.you;
  data.builders.forEach((b, i) => row($('builders'), i + 1, b.name, b.credit || 'Joined the builders', ''));
  $('players').replaceChildren();
  data.players.forEach((p, i) => row($('players'), i, p.me ? p.nick + ' (you)' : p.nick, only, p.played + ' played', p.me));
  if (!data.players.length) note($('players'), 'Nobody yet. Be the first.');
}
if ($('players')) {
  save();
  const requested = new URLSearchParams(location.search).get('game');
  pick(boardGames().includes(requested) ? requested : boardGames()[0]);
  boards();
  const tab = (code, label) => { const b = el('button', 'vote', label); b.dataset.area = code; b.setAttribute('aria-pressed', code === area); return b; };
  $('areas').replaceChildren(...[['', '🌍 World'], ...Object.entries(CONTINENTS)].flatMap(([c, n]) => [tab(c, n), ' ']));
  $('areas').onclick = e => { if ('area' in e.target.dataset) { area = e.target.dataset.area; scores(); } };
  const home = $('nick').elements.continent;
  home.replaceChildren(...Object.entries(CONTINENTS).map(([c, n]) => new Option(n, c)));
  home.value = Club.continent();
  home.onchange = async () => { mine.continent = home.value; await Club.setContinent(home.value); boards(); };
  $('levels').onclick = e => { if (e.target.dataset.level) { shown = e.target.dataset.level; scores(); } };
  $('which').onclick = e => { if (e.target.dataset.game) { pick(e.target.dataset.game); data = null; boards(); } };
  $('nick').onsubmit = async e => {
    e.preventDefault();
    const nick = e.target.elements.nick.value.trim().slice(0, 12);
    const error = await send({ action: 'player', me: mine.me, nick });
    $('nickError').textContent = error || '✅ Saved.';
    if (error) return;
    mine.nick = nick; save();
    // The game reads the same name.
    const game = read('photocopier'); game.name = nick;
    try { localStorage.setItem('photocopier', JSON.stringify(game)); } catch {}
    boards();
  };
}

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
