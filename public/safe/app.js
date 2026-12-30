// Three safes a day. The server keeps the code and the clock; practice safes are made here and count for nothing.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const box = $('game');
let safes, at, practice, slots, spot, out, erasing, opened, busy, solved = 0, made = 0;

function el(tag, cls, ...inside) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside.filter(x => x != null)); return e; }
function button(label, run, cls = 'btn') { const b = el('button', cls, label); b.onclick = run; return b; }
const clock = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const closed = s => s?.points !== undefined;
const won = s => closed(s) && s.tries[s.tries.length - 1].join() === s.code.join();
const mark = s => !closed(s) ? '' : !won(s) ? 'miss' : s.tries.length > 1 ? 'second' : 'first';
const words = ({ place, near }) => !place && !near ? 'Nothing right' : [place && `${place} right spot`, near && `${near} wrong spot`].filter(Boolean).join(', ');
// The first clue a wrong code breaks.
function why(s, digits) {
  const n = s.clues.findIndex(c => !Codes.fits(digits, c)), c = s.clues[n];
  return `With that code, clue ${n + 1} would say “${words(Codes.check(digits, c.digits)).toLowerCase()}”.`;
}

async function ask(action, data) {
  const reply = await Club.safe(day, action, data);
  if (reply?.safes) { safes = reply.safes; return true; }
  return false;
}
function trouble(retry) {
  busy = false;
  box.replaceChildren(el('div', 'panel', el('p', '', 'The safe could not be loaded. Check your connection.'), button('Retry', retry)));
}
function header(right) {
  const pips = el('span', 'pips', ...safes.map((s, i) => el('i', mark(s) || (i === at ? 'now' : ''))));
  return el('div', 'topline', el('b', '', practice ? `Practice · ${safes[at].size} digits` : `Safe ${at + 1} of 3`), practice ? el('span', '', `${solved} opened`) : pips, el('span', 'clock', right));
}
function clueList(s) {
  return el('ol', 'clues', ...s.clues.map(c => {
    const lamps = el('span', 'lamps', ...Array(c.place).fill().map(() => el('i', 'place')), ...Array(c.near).fill().map(() => el('i', 'near')));
    lamps.setAttribute('aria-hidden', 'true');
    return el('li', '', el('span', 'digits', ...c.digits.map(d => el('b', out.has(d) ? 'off' : '', String(d)))), el('span', 'says', lamps, words(c)));
  }));
}
function door(s, open) {
  const face = el('div', 'face', el('div', 'wheels', ...slots.map((d, i) => {
    const w = el(open === undefined ? 'button' : 'b', 'wheel' + (open === undefined && i === spot ? ' on' : ''), d == null ? '' : String(d));
    if (open === undefined) { w.onclick = () => { spot = i; redraw(w); }; w.setAttribute('aria-label', `Digit ${i + 1}: ${d == null ? 'empty' : d}`); w.setAttribute('aria-pressed', i === spot); }
    return w;
  })), el('span', 'handle'));
  return el('div', 'safe' + (open ? ' open' : open === false ? ' shut' : ''), el('div', 'gold', '🏆'), face);
}
function press(d) {
  if (erasing) { if (!out.delete(d)) { out.add(d); slots = slots.map(x => x === d ? null : x); } return; }
  const here = slots.indexOf(d);
  if (here === spot) { slots[spot] = null; return; }
  if (here >= 0) slots[here] = null; // a code never repeats a digit
  slots[spot] = d; out.delete(d);
  const next = [...slots.keys()].map(i => (spot + 1 + i) % slots.length).find(i => slots[i] == null);
  if (next !== undefined) spot = next;
}
function back() { if (slots[spot] == null) spot = Math.max(0, spot - 1); slots[spot] = null; }
function keypad() {
  const key = d => {
    const b = button(String(d), () => { press(d); redraw(b); }, 'key' + (out.has(d) ? ' off' : '') + (slots.includes(d) ? ' in' : ''));
    b.setAttribute('aria-label', d + (out.has(d) ? ', ruled out' : '') + (slots.includes(d) ? ', in the code' : ''));
    return b;
  };
  const del = button('⌫', () => { back(); redraw(del); }, 'key tool'), rule = button('✕', () => { erasing = !erasing; redraw(rule); }, 'key tool' + (erasing ? ' on' : ''));
  del.setAttribute('aria-label', 'Delete');
  rule.setAttribute('aria-label', 'Rule out digits'); rule.setAttribute('aria-pressed', erasing);
  return el('div', 'keys', ...[1, 2, 3, 4, 5].map(key), del, ...[6, 7, 8, 9, 0].map(key), rule);
}
// Draw again and put keyboard focus back where it was.
function redraw(from) {
  const all = () => [...box.querySelectorAll('button')], n = all().indexOf(from);
  show();
  if (n >= 0) all()[n]?.focus({ preventScroll: true });
}
const ready = () => slots.every(d => d != null) && !safes[at].tries.some(t => t.join() === slots.join());

function show() {
  const s = safes[at];
  if (closed(s)) return verdict();
  const miss = s.tries[0], go = button(!slots.includes(null) && !ready() ? 'Already tried' : 'Try this code', guess);
  go.disabled = busy || !ready();
  const note = miss ? el('div', 'say bad', el('b', '', `Not ${miss.join('')}`), `${why(s, miss)} One more try${practice ? '.' : ', for half.'}`) : null;
  note?.setAttribute('role', 'status');
  box.replaceChildren(header(practice ? '' : clock(performance.now() - opened)),
    miss && !erasing ? '' : el('p', 'rule', `${s.size} different digits. `, el('b', '', erasing ? 'Tap digits to rule them out.' : 'One code fits every clue.')),
    clueList(s), ...note ? [note] : [], door(s), keypad(), el('div', 'foot', go));
}
setInterval(() => { const s = !practice && safes?.[at]; if (s && !closed(s) && opened) { const t = box.querySelector('.clock'); if (t) t.textContent = clock(performance.now() - opened); } }, 500);

async function guess() {
  if (busy || !ready()) return;
  const s = safes[at], pick = [...slots];
  if (practice) {
    s.tries.push(pick);
    const right = pick.join() === s.secret.join();
    if (right || s.tries.length > 1) { s.points = 0; s.code = s.secret; if (right) solved++; }
  } else {
    busy = true; show();
    const ok = await ask('try', { index: at, pick });
    busy = false;
    if (!ok) { show(); box.querySelector('.foot').prepend(el('p', 'soft', 'That did not reach us. Try again.')); return; }
  }
  if (!closed(safes[at])) { slots.fill(null); spot = 0; erasing = false; }
  show();
  if (!practice && safes.every(closed)) Club.score('safe', day, 'daily', {}); // now, in case they leave before See my score
  box.querySelector('.say')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function verdict() {
  const s = safes[at], yes = won(s), first = s.tries.length === 1;
  slots = [...s.code];
  const next = practice ? button('Another safe', rehearse) : button(at < 2 ? 'Next safe' : 'See my score', () => at < 2 ? open(at + 1) : result());
  const say = el('div', 'say ' + (yes ? 'good' : 'bad'), el('b', '', yes ? (first ? 'Cracked it first time' : 'Cracked it') : `The code was ${s.code.join('')}`),
    yes ? 'Every clue fits.' : why(s, s.tries[s.tries.length - 1]));
  say.setAttribute('role', 'status');
  out = new Set([...Array(10).keys()].filter(d => !s.code.includes(d)));
  box.replaceChildren(header(practice ? '' : `+${s.points}`), door(s, yes), say, clueList(s), el('div', 'foot', next, practice ? button('Back', start, 'btn ghost') : null));
  scrollTo({ top: 0 });
}

// Reading the rules stops the clock. Only the time is taken from the reply, so it cannot undo a try.
Help.timed(() => !practice && !busy && safes?.[at] && !closed(safes[at]) ? at : null,
  (action, index) => Club.safe(day, action, { index }).then(r => r?.safes?.[index]),
  (index, spent) => { if (index === at && !practice) opened = performance.now() - spent; });

const fresh = () => { out = new Set(); slots = Array(safes[at].size).fill(null); spot = 0; erasing = false; };
async function open(i) {
  if (busy) return;
  busy = true; practice = false;
  if (!await ask('open', { index: i })) return trouble(() => open(i));
  busy = false; at = i;
  if (i === 0) Club.played('safe', day);
  resume();
}
function resume() {
  fresh();
  opened = performance.now() - (safes[at].spent || 0); // the server's clock, so a reload does not restart it
  show(); scrollTo({ top: 0 });
}
function rehearse() {
  const { code, ...s } = Codes.make(`practice ${Math.random()}`, made++ % 3);
  practice = true; at = 0; safes = [{ ...s, secret: code, tries: [] }]; fresh();
  show(); scrollTo({ top: 0 });
}

function intro() {
  const line = (sign, text) => el('li', '', sign, text), lamp = cls => el('i', 'lamp ' + cls);
  slots = [4, 0, 7]; practice = false;
  box.replaceChildren(door(null, false), el('h2', 'lead-in', 'One code fits every clue.'), el('p', 'soft', 'Each clue is an earlier try, with lights that say how close it was.'),
    el('ul', 'how', line(lamp('place'), 'A right digit in the right spot'), line(lamp('near'), 'A right digit in the wrong spot'), line(el('i', '', '✕'), 'Turn this on, then tap digits to rule them out'), line(el('i', '', '🔐'), 'You get two tries at each safe. A quick first one earns a bonus')),
    el('div', 'foot', button('Open safe 1', () => open(0)), button('Practice safes', rehearse, 'btn ghost')));
}
async function result() {
  const total = safes.reduce((n, s) => n + s.points, 0), marks = safes.map(mark), got = marks.filter(m => m !== 'miss').length;
  const says = { first: 'First try', second: 'Second try', miss: 'Locked out' }, square = { first: '🟩', second: '🟨', miss: '🟥' };
  const title = marks.every(m => m === 'first') ? 'Master safecracker' : ['Locked out today', 'One safe open', 'Two safes open', 'All three open'][got];
  const rank = el('p', 'rank-line', '\u00a0');
  box.replaceChildren(el('h2', 'lead-in', title), el('div', 'big', String(total)), el('p', 'soft', 'of 900 points'),
    el('ul', 'rows', ...safes.map((s, i) => el('li', '', `${square[marks[i]]} Safe ${i + 1} · ${s.size} digits`, el('b', '', `${says[marks[i]]} · ${s.points}`)))), rank,
    el('div', 'foot', button('Challenge a friend', async e => {
      const text = `Crack the Safe 🔐 ${day}\n${marks.map(m => square[m]).join('')} ${total} points\nCan you open all three? ${location.origin}/safe/`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
    }), button('Practice safes', rehearse, 'btn ghost')), el('p', 'soft', 'Three new safes tomorrow.'));
  scrollTo({ top: 0 });
  const board = await Club.score('safe', day, 'daily', {});
  rank.textContent = board?.rank ? `#${board.rank} of ${board.of} today` : 'Your score could not reach the board.';
  if (board?.rank) Names.ask(rank);
}
async function start() {
  if (!await ask('load')) return trouble(start);
  practice = false;
  if (safes.every(closed)) return result();
  at = safes.findIndex(s => !closed(s));
  if (safes[at]) return resume(); // it was left open
  if (at === 0) return intro();
  at--; fresh(); show(); // between two safes: the last verdict, with Next safe
}
// A real keyboard works too: digits, Backspace, arrows and Enter.
addEventListener('keydown', e => {
  if (busy || e.metaKey || e.ctrlKey || e.altKey || !box.querySelector('.keys')) return;
  if (/^\d$/.test(e.key)) press(+e.key);
  else if (e.key === 'Backspace') back();
  else if (e.key === 'ArrowLeft') spot = Math.max(0, spot - 1);
  else if (e.key === 'ArrowRight') spot = Math.min(slots.length - 1, spot + 1);
  else if (e.key === 'Enter' && ready() && !e.target.closest('button, a')) return guess();
  else return;
  e.preventDefault(); redraw(document.activeElement);
});
start();
