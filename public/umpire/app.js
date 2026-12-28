// Screens. Play is saved in this browser. Play counts and today's finished over are sent for the public board.
const $ = id => document.getElementById(id);
const { BALLS, LIMIT, KINDS } = Umpire;
const KEY = 'umpire';
const load = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} return { days: {}, seen: false, ...d }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const today = () => new Date().toLocaleDateString('en-CA');
const nice = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => n.toLocaleString('en-IN');
const allGames = '<a class="games" href="/">🎮 All games</a>';

let frame = 0, live = null;
const stop = () => { cancelAnimationFrame(frame); live = null; };

function screen(html, { bar = 'Third Umpire', close = null } = {}) {
  stop();
  $('bar').textContent = bar;
  $('back').style.visibility = close ? 'visible' : 'hidden';
  $('back').onclick = close;
  $('main').innerHTML = html;
  $('main').scrollTop = 0;
}
function on(actions) {
  $('main').querySelectorAll('[data-do]').forEach(el => el.onclick = () => actions[el.dataset.do](el));
}
const picture = (label) => `<div class="pic"><canvas width="600" height="520" aria-label="${label}"></canvas></div>`;
const paint = () => $('main').querySelector('canvas').getContext('2d');

// ---------- home ----------
function streak(d) {
  const back = iso => new Date(Date.parse(iso) - 86400000).toISOString().slice(0, 10);
  let day = today(), n = 0;
  if (!d.days[day]?.done) day = back(day);
  while (d.days[day]?.done) { n++; day = back(day); }
  return n;
}
function home() {
  const d = load(), day = today(), mine = d.days[day], all = Object.values(d.days).filter(r => r.done);
  const sofar = mine?.calls.length || 0;
  screen(`<div class="row">${allGames}</div>
    <div class="emoji">🏏</div>
    <h1>You’re the Third Umpire</h1>
    <p class="soft">${nice(day)} · ${BALLS} close calls, the same for everyone</p>
    <div class="box">📺 <b>Review:</b> the replay plays once, then you decide<br>🔮 <b>What next?</b> it freezes, you predict<br>⏱ No rush, but quicker calls score more</div>
    ${mine?.done
      ? `<p class="soft">Today’s score</p><p class="big">${num(mine.done.score)}</p><button data-do="see">See result and share</button><button class="q" data-do="practice">Practice over (not ranked)</button>`
      : `<button data-do="play">${sofar >= BALLS ? 'See my result' : sofar ? `Continue · ball ${sofar + 1} of ${BALLS}` : 'Play today’s 10 balls'}</button>${d.seen ? '' : '<p class="soft">You get one practice ball first.</p>'}`}
    <button class="q" data-do="board">🏆 Today’s board</button>
    <label class="soft">Your name on the board<input id="name" maxlength="12"></label>
    <div class="stats"><div><b>🔥 ${streak(d)}</b>day streak</div><div><b>${all.length}</b>overs</div><div><b>${all.length ? num(Math.max(...all.map(r => r.done.score))) : '–'}</b>best</div></div>`);
  const box = $('name');
  box.value = Club.chosen(); box.placeholder = Club.placeholder();
  box.oninput = () => Club.rename(box.value.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12));
  box.onchange = () => Club.saveName();
  submit(day);
  on({ play: start, see: () => summary(day, mine.calls), practice: () => over(today(), 1 + Math.floor(Math.random() * 1e6)), board });
}

// ---------- an over ----------
function start() {
  const d = load();
  if (d.seen) return over(today(), 0);
  // One easy, unscored ball to learn the buttons.
  review({ kind: 'runout', answer: 0, margin: 26, at: 2000, p: 0.5 }, 'Practice ball', () => {}, () => {
    const d = load(); d.seen = true; save(d); over(today(), 0);
  }, 'Start the over');
}

// n is 0 for today's over, which is saved ball by ball; anything else is practice.
function over(day, n) {
  const balls = Umpire.set(day, n), daily = n === 0;
  const calls = daily ? load().days[day]?.calls || [] : [];
  Club.played('umpire', `${day}:${daily ? 0 : n}`);
  const keep = () => {
    if (!daily) return;
    const d = load(); d.days[day] = { ...d.days[day], calls }; save(d);
  };
  const next = () => {
    if (calls.length >= BALLS) {
      if (daily) { const d = load(); d.days[day] = { calls, done: Umpire.result(balls, calls) }; save(d); }
      return summary(day, calls, n);
    }
    const i = calls.length;
    review(balls[i], `Ball ${i + 1} of ${BALLS}`, call => {
      // The ball is used up once its replay starts, so reloading cannot show it again.
      calls[i] = call; keep();
    }, next, i + 1 === BALLS ? 'See my result' : 'Next ball →', balls, calls, i);
  };
  next();
}

const bars = (balls, calls, now) => `<div class="dots">${balls.map((b, i) =>
  `<i class="${i === now ? 'now' : i < calls.length ? Umpire.points(b, calls[i]) ? 'on' : 'no' : ''}"></i>`).join('')}</div>`;

// One ball: the replay, the call, then what really happened.
function review(ball, label, record, next, nextLabel, balls, calls, i) {
  const kind = KINDS[ball.kind], predict = kind.type === 'next';
  screen(`${balls ? bars(balls, calls, i) : ''}
    <p class="soft">${predict ? '🔮 What happens next?' : `📺 Review · ${kind.name}`}</p><h1>${kind.ask}</h1>${picture('Replay')}
    <p class="soft" id="say">${kind.hint} It plays once.</p>
    <button class="push" id="go">▶ Watch</button>
    <div class="calls push" hidden>${kind.options.map((o, n) => `<button class="c${n}" data-call="${n}" disabled>${o}</button>`).join('')}</div>`,
    { bar: label, close: home });
  const c = paint();
  if (predict) Replay.draw(c, ball, 0); else Replay.cover(c, 'REPLAY READY', true);
  const buttons = [...$('main').querySelectorAll('[data-call]')];
  $('go').onclick = () => {
    $('go').hidden = true; $('main').querySelector('.calls').hidden = false;
    record(null);
    const end = predict ? ball.at : ball.at + kind.tail, began = performance.now();
    live = { done: false };
    const me = live;
    let opened = 0, last = 0;
    const finish = call => {
      if (me.done) return;
      me.done = true; record(call); verdict(ball, label, call, next, nextLabel, balls, calls, i);
    };
    const step = () => {
      let t = performance.now() - began;
      if (!opened) {
        // One frame lands exactly on the deciding moment, whatever the phone's frame rate.
        if (last < ball.at && t >= ball.at) t = ball.at;
        last = t;
        Replay.draw(c, ball, Math.min(t, end));
        if (t >= end) {
          opened = performance.now();
          me.open = true;
          Replay.cover(c, predict ? '⏸ WHAT HAPPENS NEXT?' : 'YOUR CALL, UMPIRE', !predict);
          buttons.forEach(b => b.disabled = false); $('say').textContent = 'Make the call!';
        }
      }
      // Once the buttons are open, it waits for the call however long that takes.
      if (!opened) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // On click only: acting on touch-down let the same tap also press "Next ball" and skip the answer.
    buttons.forEach(b => b.onclick = () => {
      if (opened) finish([Number(b.dataset.call), Math.min(Math.round(performance.now() - opened), LIMIT)]);
    });
  };
}

// The slow-motion replay, or the rest of the action, and only then the answer.
function verdict(ball, label, call, next, nextLabel, balls, calls, i) {
  const kind = KINDS[ball.kind], predict = kind.type === 'next', got = Umpire.points(ball, call), word = kind.options[ball.answer];
  screen(`${balls ? bars(balls, calls, i) : ''}
    <div class="big-screen" id="answer">${predict ? 'HERE’S WHAT HAPPENED…' : 'CHECKING THE REPLAY…'}</div>${picture('What happened')}
    <div class="box" id="why" hidden><b class="${got ? 'good' : 'bad'}">${got ? `✓ Right · +${num(got)}` : call ? `✗ You said ${kind.options[call[0]]}` : '⏱ Too slow'}</b>
      ${got ? ` · ${(call[1] / 1000).toFixed(2)} s` : ''}<br>${kind.why[ball.answer]}</div>
    <button class="push" data-do="next">${nextLabel}</button>`, { bar: label, close: home });
  const c = paint();
  const from = predict ? ball.at : Math.max(0, ball.at - 700), to = predict ? ball.at + kind.tail : ball.at;
  const speed = predict ? 0.7 : 0.3, began = performance.now();
  let shown = false;
  const reveal = () => {
    if (shown) return;
    shown = true; cancelAnimationFrame(frame);
    Replay.draw(c, ball, to, { zoomed: !predict, slow: true });
    $('answer').textContent = word; $('answer').classList.add(`c${ball.answer}`); $('why').hidden = false;
    if (balls) $('main').querySelector('.dots').children[i].className = got ? 'on' : 'no';
  };
  const step = () => {
    const t = from + (performance.now() - began) * speed;
    Replay.draw(c, ball, Math.min(t, to), { slow: true });
    if (!predict) Replay.cover(c, '🐢 SLOW MOTION', false);
    // Hold the deciding frame for a moment before zooming in.
    if (t >= to + 700 * speed) return reveal();
    frame = requestAnimationFrame(step);
  };
  $('main').querySelector('.pic').onclick = reveal;
  frame = requestAnimationFrame(step);
  on({ next });
}

// ---------- result and board ----------
function summary(day, calls, n = 0) {
  const balls = Umpire.set(day, n), r = Umpire.result(balls, calls);
  const squares = r.each.map(p => p ? '🟩' : '🟥');
  const grid = squares.slice(0, 5).join('') + '\n' + squares.slice(5).join('');
  const text = `Third Umpire · ${nice(day)}\n${grid}\n${r.right}/${BALLS} calls · ${num(r.score)} pts\nWould you have given it?\n${location.origin}/umpire/`;
  screen(`<p class="soft">${n ? 'Practice over' : 'Your over'}</p><p class="big">${num(r.score)}</p>
    <h1>${r.right} of ${BALLS} · ${Umpire.title(r.right)}</h1>
    <p class="squares">${grid}</p>
    <p class="soft" id="rank">${n ? 'Practice does not go on the board.' : ''}</p>
    <button data-do="share">Share my over</button>
    ${n ? '' : '<button class="q" data-do="board">🏆 Today’s board</button>'}
    <button class="q" data-do="practice">Practice over (not ranked)</button>
    <div class="row">${allGames}</div>`, { bar: nice(day), close: home });
  on({
    board,
    practice: () => over(today(), 1 + Math.floor(Math.random() * 1e6)),
    share: async el => {
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); el.textContent = '✅ Copied'; }
      } catch (e) { if (e.name !== 'AbortError') el.textContent = 'Could not share'; }
    }
  });
  if (!n) submit(day);
}

// The server works out the score from the calls; the first over of the day counts.
async function submit(day) {
  const run = load().days[day];
  const show = () => {
    const spot = $('rank'), now = load().days[day];
    if (spot && now?.board) spot.textContent = `🌍 #${now.board.rank} of ${now.board.of} on today’s board as ${Club.name()}`;
  };
  if (!run?.done || day !== today()) return;
  if (run.board) return show();
  const out = await Club.score('umpire', day, 'daily', { calls: run.calls });
  if (!out) return;
  const d = load(); d.days[day].board = { rank: out.rank, of: out.of }; save(d);
  show();
}

async function board() {
  screen(`<h1>🌍 Today’s best umpires</h1><p class="soft">Your first over of the day counts.</p><div id="list"><p class="soft">Loading…</p></div>`,
    { bar: 'Today’s board', close: home });
  const spot = $('list');
  const rows = (await Club.board('umpire', today()))?.scores?.daily;
  if (!spot.isConnected) return;
  if (!rows) return void (spot.innerHTML = '<p class="soft">The board could not be loaded. Try again soon.</p>');
  const row = (place, r) => `<div class="li ${r.me ? 'me' : ''}"><span>${place} · ${esc(r.nick)}${r.me ? ' (you)' : ''}</span><b>${num(r.score)}</b></div>`;
  spot.innerHTML = rows.top.length ? rows.top.map((r, i) => row(i + 1, r)).join('') + (rows.rank > rows.top.length ? `<p class="soft">You are #${rows.rank} of ${rows.of}</p>` : '')
    : '<p class="soft">Nobody yet today. Be the first.</p>';
}

// Leaving the page while a replay is running uses up that ball; leaving while it waits for a call does not.
document.addEventListener('visibilitychange', () => { if (document.hidden && live && !live.done && !live.open) { live.done = true; home(); } });
Club.visit('umpire');
home();
