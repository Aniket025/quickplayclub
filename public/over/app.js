// Super Over. rules.js decides what each ball does (the server replays it); this file draws it.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let saved;
try { saved = JSON.parse(localStorage.getItem('qpc-over')); } catch {}
if (saved?.day !== day) saved = { day, shots: [] };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let muted = false;
try { muted = localStorage.getItem('qpc-over-muted') === '1'; } catch {}

const W = 400, H = 540;
const canvas = $('ground'), ctx = canvas.getContext('2d');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);

function resize() {
  const box = canvas.getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, 2);
  if (!box.width) return;
  canvas.width = Math.round(box.width * r); canvas.height = Math.round(box.width * r * H / W);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
}
new ResizeObserver(resize).observe(canvas);

// ---------- Drawing helpers ----------
function shape(fill, draw, stroke, width) {
  ctx.beginPath(); draw();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
const disc = (x, y, r, fill) => shape(fill, () => ctx.arc(x, y, r, 0, 7));
const oval = (x, y, rx, ry, fill, turn = 0) => shape(fill, () => ctx.ellipse(x, y, rx, ry, turn, 0, 7));
const poly = (points, fill, stroke, width) => shape(fill, () => { points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }, stroke, width);
const line = (points, stroke, width) => { ctx.lineCap = ctx.lineJoin = 'round'; shape(null, () => points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), stroke, width); };
const rect = (x, y, w, h, fill, r = 0) => shape(fill, () => ctx.roundRect(x, y, w, h, r));
function words(text, x, y, size, fill, outline) {
  ctx.font = `900 ${size}px Futura, "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = size / 5; ctx.strokeText(text, x, y); }
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
// A rounded limb that is thicker at one end.
function limb(a, b, from, to, colour) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  shape(colour, () => {
    ctx.arc(a[0], a[1], from / 2, angle + Math.PI / 2, angle - Math.PI / 2);
    ctx.arc(b[0], b[1], to / 2, angle - Math.PI / 2, angle + Math.PI / 2);
    ctx.closePath();
  });
}
// Where the middle joint of a two-part limb goes, so that both parts keep their length.
function joint(a, b, l1, l2, bend) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .01, l1 + l2 - .01);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * bend;
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  return [a[0] + ux * along - uy * out, a[1] + uy * along + ux * out];
}

// ---------- The ground ----------
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const CROWD = ['#ffd23f', '#ff4f8b', '#33e1ed', '#ffffff', '#3ddc84', '#ff7a45', '#8b5cf6'];
const crowd = [];
for (let row = 0; row < 6; row++) for (let i = 0; i < 40; i++)
  crowd.push({ x: i * 10.4 + (row % 2) * 5 + rand() * 3, y: 66 + row * 14 + rand() * 3, c: CROWD[Math.floor(rand() * CROWD.length)], skin: ['#e3b28a', '#c98d63', '#8d5a3b'][Math.floor(rand() * 3)], p: rand() * 7 });

function ground(now, cheer) {
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#120d33'); sky.addColorStop(1, '#46307e');
  rect(0, 0, W, 160, sky);
  for (const x of [38, 362]) {
    const glow = ctx.createRadialGradient(x, 26, 3, x, 26, 90);
    glow.addColorStop(0, '#fff6c866'); glow.addColorStop(1, '#fff6c800');
    rect(x - 90, 0, 180, 120, glow);
    line([[x, 30], [x, 66]], '#584a86', 4); rect(x - 22, 14, 44, 20, '#3a2f66', 3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) disc(x - 14 + i * 9.5, 20 + j * 8, 2.8, '#fffbe0');
  }
  rect(0, 58, W, 98, '#211649');
  for (const f of crowd) {
    const hop = calm ? 0 : Math.max(0, Math.sin(now / 85 + f.p)) * 6 * cheer;
    rect(f.x - 4, f.y - hop, 8, 9, f.c + 'b0', 3); disc(f.x, f.y - 3 - hop, 3, f.skin);
    if (cheer > .2) line([[f.x - 4, f.y + 1 - hop], [f.x - 7, f.y - 8 - hop]], f.c + 'b0', 1.6);
  }
  rect(0, 150, W, 18, '#5b21b6'); words('QUICK PLAY CLUB   ●   SUPER OVER   ●   QUICK PLAY CLUB', 200, 159, 9, '#ffd23f');
  const grass = ctx.createLinearGradient(0, 168, 0, H);
  grass.addColorStop(0, '#2c9a50'); grass.addColorStop(1, '#1d7f3c');
  rect(0, 168, W, H - 168, grass);
  for (let y = 168, h = 12, i = 0; y < H; y += h, h *= 1.3, i++) if (i % 2) rect(0, y, W, h, '#ffffff10');
  shape(null, () => ctx.ellipse(200, 300, 232, 128, 0, 0, 7), '#ffffffaa', 2.5); // boundary rope
  rect(168, 152, 64, 24, '#e8e8ee', 3); // sightscreen
  const pitch = ctx.createLinearGradient(0, 205, 0, H);
  pitch.addColorStop(0, '#c9a56b'); pitch.addColorStop(1, '#ddc08a');
  poly([[174, 205], [226, 205], [304, H], [96, H]], pitch);
  poly([[188, 205], [212, 205], [236, H], [164, H]], '#00000010');
  line([[168, 232], [232, 232]], '#fff', 2); line([[121, 440], [279, 440]], '#ffffffdd', 4);
}
function stumps(x, y, h, fallen) {
  for (const [i, dx] of [-h * .2, 0, h * .2].entries()) {
    const lean = fallen ? [-.5, .15, .65][i] * Math.min(1, fallen * 4) : 0;
    line([[x + dx, y], [x + dx + lean * h, y - h * (1 - Math.abs(lean) * .35)]], '#fdf3d8', Math.max(1.6, h * .075));
  }
  const up = fallen ? fallen * 90 : 0;
  for (const s of [-1, 1]) line([[x + s * h * .2 + s * up * .5, y - h - up], [x + s * h * .03 + s * up * .5, y - h - up + s * up * .1]], '#ffd23f', Math.max(1.4, h * .06));
}
function ball(x, y, r, spin) {
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  g.addColorStop(0, '#ff6b6b'); g.addColorStop(1, '#8f1212');
  disc(x, y, r, g);
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin); shape(null, () => ctx.ellipse(0, 0, r * .35, r * .95, 0, 0, 7), '#ffe9d0', Math.max(.8, r * .14)); ctx.restore();
}

// ---------- The players ----------
const { KITS, POSES, blend } = People;
const person = (x, y, h, kit, pose, look) => People.draw(ctx, x, y, h, kit, pose, look);
// Steps through [time, pose] pairs, easing from each to the next.
function between(steps, t) {
  if (t <= steps[0][0]) return steps[0][1];
  for (let i = 1; i < steps.length; i++) if (t <= steps[i][0]) return blend(steps[i - 1][1], steps[i][1], smooth((t - steps[i - 1][0]) / (steps[i][0] - steps[i - 1][0])));
  return steps[steps.length - 1][1];
}

// The bowler runs in, jumps and brings the arm over. u runs from 0 (start of run) to 1 (ball let go).
function bowler(u, after) {
  const run = clamp(u / .7);
  const x = lerp(238, 220, run), y = lerp(228, 268, run) + after * 10, h = lerp(90, 114, run);
  let pose = POSES.hold;
  if (after > 0) pose = blend(POSES.release, POSES.follow, smooth(after));
  else if (u > .7) pose = between([[.7, POSES.runB], [.84, POSES.gather], [1, POSES.release]], u);
  else if (u > 0) pose = blend(POSES.runA, POSES.runB, (Math.sin(run * 24) + 1) / 2);
  const body = person(x, y, h, KITS.bowler, pose);
  return { hand: body.lh };
}

// The batter, seen from behind. lift 0..1 is the backlift, swing 0..1 the shot towards `side`.
function batter(now, lift, swing, side) {
  const x = 148, y = 480, h = 124, breathe = calm || swing || lift ? 0 : (Math.sin(now / 280) + 1) * .5;
  const finish = [POSES.finishLeft, POSES.finishOn, POSES.finishRight][side];
  // Bat angles on screen: down is 1.57, up is -1.57.
  const angles = [1.3, -.75, [.45, .3, .15][side], [-2.75, -2.05, -.55][side]];
  let pose = blend(POSES.stance, POSES.backlift, lift), angle = lerp(angles[0], angles[1], lift);
  if (swing > 0) {
    const mid = .45;
    pose = between([[0, pose], [mid, POSES.contact], [1, finish]], swing);
    angle = swing < mid ? lerp(angle, angles[2], swing / mid) : lerp(angles[2], angles[3], smooth((swing - mid) / (1 - mid)));
  }
  if (breathe) pose = blend(pose, { ...pose, chest: [pose.chest[0], pose.chest[1] - 1.2], head: [pose.head[0], pose.head[1] - 1.4] }, breathe);
  person(x, y, h, KITS.batter, pose, { back: true, pads: true, bat: angle, number: '7' });
}

// Fielders stand everywhere except in the day's gap: [x, y, height].
const SPOTS = [[[58, 282, 90], [46, 388, 104]], [[122, 232, 76], [282, 230, 76]], [[342, 282, 90], [356, 388, 104]]];
function fielders(now, open, chase) {
  SPOTS.forEach((spots, side) => spots.forEach(([x, y, h], i) => {
    if (side === open && i === 1) return;
    let dx = 0, dy = 0, pose = POSES.ready;
    const sway = calm ? 0 : (Math.sin(now / 320 + x) + 1) / 2;
    pose = blend(POSES.ready, POSES.stand, sway * .18);
    if (chase && chase.side === side && i === 0) {
      dx = (chase.x - x) * .5 * chase.t; dy = (chase.y - y) * .5 * chase.t;
      pose = chase.catch ? blend(POSES.ready, POSES.catching, chase.t) : blend(POSES.runA, POSES.runB, (Math.sin(now / 60) + 1) / 2);
    }
    person(x + dx, y + dy, h, KITS.field, pose);
  }));
}

// ---------- Sound ----------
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
    if (kind === 'crack') tone(1100, 200, .07, .6, 'square'), tone(240, 90, .12, .5, 'triangle');
    if (kind === 'six') roar(900, 2.2, .55);
    if (kind === 'runs') roar(750, 1.1, .3);
    if (kind === 'out') tone(300, 70, .25, .5, 'triangle'), roar(330, 1.4, .4);
    if (kind === 'dot') tone(140, 80, .12, .35);
  } catch {}
}
const muteLabel = () => { $('sound').textContent = muted ? '🔇' : '🔊'; $('sound').setAttribute('aria-pressed', !muted); };
$('sound').onclick = () => { muted = !muted; keep('qpc-over-muted', muted ? '1' : '0'); muteLabel(); };

// ---------- The over ----------
const RUN_UP = 1500, AFTER = 2000;
let round, state;
function start(practice) {
  round = practice ? { key: `practice:${Math.random()}`, shots: [], practice: true } : { key: day, shots: saved.shots };
  $('panel').hidden = true; $('game').hidden = false;
  resize(); wait();
}
const soFar = () => Over.play(round.key, round.shots);
const kindOf = b => b.out ? 'wicket' : b.runs >= 6 ? 'six' : b.runs >= 4 ? 'four' : b.runs ? 'run' : 'dot';
const mark = b => b.out ? 'W' : b.runs || '•';
function hud() {
  const s = soFar(), need = Math.max(0, s.target - s.runs), left = Over.BALLS - s.balls.length;
  $('need').textContent = s.won ? 'Chased!' : `${round.practice ? 'Practice: n' : 'N'}eed ${need} from ${left}`;
  $('pips').replaceChildren(...Array.from({ length: Over.BALLS }, (_, i) => Object.assign(document.createElement('li'), {
    className: s.balls[i] ? kindOf(s.balls[i]) : i === s.balls.length && !s.over ? 'now' : '', textContent: s.balls[i] ? mark(s.balls[i]) : ''
  })));
  $('wickets').textContent = '🏏'.repeat(Over.WICKETS - s.wickets) || '—';
}
function wait() {
  const s = soFar();
  if (s.over) return result();
  state = { phase: 'ready', at: performance.now(), ball: Over.delivery(round.key, round.shots.length) };
  hud();
  $('say').textContent = round.shots.length ? 'Tap here or a side button when you are ready.' : `Chase ${s.target} in ${Over.BALLS} balls. Tap the ground to face the first one.`;
}
function bowl() {
  if (state.phase !== 'ready') return;
  sound();
  state = { ...state, phase: 'run', at: performance.now() };
  $('say').textContent = 'Watch the ball, then press a side.';
}
const flight = () => Over.TYPES[state.ball.type].ms;

// The tap: how early or late against the moment the ball reaches the bat.
function swing(side) {
  if (state.phase === 'ready') return bowl();
  if (state.phase === 'run') { $('say').textContent = 'Wait for the ball.'; return; }
  if (state.phase !== 'fly' || state.shot) return;
  const t = Math.round(performance.now() - state.at - flight());
  if (t < -450) return; // far too soon to mean anything
  state.shot = { side, t: clamp(t, -1000, 1000) };
  state.swungAt = performance.now();
}
function finish(now) {
  const n = round.shots.length, out = Over.hit(round.key, n, state.shot || null);
  if (n === 0 && !round.practice) Club.played('over', day);
  round.shots.push(state.shot || null);
  if (!round.practice) keep('qpc-over', JSON.stringify(saved));
  const connected = out.runs > 0 || out.out === 'Caught';
  state = { ...state, phase: 'after', at: now, out, connected, confetti: [] };
  sound(connected ? 'crack' : out.out ? 'out' : 'dot');
  if (out.out === 'Caught') setTimeout(() => sound('out'), 450);
  if (out.runs >= 4) sound('six'); else if (out.runs) sound('runs');
  if (out.runs === 6 && !calm) state.confetti = Array.from({ length: 90 }, () => ({ x: rand() * W, y: -20 - rand() * 160, v: 130 + rand() * 170, c: CROWD[Math.floor(rand() * CROWD.length)], s: rand() * 6 }));
  hud();
  $('say').textContent = `${out.timing}. ${out.out ? out.out + '!' : out.runs ? `${out.runs} ${out.runs === 1 ? 'run' : 'runs'}.` : 'No run.'}`;
}

// Where the ball is while it travels to the bat. t = 1 is the moment of contact.
function path(t) {
  const { line: lane, type } = state.ball, endX = [176, 200, 224][lane], startX = state.release[0], startY = state.release[1];
  const bounceAt = type === 'yorker' ? .9 : .62, bounceY = type === 'yorker' ? 455 : 380;
  const x = lerp(startX, endX, t), endY = type === 'yorker' ? 470 : 428;
  const y = t < bounceAt ? lerp(startY, bounceY, (t / bounceAt) ** 1.6) : lerp(bounceY, endY, (t - bounceAt) / (1 - bounceAt));
  return { x, y, r: 2.6 + Math.min(t, 1.15) ** 2.2 * 8, bounceAt, bounceY, bx: lerp(startX, endX, bounceAt) };
}

function update(now) {
  if (state.phase === 'run' && now - state.at > RUN_UP) { state = { ...state, phase: 'fly', at: state.at + RUN_UP, release: state.hand || [212, 140] }; }
  if (state.phase === 'fly' && (now - state.at > flight() + 230 || state.shot && now - state.at >= Math.max(flight(), state.swungAt - state.at) + 40)) finish(now);
  if (state.phase === 'after' && now - state.at > AFTER) wait();
}

function draw(now) {
  const age = state.phase === 'after' ? (now - state.at) / 1000 : 0, out = state.out;
  ctx.save();
  if (!calm && out && (out.runs >= 4 || out.out) && age < .4) ctx.translate(Math.sin(now / 17) * 6 * (1 - age / .4), Math.cos(now / 23) * 5 * (1 - age / .4));
  ground(now, out?.runs >= 4 ? Math.max(0, 1 - age / 2) : 0);

  // Where the hit ball goes.
  let chase = null, fly = null;
  if (state.phase === 'after' && state.connected) {
    const side = state.shot.side, six = out.runs === 6, four = out.runs === 4, caught = out.out === 'Caught';
    const to = six ? [[40, 250, 360][side], 20] : four ? [[-10, 236, 410][side], [290, 172, 290][side]] : caught ? SPOTS[side][0] : [[100, 214, 300][side], [316, 250, 316][side]];
    const t = clamp(age / (six ? 1.2 : caught ? .8 : .9)), lift = six ? 190 : caught ? 110 : four ? 14 : 8;
    fly = { x: lerp([176, 200, 224][state.ball.line], to[0], t), y: lerp(428, caught ? to[1] - to[2] * .95 : to[1], t) - Math.sin(Math.PI * t * (six ? .8 : 1)) * lift, r: lerp(10, six ? 2.4 : 4, t) };
    chase = { side, x: to[0], y: to[1], t: clamp(age / .6), catch: caught };
  }
  fielders(now, state.ball.open, chase);
  person(160, 246, 80, KITS.umpire, out?.runs === 6 && age > .3 ? POSES.six : POSES.stand);
  stumps(200, 231, 24);

  // Bowler, then ball, then the batter in front of everything on the pitch.
  const u = state.phase === 'run' ? clamp((now - state.at) / RUN_UP) : state.phase === 'ready' ? 0 : 1;
  const b = bowler(u, state.phase === 'fly' ? clamp((now - state.at) / 300) : state.phase === 'after' ? 1 : 0);
  if (state.phase === 'run') state.hand = b.hand;
  if (state.phase === 'ready' || state.phase === 'run') ball(b.hand[0], b.hand[1], 2.8, 0);

  const bowled = out?.out === 'Bowled';
  stumps(214, 494, 58, bowled ? age : 0);
  const lift = state.phase === 'run' ? clamp((now - state.at - 900) / 500) : state.phase === 'ready' ? 0 : 1;
  const swung = state.shot ? clamp((now - state.swungAt) / 260) : 0;
  batter(now, state.phase === 'after' && !state.shot ? clamp(1 - age * 3) : lift, swung, state.shot?.side ?? 1);

  if (state.phase === 'fly') {
    const t = (now - state.at) / flight(), p = path(t);
    if (t > p.bounceAt - .06) oval(p.bx, p.bounceY + 5, 9, 3.5, `rgba(120,80,30,${clamp(.5 - (t - p.bounceAt))})`);
    oval(p.x, lerp(236, 478, clamp(t)), p.r * .9, p.r * .3, '#00000030');
    ball(p.x, p.y, p.r, t * 9);
  }
  if (fly) ball(fly.x, fly.y, fly.r, age * 14);
  else if (state.phase === 'after' && !bowled) ball([176, 200, 224][state.ball.line] + 10 * age, 428 + age * 260, 10, 0);

  if (state.phase === 'ready') banner('TAP TO BAT', 30, '#fff', 300);
  if (state.phase === 'fly' && now - state.at < 450) banner(Over.TYPES[state.ball.type].name.toUpperCase(), 17, '#ffd23f', 186);
  if (state.phase === 'after') {
    const s = 1 + Math.max(0, .18 - age) * 4;
    const [text, colour, size] = out.out ? [out.out.toUpperCase() + '!', '#ff6b85', 52] : out.runs === 6 ? ['SIX!', '#ffd23f', 72] : out.runs === 4 ? ['FOUR!', '#ffd23f', 62] : out.runs ? [`+${out.runs}`, '#fff', 52] : ['DOT BALL', '#d9d6ea', 36];
    ctx.save(); ctx.translate(200, 118); ctx.rotate(-.04); ctx.scale(s, s);
    words(text, 0, 0, size, colour, '#17141f'); ctx.restore();
    banner(out.timing, 18, '#fff', 172);
    for (const p of state.confetti) { p.y += p.v / 60; rect(p.x + Math.sin(now / 200 + p.s) * 8, p.y, 6, 4 + Math.abs(Math.sin(now / 120 + p.s)) * 6, p.c, 1); }
  }
  ctx.restore();
}
function banner(text, size, colour, y) { words(text, 200, y, size, colour, '#17141f'); }

function frame(now) {
  if (round && !$('game').hidden) { update(now); if (!$('game').hidden) draw(now); }
  requestAnimationFrame(frame);
}

// ---------- Controls ----------
const buttons = [...document.querySelectorAll('.shots-row button')];
const press = side => { buttons[side].classList.add('down'); setTimeout(() => buttons[side].classList.remove('down'), 140); swing(side); };
for (const b of buttons) {
  b.onpointerdown = e => { e.preventDefault(); press(+b.dataset.side); };
  b.onclick = e => { if (e.detail === 0) press(+b.dataset.side); }; // keyboard
}
canvas.onpointerdown = e => {
  if (state.phase === 'ready') return bowl();
  const box = canvas.getBoundingClientRect();
  press(clamp(Math.floor((e.clientX - box.left) / box.width * 3), 0, 2));
};
addEventListener('keydown', e => {
  if (e.repeat || $('game').hidden) return;
  const side = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2 }[e.key];
  if (side !== undefined) { e.preventDefault(); press(side); }
  else if (e.key === ' ' && state.phase === 'ready') { e.preventDefault(); bowl(); }
});

// ---------- The result ----------
function element(tag, props) { return Object.assign(document.createElement(tag), props); }
async function result() {
  const s = soFar();
  state = { phase: 'done', at: 0, ball: Over.delivery(round.key, 0) };
  $('game').hidden = true;
  const panel = $('panel'); panel.hidden = false;
  const row = element('div', { className: 'overballs' });
  row.append(...s.balls.map(b => element('span', { className: kindOf(b), textContent: mark(b), title: b.timing })));
  panel.replaceChildren(
    element('h2', { textContent: s.won ? 'You chased it! 🏆' : `Short by ${s.target - s.runs}` }),
    element('div', { className: 'score', textContent: `${s.runs}/${s.wickets}` }),
    element('p', { className: 'soft', textContent: `Target ${s.target} · ${s.balls.length} ${s.balls.length === 1 ? 'ball' : 'balls'} · ${s.points} points` }),
    row);
  const practise = element('button', { className: 'ghost-btn', textContent: 'Practice over', onclick: () => start(true) });
  if (round.practice) { panel.append(element('button', { className: 'btn', textContent: 'Today’s result', onclick: () => start(false) }), practise); return; }
  const rank = element('p', { className: 'soft' }); rank.setAttribute('role', 'status');
  const share = element('button', { className: 'btn', textContent: 'Challenge a friend', onclick: async () => {
    const marks = s.balls.map(b => ({ six: '6️⃣', four: '4️⃣', run: '🔵', dot: '⚪', wicket: '❌' })[kindOf(b)]).join('');
    const text = `Super Over ${day}\n${marks}\n${s.won ? 'Chased' : 'Fell short of'} ${s.target}: ${s.runs}/${s.wickets}\nCan you do better? ${location.origin}/over/`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); share.textContent = 'Copied'; } } catch {}
  } });
  panel.append(rank, share, practise);
  const board = await Club.score('over', day, 'daily', { shots: saved.shots });
  rank.textContent = board?.rank ? `#${board.rank} of ${board.of} today` : 'Your score could not reach the board.';
}

muteLabel();
start(false);
requestAnimationFrame(frame);
