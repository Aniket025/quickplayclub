// Screens. Everything is saved in this browser only; nothing is sent anywhere.
const $ = id => document.getElementById(id);
const { LEVELS, encode, decode } = Game;
const KEY = 'photocopier';
const load = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} return { runs: {}, friends: {}, name: '', ...d }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

const today = () => new Date().toLocaleDateString('en-CA');
const shift = (iso, n) => Game.isoDay(Game.dayNumber(iso) + n);
const nice = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cleanName = s => String(s).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
const pct = s => s.toFixed(1) + '%';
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
const key = '<p class="soft key"><i style="background:#2563eb"></i>Copy 1<i style="background:#e11d48"></i>Copy 2</p>';
const ctx = () => $('main').querySelector('canvas').getContext('2d');
function line(c, p, colour = '#17161a') {
  c.strokeStyle = colour; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
}
function showCopies(strokes) { const c = ctx(); line(c, strokes[0], '#2563eb'); line(c, strokes[1], '#e11d48'); }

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
    <p class="soft">Draw the same shape twice. See how alike your two drawings are.</p>
    <p class="soft"><b>No sign-up. Free.</b> Your scores stay in this browser.</p>
    <button class="push" data-do="how">Show me how</button><button class="q" data-do="skip">Skip</button><p class="soft"><a href="/">Quick Play Club</a></p>`);
  on({ how: () => learn(home), skip: () => { seen(); home(); } });
}
const seen = () => { const d = load(); d.seen = true; save(d); };

function learn(next) {
  screen(`<h1>Try the board</h1>${board('', 'Draw any line here')}
    <div class="box">① Press and draw <b>one line</b><br>② <b>Lifting your finger ends it.</b> There is no undo<br>③ Start anywhere, go either way. Size matters, position does not</div>
    <p class="soft">In a game: look at a shape, then draw it twice from memory. The score compares your two drawings. Each must still look like the shape.</p>
    <button class="push" data-do="ok">Got it</button><button class="link" data-do="clear">Clear my data</button>`,
    { bar: 'How to play', close: () => { seen(); next(); } });
  listen(() => {});
  on({
    ok: () => { seen(); next(); },
    clear: clearData
  });
}

// ---------- home ----------
function home() {
  const d = load(), day = today(), runs = d.runs[day] || {}, mine = runs[level], h = played(d, level);
  const before = h.find(r => r.day < day), weekend = Game.isWeekend(day);
  screen(`<button class="li" data-do="account"><span>👤 ${d.name ? esc(d.name) : 'Guest'} · saved in this browser</span><span>›</span></button>
    <h1>${weekend ? 'Picture day 🎨' : 'Pick a level'}</h1>
    <p class="soft">${nice(day)} · ${weekend ? 'today’s shapes are things you know' : 'a new shape in each, every day'}</p>
    ${chips()}
    ${mine
      ? `<p class="soft">Today’s score</p><p class="big">${pct(mine.score)}</p><button data-do="see">See result and share</button>`
      : `${board('small', '? ? ?')}<button data-do="play">Play ${LEVELS[level].name}</button>`}
    <button class="q" data-do="practice">Practice: endless shapes</button>
    <button class="link" data-do="code">Have a friend’s code?</button>
    <div class="stats"><div><b>🔥 ${streak(d)}</b>day streak</div><div><b>${before ? Math.round(before.score) + '%' : '–'}</b>last time</div><div><b>${h.length ? Math.round(Math.max(...h.map(r => r.score))) + '%' : '–'}</b>best</div></div>`,
    { tab: 'home', help: true });
  $('main').insertAdjacentHTML('beforeend', '<p class="soft"><a href="/">← More from Quick Play Club</a></p>');
  on({
    level: el => { level = el.dataset.level; home(); },
    see: () => result(day, level),
    play: () => round({ day, level, scored: true }),
    practice, code: enterCode, account
  });
}

// ---------- account ----------
// Only the browser option works today. The other two are shown so players know what is planned.
function account() {
  const d = load();
  screen(`<h1>Play without an account</h1><p class="soft">Nothing to sign up for. Scores, streak and friends are saved in this browser.</p>
    <input id="name" maxlength="12" placeholder="Your nickname (optional)" aria-label="Your nickname" value="${esc(d.name)}">
    <p class="soft">Friends see your nickname on links you share.</p>
    <div class="box"><b>✅ Guest · on now</b><br>Free and instant. Clearing this browser or changing phone loses your history.</div>
    <div class="box soft"><b>🏆 Board for everyone · coming later</b><br>Compare with other players, still without signing up.</div>
    <div class="box soft"><b>🔑 Google sign-in · coming later, optional</b><br>Keep your history on any device. You will never need it to play.</div>
    <button class="link" data-do="clear">Clear my data</button>`, { bar: 'You', close: home });
  $('name').oninput = () => { d.name = cleanName($('name').value); save(d); };
  on({ clear: clearData });
}
const clearData = () => confirmBox('Clear your data?', 'Scores, streak, nickname and friends on this device will be deleted. This cannot be undone.', 'Delete everything', 'Keep it', () => { try { localStorage.removeItem(KEY); } catch {} welcome(); });

// ---------- a round ----------
function leave() {
  confirmBox('Leave this round?', 'Nothing is scored. You can start again from Home.', 'Go to Home', 'Keep playing', home);
}

// mode: { day, level, scored, seed, friend }
function round(mode) {
  const lv = mode.level, shape = mode.seed ? Game.generate(mode.seed, lv) : Game.daily(mode.day, lv);
  const bar = `${mode.scored ? '' : 'Practice · '}${LEVELS[lv].name}`, strokes = [];
  let left = LEVELS[lv].look;

  screen(`${dots(1)}<h1>Remember this shape</h1><p class="soft">It disappears in <b id="count">${left}</b></p>${board()}<p class="soft">Next you draw it twice, from memory.</p>`, { bar, close: leave });
  inRound = true;
  line(ctx(), shape);
  const tick = () => { if (--left) { $('count').textContent = left; later(tick, 1000); } else draw(); };
  later(tick, 1000);

  function draw(note = '') {
    const n = strokes.length + 1;
    screen(`${dots(n + 1)}<h1>${n === 1 ? 'Draw it from memory' : 'Now draw the same again'}</h1>
      <p class="soft">${n === 1 ? 'One line. Lift your finger to finish.' : 'Match your first copy. It stays hidden.'}</p>
      ${board('', 'Draw here')}<p role="alert"><b>${note}</b></p>`, { bar: `${bar} · copy ${n} of 2`, close: leave });
    inRound = true;
    listen(s => {
      if (s.length < 8 || Score.length(s) < 300) return draw('That line was too short. Draw the whole shape.');
      strokes.push(s.map(q => ({ x: Math.round(q.x), y: Math.round(q.y) })));
      if (strokes.length === 1) return draw();
      finish();
    });
  }

  function finish() {
    const score = Score.match(strokes[0], strokes[1]);
    if (!strokes.every(s => Game.looksLike(s, shape))) return rejected(shape, strokes, mode);
    if (!mode.scored) return practiceResult(score, strokes, mode);
    const d = load();
    d.runs[mode.day] ||= {};
    d.runs[mode.day][lv] ||= { score, strokes, late: mode.day !== today() };
    save(d);
    mode.friend ? versus(mode.friend) : result(mode.day, lv, true);
  }
}

function rejected(shape, strokes, mode) {
  screen(`<h1>That didn’t look like the shape</h1><p class="soft">This try doesn’t count. The shape is in grey.</p>${board()}${key}
    <button class="push" data-do="again">Try again</button><button class="q" data-do="home">Go to Home</button>`, { bar: 'Not counted', close: home });
  const c = ctx(); line(c, shape, '#d5d2da'); showCopies(strokes);
  on({ again: () => round(mode), home });
}

// ---------- results ----------
function result(day, lv, fresh = false) {
  const d = load(), run = d.runs[day][lv], h = played(d, lv);
  const best = fresh && h.length > 1 && run.score > Math.max(...h.filter(r => r.day !== day).map(r => r.score));
  screen(`<p class="big">${pct(run.score)}</p><h1>${verdict(run.score)}</h1>${board()}${key}
    <p class="soft">${best ? '🎉 New personal best · ' : ''}${nice(day)} · ${LEVELS[lv].name} · 🔥 ${streak(d)}</p>
    <button data-do="share">Challenge a friend</button><button class="q" data-do="mine">See my scores</button>`,
    { bar: 'Your result', close: home });
  showCopies(run.strokes);
  on({ share: () => share(day, lv), mine: () => { level = lv; mine(); } });
}

function share(day, lv) {
  const d = load(), run = d.runs[day][lv], code = encode(day, lv, run.score);
  const online = location.protocol.startsWith('http');
  const link = () => `${location.origin}${location.pathname}#${code.replace('-', '')}${d.name ? '.' + encodeURIComponent(d.name) : ''}`;
  screen(`<div class="box center"><b>${LEVELS[lv].name.toUpperCase()} · ${nice(day)}</b><p class="big">${pct(run.score)}</p>${board('small')}<p>Can you beat me?</p></div>
    <div class="box center">Your code<p class="code">${code}</p></div>
    <input id="name" maxlength="12" placeholder="Your nickname (optional)" aria-label="Your nickname" value="${esc(d.name)}">
    ${online ? '<button data-do="link">Share link</button>' : ''}<button class="${online ? 'q' : ''}" data-do="copy">Copy code</button>
    <p class="soft" id="note" role="status"></p>`, { bar: 'Challenge', close: () => result(day, lv) });
  showCopies(run.strokes);
  $('name').oninput = () => { d.name = cleanName($('name').value); save(d); };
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
    <p class="soft"><b>${LEVELS[c.level].name}</b> · same shape, ${LEVELS[c.level].look} seconds to memorise, two copies. Can you beat it?</p>
    <button class="push" data-do="go">Accept challenge</button><button class="q" data-do="how">How does it work?</button>`, { close: home });
  on({ go: () => round({ day: c.day, level: c.level, scored: true, friend }), how: () => learn(() => challenge(c.code, nickname)) });
}

function expired() {
  screen(`<div class="push emoji">⌛</div><h1>This challenge has expired</h1><p class="soft">Codes work on their day and the next. Play today’s shape and send your own.</p>
    <button class="push" data-do="home">Go to Home</button>`, { close: home });
  on({ home });
}

function versus(f) {
  const run = load().runs[f.day][f.level], gap = Math.abs(f.score - run.score);
  screen(`<h1>${gap < 0.05 ? 'A dead heat' : f.score > run.score ? `${esc(f.name)} wins by ${gap.toFixed(1)}` : `You win by ${gap.toFixed(1)}`}</h1>
    <div class="stats"><div><b>${pct(f.score)}</b>${esc(f.name)}</div><div><b>${pct(run.score)}</b>You</div></div>
    ${board()}<p class="soft">Your two copies</p>
    <button class="push" data-do="back">Send my score back</button><button class="q" data-do="open">Open the board</button>`, { bar: 'Result', close: home });
  showCopies(run.strokes);
  on({ back: () => share(f.day, f.level), open: () => { level = f.level; friends(); } });
}

function friends() {
  const d = load(), day = today(), mine = d.runs[day]?.[level];
  const rows = [...(d.friends[day]?.[level] || []), ...(mine ? [{ name: 'You', score: mine.score, me: true }] : [])].sort((a, b) => b.score - a.score);
  const others = rows.some(r => !r.me);
  screen(`${chips()}<p class="soft">Friends whose link or code you opened today</p>
    ${rows.map((r, i) => `<div class="li ${r.me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + ' ·'} ${esc(r.name)}</span><span>${pct(r.score)}</span></div>`).join('')}
    ${others ? '<p class="soft">Resets every day with the new shape.</p>' : `<div class="push emoji">👥</div><h1>${mine ? 'Just you so far' : 'Nobody yet'}</h1><p class="soft">Send a challenge. When a friend sends their code back, open it and they appear here.</p>`}
    <button class="push" data-do="go">${mine ? 'Challenge a friend' : 'Play to join the board'}</button><button class="link" data-do="code">Enter a friend’s code</button>`,
    { bar: 'Today’s board', tab: 'board' });
  $('main').insertAdjacentHTML('beforeend', '<p class="soft">Friends only for now. A board for everyone is coming later.</p>');
  on({ level: el => { level = el.dataset.level; friends(); }, go: () => mine ? share(day, level) : home(), code: enterCode });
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
  const run = load().runs[day][level];
  screen(`<p class="big">${pct(run.score)}</p><h1>${verdict(run.score)}</h1>${board()}${key}<p class="soft">${nice(day)} · ${LEVELS[level].name}</p>`, { bar: 'Past result', close: mine });
  showCopies(run.strokes);
}

// ---------- practice ----------
function practice() {
  const seed = 'practice' + Math.random();
  screen(`${chips()}${board()}<p class="soft">Not scored. You get the level’s look time, then draw it twice.</p>
    <button data-do="go">Draw this one</button><button class="q" data-do="next">Another shape</button>`, { bar: 'Practice', close: home });
  line(ctx(), Game.generate(seed, level));
  on({
    level: el => { level = el.dataset.level; practice(); },
    next: practice,
    go: () => round({ level, seed, scored: false })
  });
}

function practiceResult(score, strokes, mode) {
  screen(`<p class="big">${pct(score)}</p><h1>${verdict(score)}</h1>${board()}${key}<p class="soft">Practice. Nothing is saved.</p>
    <button data-do="next">Another shape</button><button class="q" data-do="again">Same shape again</button>`, { bar: 'Practice result', close: home });
  showCopies(strokes);
  on({ next: practice, again: () => round(mode) });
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
addEventListener('hashchange', () => { if (location.hash && !inRound) start(); });
start();
