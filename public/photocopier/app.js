// Screens. Play is saved in this browser. Visit and play counts are sent, and today's finished set for the public board.
const $ = id => document.getElementById(id);
const { LEVELS, encode, decode } = Game;
const KEY = 'photocopier';
const load = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} return { runs: {}, friends: {}, progress: {}, next: {}, name: '', ...d }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

const today = () => new Date().toLocaleDateString('en-CA');
const shift = (iso, n) => Game.isoDay(Game.dayNumber(iso) + n);
const nice = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cleanName = s => String(s).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
const pct = s => s.toFixed(1) + '%';
// One set per level per visit. A new tab, or half an hour away, starts a new visit.
const visit = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const usedUp = lv => Date.now() - (visit()[lv] || 0) < 30 * 60e3;
const useUp = lv => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...visit(), [lv]: Date.now() })); } catch {} };
const average = rounds => Math.round(rounds.reduce((s, r) => s + r.score, 0) / rounds.length * 10) / 10;
// Older saved results hold a single shape.
const roundsOf = run => run.rounds || [{ score: run.score, strokes: run.strokes }];
const verdict = s => s >= 90 ? 'Basically a machine' : s >= 75 ? 'Sharp copy' : s >= 50 ? 'Slightly smudged' : s >= 25 ? 'Low on toner' : 'Paper jam';

let level = 'medium', timers = [], inRound = false;
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

function streak(d) {
  const playedOn = iso => Object.values(d.runs[iso] || {}).some(r => !r.late);
  let day = today(), n = 0;
  if (!playedOn(day)) day = shift(day, -1);
  while (playedOn(day)) { n++; day = shift(day, -1); }
  return n;
}
const played = (d, lv) => Object.keys(d.runs).filter(k => d.runs[k][lv]).sort().reverse().map(day => ({ day, ...d.runs[day][lv] }));

// ---------- page frame ----------
function screen(html, { bar = 'Human Photocopier', tab = '', close = null, help = false } = {}) {
  stopTimers();
  inRound = false;
  $('ask').close();
  $('bar').textContent = bar;
  $('back').style.visibility = close ? 'visible' : 'hidden';
  $('back').onclick = close;
  $('help').style.visibility = help ? 'visible' : 'hidden';
  $('tabs').hidden = !tab;
  [...$('tabs').children].forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('main').innerHTML = html;
  $('main').scrollTop = 0;
}
// Connects every element with data-do="name" to actions.name.
function on(actions) {
  $('main').querySelectorAll('[data-do]').forEach(el => el.onclick = () => actions[el.dataset.do](el));
}
function confirmBox(title, text, yes, no, onYes, onNo) {
  $('ask').querySelector('h1').textContent = title;
  $('ask').querySelector('p').textContent = text;
  $('yes').textContent = yes; $('no').textContent = no;
  $('yes').onclick = () => { $('ask').close(); onYes(); };
  $('no').onclick = () => { $('ask').close(); onNo && onNo(); };
  $('ask').showModal();
}

// ---------- pieces ----------
const chips = () => `<div class="levels">${Object.entries(LEVELS).map(([k, v]) => `<button data-do="level" data-level="${k}" class="${k === level ? 'on' : ''}">${v.name}<small>${v.look} sec look</small></button>`).join('')}</div>`;
const board = (cls = '', hint = '') => `<div class="board ${cls}"><canvas width="600" height="600" aria-label="Drawing board"></canvas>${hint ? `<span>${hint}</span>` : ''}</div>`;
const dots = n => `<div class="dots">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
const ctx = () => $('main').querySelector('canvas').getContext('2d');
function line(c, p, colour = '#17161a') {
  c.strokeStyle = colour; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Lets the player draw one line on the board, then hands it to done().
function listen(done) {
  const el = $('main').querySelector('canvas'), c = el.getContext('2d');
  let stroke = null, id = null;
  const point = e => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * 600 / r.width, y: (e.clientY - r.top) * 600 / r.height }; };
  el.parentElement.classList.add('live');
  el.onpointerdown = e => {
    if (stroke) return;
    id = e.pointerId; try { el.setPointerCapture(id); } catch {}
    stroke = [point(e)]; c.clearRect(0, 0, 600, 600);
    el.parentElement.querySelector('span')?.remove();
  };
  el.onpointermove = e => { if (stroke && e.pointerId === id) { stroke.push(point(e)); line(c, stroke.slice(-2)); } };
  el.onpointerup = el.onpointercancel = e => {
    if (!stroke || e.pointerId !== id) return;
    const s = stroke; stroke = null; done(s);
  };
}

// ---------- first visit ----------
function welcome() {
  screen(`<div class="push emoji">🖨️</div><h1>Can you copy yourself?</h1>
    <p class="soft">Look at a shape, then draw it from memory. How close can you get to the original?</p>
    <p class="soft"><b>No sign-up. Free.</b> You get a random name on the public board.</p>
    <button class="push" data-do="how">Show me how</button><button class="q" data-do="skip">Skip</button>${allGames}`);
  on({ how: () => learn(home), skip: () => { seen(); home(); } });
}
const seen = () => { const d = load(); d.seen = true; save(d); };

function learn(next) {
  screen(`<h1>Try the board</h1>${board('', 'Draw any line here')}
    <div class="box">① Press and draw <b>one line</b><br>② <b>Lifting your finger ends it.</b> There is no undo<br>③ Start anywhere, go either way. Size and position do not matter</div>
    <p class="soft">A game is up to 5 shapes. Look, then draw each from memory. You get two attempts, and the one closer to the original counts.</p>
    <button class="push" data-do="ok">Got it</button><button class="link" data-do="clear">Clear my data</button>`,
    { bar: 'How to play', close: () => { seen(); next(); } });
  listen(() => {});
  on({
    ok: () => { seen(); next(); },
    clear: clearData
  });
}

// ---------- you, as others see you ----------
// The ID, name, play count and boards are shared by all games: see /club.js.
// Keeps the typed name in this browser and, once typing stops, on the board.
function nameBox() {
  const box = $('name');
  box.value = Club.chosen(); box.placeholder = Club.placeholder();
  box.oninput = () => { const d = load(), name = cleanName(box.value); d.name = name; save(d); Club.rename(name); };
  box.onchange = () => Club.saveName();
}

// ---------- play count and public board ----------
let playCount = 0;
async function tell(action, play) {
  const out = await (action === 'play' ? Club.played('photocopier', play) : Club.visit('photocopier'));
  if (out) { playCount = out.plays; showPlays(); }
}
// Today's finished set goes on the public board; the server works out the score from the drawings.
async function submit(day, lv) {
  const run = load().runs[day]?.[lv];
  if (!run || run.board || day !== today() || run.rounds?.length !== Game.SET) return;
  const out = await Club.score('photocopier', day, lv, { rounds: run.rounds.map(r => r.strokes) });
  if (!out) return;
  const d = load(); d.runs[day][lv].board = { rank: out.rank, of: out.of }; save(d);
  showRank(day, lv);
}
function showRank(day, lv) {
  const spot = $('rank'), run = load().runs[day]?.[lv];
  if (!spot || !run) return;
  spot.textContent = run.board ? `🌍 #${run.board.rank} of ${run.board.of} on today’s board as ${Club.name()}`
    : run.rounds?.length !== Game.SET ? 'Draw all 5 shapes to get on today’s board.' : day === today() ? 'Adding you to today’s board…' : '';
  if (run.board) Names.ask(spot);
}
// At most 200 points per line, so the server scores exactly what was scored here.
const thin = s => s.length <= 200 ? s : Array.from({ length: 200 }, (_, i) => s[Math.round(i * (s.length - 1) / 199)]);
function showPlays() { const spot = $('plays'); if (spot && playCount) spot.textContent = `▶ ${playCount} plays`; }
const allGames = '<a class="games" href="/">🎮 All games</a>';

// ---------- home ----------
function home() {
  const d = load(), day = today(), runs = d.runs[day] || {}, mine = runs[level], h = played(d, level);
  const before = h.find(r => r.day < day), weekend = Game.isWeekend(day), sofar = d.progress[day]?.[level]?.length || 0;
  const more = usedUp(level) ? '<p class="box center">That’s your set for this visit. Take a break and come back for 5 more.</p>' : '<button class="q" data-do="more">Play 5 more shapes</button>';
  screen(`<div class="row top"><button class="li" data-do="account"><span>${esc(Club.name())}</span><span class="edit">✏️ Edit</span></button>${allGames}</div>
    <h1>${weekend ? 'Picture day 🎨' : 'Pick a level'}</h1>
    <p class="soft">${nice(day)} · 5 new shapes in each level, every day</p>
    ${chips()}
    ${mine
      ? `<p class="soft">Today’s score</p><p class="big">${pct(mine.score)}</p><button data-do="see">See result and share</button>${more}`
      : `${board('small', '? ? ?')}<button data-do="play">${sofar ? `Continue · shape ${sofar + 1} of 5` : `Play today’s 5 · ${LEVELS[level].name}`}</button>`}
    <button class="link" data-do="code">Have a friend’s code?</button>
    <p class="soft" id="plays"></p>
    <div class="stats"><div><b>🔥 ${streak(d)}</b>day streak</div><div><b>${before ? Math.round(before.score) + '%' : '–'}</b>last time</div><div><b>${h.length ? Math.round(Math.max(...h.map(r => r.score))) + '%' : '–'}</b>best</div></div>`,
    { tab: 'home', help: true });
  showPlays();
  submit(day, level);
  on({
    level: el => { level = el.dataset.level; home(); },
    see: () => result(day, level),
    play: () => playSet({ day, level, daily: true }),
    more: () => playSet({ day, level, daily: false }),
    code: enterCode, account
  });
}

// ---------- account ----------
// Only the browser option works today. The other two are shown so players know what is planned.
function account() {
  const d = load();
  screen(`<h1>Play without an account</h1><p class="soft">Nothing to sign up for. You get a random name, saved in this browser. Change it here.</p>
    <input id="name" maxlength="12" aria-label="Your nickname">
    <p class="soft">This name shows on the <a href="/leaderboards/">leaderboards</a> and on links you share.</p>
    <div class="box"><b>✅ Guest · on now</b><br>Free and instant. Clearing this browser or changing phone loses your history.</div>
    <div class="box"><b>🌍 Board for everyone · on now</b><br>Finish all 5 shapes and your first score of the day appears there.</div>
    <div class="box soft"><b>🔑 Google sign-in · coming later, optional</b><br>Keep your history on any device. You will never need it to play.</div>
    <button class="link" data-do="clear">Clear my data</button>`, { bar: 'You', close: home });
  nameBox();
  on({ clear: clearData });
}
const clearData = () => confirmBox('Clear your data?', 'Scores, streak, name and friends on this device will be deleted. This cannot be undone. Entries already on the public board stay.', 'Delete everything', 'Keep it', () => { try { localStorage.removeItem(KEY); localStorage.removeItem('qpc-community'); } catch {} welcome(); });

// ---------- a round ----------
function leave(resume) {
  confirmBox('Leave this round?', 'Finished shapes are kept for today’s set. This one starts again.', 'Go to Home', 'Keep playing', home, resume);
}

// Keeps a finished shape, and closes the set once all five are done.
function keep(set, strokes) {
  const r = Game.review(strokes, set.shapes[set.rounds.length]);
  set.rounds.push({ score: r.score, strokes });
  if (set.daily) { const d = load(); (d.progress[set.day] ||= {})[set.level] = set.rounds; save(d); }
  if (set.rounds.length === Game.SET) close(set);
  return r;
}
function close(set) {
  const d = load(), lv = set.level;
  if (set.daily) {
    (d.runs[set.day] ||= {})[lv] ||= { score: average(set.rounds), rounds: set.rounds, late: set.day !== today() };
    delete d.progress[set.day]?.[lv];
  } else d.next[lv] = ((d.next[lv] || 0) + Game.SET) % Game.POOL;
  save(d);
  useUp(lv);
  if (set.daily) submit(set.day, lv);
}
const total = set => !set.daily ? extraResult(set) : set.friend ? versus(set.friend) : result(set.day, set.level, true);

// Stops the set wherever the player is. A shape with one attempt drawn still counts.
function finishNow(set, pending = [], resume) {
  const count = set.rounds.length + (pending.length ? 1 : 0);
  const end = () => {
    stopTimers();
    if (!count) return home();
    if (pending.length) keep(set, pending);
    if (set.rounds.length < Game.SET) close(set);
    total(set);
  };
  if (!count || !set.daily || set.rounds.length === Game.SET) return end();
  confirmBox('Finish now?', `Your score for today is the average of the ${plural(count, 'shape')} you drew. You can’t add more to it.`, 'Finish', 'Keep playing', end, resume);
}

// set: { day, level, daily, friend }. Today's set resumes where it was left.
function playSet(set) {
  const d = load(), from = d.next[set.level] || 0;
  set.shapes = set.daily ? Game.set(set.day, set.level) : Array.from({ length: Game.SET }, (_, i) => Game.pool(set.level, from + i));
  set.rounds = set.daily ? [...(d.progress[set.day]?.[set.level] || [])] : [];
  // One game, one play: resuming or restarting the same set is not counted again.
  if (!set.rounds.length) tell('play', set.daily ? `${set.day}:${set.level}` : `${today()}:${set.level}:x${from}`);
  round(set);
}

function round(set) {
  const lv = set.level, i = set.rounds.length, shape = set.shapes[i], strokes = [];
  const bar = `${LEVELS[lv].name} · shape ${i + 1} of ${Game.SET}`;
  let left = LEVELS[lv].look;

  const stop = '<button class="link" data-do="stop">Finish now</button>';
  // The countdown waits while a question is on screen.
  const resume = () => later(tick, 1000);
  const tick = () => { if (--left) { $('count').textContent = left; later(tick, 1000); } else draw(); };
  screen(`${dots(1)}<h1>Remember this shape</h1><p class="soft">It disappears in <b id="count">${left}</b></p>${board()}<p class="soft">Then you get two attempts at drawing it.</p>${stop}`,
    { bar, close: () => { stopTimers(); leave(resume); } });
  inRound = true;
  line(ctx(), shape);
  on({ stop: () => { stopTimers(); finishNow(set, [], resume); } });
  later(tick, 1000);

  function draw(note = '') {
    const n = strokes.length + 1;
    screen(`${dots(n + 1)}<h1>${n === 1 ? 'Draw it from memory' : 'Try it once more'}</h1>
      <p class="soft">${n === 1 ? 'Attempt 1 of 2. One line, then lift your finger.' : 'Attempt 2 of 2. Get closer to the original; your better attempt counts.'}</p>
      ${board('', 'Draw here')}<p role="alert"><b>${note}</b></p>${stop}`, { bar, close: () => leave() });
    inRound = true;
    on({ stop: () => finishNow(set, strokes) });
    listen(s => {
      if (s.length < 8 || Score.length(s) < 150) return draw('That line was too short. Draw the whole shape.');
      strokes.push(thin(s).map(q => ({ x: Math.round(q.x), y: Math.round(q.y) })));
      if (strokes.length === 1) return draw();
      roundResult(set, keep(set, strokes));
    });
  }

}

// The original in grey, anything missed in orange, and the attempts laid over it.
function drawReview(c, r) {
  line(c, r.outline, '#bbb7c4');
  c.strokeStyle = '#ff9f1c'; c.lineWidth = 18; c.lineCap = 'round';
  r.miss.forEach((m, i) => { if (m && r.miss[i + 1]) { c.beginPath(); c.moveTo(r.outline[i].x, r.outline[i].y); c.lineTo(r.outline[i + 1].x, r.outline[i + 1].y); c.stroke(); } });
  r.laid.forEach((p, i) => line(c, p, ['#2563eb', '#e11d48'][i]));
}
const legend = r => `<p class="soft key"><i style="background:#bbb7c4"></i>Original<i style="background:#2563eb"></i>Attempt 1${r.laid[1] ? '<i style="background:#e11d48"></i>Attempt 2' : ''}${r.miss.length ? '<i style="background:#ff9f1c"></i>Missed' : ''}</p>`;

function roundResult(set, r) {
  const n = set.rounds.length, last = n === Game.SET;
  const both = r.scores.map((s, i) => `Attempt ${i + 1}: ${Math.round(s)}%`).join(' · ');
  screen(`<p class="big">${pct(r.score)}</p><h1>${r.note}</h1><p class="soft">${both}${r.laid[1] ? ' · best one counts' : ''}</p>${board()}${legend(r)}
    <button data-do="next">${last ? 'See my total' : `Next shape (${n + 1} of ${Game.SET})`}</button>${last ? '' : '<button class="link" data-do="stop">Finish now</button>'}`,
    { bar: `Shape ${n} of ${Game.SET}`, close: home });
  drawReview(ctx(), r);
  on({ next: () => last ? total(set) : round(set), stop: () => finishNow(set) });
}

// Five small boards, one per shape.
const tiles = rounds => `<div class="tiles">${rounds.map(r => `<figure><canvas width="600" height="600"></canvas><figcaption>${Math.round(r.score)}%</figcaption></figure>`).join('')}</div>`;
function paint(rounds, shapes) {
  $('main').querySelectorAll('.tiles canvas').forEach((el, i) => drawReview(el.getContext('2d'), Game.review(rounds[i].strokes, shapes[i])));
}

function extraResult(set) {
  const score = average(set.rounds);
  screen(`<p class="big">${pct(score)}</p><h1>${verdict(score)}</h1>${tiles(set.rounds)}
    <p class="box center">This was an extra set, so it is <b>not on the board</b>. Only your first set of the day counts.</p>
    <p class="box center">That’s your set for this visit. Take a break and come back for 5 more.</p><button data-do="board">See today’s board</button><button class="q" data-do="home">Done</button>`, { bar: 'Extra set', close: home });
  paint(set.rounds, set.shapes);
  on({ home, board: friends });
}

// ---------- results ----------
function result(day, lv, fresh = false) {
  const d = load(), run = d.runs[day][lv], h = played(d, lv);
  const best = fresh && h.length > 1 && run.score > Math.max(...h.filter(r => r.day !== day).map(r => r.score));
  const rounds = roundsOf(run);
  screen(`<p class="big">${pct(run.score)}</p><h1>${verdict(run.score)}</h1>${tiles(rounds)}
    <p class="soft">${best ? '🎉 New personal best · ' : ''}${nice(day)} · ${LEVELS[lv].name} · 🔥 ${streak(d)}</p>
    <p class="soft" id="rank" role="status"></p>
    <button data-do="share">Challenge a friend</button><button class="q" data-do="mine">See my scores</button>`,
    { bar: 'Your result', close: home });
  showRank(day, lv);
  submit(day, lv);
  paint(rounds, Game.set(day, lv));
  on({ share: () => share(day, lv), mine: () => { level = lv; mine(); } });
}

function share(day, lv) {
  const d = load(), run = d.runs[day][lv], code = encode(day, lv, run.score);
  const online = location.protocol.startsWith('http');
  const link = () => { const d = load(); return `${location.origin}${location.pathname}#${code.replace('-', '')}${d.name ? '.' + encodeURIComponent(d.name) : ''}`; };
  screen(`<div class="box center"><b>${LEVELS[lv].name.toUpperCase()} · ${nice(day)}</b><p class="big">${pct(run.score)}</p><p>Average of ${plural(roundsOf(run).length, 'shape')}. Can you beat me?</p></div>
    <div class="box center">Your code<p class="code">${code}</p></div>
    <input id="name" maxlength="12" aria-label="Your nickname">
    ${online ? '<button data-do="link">Share link</button>' : ''}<button class="${online ? 'q' : ''}" data-do="copy">Copy code</button>
    <p class="soft" id="note" role="status"></p>`, { bar: 'Challenge', close: () => result(day, lv) });
  nameBox();
  const copy = async (text, done) => {
    try { await navigator.clipboard.writeText(text); $('note').textContent = done; }
    catch { $('note').textContent = text; }
  };
  on({
    copy: () => copy(code, 'Code copied.'),
    link: async () => {
      const text = `🖨️ I’m ${pct(run.score)} photocopier (${LEVELS[lv].name}). Can you beat me?`;
      if (navigator.share) {
        try { await navigator.share({ text, url: link() }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      copy(`${text} ${link()}`, 'Link copied. Paste it to a friend.');
    }
  });
}

// ---------- friends ----------
function enterCode(message = '') {
  screen(`<h1>Enter their code</h1><input id="code" class="code" maxlength="8" autocomplete="off" autocapitalize="characters" aria-label="Friend’s code" placeholder="ABC-DEF">
    <p class="soft">6 letters and numbers. Capitals do not matter.</p><button data-do="open">Open challenge</button><p role="alert"><b>${message}</b></p>`,
    { bar: 'Friend’s code', close: home });
  const open = () => challenge($('code').value, '');
  $('code').onkeydown = e => { if (e.key === 'Enter') open(); };
  on({ open });
}

function challenge(text, nickname) {
  const c = decode(text);
  if (!c || c.day > shift(today(), 1)) return enterCode('That code doesn’t work. Check the letters.');
  if (c.day < shift(today(), -1)) return expired();
  const d = load(), friend = { ...c, name: cleanName(nickname) || 'A friend' };
  const mine = d.runs[c.day]?.[c.level];
  if (mine && d.name && friend.name === d.name && encode(c.day, c.level, mine.score) === c.code) return result(c.day, c.level);
  const list = ((d.friends[c.day] ||= {})[c.level] ||= []);
  if (!list.some(f => f.name === friend.name && f.score === friend.score)) list.push({ name: friend.name, score: friend.score });
  save(d);
  level = c.level;
  if (mine) return versus(friend);
  screen(`<div class="push emoji">⚔️</div><h1>${esc(friend.name)} scored ${pct(c.score)}</h1>
    <p class="soft"><b>${LEVELS[c.level].name}</b> · the same shapes, ${LEVELS[c.level].look} seconds each to memorise. Can you beat it?</p>
    <button class="push" data-do="go">Accept challenge</button><button class="q" data-do="how">How does it work?</button>`, { close: home });
  on({ go: () => playSet({ day: c.day, level: c.level, daily: true, friend }), how: () => learn(() => challenge(c.code, nickname)) });
}

function expired() {
  screen(`<div class="push emoji">⌛</div><h1>This challenge has expired</h1><p class="soft">Codes work on their day and the next. Play today’s shapes and send your own.</p>
    <button class="push" data-do="home">Go to Home</button>`, { close: home });
  on({ home });
}

function versus(f) {
  const run = load().runs[f.day][f.level], gap = Math.abs(f.score - run.score);
  screen(`<h1>${gap < 0.05 ? 'A dead heat' : f.score > run.score ? `${esc(f.name)} wins by ${gap.toFixed(1)}` : `You win by ${gap.toFixed(1)}`}</h1>
    <div class="stats"><div><b>${pct(f.score)}</b>${esc(f.name)}</div><div><b>${pct(run.score)}</b>You</div></div>
    ${tiles(roundsOf(run))}<p class="soft">Your shapes</p>
    <button class="push" data-do="back">Send my score back</button><button class="q" data-do="open">Open the board</button>`, { bar: 'Result', close: home });
  paint(roundsOf(run), Game.set(f.day, f.level));
  on({ back: () => share(f.day, f.level), open: () => { level = f.level; friends(); } });
}

function friends() {
  const d = load(), day = today(), mine = d.runs[day]?.[level], lv = level;
  const rows = [...(d.friends[day]?.[level] || []), ...(mine ? [{ name: 'You', score: mine.score, me: true }] : [])].sort((a, b) => b.score - a.score);
  screen(`${chips()}<p class="soft"><b>🌍 Everyone today</b></p><p class="soft">${!mine ? 'Finish all 5 of today’s shapes to get on this board.' : mine.rounds?.length !== Game.SET ? 'You finished early, so today’s set is not on this board.' : 'Your first set of the day is the one that counts.'}</p>
    <div id="everyone"><p class="soft">Loading…</p></div>
    <p class="soft"><b>🎮 Most games played</b></p><div id="most"><p class="soft">Loading…</p></div>
    <p class="soft"><b>👥 Friends</b></p>
    ${rows.some(r => !r.me) ? rows.map((r, i) => entry(i, r.name, r.score, r.me)).join('') : '<p class="soft">Open a friend’s link or code and they appear here.</p>'}
    <button data-do="go">${mine ? 'Challenge a friend' : 'Play today’s 5'}</button><button class="link" data-do="code">Enter a friend’s code</button>`,
    { bar: 'Today’s board', tab: 'board' });
  on({ level: el => { level = el.dataset.level; friends(); }, go: () => mine ? share(day, level) : home(), code: enterCode });
  everyone(day, lv);
}
const entry = (i, name, score, me) => `<div class="li ${me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + ' ·'} ${esc(name)}</span><span>${pct(score)}</span></div>`;
async function everyone(day, lv) {
  await submit(day, lv);
  const data = await Club.board('photocopier', day);
  const spot = $('everyone');
  if (!spot || lv !== level) return;
  $('most').innerHTML = data?.players?.slice(0, 5).map((p, i) => `<div class="li ${p.me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + ' ·'} ${esc(p.nick)}${p.me ? ' (you)' : ''}</span><span>${p.played} played</span></div>`).join('') || '<p class="soft">No games yet.</p>';
  const board = data?.scores?.[lv];
  if (!board) return void (spot.innerHTML = '<p class="soft">The board could not be loaded.</p>');
  spot.innerHTML = (board.top.map((r, i) => entry(i, r.me ? `${r.nick} (you)` : r.nick, r.score, r.me)).join('') || '<p class="soft">Nobody yet. Be the first.</p>')
    + (board.rank > 20 ? `<p class="soft">You are #${board.rank} of ${board.of}.</p>` : '');
}

// ---------- my scores ----------
function mine() {
  const d = load(), h = played(d, level);
  const week = [6, 5, 4, 3, 2, 1, 0].map(n => d.runs[shift(today(), -n)]?.[level]?.score);
  screen(`${chips()}
    <div class="stats"><div><b>${h.length ? Math.round(Math.max(...h.map(r => r.score))) + '%' : '–'}</b>best</div><div><b>${h.length ? Math.round(h.reduce((s, r) => s + r.score, 0) / h.length) + '%' : '–'}</b>average</div><div><b>${h.length}</b>played</div><div><b>🔥 ${streak(d)}</b>streak</div></div>
    <div class="box">Last 7 days<div class="bars">${week.map(s => s === undefined ? '<i class="none" style="height:4px"></i>' : `<i style="height:${Math.max(s, 5)}%"></i>`).join('')}</div></div>
    ${h.map(r => `<button class="li" data-do="day" data-day="${r.day}"><span>${nice(r.day)}</span><span>${pct(r.score)} ›</span></button>`).join('') || '<p class="soft">Play a round and it shows up here.</p>'}
    <button class="link" data-do="account">Saved in this browser only. What does that mean?</button>`, { bar: 'My scores', tab: 'mine' });
  on({ level: el => { level = el.dataset.level; mine(); }, day: el => pastDay(el.dataset.day), account });
}

function pastDay(day) {
  const run = load().runs[day][level], rounds = roundsOf(run);
  screen(`<p class="big">${pct(run.score)}</p><h1>${verdict(run.score)}</h1>${tiles(rounds)}<p class="soft">${nice(day)} · ${LEVELS[level].name}</p>`, { bar: 'Past result', close: mine });
  paint(rounds, Game.set(day, level));
}

// ---------- start ----------
$('help').onclick = () => learn(home);
$('tabs').querySelectorAll('button').forEach(b => b.onclick = () => ({ home, board: friends, mine })[b.dataset.tab]());
$('ask').addEventListener('cancel', e => e.preventDefault());

function start() {
  const [code, ...name] = location.hash.slice(1).split('.');
  if (code) {
    window.history.replaceState(null, '', location.pathname + location.search);
    let nickname = ''; try { nickname = decodeURIComponent(name.join('.')); } catch {}
    return challenge(code, nickname);
  }
  load().seen ? home() : welcome();
}
tell('visit');
addEventListener('hashchange', () => { if (location.hash && !inRound) start(); });
start();
