// Three targets a round: four, five, then six numbers. Moves are saved as they happen.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA'), box = $('game');
const read = () => { try { return JSON.parse(localStorage.getItem('number')); } catch { return null; } };
const keep = () => { try { localStorage.setItem('number', JSON.stringify(run)); } catch {} };
const fresh = round => ({ day, round, puzzles: [] });
let run = read()?.day === day ? read() : fresh(0), first = null, op = null, busy = false, made = '';
const puzzle = n => Numbers.puzzle(Rounds.key(day, run.round), n);
const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (label, go, cls = 'btn') => { const b = el('button', cls, label); b.onclick = go; return b; };
const current = () => run.puzzles.findIndex(p => !p.done);
const next = () => { run.puzzles.push({ moves: [], from: Date.now() }); first = op = null; made = ''; keep(); show(); };

function intro() {
  box.replaceChildren(el('div', 'panel',
    el('h2', '', 'Hit the number'),
    el('p', '', 'Tap a number, a sign, then another number. Keep combining until one tile is the target.'),
    el('p', 'soft', 'Three targets, each harder. Each tile is used once; you need not use them all.'),
    button('Start', () => { Club.played('number', Club.round(day, run.round)); next(); })));
}
function show(pop = -1) {
  const n = current(), p = run.puzzles[n], { numbers, target } = puzzle(n), list = Numbers.replay(numbers, p.moves);
  const sound = el('button'); sound.type = 'button'; sound.setAttribute('aria-label', 'Sound'); Juice.toggle(sound);
  const tiles = el('div', 'tiles', ...list.map((v, i) => {
    const b = button(String(v), () => pick(i), 'tile' + (i === first ? ' on' : '') + (i === pop ? ' pop' : ''));
    b.setAttribute('aria-pressed', i === first);
    return b;
  }));
  const signs = el('div', 'signs', ...Numbers.OPS.map((s, i) => {
    const b = button(s, () => { if (first === null) return; op = s; Juice.sound('tap'); again('.sign', i); }, 'sign' + (op === s ? ' on' : ''));
    b.disabled = first === null; b.setAttribute('aria-label', ['plus', 'minus', 'times', 'divided by'][i]);
    return b;
  }));
  const off = Math.min(...list.map(x => Math.abs(x - target)));
  const say = el('p', 'soft say', first === null ? (made ? `${made}. ${off} away.` : 'Pick a number.') : op ? 'Pick the second number.' : 'Pick a sign.');
  say.setAttribute('role', 'status');
  const near = Numbers.points(n, target, list, 0);
  box.replaceChildren(el('div', 'top', el('b', '', `Target ${n + 1} of 3`), el('span', '', `${Numbers.LEVELS[n].tiles} numbers`), sound),
    el('div', 'target', String(target)), tiles, signs, say,
    el('div', 'row', button('Undo', () => { if (busy) return; p.moves.pop(); first = op = null; made = ''; keep(); show(); }, 'btn ghost'),
      button(near && p.moves.length ? `Take ${near} points` : 'Give up', () => busy || finish(n), 'btn ghost')));
}
// Redraw and leave the keyboard where it was.
function again(selector, i, pop) { show(pop); box.querySelectorAll(selector)[i]?.focus({ preventScroll: true }); }
function pick(i) {
  if (busy) return;
  const n = current(), p = run.puzzles[n], { numbers, target } = puzzle(n), list = Numbers.replay(numbers, p.moves);
  if (first === null || first === i || !op) { first = first === i ? null : i; op = first === null ? null : op; Juice.sound('tap'); return again('.tile', i); }
  if (Numbers.apply(list[first], op, list[i]) === null) {
    Juice.sound('bad'); show(); const say = box.querySelector('.say');
    say.textContent = op === '÷' ? 'That does not divide evenly.' : 'The result must stay above zero.';
    return Juice.play(box.querySelector('.tiles'), 'shake');
  }
  const value = Numbers.apply(list[first], op, list[i]);
  made = `${list[first]} ${op} ${list[i]} = ${value}`;
  const tiles = box.querySelectorAll('.tile'), from = tiles[i], to = tiles[first];
  p.moves.push([first, op, i]);
  const at = first > i ? first - 1 : first;
  first = op = null; keep();
  // The second number flies into the first, then the result pops out.
  const after = () => {
    busy = false;
    if (Numbers.replay(numbers, p.moves).includes(target)) return finish(n);
    Juice.sound('good', p.moves.length - 1); again('.tile', at, at);
  };
  if (Juice.calm()) return after();
  busy = true;
  from.animate([{ translate: '0 0', scale: '1', opacity: 1 }, { translate: `${to.offsetLeft - from.offsetLeft}px ${to.offsetTop - from.offsetTop}px`, scale: '.5', opacity: .4 }], { duration: 190, easing: 'ease-in', fill: 'forwards' });
  setTimeout(after, 190);
}
function finish(n) {
  const p = run.puzzles[n], { numbers, target, solution } = puzzle(n);
  p.done = true; p.ms = Date.now() - p.from;
  p.points = Numbers.points(n, target, Numbers.replay(numbers, p.moves), p.ms);
  keep();
  const exact = Numbers.replay(numbers, p.moves).includes(target);
  Juice.sound(exact ? 'win' : 'bad');
  const score = el('div', 'big pop');
  box.replaceChildren(el('h2', '', exact ? 'Spot on!' : p.points ? 'Close' : 'Missed it'), score,
    el('p', 'soft', exact ? `${target} in ${Math.round(p.ms / 1000)} ${Math.round(p.ms / 1000) === 1 ? 'second' : 'seconds'}` : `One way to ${target}:`),
    ...exact ? [] : [el('ul', 'rows', ...solution.map(s => el('li', '', s)))],
    button(n < 2 ? 'Next target' : 'See my score', () => n < 2 ? next() : result()));
  Juice.count(score, p.points);
  if (exact) Juice.burst(score, 24);
}
async function result() {
  const total = run.puzzles.reduce((s, p) => s + p.points, 0);
  const marks = run.puzzles.map((p, n) => Numbers.replay(puzzle(n).numbers, p.moves).includes(puzzle(n).target) ? '🟩' : p.points ? '🟨' : '🟥');
  const rank = el('p', 'rank-line', '\u00a0'), score = el('div', 'big');
  box.replaceChildren(el('h2', '', marks.every(m => m === '🟩') ? 'Maths machine' : 'Round over'), score, el('p', 'soft', 'of 900 points'),
    el('ul', 'rows', ...run.puzzles.map((p, i) => el('li', '', `${marks[i]} ${puzzle(i).target} from ${puzzle(i).numbers.join(', ')}`, el('b', '', String(p.points))))), rank,
    el('div', 'row', button('Play again', () => { run = fresh(run.round + 1); keep(); Club.played('number', Club.round(day, run.round)); next(); }),
      button('Challenge a friend', async e => {
        const text = `Hit the Number 🎯 ${day}\n${marks.join('')} ${total} points\nCan you hit all three? ${location.origin}/number/`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } } catch {}
      }, 'btn ghost')),
    el('p', 'soft', 'Three new targets every time. Your best round each day counts.'));
  Juice.count(score, total, 900);
  const board = await Club.score('number', day, 'daily', { round: run.round, puzzles: run.puzzles.map(({ moves, ms }) => ({ moves, ms })) });
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}
if (!run.puzzles.length) intro();
else if (current() >= 0) show();
else if (run.puzzles.length === 3) result();
else next();
