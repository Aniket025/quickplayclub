// Five penalties a day. rules.js decides what each kick does (the server replays it); this file only draws it.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let saved;
try { saved = JSON.parse(localStorage.getItem('qpc-shootout')); } catch {}
if (saved?.day !== day) saved = { day, kicks: [] };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let muted = false;
try { muted = localStorage.getItem('qpc-shootout-muted') === '1'; } catch {}

// ---------- The pitch, in its own 400 by 560 coordinates ----------
const W = 400, H = 560, GOAL = { x: 40, y: 150, w: 320, h: 160 }, SPOT = { x: 200, y: 468 };
const gx = x => GOAL.x + x * GOAL.w, gy = y => GOAL.y + y * GOAL.h;
const canvas = $('pitch'), ctx = canvas.getContext('2d');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - (1 - t) ** 3;

function resize() {
  const box = canvas.getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, 2);
  if (!box.width) return;
  canvas.width = Math.round(box.width * r); canvas.height = Math.round(box.width * r * H / W);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
}
new ResizeObserver(resize).observe(canvas);

function shape(fill, draw, stroke, width) {
  ctx.beginPath(); draw();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
const disc = (x, y, r, fill, stroke, width) => shape(fill, () => ctx.arc(x, y, r, 0, 7), stroke, width);
const oval = (x, y, rx, ry, fill, turn = 0) => shape(fill, () => ctx.ellipse(x, y, rx, ry, turn, 0, 7));
const line = (points, stroke, width) => shape(null, () => points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), stroke, width);
const rect = (x, y, w, h, fill, r = 0) => shape(fill, () => ctx.roundRect(x, y, w, h, r));
function words(text, x, y, size, fill, outline) {
  ctx.font = `900 ${size}px Futura, "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = size / 5; ctx.strokeText(text, x, y); }
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

// A fixed, repeatable scatter for the crowd.
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const COLORS = ['#ffd23f', '#ff4f8b', '#33e1ed', '#ffffff', '#3ddc84', '#ff7a45', '#8b5cf6'];
const crowd = [];
for (let row = 0; row < 7; row++) for (let i = 0; i < 34; i++)
  crowd.push({ x: i * 12 + (row % 2) * 6 + rand() * 3, y: 92 + row * 17 + rand() * 4, c: COLORS[Math.floor(rand() * COLORS.length)], p: rand() * 7 });

function stadium(now, cheer) {
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#0b0720'); sky.addColorStop(1, '#2a1c5c');
  rect(0, 0, W, 215, sky);
  for (const x of [46, 354]) { // floodlights
    const glow = ctx.createRadialGradient(x, 36, 4, x, 36, 110);
    glow.addColorStop(0, '#fff6c855'); glow.addColorStop(1, '#fff6c800');
    rect(x - 110, 0, 220, 150, glow);
    line([[x, 40], [x, 92]], '#4b3f7a', 5);
    rect(x - 26, 22, 52, 24, '#3a2f66', 4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) disc(x - 17 + i * 11.5, 29 + j * 10, 3.4, '#fffbe0');
  }
  rect(0, 82, W, 132, '#1b1240');
  for (const f of crowd) {
    const hop = calm ? 0 : Math.max(0, Math.sin(now / 90 + f.p)) * 7 * cheer;
    disc(f.x, f.y - hop, 4.3, f.c + 'cc');
    rect(f.x - 4.5, f.y + 4 - hop, 9, 8, f.c + '66', 3);
    if (cheer > .2) line([[f.x - 5, f.y + 4 - hop], [f.x - 8, f.y - 6 - hop]], f.c + '99', 2);
  }
  rect(0, 214, W, 30, '#5b21b6'); // advertising board
  rect(0, 214, W, 2, '#ffffff55'); rect(0, 242, W, 2, '#00000040');
  words('QUICK PLAY CLUB  ●  QUICK PLAY CLUB  ●  QUICK PLAY CLUB', 200, 229, 12, '#ffd23f');
  rect(0, 244, W, H - 244, '#1f8a43'); // grass, in stripes that widen toward you
  for (let y = 244, h = 14, i = 0; y < H; y += h, h *= 1.28, i++) if (i % 2) rect(0, y, W, h, '#23994b');
  line([[0, 311], [W, 311]], '#ffffffcc', 3);
  line([[78, 311], [52, 356], [348, 356], [322, 311]], '#ffffff88', 2.5);
  line([[20, 311], [-60, 520], [460, 520], [380, 311]], '#ffffff88', 3);
  oval(SPOT.x, SPOT.y + 15, 9, 4, '#ffffffcc');
}

// The net bulges where the ball hits it.
function goal(ripple, now) {
  const bulge = (x, y) => {
    if (!ripple) return [x, y];
    const age = (now - ripple.at) / 1000, d = Math.hypot(x - ripple.x, y - ripple.y);
    const k = Math.exp(-d / 55) * Math.exp(-age * 2.4) * Math.cos(age * 16 - d / 22) * 14;
    return [x + (x - ripple.x) / (d + 30) * k, y - k * .7];
  };
  const back = { x: GOAL.x + 22, y: GOAL.y + 16, w: GOAL.w - 44, h: GOAL.h - 30 };
  rect(back.x, back.y, back.w, back.h, '#0b072055');
  for (let i = 0; i <= 16; i++) line(Array.from({ length: 11 }, (_, j) => bulge(back.x + i * back.w / 16, back.y + j * back.h / 10)), '#ffffff59', 1);
  for (let j = 0; j <= 10; j++) line(Array.from({ length: 17 }, (_, i) => bulge(back.x + i * back.w / 16, back.y + j * back.h / 10)), '#ffffff59', 1);
  for (const [fx, bx] of [[GOAL.x, back.x], [GOAL.x + GOAL.w, back.x + back.w]]) {
    line([[fx, GOAL.y], [bx, back.y]], '#ffffffaa', 2.5);
    line([[fx, GOAL.y + GOAL.h], [bx, back.y + back.h]], '#ffffff77', 2);
    for (let j = 1; j < 8; j++) line([[fx, GOAL.y + j * GOAL.h / 8], [bx, back.y + j * back.h / 8]], '#ffffff40', 1);
  }
  const frame = [[GOAL.x, GOAL.y + GOAL.h], [GOAL.x, GOAL.y], [GOAL.x + GOAL.w, GOAL.y], [GOAL.x + GOAL.w, GOAL.y + GOAL.h]];
  line(frame, '#0b072066', 11); line(frame, '#ffffff', 7);
}

// The keeper is the club mascot, in gloves. (cx, cy) is the middle of the body; `reach` is where the gloves are.
function keeper(cx, cy, turn, reach, mood) {
  oval(cx, GOAL.y + GOAL.h + 1, 30 - Math.min(14, (GOAL.y + GOAL.h - cy - 38) / 6), 5, '#00000033');
  const cream = ctx.createRadialGradient(cx - 10, cy - 14, 4, cx, cy, 44);
  cream.addColorStop(0, '#fffdf7'); cream.addColorStop(.7, '#ffeed4'); cream.addColorStop(1, '#f0c99a');
  for (const side of [-1, 1]) { // arms
    const sx = cx + side * 24 * Math.cos(turn), sy = cy + side * 24 * Math.sin(turn);
    line([[sx, sy], reach[side < 0 ? 0 : 1]], '#ffe3bf', 11);
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(turn);
  oval(-14, 33, 11, 8, '#f6d9b2'); oval(14, 33, 11, 8, '#f6d9b2');
  shape(cream, () => ctx.ellipse(0, 0, 33, 36, 0, 0, 7));
  shape(null, () => { ctx.moveTo(-31, -13); ctx.quadraticCurveTo(0, -30, 31, -13); }, '#ff4533', 9);
  for (const x of [-12, 12]) {
    if (mood === 'glad') shape(null, () => ctx.arc(x, 4, 5, Math.PI, 0), '#2a1f2d', 3);
    else if (mood === 'sad') line([[x - 4, 0], [x + 4, 6]], '#2a1f2d', 3), line([[x + 4, 0], [x - 4, 6]], '#2a1f2d', 3);
    else { disc(x, 3, 4.6, '#2a1f2d'); disc(x + 1.5, 1.2, 1.6, '#fff'); }
  }
  oval(-21, 11, 6, 4, '#ff7fa066'); oval(21, 11, 6, 4, '#ff7fa066');
  if (mood === 'glad') shape('#2a1f2d', () => ctx.arc(0, 12, 6, 0, Math.PI));
  else if (mood === 'sad') shape(null, () => ctx.arc(0, 17, 4, Math.PI, 0), '#2a1f2d', 2.5);
  else shape(null, () => ctx.arc(0, 11, 4, .2, Math.PI - .2), '#2a1f2d', 2.5);
  ctx.restore();
  for (const [x, y] of reach) { disc(x, y, 12, '#33e1ed', '#0b6f78', 2.5); line([[x - 4, y - 3], [x + 4, y - 3]], '#fff', 2.5); }
}

function ball(x, y, r, spin) {
  disc(x, y, r, '#fff', '#17141f', Math.max(1, r / 11));
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  const five = (cx, cy, s) => shape('#17141f', () => { for (let i = 0; i < 5; i++) ctx.lineTo(cx + s * Math.sin(i * 1.2566), cy - s * Math.cos(i * 1.2566)); });
  five(0, 0, r * .42);
  for (let i = 0; i < 5; i++) five(r * .8 * Math.sin(i * 1.2566 + .63), -r * .8 * Math.cos(i * 1.2566 + .63), r * .2);
  ctx.restore();
}

// The taker, seen from behind.
function taker(x, y, run, swing) {
  oval(x, y + 62, 24, 6, '#00000033');
  const step = Math.sin(run * 14) * (run < 1 && run > 0 ? 12 : 0);
  line([[x - 8, y + 26], [x - 12 - step * .4, y + 58 - Math.max(0, step)]], '#f2c9a0', 9);
  line([[x + 8, y + 26], [x + 12 + swing * 24, y + 58 - swing * 26 + Math.min(0, step)]], '#f2c9a0', 9);
  rect(x - 16, y + 16, 32, 18, '#17141f', 6);
  line([[x - 17, y - 14], [x - 28, y + 6 + step]], '#ff4533', 8);
  line([[x + 17, y - 14], [x + 28, y + 6 - step]], '#ff4533', 8);
  rect(x - 19, y - 22, 38, 42, '#ff4533', 12);
  words('10', x, y - 2, 18, '#fff');
  disc(x, y - 36, 14, '#f2c9a0');
  shape('#3a2317', () => ctx.arc(x, y - 38, 14, Math.PI * .9, Math.PI * 2.1));
}

// ---------- Sound, made in the browser ----------
let audio;
function sound(kind) {
  if (muted) return;
  try {
    audio ||= new AudioContext(); audio.resume();
    const t = audio.currentTime, out = audio.createGain(); out.connect(audio.destination);
    const tone = (from, to, len, vol, type = 'sine') => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(out); o.start(t); o.stop(t + len);
    };
    const roar = (freq, len, vol) => {
      const buffer = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = buffer.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.min(1, i / d.length * 1.6 + .02)) ** 2;
      const src = audio.createBufferSource(), band = audio.createBiquadFilter(), g = audio.createGain();
      src.buffer = buffer; band.type = 'bandpass'; band.frequency.value = freq; band.Q.value = .8; g.gain.value = vol;
      src.connect(band).connect(g).connect(out); src.start();
    };
    if (kind === 'kick') tone(150, 45, .18, .5);
    if (kind === 'goal') roar(900, 2, .5), tone(2100, 2100, .25, .06, 'square');
    if (kind === 'saved') tone(220, 90, .12, .4, 'triangle'), roar(350, 1.1, .35);
    if (kind === 'missed') roar(300, 1, .3);
    if (kind === 'post') tone(880, 820, .6, .3, 'triangle'), roar(500, 1, .25);
  } catch {}
}
const muteLabel = () => { $('sound').textContent = muted ? '🔇' : '🔊'; $('sound').setAttribute('aria-pressed', !muted); };
$('sound').onclick = () => { muted = !muted; keep('qpc-shootout-muted', muted ? '1' : '0'); muteLabel(); };

// ---------- The round ----------
let round, state, confetti = [];
// A real round is saved; practice uses a keeper of its own and is not.
function start(practice) {
  round = practice ? { key: `practice:${Math.random()}`, kicks: [], practice: true } : { key: day, kicks: saved.kicks };
  $('panel').hidden = true; $('game').hidden = false;
  $('mode').textContent = practice ? 'Practice' : 'Shootout';
  resize(); ready();
}
const results = () => round.kicks.map((k, i) => Shootout.kick(round.key, i, k));
function hud(upTo = round.kicks.length) {
  const all = results().slice(0, upTo);
  $('pips').replaceChildren(...Array.from({ length: Shootout.KICKS }, (_, i) => Object.assign(document.createElement('li'), {
    className: all[i]?.result || (i === upTo ? 'now' : ''), textContent: { goal: '✓', saved: '✕', missed: '–' }[all[i]?.result] || '', title: all[i]?.result || 'not taken'
  })));
  $('points').textContent = all.reduce((s, r) => s + r.points, 0);
}
function ready() {
  if (round.kicks.length >= Shootout.KICKS) return fullTime();
  state = { phase: 'aim', aim: null, holding: false, held: 0, at: performance.now() };
  confetti = [];
  hud();
  $('say').textContent = round.kicks.length ? 'Nearer the post is worth more.' : 'Press on the goal, hold to power up, let go to shoot.';
}

// Power climbs and falls while you hold.
const powerAt = now => { const t = ((now - state.held) / 850) % 2; return Math.round((t < 1 ? t : 2 - t) * 100) / 100; };

function shoot(x, y, power) {
  const n = round.kicks.length, shot = { x, y, power }, out = Shootout.kick(round.key, n, shot);
  if (n === 0 && !round.practice) Club.played('shootout', day);
  round.kicks.push(shot);
  if (!round.practice) {
    keep('qpc-shootout', JSON.stringify(saved));
    if (saved.kicks.length >= Shootout.KICKS) Club.score('shootout', day, 'daily', { kicks: saved.kicks }); // now, in case they leave during the last kick
  }
  const [bx, by] = out.ball;
  let kind = out.result;
  const target = { x: gx(bx), y: Math.max(56, gy(by)) };
  if (out.result === 'missed') {
    if (bx < .03 && bx > -.01 || bx > .97 && bx < 1.01) { kind = 'post'; target.x = bx < .5 ? GOAL.x : GOAL.x + GOAL.w; }
    else if (by < .04 && by > -.1) { kind = 'post'; target.y = GOAL.y; }
    else if (by < .04) target.y = Math.max(60, gy(by) - 50);
    else target.x = bx < .5 ? GOAL.x - 26 : GOAL.x + GOAL.w + 26;
  }
  const dive = out.result === 'saved' ? target : { x: gx(out.keeper[0]), y: gy(out.keeper[1]) };
  state = { phase: 'run', at: performance.now(), shot, out, kind, target, dive, flight: 620 - power * 260 };
  $('say').textContent = '';
}

const RUN = 420;
function update(now) {
  if (state.phase === 'run' && now - state.at > RUN) { state.phase = 'fly'; state.at = now; sound('kick'); }
  if (state.phase === 'fly' && now - state.at > state.flight) {
    state.phase = 'result'; state.at = now; sound(state.kind);
    if (state.kind === 'goal') {
      state.ripple = { x: state.target.x, y: state.target.y, at: now };
      if (!calm) confetti = Array.from({ length: 90 }, () => ({ x: 200 + (Math.random() - .5) * 300, y: -20 - Math.random() * 160, vx: (Math.random() - .5) * 60, vy: 120 + Math.random() * 180, c: COLORS[Math.floor(Math.random() * COLORS.length)], s: Math.random() * 6 }));
    }
    hud();
    const corner = state.out.result === 'goal' && state.out.ball[1] < .3 && Math.abs(state.out.ball[0] - .5) > .3;
    $('say').textContent = { goal: corner ? `Top corner! +${state.out.points}` : `Goal! +${state.out.points}`, saved: 'Saved by the keeper.', missed: state.kind === 'post' ? 'Off the frame!' : 'Off target.' }[state.kind === 'post' ? 'missed' : state.kind];
  }
  if (state.phase === 'result' && now - state.at > 2100) ready();
}

function draw(now) {
  const age = state.phase === 'result' ? (now - state.at) / 1000 : 0;
  const scored = state.phase === 'result' && state.kind === 'goal';
  ctx.save();
  if (!calm && state.phase === 'result' && (scored || state.kind === 'post') && age < .4) ctx.translate(Math.sin(now / 18) * 6 * (1 - age / .4), Math.cos(now / 23) * 5 * (1 - age / .4));
  stadium(now, scored ? Math.max(0, 1 - age / 2) : 0);
  goal(state.ripple, now);

  // Keeper: bounces on the line, then throws himself at his spot.
  const sway = calm || state.phase !== 'aim' ? 0 : Math.sin(now / 320) * 9;
  const bob = calm || state.phase !== 'aim' ? 0 : Math.abs(Math.sin(now / 160)) * 3;
  let cx = 200 + sway, cy = 268 - bob, turn = sway / 90, hands = [[cx - 44, cy - 2], [cx + 44, cy - 2]], mood;
  if (state.phase === 'fly' || state.phase === 'result') {
    const t = state.phase === 'fly' ? ease(clamp((now - state.at) / (state.flight * .95))) : 1;
    const dx = state.dive.x - 200, dy = state.dive.y - 262, len = Math.hypot(dx, dy) || 1, side = Math.abs(dx) < 30 ? 0 : Math.sign(dx);
    cx = lerp(200, state.dive.x - dx / len * (side ? 50 : 34), t);
    cy = lerp(268, state.dive.y - dy / len * (side ? 50 : 34) + (side ? 0 : 12), t);
    turn = lerp(0, side * (dy > 10 ? 1.45 : 1.05), t);
    const nx = -dy / len * 13, ny = dx / len * 13, s = side < 0 ? -1 : 1;
    hands = [[lerp(156, state.dive.x - nx * s, t), lerp(266, state.dive.y - ny * s, t)], [lerp(244, state.dive.x + nx * s, t), lerp(266, state.dive.y + ny * s, t)]];
    if (state.phase === 'result') {
      mood = state.out.result === 'saved' ? 'glad' : 'sad';
      const drop = Math.min(GOAL.y + GOAL.h - 30 - cy, Math.max(0, age - .15) ** 2 * 320);
      if (drop > 0) { cy += drop; hands = hands.map(([x, y]) => [x, y + drop]); }
    }
  }
  keeper(cx, cy, turn, hands, mood);

  // Ball.
  let x = SPOT.x, y = SPOT.y, r = 17, spin = 0;
  if (state.phase === 'fly') {
    const t = clamp((now - state.at) / state.flight), arc = (1 - state.shot.power) * 70 + 26;
    x = lerp(SPOT.x, state.target.x, t); y = lerp(SPOT.y, state.target.y, t) - Math.sin(Math.PI * t) * arc; r = lerp(17, 9.5, t); spin = t * 11;
    for (let i = 1; i < 6; i++) { // trail
      const u = Math.max(0, t - i * .045);
      disc(lerp(SPOT.x, state.target.x, u), lerp(SPOT.y, state.target.y, u) - Math.sin(Math.PI * u) * arc, lerp(17, 9.5, u) * (1 - i * .12), `rgba(255,255,255,${.22 - i * .035})`);
    }
  }
  if (state.phase === 'result') {
    const { target: to, kind } = state;
    r = 9.5; spin = 11 + Math.min(age, 1) * 4;
    if (kind === 'goal') { x = lerp(to.x, to.x * .9 + 20, ease(clamp(age * 2))); y = Math.min(GOAL.y + GOAL.h - 24, to.y + Math.max(0, age - .15) ** 2 * 420); }
    else if (kind === 'missed') { x = to.x + (to.x - SPOT.x) * age * .5; y = to.y - (SPOT.y - to.y) * age * .25; }
    else { // parried, or off the woodwork: back out into play
      const away = to.x < 200 ? -1 : 1;
      x = to.x + away * (kind === 'post' ? -80 : 70) * age; y = Math.min(360, to.y - 60 * age + 260 * age * age); r = 9.5 + Math.min(age, 1) * 5;
    }
  }
  if (state.phase !== 'result') oval(x, state.phase === 'aim' ? SPOT.y + 16 : lerp(SPOT.y + 16, GOAL.y + GOAL.h, clamp((now - state.at) / state.flight)), r, r * .3, '#00000040');
  ball(x, y, r, spin);

  // The taker runs up, kicks, and stays to watch.
  const run = state.phase === 'aim' ? 0 : state.phase === 'run' ? clamp((now - state.at) / RUN) : 1;
  taker(lerp(116, 168, run), lerp(486, 452, run), run, state.phase === 'fly' ? 1 : state.phase === 'run' ? clamp((run - .7) / .3) : .3);

  if (state.phase === 'aim' && state.aim) aimMarks(now);
  for (const p of confetti) { p.y += p.vy / 60; p.x += p.vx / 60; rect(p.x, p.y, 7, 4 + Math.abs(Math.sin(now / 120 + p.s)) * 6, p.c, 1); }
  if (state.phase === 'result') banner(age);
  ctx.restore();
}

function aimMarks(now) {
  const x = gx(state.aim[0]), y = gy(state.aim[1]);
  ctx.setLineDash([3, 9]); line([[SPOT.x, SPOT.y - 18], [x, y]], '#ffffffaa', 3); ctx.setLineDash([]);
  disc(x, y, 19 + Math.sin(now / 130) * 2, '#ffd23f30', '#ffd23f', 3);
  line([[x - 27, y], [x - 12, y]], '#ffd23f', 3); line([[x + 12, y], [x + 27, y]], '#ffd23f', 3);
  line([[x, y - 27], [x, y - 12]], '#ffd23f', 3); line([[x, y + 12], [x, y + 27]], '#ffd23f', 3);
  if (!state.holding) return;
  const power = powerAt(now), top = 344, h = 170, gradient = ctx.createLinearGradient(0, top + h, 0, top);
  gradient.addColorStop(0, '#33e1ed'); gradient.addColorStop(.68, '#3ddc84'); gradient.addColorStop(.82, '#ffd23f'); gradient.addColorStop(1, '#ff4f6d');
  rect(342, top - 8, 34, h + 16, '#0b0720bb', 17);
  rect(351, top + h * (1 - power), 16, h * power, gradient, 6);
  rect(346, top + h * .2, 26, h * .1, '#ffffff30', 3); // the sweet spot, 70 to 80
  line([[345, top + h * .2], [373, top + h * .2]], '#fff', 2); line([[345, top + h * .3], [373, top + h * .3]], '#fff', 2);
  words(power > .8 ? 'TOO HARD' : power >= .7 ? 'PERFECT' : 'SOFT', 359, top - 22, 13, power > .8 ? '#ff8095' : power >= .7 ? '#7dffb0' : '#fff', '#0b0720');
}

function banner(age) {
  const s = 1 + Math.max(0, .18 - age) * 4;
  const [text, color] = { goal: ['GOAL!', '#ffd23f'], saved: ['SAVED!', '#ff6b85'], post: ['OFF THE FRAME!', '#fff'], missed: ['WIDE!', '#fff'] }[state.kind];
  ctx.save(); ctx.translate(200, 392); ctx.rotate(-.05); ctx.scale(s, s);
  words(state.kind === 'missed' && state.out.ball[1] < .04 ? 'OVER!' : text, 0, 0, text.length > 8 ? 34 : 62, color, '#17141f');
  if (state.kind === 'goal') words(`+${state.out.points}`, 0, 46, 28, '#fff', '#17141f');
  ctx.restore();
}

function frame(now) {
  if (round && !$('game').hidden) { update(now); if (!$('game').hidden) draw(now); }
  requestAnimationFrame(frame);
}

// ---------- Controls ----------
const at = e => { const box = canvas.getBoundingClientRect(); return [(e.clientX - box.left) / box.width * W, (e.clientY - box.top) / box.height * H]; };
const onGoal = ([x, y]) => [clamp((x - GOAL.x) / GOAL.w), clamp((y - GOAL.y) / GOAL.h)];
let below = false; // a finger on the lower pitch has not picked a target yet
function point(e) {
  const p = at(e);
  below = p[1] > 345;
  if (!below) state.aim = onGoal(p);
}
function hold() { state.holding = true; state.held = performance.now(); sound(); }
function release() {
  if (state.phase !== 'aim' || !state.holding) return;
  state.holding = false;
  const power = powerAt(performance.now());
  if (below || !state.aim) { state.aim = null; $('say').textContent = 'Let go on the goal to shoot.'; }
  else if (performance.now() - state.held < 140) $('say').textContent = 'Keep holding to power up, then let go.';
  else shoot(state.aim[0], state.aim[1], power);
}
canvas.onpointerdown = e => {
  if (state.phase === 'result') return ready();
  if (state.phase !== 'aim') return;
  canvas.setPointerCapture(e.pointerId);
  point(e); hold();
};
canvas.onpointermove = e => { if (state.phase === 'aim' && state.holding) point(e); };
canvas.onpointerup = release;
canvas.onpointercancel = () => { if (state.phase === 'aim') { state.holding = false; state.aim = null; } };
canvas.oncontextmenu = e => e.preventDefault();
canvas.onkeydown = e => {
  if (state.phase !== 'aim') return;
  const step = { ArrowLeft: [-.07, 0], ArrowRight: [.07, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
  if (step) { e.preventDefault(); below = false; const [x, y] = state.aim || [.5, .5]; state.aim = [clamp(x + step[0]), clamp(y + step[1])]; }
  if (e.key === ' ') { e.preventDefault(); if (!e.repeat) { state.aim ||= [.5, .5]; below = false; hold(); } }
};
canvas.onkeyup = e => { if (e.key === ' ') release(); };

// ---------- Full time ----------
function element(tag, props) { return Object.assign(document.createElement(tag), props); }
function shotMap(all) {
  const dots = all.map((r, i) => {
    const x = 30 + clamp(r.ball[0], -.06, 1.06) * 300, y = 30 + clamp(r.ball[1], -.1, 1) * 150;
    return `<circle cx="${x}" cy="${y}" r="13" fill="${{ goal: '#3ddc84', saved: '#ff4f6d', missed: '#c9c5e0' }[r.result]}" stroke="#17141f" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#17141f">${i + 1}</text>`;
  }).join('');
  const net = [...Array(9)].map((_, i) => `<path d="M${60 + i * 30} 30V180"/>`).join('') + [...Array(4)].map((_, i) => `<path d="M30 ${60 + i * 30}H330"/>`).join('');
  return `<svg class="shots" viewBox="0 0 360 195" role="img" aria-label="Where your five kicks went"><rect width="360" height="195" fill="#1f8a43"/><g stroke="#ffffff33" fill="none">${net}</g><path d="M30 180V30H330V180" fill="none" stroke="#fff" stroke-width="6"/>${dots}</svg>`;
}
async function fullTime() {
  const all = results(), goals = all.filter(r => r.result === 'goal').length, points = all.reduce((s, r) => s + r.points, 0);
  const marks = all.map(r => ({ goal: '🟢', saved: '🔴', missed: '⚪' })[r.result]).join('');
  state = { phase: 'over', at: 0 };
  $('game').hidden = true;
  const panel = $('panel');
  panel.hidden = false;
  panel.innerHTML = `<h2>${round.practice ? 'Practice over' : 'Full time'}</h2>${shotMap(all)}<div class="score"><div><b>${goals}/${Shootout.KICKS}</b>goals</div><div><b>${points}</b>points</div></div>`;
  const practise = element('button', { className: 'ghost-btn', textContent: 'Practice against another keeper', onclick: () => start(true) });
  if (round.practice) {
    panel.append(element('button', { className: 'btn', textContent: 'Today’s result', onclick: () => start(false) }), practise);
    return;
  }
  const area = CONTINENTS[Club.continent()];
  const who = element('p', { className: 'soft', textContent: area ? `You scored for ${area}. Five new kicks tomorrow.` : 'Five new kicks tomorrow.' });
  const rank = element('p', { className: 'soft' }); rank.setAttribute('role', 'status');
  const share = element('button', { className: 'btn', textContent: 'Challenge a friend', onclick: async () => {
    const text = `Shootout ${day}\n${marks} ${goals}/${Shootout.KICKS} · ${points} points\nCan you beat me? ${location.origin}/shootout/`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); share.textContent = 'Copied'; } } catch {}
  } });
  panel.append(who, rank, share, practise);
  const board = await Club.score('shootout', day, 'daily', { kicks: saved.kicks });
  rank.textContent = board?.rank ? `#${board.rank} of ${board.of} today` : 'Your score could not reach the board.';
  if (board?.rank) Names.ask(rank);
}

muteLabel();
start(false);
requestAnimationFrame(frame);
