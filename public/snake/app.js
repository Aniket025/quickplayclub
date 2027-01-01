// One round is three trails. The first one is shared by everyone on the same local day.
const $ = id => document.getElementById(id);
const tiles = $('tiles');
const colours = ['#ffd23f', '#52e4ed', '#72ecac', '#ff80a9', '#cec0ff'];
const { VERSION, LEVELS, HINT, puzzle, begin, done, points, canEat, move, replay } = SumSnake;
const today = () => new Date().toLocaleDateString('en-CA');
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const amount = (n, what) => n + ' ' + what + (n === 1 ? '' : 's');
const label = s => amount(s.hints, 'hint');
const mark = s => s.hints ? '🟦' : '🟩';
const roundName = () => run.round ? 'Round ' + (run.round + 1) : 'Daily #' + (1 + (Date.parse(run.day) - Date.UTC(2027, 0, 1)) / 86400000);
const eyes = '<svg class="eyes" viewBox="0 0 72 34" aria-hidden="true"><g fill="white" stroke="#19132f" stroke-width="3"><circle cx="20" cy="17" r="14"/><circle cx="52" cy="17" r="14"/></g><g fill="#19132f"><circle cx="22" cy="18" r="7"/><circle cx="54" cy="18" r="7"/></g><g fill="white"><circle cx="24" cy="15" r="2.3"/><circle cx="56" cy="15" r="2.3"/></g></svg>';
let run, boards, states, at, board, state, drag, streak, pausedAt;
const fresh = round => ({ version: VERSION, day: today(), round, trails: [[]], times: [], started: null });
function duration(ms) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
const trailTime = () => run.started === null ? 0 : Math.max(0, (pausedAt ?? Date.now()) - run.started);
const elapsed = () => run.times.reduce((sum, ms) => sum + ms, trailTime());
const totalScore = () => points(elapsed());

function tick() {
  $('clock').textContent = duration(elapsed());
}

// Replaying a save also checks that the past trails are complete and all moves still fit the puzzle.
function load(saved) {
  const day = today();
  if (saved?.version !== VERSION || saved.day !== day || !Number.isInteger(saved.round) || !Rounds.key(day, saved.round) ||
      !Array.isArray(saved.trails) || !saved.trails.length || saved.trails.length > LEVELS.length) return false;
  const key = Rounds.key(day, saved.round);
  boards = LEVELS.map((_, i) => puzzle(key, i));
  states = saved.trails.map((moves, i) => replay(boards[i], moves));
  if (!states.every((s, i) => s && (i === states.length - 1 || done(boards[i], s)))) return false;
  // Untimed saves cannot be ranked against timed rounds.
  const completed = states.filter((s, i) => done(boards[i], s)).length;
  if (!Array.isArray(saved.times) || saved.times.length !== completed ||
      !saved.times.every(ms => Number.isSafeInteger(ms) && ms > 0)) return false;
  const running = completed < states.length && (completed > 0 || saved.trails[0].length > 0);
  if (running ? !Number.isSafeInteger(saved.started) || saved.started <= 0 : saved.started !== null) return false;
  run = saved;
  return true;
}

function buildGrid(tiles, board) {
  tiles.style.setProperty('--cols', board.cols);
  tiles.replaceChildren(...board.numbers.map((v, i) => {
    const b = document.createElement('button');
    b.className = 'tile';
    b.dataset.tile = i;
    b.innerHTML = '<i aria-hidden="true"></i><span>' + v + '</span>';
    return b;
  }));
}

function showTrail(focus = false) {
  at = states.length - 1;
  board = boards[at];
  state = states[at];
  $('game').classList.remove('finished');
  $('trap').open = false;
  $('trap').hidden = true;
  $('play').hidden = false;
  $('result').hidden = true;
  $('round').textContent = roundName();
  $('trail').textContent = 'Trail ' + (at + 1) + ' of ' + LEVELS.length;
  buildGrid(tiles, board);
  $('bars').replaceChildren(...LEVELS[at].sizes.map((_, i) => {
    const segment = document.createElement('span');
    segment.style.setProperty('--paint', colours[i]);
    segment.append(document.createElement('i'));
    return segment;
  }));
  paint();
  if (focus) {
    tiles.children[board.start].focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }
}

function say(message, kind = '') {
  $('message').className = kind;
  $('message').textContent = message;
}

function drawTrail(tiles, board, state, preview = false) {
  const { path, tip } = state, head = path.at(-1);
  const spent = [];
  let count = 0;
  for (const i of path) {
    spent[i] = Math.floor(count / 10);
    count += board.numbers[i];
  }
  const { cols } = board;
  // Keep the buttons in place under the finger as the eyes and the connecting trail move.
  for (const [i, value] of board.numbers.entries()) {
    const b = tiles.children[i], k = path.indexOf(i), delta = i - path[k - 1];
    b.style.setProperty('--paint', colours[spent[i]] || '#fffcf5');
    b.classList.toggle('used', k >= 0);
    b.classList.toggle('tip', i === tip);
    b.classList.toggle('snake-head', i === head);
    b.firstChild.className = k < 1 ? '' : delta === 1 ? 'left' : delta === -1 ? 'right' : delta > 0 ? 'up' : 'down';
    if (i === head && !b.querySelector('.eyes')) b.insertAdjacentHTML('beforeend', eyes);
    if (i !== head) b.querySelector('.eyes')?.remove();
    const role = i === head ? ', snake head' : k >= 0 ? ', rewind here' : '';
    b.setAttribute('aria-label', value + ', row ' + (1 + Math.floor(i / cols)) + ', column ' + (1 + i % cols) + role + (i === tip ? ', hint' : ''));
    b.disabled = preview || done(board, state);
    if (preview && k >= 0) b.style.setProperty('--step', k);
  }
}

function paint() {
  const { path, total, tip } = state, head = path.at(-1), solved = done(board, state);
  const bite = Math.floor(total / 10), parts = LEVELS[at].sizes.length;
  drawTrail(tiles, board, state);
  $('game').style.setProperty('--bite', colours[Math.min(bite, parts - 1)]);
  tick();
  $('left').textContent = solved ? 'Trail complete!' : (10 - total % 10) + ' to go';
  $('bite').textContent = solved ? duration(run.times[at]) + ' · ' + label(state) : 'Bite ' + (bite + 1) + ' of ' + parts;
  [...$('bars').children].forEach((bar, i) => {
    bar.firstChild.style.width = Math.min(100, Math.max(0, (total - i * 10) * 10)) + '%';
  });
  $('hint').disabled = tip !== null;
  $('tools').hidden = solved;
  $('next').hidden = !solved;
  $('next').textContent = at + 1 === LEVELS.length ? 'See my score' : 'Next trail';
  if (solved) say('Total time ' + duration(elapsed()), 'good');
  else if (tip !== null) say(path.includes(tip) ? 'Back up to the outlined tile. This route is blocked.' : 'Try the outlined tile next.');
  else if (!board.near[head].some(i => canEat(board, state, i))) say('Boxed in! Tap an earlier tile to rewind.', 'warn');
  else if (path.length === 1) say('Tap or drag from the eyes. No diagonals.');
  else if (total % 10 === 0) say('That makes 10! Start the next bite from here.', 'good');
  else say('Keep going from the eyes. Tap a coloured tile to rewind.');
}

function act(i, keyboard = false) {
  if (Help.open || $('play').hidden || done(board, state) || i === state.path.at(-1)) return;
  const updated = move(board, state, i);
  if (!updated) {
    const value = board.numbers[i], part = state.total % 10;
    const adjacent = board.near[state.path.at(-1)].includes(i);
    say(adjacent ? part + ' + ' + value + ' goes over 10. Try a smaller tile.' : 'Stay beside the eyes. Move up, down, left or right.', 'warn');
    Juice.sound('bad');
    if (tiles.children[i]) Juice.play(tiles.children[i], 'shake');
    return;
  }
  if (run.started === null) {
    run.started = Date.now();
    Club.played('snake', Club.round(run.day, run.round));
  }
  const rewind = updated.total < state.total;
  states[at] = state = updated;
  run.trails[at].push(i);
  const solved = done(board, state);
  if (solved) {
    run.times.push(Math.max(1, trailTime()));
    run.started = null;
  }
  save('snake', run);
  paint();
  if (solved) {
    drag = null;
    Juice.sound('win');
    Juice.burst(tiles.children[i]);
    if (at === LEVELS.length - 1) finish();
  } else if (i === HINT || rewind) Juice.sound('tick');
  else if (state.total % 10 === 0) Juice.sound('good', Math.floor(state.total / 10));
  else Juice.sound('tap', state.total % 10);
  if (keyboard) (solved ? $('next') : tiles.children[state.path.at(-1)]).focus({ preventScroll: true });
}

$('hint').onclick = e => act(HINT, !e.detail);
$('next').onclick = () => {
  if (!done(board, state)) return;
  if (at === LEVELS.length - 1) return result();
  states.push(begin(boards[at + 1]));
  run.trails.push([]);
  run.started = Date.now();
  save('snake', run);
  showTrail(true);
};

tiles.onpointerdown = e => {
  const tile = e.target.closest('.tile');
  if (!tile || !e.isPrimary || e.button !== 0 || tile.disabled) return;
  e.preventDefault();
  if (tiles.contains(document.activeElement)) document.activeElement.blur();
  const i = Number(tile.dataset.tile);
  drag = { id: e.pointerId, last: i };
  tiles.setPointerCapture(e.pointerId);
  act(i);
};
tiles.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  const tile = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
  if (!tile || !tiles.contains(tile)) return;
  const to = Number(tile.dataset.tile);
  if (to === drag.last) return;
  drag.last = to;
  // On fast swipes the finger can cross a whole tile between events. Fill straight gaps only.
  const from = state.path.at(-1), cols = board.cols;
  if (from === to) return;
  const horizontal = Math.floor(to / cols) === Math.floor(from / cols);
  if (!horizontal && to % cols !== from % cols) return;
  const step = Math.sign(to - from) * (horizontal ? 1 : cols);
  for (let i = from + step; ; i += step) {
    if (state.path.includes(i) && i !== state.path.at(-2)) break;
    act(i);
    if (i === to || !drag || state.path.at(-1) !== i) break;
  }
};
tiles.onlostpointercapture = () => { drag = null; };
Help.on(() => {
  drag = null;
  if (run.started !== null) pausedAt = Date.now();
}, () => {
  if (pausedAt === undefined) return;
  run.started += Date.now() - pausedAt;
  pausedAt = undefined;
  save('snake', run);
  tick();
});
// Keyboard and assistive technology can also activate a tile directly.
tiles.onclick = e => {
  const b = e.target.closest('.tile');
  if (b && !e.detail) act(Number(b.dataset.tile), true);
};
document.addEventListener('keydown', e => {
  if (Help.open || $('play').hidden || done(board, state) || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea')) return;
  if (e.key === 'Backspace') {
    e.preventDefault();
    if (state.path.length > 1) act(state.path.at(-2), true);
    return;
  }
  const deltas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -board.cols, ArrowDown: board.cols };
  if (!Object.hasOwn(deltas, e.key)) return;
  e.preventDefault();
  const head = state.path.at(-1), to = head + deltas[e.key];
  if (!e.repeat && board.near[head].includes(to)) act(to, true);
});

// Submit on the last move, even if the player leaves without opening the score screen.
async function submit() {
  const entry = run;
  const line = document.createElement('p');
  line.className = 'rank-line';
  line.textContent = 'Checking this week’s board…';
  $('ranking').replaceChildren(line);
  const rank = await Club.score('snake', entry.day, 'daily', { round: entry.round, trails: entry.trails, times: entry.times });
  if (entry !== run || !line.isConnected) return;
  if (rank?.trap) yesterday(rank.trap);
  if (rank?.rank) {
    line.textContent = Club.place(rank);
    Names.ask(line);
  } else if (rank?.ok) line.textContent = 'Your best score today is ' + rank.best + '.';
  else {
    line.textContent = 'Couldn’t reach the leaderboard. ';
    const retry = document.createElement('button');
    retry.className = 'retry';
    retry.textContent = 'Retry';
    retry.onclick = submit;
    line.append(retry);
  }
}
// Only the previous day's aggregate comes back. Recreate the fork from that day's puzzle.
function yesterday({ day, trail, step, tile, hits }) {
  const b = puzzle(day, trail), path = b.route.slice(1);
  const missed = replay(b, [...path.slice(0, step - 1), tile]);
  if (!missed || tile === b.route[step]) return;
  const example = $('replay'), trap = $('trap');
  function show(solution) {
    buildGrid(example, b);
    drawTrail(example, b, solution ? replay(b, path) : missed, true);
    const choice = solution ? b.route[step] : tile;
    example.children[choice].classList.add(solution ? 'right-turn' : 'wrong-turn');
    const where = 'row ' + (1 + Math.floor(choice / b.cols)) + ', column ' + (1 + choice % b.cols);
    $('wrong').textContent = solution ? 'The tile at ' + where + ' keeps the trail open.' :
      hits + ' players took a wrong turn on trail ' + (trail + 1) + ' at ' + where + '. Can you spot a better move?';
    $('compare').textContent = solution ? 'Replay the wrong turn' : 'Show the solution';
    $('compare').onclick = () => show(!solution);
  }
  trap.hidden = false;
  trap.ontoggle = () => { if (trap.open) show(false); };
}

function finish() {
  const last = read('snake-streak');
  const gap = Date.parse(run.day) - Date.parse(last?.day);
  streak = gap === 0 ? last.count : 1 + (gap === 86400000 ? last.count : 0);
  save('snake-streak', { day: run.day, count: streak });
  submit();
}

function result() {
  $('game').classList.add('finished');
  $('play').hidden = true;
  $('result').hidden = false;
  $('headline').textContent = totalScore() === 900 ? 'Full marks!' : 'All three trails cleared!';
  $('time').textContent = duration(elapsed());
  $('streak').textContent = roundName() + ' · ' + streak + '-day streak';
  $('rows').replaceChildren(...states.map((s, i) => {
    const li = document.createElement('li');
    li.innerHTML = '<div>' + mark(s) + ' Trail ' + (i + 1) + '<small>' + label(s) + '</small></div><strong>' + duration(run.times[i]) + '</strong>';
    return li;
  }));
  $('copy').hidden = true;
  $('share').textContent = 'Share result';
  $('again').hidden = run.round >= Rounds.MOST;
  $('tomorrow').textContent = $('again').hidden ? 'Three new trails tomorrow.' : 'Play again for three new trails. Your best round each day counts.';
  Juice.count($('score'), totalScore());
  $('headline').focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'instant' });
}
$('share').onclick = async () => {
  const sum = key => states.reduce((a, s) => a + s[key], 0);
  const text = 'Sum Snake 🐍 ' + roundName() + ' · ' + run.day + '\n' + states.map(mark).join('') + ' ' + totalScore() + '/900\n' +
    '3/3 solved in ' + duration(elapsed()) + ' · ' + label({ hints: sum('hints') }) + '\n' + location.origin + '/snake/';
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    $('share').textContent = 'Copied!';
  } catch {
    $('copy').value = text;
    $('copy').hidden = false;
    $('copy').select();
  }
};
$('again').onclick = () => {
  if (run.round < Rounds.MOST && load(fresh(run.day === today() ? run.round + 1 : 0))) {
    save('snake', run);
    showTrail(true);
  }
};

Juice.toggle($('sound'));
if (!load(read('snake'))) load(fresh(0));
setInterval(() => { if (run.started !== null && !Help.open) tick(); }, 250);
showTrail();
if (at === LEVELS.length - 1 && done(board, state)) {
  finish();
  result();
}
