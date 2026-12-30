// Three cases a day. The server keeps the thief and the clock; practice cases are made here and count for nothing.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const box = $('game');
let cases, at, practice, out, picked, opened, busy, solved = 0, made = 0;

function el(tag, cls, ...inside) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside.filter(x => x != null)); return e; }
function button(label, run, cls = 'btn') { const b = el('button', cls, label); b.onclick = run; return b; }
function face(p, sad) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = suspect(p, sad); return s; }
const list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const clock = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const closed = c => c?.points !== undefined;
const mark = c => !closed(c) ? '' : !c.picks.includes(c.thief) ? 'miss' : c.picks.length > 1 ? 'second' : 'first';
const wears = p => { const w = Object.keys(Cases.TRAITS).filter(t => p[t]).map(t => Cases.TRAITS[t]); return w.length ? 'Wears ' + list(w) : 'Wears none of the clues'; };
// Why a suspect does or does not fit.
function why(c, who) {
  const liars = Cases.lies(c, who).map(i => c.people[i].name), name = c.people[who].name;
  if (!liars.length) return `If it was ${name}, nobody would be lying. Someone is.`;
  if (liars.length === 1) return `If it was ${name}, ${liars[0]} is the only one lying.`;
  return `If it was ${name}, ${list(liars)} would ${liars.length > 2 ? 'all' : 'both'} be lying. Only one is.`;
}

async function ask(action, data) {
  const reply = await Club.liar(day, action, data);
  if (reply?.cases) { cases = reply.cases; return true; }
  return false;
}
function trouble(retry) {
  busy = false;
  box.replaceChildren(el('div', 'panel', el('p', '', 'The case could not be loaded. Check your connection.'), button('Retry', retry)));
}
function header(right) {
  const pips = el('span', 'pips', ...cases.map((c, i) => el('i', mark(c) || (i === at ? 'now' : ''))));
  return el('div', 'topline', el('b', '', practice ? `Practice · ${cases[at].people.length} suspects` : `Case ${at + 1} of 3`), practice ? el('span', '', `${solved} solved`) : pips, el('span', 'clock', right));
}
function lineup(c) {
  const done = closed(c);
  return el('ul', 'lineup' + (done ? ' shut' : ''), ...c.people.map((p, i) => {
    const thief = done && i === c.thief, liar = done && i === c.liar, wrong = c.picks.includes(i) && !thief;
    const name = el('b', '', p.name, thief ? el('i', 'tag-thief', 'Thief') : null, liar ? el('i', 'tag-liar', 'Liar') : null);
    const words = el('span', '', name, Cases.words(c, i));
    const card = el(done ? 'div' : 'button', 'who', face(p, thief), words);
    const row = el('li', [thief && 'thief', liar && 'lie', wrong && 'wrong', out.has(i) && !done && 'out', picked === i && !done && 'on'].filter(Boolean).join(' '), card);
    if (done) return row;
    card.setAttribute('aria-label', `${p.name}. ${wears(p)}. Says: ${Cases.words(c, i)}`);
    card.setAttribute('aria-pressed', picked === i);
    card.disabled = wrong;
    card.onclick = () => { picked = picked === i ? null : i; out.delete(i); redraw(card); };
    if (wrong) return row;
    const x = button(out.has(i) ? '↺' : '✕', () => { if (!out.delete(i)) { out.add(i); if (picked === i) picked = null; } redraw(x); }, 'x');
    x.setAttribute('aria-label', (out.has(i) ? 'Bring back ' : 'Rule out ') + p.name);
    row.append(x);
    return row;
  }));
}
// Draw again and put keyboard focus back where it was.
function redraw(from) {
  const all = () => [...box.querySelectorAll('button')], n = all().indexOf(from);
  show();
  all()[n]?.focus({ preventScroll: true });
}

function show() {
  const c = cases[at];
  if (closed(c)) return verdict();
  const miss = c.picks.length ? c.picks[0] : null;
  const accuse = button(picked == null ? 'Pick a suspect' : `Accuse ${c.people[picked].name}`, guess);
  accuse.disabled = picked == null || busy;
  box.replaceChildren(header(practice ? '' : clock(performance.now() - opened)),
    el('h2', '', 'Who took the trophy?'), el('p', 'rule', 'One thief. ', el('b', '', 'Exactly one of them is lying.')),
    !at && miss == null ? el('p', 'remind' + (picked == null && !out.size ? '' : ' gone'), 'Tap the one you think took it.') : '',
    lineup(c),
    miss == null ? '' : el('div', 'say bad', el('b', '', `Not ${c.people[miss].name}`), `${why(c, miss)} One more try${practice ? '.' : ', for half.'}`),
    el('div', 'foot', accuse));
}
setInterval(() => { const c = !practice && cases?.[at]; if (c && !closed(c) && opened) { const t = box.querySelector('.clock'); if (t) t.textContent = clock(performance.now() - opened); } }, 500);

async function guess() {
  if (busy || picked == null) return;
  const c = cases[at], who = picked;
  if (practice) {
    c.picks.push(who);
    if (who === c.thief || c.picks.length > 1) { c.points = 0; if (who === c.thief) solved++; }
  } else {
    busy = true; show();
    const ok = await ask('accuse', { index: at, pick: who });
    busy = false;
    if (!ok) { show(); box.querySelector('.foot').prepend(el('p', 'soft', 'That did not reach us. Try again.')); return; }
  }
  picked = null; out.add(who);
  show();
  if (!practice && cases.every(closed)) Club.score('liar', day, 'daily', {}); // now, in case they leave before See my score
  box.querySelector('.say')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function verdict() {
  const c = cases[at], won = c.picks.includes(c.thief);
  const next = practice ? button('Another case', rehearse) : button(at < 2 ? 'Next case' : 'See my score', () => at < 2 ? open(at + 1) : result());
  const say = el('div', 'say ' + (won ? 'good' : 'bad'), el('b', '', won ? 'Case closed' : `It was ${c.people[c.thief].name}`), why(c, c.thief));
  say.setAttribute('role', 'status');
  box.replaceChildren(header(practice ? '' : `+${c.points}`), lineup(c), say, el('div', 'foot', next, practice ? button('Back', start, 'btn ghost') : null));
  scrollTo({ top: 0 });
}

// Reading the rules stops the clock. Only the time is taken from the reply, so it cannot undo a guess.
Help.timed(() => !practice && !busy && cases?.[at] && !closed(cases[at]) ? at : null,
  (action, index) => Club.liar(day, action, { index }).then(r => r?.cases?.[index]),
  (index, spent) => { if (index === at && !practice) opened = performance.now() - spent; });

const fresh = () => { out = new Set(); picked = null; };
async function open(i) {
  if (busy) return;
  busy = true; practice = false;
  if (!await ask('open', { index: i })) return trouble(() => open(i));
  busy = false; at = i; fresh();
  if (i === 0) Club.played('liar', day);
  resume();
}
function resume() {
  const c = cases[at];
  c.picks.forEach(p => out.add(p));
  opened = performance.now() - (c.spent || 0); // the server's clock, so a reload does not restart it
  show(); scrollTo({ top: 0 });
}
function rehearse() {
  practice = true; fresh(); at = 0;
  cases = [{ ...Cases.make(`practice ${Math.random()}`, made++ % 3), picks: [] }];
  show(); scrollTo({ top: 0 });
}

function intro() {
  const line = (sign, words) => el('li', '', el('i', '', sign), words);
  const crew = [['Gita', 1, 0, 1], ['Hugo', 1, 1, 0], ['Eli', 0, 0, 0], ['Asha', 0, 1, 0], ['Ben', 0, 0, 1]].map(([name, hat, glasses, scarf]) => face({ name, hat, glasses, scarf }));
  box.replaceChildren(el('div', 'crew', ...crew), el('h2', 'lead-in', 'Someone took the trophy.'), el('p', 'soft', 'Everyone has something to say. Exactly one of them is lying.'),
    el('ul', 'how', line('👀', 'Read what they say, and look at what they wear'), line('✕', 'Rule people out as you go'), line('👉', 'Accuse the thief. You get two guesses, and a quick first one earns a bonus')),
    el('div', 'foot', button('Open case 1', () => open(0)), button('Practice cases', rehearse, 'btn ghost')));
}
async function result() {
  const total = cases.reduce((n, c) => n + c.points, 0), marks = cases.map(mark), got = marks.filter(m => m !== 'miss').length;
  const words = { first: 'First guess', second: 'Second guess', miss: 'Got away' }, square = { first: '🟩', second: '🟨', miss: '🟥' };
  const title = marks.every(m => m === 'first') ? 'Nothing gets past you' : ['They fooled you today', 'One thief caught', 'Two thieves caught', 'All three caught'][got];
  const rank = el('p', 'rank-line', '\u00a0');
  box.replaceChildren(el('h2', 'lead-in', title), el('div', 'big', String(total)), el('p', 'soft', 'of 900 points'),
    el('ul', 'rows', ...cases.map((c, i) => el('li', '', `${square[marks[i]]} Case ${i + 1} · ${c.people.length} suspects`, el('b', '', `${words[marks[i]]} · ${c.points}`)))), rank,
    el('div', 'foot', button('Challenge a friend', async e => {
      const text = `One Liar 🕵️ ${day}\n${marks.map(m => square[m]).join('')} ${total} points\nCan you catch the thief? ${location.origin}/liar/`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
    }), button('Practice cases', rehearse, 'btn ghost')), el('p', 'soft', 'Three new cases tomorrow.'));
  scrollTo({ top: 0 });
  const board = await Club.score('liar', day, 'daily', {});
  rank.textContent = board?.rank ? `#${board.rank} of ${board.of} today` : 'Your score could not reach the board.';
  if (board?.rank) Names.ask(rank);
}
async function start() {
  if (!await ask('load')) return trouble(start);
  practice = false; fresh();
  if (cases.every(closed)) return result();
  at = cases.findIndex(c => !closed(c));
  if (cases[at]) return resume(); // it was left open
  if (at === 0) return intro();
  at--; show(); // between two cases: the last verdict, with Next case
}
start();
