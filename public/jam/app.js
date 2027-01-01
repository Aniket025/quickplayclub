// Three streets a round. Taps are saved as they happen, so a reload carries on where it was.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA'), box = $('game');
const read = () => { try { return JSON.parse(localStorage.getItem('jam')); } catch { return null; } };
const keep = () => { try { localStorage.setItem('jam', JSON.stringify(run)); } catch {} };
const STREETS = 2; // raise when the builder changes: saved taps only fit the streets they were made on
const fresh = round => ({ v: STREETS, day, round, boards: [], started: 0 });
let run = read()?.day === day && read().v === STREETS ? read() : fresh(0);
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
const hearts = mistakes => '❤️'.repeat(Jam.LIVES - mistakes) + '🖤'.repeat(mistakes);
let streak = 0;
function show() {
  const n = current(), b = run.boards[n], state = Jam.replay(key(), n, b.taps), { size } = Jam.BOARDS[n];
  const lives = el('span', 'lives', hearts(state.mistakes));
  const left = el('span', 'left', `${state.cars.length - state.gone.size} left`);
  const sound = el('button'); sound.type = 'button'; sound.setAttribute('aria-label', 'Sound'); Juice.toggle(sound);
  const speed = el('i'), street = el('div', 'street');
  street.style.setProperty('--n', size);
  state.cars.forEach((c, id) => {
    if (state.gone.has(id)) return;
    const body = Jam.cells(c), xs = body.map(p => p[0]), ys = body.map(p => p[1]);
    const car = button(el('i', '', ICON[c.len]), () => tap(id, car, street), `car len${c.len}`);
    car.append(el('b', '', TURN[c.dir]));
    car.style.gridColumn = `${Math.min(...xs) + 1} / ${Math.max(...xs) + 2}`;
    car.style.gridRow = `${Math.min(...ys) + 1} / ${Math.max(...ys) + 2}`;
    car.style.animationDelay = `${id * 14}ms`;
    car.dataset.id = id;
    car.setAttribute('aria-label', `Vehicle at column ${c.x + 1}, row ${c.y + 1}, points ${['up', 'right', 'down', 'left'][c.dir]}`);
    street.append(car);
  });
  const meter = el('div', 'clockbar', speed);
  meter.setAttribute('aria-label', 'Speed bonus left');
  box.replaceChildren(el('div', 'top', el('b', '', `Street ${n + 1} of 3`), lives, left, sound), meter, street,
    el('p', 'soft say', 'Tap a vehicle with a clear road. The bar is your speed bonus.'));
  const tick = () => {
    if (!street.isConnected || b.done) return;
    speed.style.width = `${Math.max(0, 100 - (Date.now() - b.from) / 900)}%`;
    setTimeout(tick, 500);
  };
  tick();
}
// How far a blocked vehicle can roll before it meets the one in the way, in squares.
function gap(cars, id, hit) {
  const c = cars[id], [dx, dy] = Jam.STEP[c.dir], there = new Set(Jam.cells(cars[hit]).map(String));
  let k = 1;
  while (k < 8 && !there.has(String([c.x + dx * k, c.y + dy * k]))) k++;
  return k - 1;
}
function tap(id, car, street) {
  const n = current();
  if (n < 0 || car.classList.contains('go')) return;
  const b = run.boards[n], before = Jam.replay(key(), n, b.taps), { size } = Jam.BOARDS[n];
  const hit = Jam.blocker(before.cars, size, before.gone, id);
  b.taps.push(id);
  const state = Jam.replay(key(), n, b.taps);
  if (state.over) { b.done = true; b.ms = Date.now() - b.from; b.points = Jam.points(n, state, b.ms); }
  keep();
  const c = before.cars[id], [dx, dy] = Jam.STEP[c.dir];
  const square = (street.clientWidth - 13) / size; // 18px of padding less one 5px gap
  const move = d => `${dx * d}px ${dy * d}px`;
  if (hit < 0) {
    Juice.sound('go', streak++);
    car.classList.add('go'); car.style.animation = 'none';
    const away = move((size + c.len) * square);
    if (Juice.calm()) car.style.visibility = 'hidden';
    else car.animate([{ translate: '0 0' }, { translate: move(-6), offset: .18 }, { translate: away }], { duration: 420, easing: 'cubic-bezier(.45,0,.9,.7)', fill: 'forwards' });
  } else {
    streak = 0;
    Juice.sound('bad');
    const other = street.querySelector(`[data-id="${hit}"]`), far = gap(before.cars, id, hit) * square + 7;
    car.style.animation = 'none';
    if (!Juice.calm()) car.animate([{ translate: '0 0' }, { translate: move(far), offset: .45, easing: 'ease-out' }, { translate: '0 0' }], { duration: 320, easing: 'ease-in' });
    setTimeout(() => { Juice.play(street, 'shake'); Juice.play(other, 'hit'); navigator.vibrate?.(40); }, Juice.calm() ? 0 : 140);
  }
  const lives = box.querySelector('.lives');
  if (hit >= 0) { lives.textContent = hearts(state.mistakes); Juice.play(lives, 'pop'); }
  box.querySelector('.left').textContent = `${state.cars.length - state.gone.size} left`;
  if (state.over) { streak = 0; setTimeout(() => verdict(n, state), 550); }
}
function verdict(n, state) {
  const b = run.boards[n];
  const score = el('div', 'big pop');
  const next = button(n < 2 ? 'Next street' : 'See my score', () => {
    if (n === 2) return result();
    run.boards.push({ taps: [], from: Date.now() }); keep(); show();
  });
  box.replaceChildren(el('h2', '', state.cleared ? 'Road clear!' : 'Total gridlock'), score,
    el('p', 'soft', state.cleared ? `${Math.round(b.ms / 1000)} seconds, ${state.mistakes} ${state.mistakes === 1 ? 'bump' : 'bumps'}` : 'Three bumps. No points for this street.'), next);
  Juice.count(score, b.points);
  Juice.sound(state.cleared ? 'win' : 'bad');
  if (state.cleared) Juice.burst(score, state.mistakes ? 16 : 30);
}
async function result() {
  const total = run.boards.reduce((s, b) => s + b.points, 0);
  const marks = run.boards.map((b, n) => { const s = Jam.replay(key(), n, b.taps); return !s.cleared ? '🟥' : s.mistakes ? '🟨' : '🟩'; });
  const rank = el('p', 'rank-line', '\u00a0'), score = el('div', 'big');
  box.replaceChildren(el('h2', '', marks.every(m => m === '🟩') ? 'Traffic boss' : 'Round over'), score, el('p', 'soft', 'of 900 points'),
    el('ul', 'rows', ...run.boards.map((b, i) => el('li', '', `${marks[i]} Street ${i + 1}`, el('b', '', String(b.points))))), rank,
    el('div', 'row', button('Play again', () => { run = fresh(run.round + 1); keep(); start(); }),
      button('Challenge a friend', async e => {
        const text = `Jam Out 🛺 ${day}\n${marks.join('')} ${total} points\nCan you clear the jam? ${location.origin}/jam/`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
      }, 'btn ghost')),
    el('p', 'soft', 'Three new streets every time. Your best round each day counts.'));
  Juice.count(score, total, 900);
  const board = await Club.score('jam', day, 'daily', { round: run.round, boards: run.boards.map(({ taps, ms }) => ({ taps, ms })) });
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}
if (!run.boards.length) intro();
else if (current() >= 0) show();
else if (run.boards.length === 3) result();
else { run.boards.push({ taps: [], from: Date.now() }); keep(); show(); }
