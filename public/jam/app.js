// Three streets a round. Taps are saved as they happen, so a reload carries on where it was.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA'), box = $('game');
const read = () => { try { return JSON.parse(localStorage.getItem('jam')); } catch { return null; } };
const keep = () => { try { localStorage.setItem('jam', JSON.stringify(run)); } catch {} };
const fresh = round => ({ day, round, boards: [], started: 0 });
let run = read()?.day === day ? read() : fresh(0);
const key = () => Rounds.key(day, run.round);
const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (label, go, cls = 'btn') => { const b = el('button', cls, label); b.onclick = go; return b; };
const current = () => run.boards.findIndex(b => !b.done);
const ICON = { 1: '🛺', 2: '🚕', 3: '🚌' };
const TURN = ['↑', '→', '↓', '←'];

function intro() {
  box.replaceChildren(el('div', 'panel',
    el('h2', '', 'Clear the jam'),
    el('p', '', 'Tap a vehicle to drive it off the way its arrow points. It can only go if the road ahead is empty.'),
    el('p', 'soft', 'Three streets. Three bumps and the street is lost. Faster scores more.'),
    button('Start', start)));
}
function start() {
  run.boards = [{ taps: [], from: Date.now() }];
  keep(); Club.played('jam', Club.round(day, run.round)); show();
}
function show() {
  const n = current(), b = run.boards[n], state = Jam.replay(key(), n, b.taps), { size } = Jam.BOARDS[n];
  const lives = el('span', '', '❤️'.repeat(Jam.LIVES - state.mistakes) + '🖤'.repeat(state.mistakes));
  const sound = el('button'); sound.type = 'button'; sound.setAttribute('aria-label', 'Sound'); Juice.toggle(sound);
  const street = el('div', 'street');
  street.style.setProperty('--n', size);
  state.cars.forEach((c, id) => {
    if (state.gone.has(id)) return;
    const body = Jam.cells(c), xs = body.map(p => p[0]), ys = body.map(p => p[1]);
    const car = button(el('i', '', ICON[c.len]), () => tap(id, car, street), `car len${c.len}`);
    car.append(el('b', '', TURN[c.dir]));
    car.style.gridColumn = `${Math.min(...xs) + 1} / ${Math.max(...xs) + 2}`;
    car.style.gridRow = `${Math.min(...ys) + 1} / ${Math.max(...ys) + 2}`;
    car.dataset.id = id;
    car.setAttribute('aria-label', `Vehicle at column ${c.x + 1}, row ${c.y + 1}, points ${['up', 'right', 'down', 'left'][c.dir]}`);
    street.append(car);
  });
  box.replaceChildren(el('div', 'top', el('b', '', `Street ${n + 1} of 3`), lives, el('span', '', `${state.cars.length - state.gone.size} left`), sound), street,
    el('p', 'soft say', 'Tap a vehicle with a clear road.'));
}
let busy = false;
function tap(id, car, street) {
  if (busy) return;
  const n = current(), b = run.boards[n], before = Jam.replay(key(), n, b.taps), { size } = Jam.BOARDS[n];
  const hit = Jam.blocker(before.cars, size, before.gone, id);
  b.taps.push(id);
  const state = Jam.replay(key(), n, b.taps);
  if (state.over) { b.done = true; b.ms = Date.now() - b.from; b.points = Jam.points(n, state, b.ms); }
  keep(); busy = true;
  if (hit < 0) {
    Juice.sound('tap');
    const [dx, dy] = Jam.STEP[before.cars[id].dir];
    car.style.translate = `${dx * street.clientWidth}px ${dy * street.clientHeight}px`;
    car.classList.add('go');
  } else {
    Juice.sound('bad'); Juice.play(street, 'shake');
    Juice.play(street.querySelector(`[data-id="${hit}"]`), 'hit');
  }
  setTimeout(() => { busy = false; state.over ? verdict(n, state) : show(); }, hit < 0 ? 320 : 420);
}
function verdict(n, state) {
  show0(n, state);
  Juice.sound(state.cleared ? 'win' : 'bad');
}
function show0(n, state) {
  const b = run.boards[n];
  const score = el('div', 'big pop', String(b.points));
  box.replaceChildren(el('h2', '', state.cleared ? 'Road clear!' : 'Total gridlock'), score,
    el('p', 'soft', state.cleared ? `${Math.round(b.ms / 1000)} seconds, ${state.mistakes} bumps` : 'Three bumps. No points for this street.'),
    button(n < 2 ? 'Next street' : 'See my score', () => {
      if (n === 2) return result();
      run.boards.push({ taps: [], from: Date.now() }); keep(); show();
    }));
}
async function result() {
  const total = run.boards.reduce((s, b) => s + b.points, 0);
  const marks = run.boards.map((b, n) => { const s = Jam.replay(key(), n, b.taps); return !s.cleared ? '🟥' : s.mistakes ? '🟨' : '🟩'; });
  const rank = el('p', 'rank-line', '\u00a0');
  box.replaceChildren(el('h2', '', marks.every(m => m === '🟩') ? 'Traffic boss' : 'Round over'), el('div', 'big', String(total)), el('p', 'soft', 'of 900 points'),
    el('ul', 'rows', ...run.boards.map((b, i) => el('li', '', `${marks[i]} Street ${i + 1}`, el('b', '', String(b.points))))), rank,
    el('div', 'row', button('Play again', () => { run = fresh(run.round + 1); keep(); start(); }),
      button('Challenge a friend', async e => {
        const text = `Jam Out 🛺 ${day}\n${marks.join('')} ${total} points\nCan you clear the jam? ${location.origin}/jam/`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
      }, 'btn ghost')),
    el('p', 'soft', 'Three new streets every time. Your best round each day counts.'));
  const board = await Club.score('jam', day, 'daily', { round: run.round, boards: run.boards.map(({ taps, ms }) => ({ taps, ms })) });
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}
if (!run.boards.length) intro();
else if (current() >= 0) show();
else if (run.boards.length === 3) result();
else { run.boards.push({ taps: [], from: Date.now() }); keep(); show(); }
