// Super Over. rules.js decides what each ball does (the server replays it); this file is what you see and touch.
const $ = id => document.getElementById(id);
const day = new Date().toLocaleDateString('en-CA');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let saved;
try { saved = JSON.parse(localStorage.getItem('qpc-over')); } catch {}
if (saved?.day !== day || !Array.isArray(saved.shots) || !saved.shots.every(Over.valid) || !Over.play(Rounds.key(day, saved.round), saved.shots)) saved = { day, shots: [] };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let muted = false;
try { muted = localStorage.getItem('qpc-over-muted') === '1'; } catch {}

const H = 600; let W = 400; // the picture is always 600 high; phones see less at the sides
const canvas = $('ground'), ctx = canvas.getContext('2d');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const RAD = Math.PI / 180;

function resize() {
  const box = canvas.getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, 2);
  if (!box.width) return;
  W = H * box.width / box.height;
  for (const c of [canvas, $('stage')]) { c.width = Math.round(box.width * r); c.height = Math.round(box.height * r); }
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
const line = (points, stroke, width) => { ctx.lineCap = ctx.lineJoin = 'round'; shape(null, () => points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), stroke, width); };
const rect = (x, y, w, h, fill, r = 0) => shape(fill, () => ctx.roundRect(x, y, w, h, r));
function words(text, x, y, size, fill, outline) {
  ctx.font = `900 ${size}px Futura, "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = size / 5; ctx.strokeText(text, x, y); }
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

// ---------- The camera ----------
// Metres, as in rules.js. It sits low behind the stumps, then follows the ball.
const FOCAL = 660, CENTRE = 262, HOME = { x: .16, y: 1.78, z: -5, yaw: 0, pitch: 2.4 * RAD };
let cam = { ...HOME }, lens = 1; // lens: above 1 the picture is zoomed in
function toCamera(x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), f = dx * s + dz * c;
  return [dx * c - dz * s, dy * Math.cos(cam.pitch) + f * Math.sin(cam.pitch), f * Math.cos(cam.pitch) - dy * Math.sin(cam.pitch)];
}
// Where a point is on screen, and how many pixels a metre is there. Null when it is behind the camera.
function spot(x, y, z) {
  const [r, u, d] = toCamera(x, y, z);
  const f = FOCAL * lens;
  return d < .5 ? null : { x: W / 2 + f * r / d, y: CENTRE - f * u / d, m: f / d };
}
const PARTY = ['#ffd23f', '#ff4f8b', '#33e1ed', '#ffffff', '#3ddc84', '#ff7a45', '#8b5cf6'];

// ---------- The players ----------
const { KITS, POSES, blend, running, person } = Stage;
const BIG = 1.22; // fielders are drawn a little larger than life so that they can be seen
function between(steps, t) { // steps through [time, pose] pairs, easing from each to the next
  if (t <= steps[0][0]) return steps[0][1];
  for (let i = 1; i < steps.length; i++) if (t <= steps[i][0]) return blend(steps[i - 1][1], steps[i][1], smooth((t - steps[i - 1][0]) / (steps[i][0] - steps[i - 1][0])));
  return steps[steps.length - 1][1];
}
// The bowler runs in, jumps and brings the arm over. u runs from 0 (start of run) to 1 (ball let go).
function bowler(u, after) {
  const run = clamp(u / .72), steps = run * 21;
  const pose = after > 0 ? between([[0, POSES.release], [.4, POSES.follow], [1, POSES.ready]], after)
    : u <= 0 ? POSES.hold : u < .72 ? running(steps) : between([[.72, running(21)], [.81, POSES.gather], [.9, POSES.stride], [.955, POSES.arm], [1, POSES.release]], u);
  return person(.75, lerp(30.5, 19.3, u < .72 ? run * .86 : .86 + (u - .72) / .28 * .14) - smooth(clamp(after)) * 1.7, 180, 1.42, pose, KITS.bowler);
}
const BAT = { x: -.5, z: .35 }; // where the batter stands
function batter(now, lift, swing, shot, ballAt) {
  const a = shot?.a ?? 0, kind = shot?.block ? 'defend' : a < -118 ? shot.loft ? 'sweep' : 'defend' : a < -50 ? 'pull' : a > 50 ? 'cut' : 'drive';
  let pose = blend(POSES.stance, POSES.backlift, lift);
  if (swing > 0) {
    const reach = { ...POSES[kind], ...Stage.meet([ballAt.x - BAT.x, ballAt.y, .8 - BAT.z], kind) };
    pose = kind === 'defend' ? between([[0, pose], [.5, reach]], swing) : between([[0, pose], [.5, reach], [.7, POSES[kind + 'Mid']], [1, POSES[kind + 'End']]], swing);
  } else if (!lift && !calm) { // breathing, and tapping the bat
    const b = Math.sin(now / 420) * .008, tap = Math.max(0, Math.sin(now / 190)) * .05;
    pose = { ...pose, n: [pose.n[0], pose.n[1] + b, pose.n[2]], g: [pose.g[0], pose.g[1] + b + tap * .3, pose.g[2]], b: [pose.b[0] + tap, pose.b[1] + tap, pose.b[2] - tap] };
  }
  person(BAT.x, BAT.z, 0, 1.03, pose, KITS.batter);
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
    if (kind === 'thud') tone(170, 60, .09, .4);
    if (kind === 'soft') tone(520, 160, .06, .35, 'triangle');
    if (kind === 'whoosh') roar(1800, .18, .25);
  } catch {}
}
const muteLabel = () => { $('sound').textContent = muted ? '🔇' : '🔊'; $('sound').setAttribute('aria-pressed', !muted); };
$('sound').onclick = () => { muted = !muted; keep('qpc-over-muted', muted ? '1' : '0'); muteLabel(); };

// ---------- The over ----------
const RUN_UP = 1900, SWING = 150, SHOWN = 2300; // SWING: from the start of the swipe to bat on ball
let round, state;
const finger = { down: false, points: [] };
function again() { saved = { day, round: (saved.round || 0) + 1, shots: [] }; keep('qpc-over', JSON.stringify(saved)); start(); }
function start() {
  round = { key: Rounds.key(day, saved.round), shots: saved.shots };
  $('panel').hidden = true; $('game').hidden = false;
  resize(); wait();
  $('intro').hidden = round.shots.length > 0 || saved.round > 0;
  if (!$('intro').hidden) $('chase').textContent = `Chase ${Over.target(day)} in ${Over.BALLS} balls`;
}
const soFar = () => Over.play(round.key, round.shots);
const kindOf = b => b.out ? 'wicket' : b.runs >= 6 ? 'six' : b.runs >= 4 ? 'four' : b.runs ? 'run' : 'dot';
const mark = b => b.out ? 'W' : b.runs || '•';
function hud() {
  const s = soFar(), need = Math.max(0, s.target - s.runs), left = Over.BALLS - s.balls.length;
  $('need').textContent = s.won ? 'Chased!' : `Need ${need} from ${left}`;
  $('pips').replaceChildren(...Array.from({ length: Over.BALLS }, (_, i) => Object.assign(document.createElement('li'), {
    className: s.balls[i] ? kindOf(s.balls[i]) : i === s.balls.length && !s.over ? 'now' : '', textContent: s.balls[i] ? mark(s.balls[i]) : ''
  })));
  $('wickets').textContent = '🏏'.repeat(Over.WICKETS - s.wickets) || '—';
}
function wait() {
  if (soFar().over) return result();
  const next = Over.delivery(round.key, round.shots.length);
  state = { phase: 'ready', at: performance.now(), ball: next, men: Over.crew(next.field) };
  hud();
  $('say').textContent = facing();
}
function bowl() {
  if (state.phase !== 'ready' || !$('intro').hidden) return;
  sound();
  state = { ...state, phase: 'run', at: performance.now() };
  $('say').textContent = WORDS[input][2];
}
const flight = () => Over.TYPES[state.ball.type].ms;

// The bat starts moving when the finger does. The direction and length are read at contact.
function swing(at) {
  if (state.phase !== 'fly' || state.swung) return;
  const t = Math.round(at - (state.at + flight() - SWING));
  if (t < -430) return; // far too soon to mean anything
  state.swung = { at, t: clamp(t, -1000, 1000) };
  sound('whoosh');
}
function aim() { // what the swipe looks like so far
  const p = finger.points, n = p.length;
  if (n < 2 || !finger.from) return null;
  const from = finger.from, to = p[n - 1], back = p.findLast(q => to.at - q.at > 30) || p[0];
  let long = Math.hypot(to.x - from.x, to.y - from.y);
  if (finger.down && to.at > back.at) long += Math.hypot(to.x - back.x, to.y - back.y) / (to.at - back.at) * 45; // still moving
  return { a: Math.round(Math.atan2(to.x - from.x, from.y - to.y) / RAD), long, loft: long >= canvas.clientHeight * .18 ? 1 : 0 };
}
// When bat meets ball: on time for anything that connects, so the shot always looks joined up.
const contactAt = () => {
  const due = state.at + flight();
  if (!state.swung) return due + 230;
  const { t } = state.swung;
  return Math.abs(t) <= Over.EDGE || state.swung.block ? due + clamp(t, 0, 45) : due + 160;
};
function contact(now) {
  const n = round.shots.length, s = state.swung, a = aim();
  const shot = !s ? null : s.block ? { block: 1, t: s.t } : { a: s.key?.a ?? a?.a ?? 0, t: s.t, loft: s.key?.loft ?? a?.loft ?? 0 };
  const out = Over.hit(round.key, n, shot);
  if (n === 0) Club.played('over', Club.round(day, saved.round));
  round.shots.push(shot);
  keep('qpc-over', JSON.stringify(saved));
  if (soFar().over) Club.score('over', day, 'daily', { shots: saved.shots, round: saved.round }); // now, in case they leave during the last ball
  const clean = out.hit && out.quality > .8;
  state = { ...state, phase: 'play', at: now, shot, out, meet: { x: laneX(), y: height() }, freeze: calm || !out.hit ? 0 : clean ? 120 : 50, clean, view: { ...cam } };
  if (out.hit) { sound(out.quality > .5 ? 'crack' : 'soft'); if (out.quality > .5 && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(clean ? 35 : 15); }
  $('say').textContent = out.hit ? `${out.name}…` : out.name;
}
function reveal(now) {
  const { out } = state;
  state = { ...state, phase: 'shown', shownAt: now, confetti: [] };
  if (out.out) sound('out'); else if (out.runs >= 4) sound('six'); else if (out.runs) sound('runs'); else sound('dot');
  if (out.runs === 6 && !calm) state.confetti = Array.from({ length: 90 }, () => ({ x: Math.random(), y: -20 - Math.random() * 160, v: 130 + Math.random() * 170, c: PARTY[Math.floor(Math.random() * PARTY.length)], s: Math.random() * 6 }));
  hud();
  const what = out.out ? `${out.out}!` : out.runs ? `${out.runs} ${out.runs === 1 ? 'run' : 'runs'}.` : 'No run.';
  $('say').textContent = `${out.name}. ${out.timing}. ${what}${out.tip && out.runs < 4 ? ` ${out.tip}.` : ''}`;
}

const laneX = () => [-.2, 0, .42][state.ball.line + 1];
const height = () => Over.TYPES[state.ball.type].height;
// Where the ball is on its way to the bat. t = 1 is the moment of contact.
function delivered(t) {
  const { land } = Over.TYPES[state.ball.type], from = state.hand || { x: .65, y: 2.2, z: 18.8 }, u = Math.max(0, t), run = from.z - .8, lands = (from.z - land) / run;
  const bend = Math.min(1, u) * (1 - Math.min(1, u)) * 4 * state.ball.swing, after = (u - lands) / (1 - lands);
  const y = u < lands ? lerp(from.y, .06, (u / lands) ** 1.8) : .06 + (height() - .06) * (after * 1.35 - .35 * after * after);
  return { x: lerp(from.x, laneX(), Math.min(u, 1.4)) + bend, y: Math.max(.06, y), z: from.z - run * u, lands };
}
// How far through the hit we are, in the rules' seconds.
const played = now => Math.max(0, now - state.at - state.freeze) / 1000 * 1.25;
const inPlay = t => { const { path } = state.out, i = clamp(t / Over.STEP, 0, path.length - 1), a = path[Math.floor(i)], b = path[Math.ceil(i)], k = i % 1, off = Math.max(0, 1 - t * 2.5); // leaves from the bat, then joins the rules' path
  return { x: lerp(a[0], b[0], k) + state.meet.x * off, y: lerp(a[1], b[1], k) + (state.meet.y - path[0][1]) * off, z: lerp(a[2], b[2], k) }; };

function update(now) {
  if (state.phase === 'run' && now - state.at > RUN_UP) state = { ...state, phase: 'fly', at: state.at + RUN_UP };
  if (state.phase === 'fly') {
    const t = (now - state.at) / flight();
    if (!state.landed && t > delivered(t).lands) { state.landed = true; sound('thud'); }
    if (now >= contactAt()) contact(now);
  }
  if (state.phase === 'play' && (state.out.hit ? played(now) >= state.out.time : now - state.at > (state.out.out ? 60 : 380))) reveal(now);
  if (state.phase === 'shown' && now - state.shownAt > SHOWN) wait();
}

let last = 0;
function look(now) {
  const gone = Math.min(.05, (now - last) / 1000), k = 1 - Math.exp(-gone * 4.5); last = now;
  if (state.phase !== 'play' && state.phase !== 'shown' || !state.out.hit) {
    // Creep forward and down as the bowler arrives, so that the ball comes straight at you.
    const u = calm ? 0 : state.phase === 'run' ? smooth(clamp((now - state.at) / RUN_UP)) : state.phase === 'ready' ? 0 : 1;
    // Close in on the bowler's run, and be back before the ball is let go.
    const run = state.phase === 'run' && !calm ? (now - state.at) / RUN_UP : 0;
    lens = 1 + .8 * smooth(clamp(run / .22)) * (1 - smooth(clamp((run - .62) / .3)));
    cam = { ...HOME, y: HOME.y - .2 * u, z: HOME.z + .55 * u };
    return;
  }
  lens = 1;
  const t = played(now), b = inPlay(t), end = state.out.path.at(-1), v = state.view;
  if (t < .1) return;
  const far = Math.hypot(b.x, b.z), way = Math.atan2(end[0], end[2]), from = Math.max(-5, far - 15), high = 2.6 + Math.min(4.5, far * .08) + b.y * .22;
  const want = { x: Math.sin(way) * from, y: high, z: Math.cos(way) * from };
  for (const c of ['x', 'y', 'z']) v[c] += (want[c] - v[c]) * k;
  const facing = Math.atan2(b.x - v.x, b.z - v.z), off = Math.atan2(Math.sin(facing - v.yaw), Math.cos(facing - v.yaw));
  v.yaw += off * Math.min(1, k * 1.8);
  const away = Math.max(5, Math.hypot(b.x - v.x, b.z - v.z)), down = Math.atan2(v.y - b.y * .8 - .5, away);
  v.pitch += (clamp(down, -.6, .5) - v.pitch) * k;
  cam = v;
}

function draw(now) {
  look(now);
  const { phase, out } = state, hitting = phase === 'play' || phase === 'shown', t = hitting && out.hit ? played(now) : 0;
  const shown = phase === 'shown' ? (now - state.shownAt) / 1000 : 0, since = hitting ? (now - state.at) / 1000 : 0;
  Stage.clear();

  // ---------- In the world ----------
  const b = hitting && out.hit ? inPlay(t) : null, end = b && out.path.at(-1), big = p => { const m = spot(p.x, p.y, p.z)?.m || 60; return Math.max(phase === 'fly' ? .1 : .07, (phase === 'fly' ? 5 : 2.9) / m); };
  const u = phase === 'run' ? clamp((now - state.at) / RUN_UP) : phase === 'ready' ? 0 : 1;
  let held = null;
  state.men.forEach((man, i) => {
    const mine = b && out.fielder === i;
    if (i === 1 && !mine) return; // the bowler is drawn on their own below
    let { x, z } = man, pose = phase === 'ready' ? POSES.stand : i ? POSES.ready : POSES.crouch, face = Math.atan2((b?.x ?? 0) - x, (b?.z ?? 0) - z) / RAD;
    if (i === 0 && !b) return;
    if (b) {
      const gap = Math.hypot(end[0] - x, end[2] - z), go = Math.max(0, t - .4), to = Math.atan2(end[0] - x, end[2] - z) / RAD;
      if (mine) {
        const k = clamp(go / Math.max(.05, out.time - .4)); x = lerp(x, end[0], k); z = lerp(z, end[2], k);
        if (k >= 1) { pose = out.out ? (shown > .5 ? POSES.cheer : POSES.catching) : POSES.hold; face = Math.atan2(-x, -z) / RAD; held = 1; }
        else if (gap > 1.5) { pose = out.out && out.time - t < .3 ? blend(running(now / 70), POSES.catching, clamp(1 - (out.time - t) / .3)) : running(now / 70 + i); face = to; }
        else if (out.out) pose = POSES.catching;
      } else if (gap < 32 && go) {
        const k = Math.min(.75, go * 5.2 / Math.max(1, gap)); x = lerp(x, end[0], k); z = lerp(z, end[2], k);
        if (phase !== 'shown' && k < .75) { pose = running(now / 70 + i); face = to; } else pose = out.out && phase === 'shown' ? POSES.cheer : POSES.stand;
      }
    }
    const p = person(x, z, face, BIG, pose, i ? KITS.field : KITS.keeper, { lift: pose === POSES.cheer && !calm ? Math.max(0, Math.sin(now / 110 + i)) * .2 : 0 });
    if (mine && held) held = [0, 1, 2].map(q => (p.lh[q] + p.rh[q]) / 2);
  });
  person(-1.5, 23.6, 180, 1.12, phase === 'shown' && out.runs === 6 ? POSES.six : POSES.stand, KITS.umpire);
  if (!(b && out.fielder === 1)) {
    const after = phase === 'fly' ? (now - state.at) / 700 : hitting ? 1 : 0, p = bowler(u, clamp(after));
    if (phase === 'run') state.hand = { x: p.rh[0], y: p.rh[1], z: p.rh[2] };
    if (phase === 'ready' || phase === 'run') Stage.ball(p.rh, .062, 0);
  }
  Stage.stumps(20, 0);
  const bowled = out?.out === 'Bowled';
  Stage.stumps(-.35, bowled ? Math.max(.01, since) : 0);

  // The batters, who run once the ball is on its way.
  const most = b && !out.out ? (out.runs >= 4 ? .8 : out.runs) : 0, lengths = Math.min(most, Math.max(0, t - .55) / 2.3), leg = lengths % 2, along = leg > 1 ? 2 - leg : leg, out1 = leg <= 1;
  const off = lengths > 0 && lengths < most;
  person(lerp(2.5, 1.5, clamp(along * 3)), lerp(19, .9, along), out1 ? 180 : 0, 1.05, off ? running(now / 70, true) : { ...POSES.stand, g: [.22, .9, .16], b: [.1, -1, .3] }, KITS.batter);
  if (lengths) person(-1.25, lerp(.9, 19, along), out1 ? 0 : 180, 1.03, off ? running(now / 70 + 2, true) : { ...POSES.stand, g: [.22, .9, .16], b: [.1, -1, .3] }, KITS.batter);
  else {
    const lift = phase === 'run' ? smooth(clamp((now - state.at - RUN_UP + 650) / 500)) : phase === 'ready' ? 0 : hitting && !state.swung ? clamp(1 - since * 3) : 1;
    let swung = 0;
    if (state.swung) {
      const c = phase === 'fly' ? (Math.abs(state.swung.t) > Over.EDGE ? state.swung.at + SWING : contactAt()) : Math.min(state.at, state.swung.at + SWING * 1.6);
      swung = now < c ? .5 * clamp((now - state.swung.at) / Math.max(1, c - state.swung.at)) ** 1.5 : .5 + clamp((now - c - (state.freeze || 0)) / 300) * .5;
    }
    batter(now, lift, swung, hitting ? state.shot : state.swung ? { ...aim(), ...state.swung.key, block: state.swung.block } : null, hitting ? state.meet : { x: laneX(), y: height() });
  }

  let where = b;
  if (phase === 'fly') where = delivered((now - state.at) / flight());
  else if (hitting && !out.hit) where = bowled ? null : delivered(1 + since * 1000 / flight());
  if (where && where.z < cam.z + .6 && !b) where = null;
  if (held) { Stage.ball(held, big({ x: held[0], y: held[1], z: held[2] }), 0); where = null; }
  if (where) Stage.ball([where.x, Math.max(where.y, .06), where.z], big(where), -now / 45);

  let mark = [0, 0, 0, 0];
  if (phase === 'fly') { const d = delivered(delivered(0).lands), h = state.hand || { x: .65 }; mark = [d.x, d.z, h.x, state.landed ? clamp(1 - ((now - state.at) / flight() - d.lands) * 6) : clamp((now - state.at) / 120)]; }
  Stage.render(cam, { W, H, focal: FOCAL * lens, cy: CENTRE }, { time: calm ? 0 : now / 1000 % 1000, cheer: calm ? 0 : phase === 'shown' && out.runs >= 4 ? 1 : phase === 'play' && t > .5 && out.runs >= 4 ? .5 : .06, mark });

  // ---------- On top ----------
  ctx.clearRect(0, 0, W, H);
  const jolt = calm ? 0 : phase === 'play' && state.clean ? Math.max(0, 1 - since / .25) : phase === 'shown' && (out.runs === 6 || out.out) ? Math.max(0, 1 - shown / .4) : 0;
  $('stage').style.transform = jolt ? `translate(${Math.sin(now / 17) * 6 * jolt}px,${Math.cos(now / 23) * 5 * jolt}px) scale(1.02)` : '';
  if (phase === 'fly') flightPath((now - state.at) / flight(), where, big);
  if (where && b && !calm) { // the streak behind the ball
    const back = q => t - q * .022 > 0 ? inPlay(t - q * .022) : null;
    for (let i = 1; i < 15; i++) { const q = back(i), p = q && spot(q.x, q.y, q.z); if (p) disc(p.x, p.y, Math.max(1.6, big(q) * p.m * (1 - i / 16)), `rgba(255,${state.clean ? '214,80' : '255,255'},${.42 * (1 - i / 15)})`); }
  }
  if (phase === 'fly') cue(now);
  if (phase === 'fly' && state.landed && !calm) { // dust where it pitches
    const d = delivered(delivered(0).lands), p = spot(d.x, 0, d.z), q = ((now - state.at) / flight() - d.lands) * 6;
    if (q < 1) for (let i = 0; i < 7; i++) disc(p.x + (i - 3) * p.m * .09 * (1 + q * 2), p.y - Math.sin(i * 2.1 + 1) ** 2 * p.m * .35 * q, p.m * (.05 + .06 * q), `rgba(236,205,150,${.55 * (1 - q)})`);
  }
  if (phase === 'play' && state.clean && since < .2 && !calm) { const m = spot(state.meet.x, state.meet.y, .8); if (m) for (let i = 0; i < 11; i++) line([[m.x + Math.cos(i * .571) * (16 + since * 120), m.y + Math.sin(i * .571) * (16 + since * 120)], [m.x + Math.cos(i * .571) * (30 + since * 260), m.y + Math.sin(i * .571) * (30 + since * 260)]], '#fff3b8', 4); }
  swipeTrail(now);
  radar(now, b);

  const mid = W / 2;
  if (phase === 'ready' && $('intro').hidden) banner(WORDS[input][0], 32, '#fff', 530);
  if (phase === 'fly' && now - state.at < 700) banner(`${Over.TYPES[state.ball.type].name.toUpperCase()} · ${speed()} km/h`, 19, '#ffd23f', 92);
  if (phase === 'play' && out.hit && since > .1) { banner(out.name.toUpperCase(), 26, '#fff', 92); banner(out.timing, 16, state.clean ? '#7df0a8' : '#ffd23f', 118); }
  if (phase === 'shown') {
    const grow = 1 + Math.max(0, .18 - shown) * 4;
    const [text, colour, px] = out.out ? [out.out.toUpperCase() + '!', '#ff6b85', 52] : out.runs === 6 ? ['SIX!', '#ffd23f', 84] : out.runs === 4 ? ['FOUR!', '#ffd23f', 70] : out.runs ? [`${out.runs} RUN${out.runs > 1 ? 'S' : ''}`, '#fff', 50] : ['DOT BALL', '#d9d6ea', 40];
    ctx.save(); ctx.translate(mid, 150); ctx.rotate(-.04); ctx.scale(grow, grow); words(text, 0, 0, px, colour, '#17141f'); ctx.restore();
    banner(out.runs === 6 ? `${out.name} · ${out.distance} m` : out.name, 19, '#fff', 206);
    if (state.shot) meter(state.shot.t);
    for (const p of state.confetti) { p.y += p.v / 60; rect(p.x * W + Math.sin(now / 200 + p.s) * 8, p.y, 6, 4 + Math.abs(Math.sin(now / 120 + p.s)) * 6, p.c, 1); }
  }
}
// Shown for colour: the speed that matches how long the ball takes.
const speed = () => Math.round(lerp(150, 98, (flight() - 1120) / 560)) + (state.ball.line + 1) * 2;
function banner(text, size, colour, y) { words(text, W / 2, y, size, colour, '#17141f'); }

// The line of the ball: solid where it has been, dots where it is going, and a mark where it will bounce.
function flightPath(T, ball, big) {
  const at = t => { const d = delivered(t); return spot(d.x, d.y, d.z); }, { lands } = delivered(0), pitch = delivered(lands);
  const ring = Array.from({ length: 25 }, (_, i) => spot(pitch.x + Math.cos(i / 24 * 2 * Math.PI) * .4, .01, pitch.z + Math.sin(i / 24 * 2 * Math.PI) * .75)).map(p => [p.x, p.y]);
  if (T < lands) { shape('#ffd23f66', () => ring.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); line(ring, '#17141f', 5); line(ring, '#ffd23f', 2.5); }
  for (let t = Math.ceil(T / .04 + .5) * .04; t < 1; t += .04) { const p = at(t); if (p) { const r = clamp(p.m * .035, 2, 4); disc(p.x, p.y, r + 1, '#17141f88'); disc(p.x, p.y, r, '#ffffffcc'); } }
  const been = []; for (let t = 0; t < T; t += .02) been.push(at(t)); been.push(at(T));
  for (const [colour, extra] of [['#17141f', 3], ['#ff3b46', 0]]) for (let i = 1; i < been.length; i++) { const a = been[i - 1], b = been[i]; if (a && b) { ctx.globalAlpha = .7 + .3 * i / been.length; line([[a.x, a.y], [b.x, b.y]], colour, clamp(b.m * .1, 3.5, 10) * (.6 + .4 * i / been.length) + extra); } }
  ctx.globalAlpha = 1;
  const p = ball && spot(ball.x, ball.y, ball.z); if (p) shape(null, () => ctx.arc(p.x, p.y, big(ball) * p.m + 1, 0, 7), '#17141f', 2);
}

// A ring closes on the spot where bat meets ball. Swipe as it closes.
function cue(now) {
  const m = spot(laneX(), height(), .8), left = state.at + flight() - SWING - now;
  if (state.swung || left < -Over.EDGE) return;
  const on = Math.abs(left) <= Over.PERFECT + 12, r = 20 + Math.max(0, left) / flight() * 120;
  shape(null, () => ctx.arc(m.x, m.y, 20, 0, 7), on ? '#7df0a8' : '#ffffff99', on ? 5 : 2);
  if (left > 0) shape(null, () => ctx.arc(m.x, m.y, r, 0, 7), `rgba(255,210,63,${clamp(1.1 - left / flight())})`, 3.5);
}
// The mark the finger leaves: white along the ground, gold in the air.
function swipeTrail(now) {
  const p = finger.points, a = finger.from && aim();
  if (!a || now - p.at(-1).at > 350) return;
  const k = W / canvas.clientWidth, colour = a.loft ? '#ffd23f' : '#ffffff', pts = p.filter(q => q.at >= finger.from.at).map(q => [q.x * k, q.y * k]);
  if (pts.length < 2) return;
  ctx.globalAlpha = clamp(1 - (now - p.at(-1).at) / 350);
  line(pts, colour + '55', 16); line(pts, colour, 6);
  const [x, y] = pts.at(-1); words(a.loft ? 'IN THE AIR' : 'ALONG THE GROUND', clamp(x, 80, W - 80), clamp(y - 22, 20, H - 20), 13, colour, '#17141f');
  ctx.globalAlpha = 1;
}
// The field from above, turned the same way as the swipe. While you wait it is large and names the shot in each direction.
const SHOTS = [[-180, -118, 'GLANCE'], [-118, -62, 'PULL'], [-62, -20, 'ON DRIVE'], [-20, 20, 'STRAIGHT'], [20, 62, 'COVER DRIVE'], [62, 118, 'CUT'], [118, 180, 'LATE CUT']];
let zoom = 1;
function radar(now, b) {
  zoom += ((state.phase === 'ready' ? 1 : 0) - zoom) * .14;
  const r = lerp(38, 178, zoom), x = lerp(W - 48, W / 2, zoom), y = lerp(50, 262, zoom), k = r / 66, put = (px, pz) => [x + px * k, y - (pz - Over.MIDDLE) * k], [ox, oy] = put(0, 0);
  const a = state.phase !== 'ready' && (state.shot && !state.shot.block ? state.shot : state.swung && (state.swung.key || finger.from && aim()));
  disc(x, y, r + 3, '#0d0928d0');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  SHOTS.forEach(([from, to], i) => {
    const picked = a && a.a >= from && (a.a < to || to === 180);
    shape(picked ? '#e0a800' : i % 2 ? '#37a85d' : '#23834a', () => { ctx.moveTo(ox, oy); ctx.arc(ox, oy, r * 2, (from - 90) * RAD, (to - 90) * RAD); ctx.closePath(); }, `rgba(255,255,255,${.25 + .4 * zoom})`, lerp(.6, 1.5, zoom));
  });
  ctx.restore();
  shape(null, () => ctx.arc(x, y, Over.ROPE * k, 0, 7), '#ffffffcc', 1.4);
  const [px, py] = put(0, 20); rect(px - 2.4 * k, py, 4.8 * k, 20 * k, '#e2c48b');
  if (a) line([[ox, oy], put(Math.sin(a.a * RAD) * 48, Math.cos(a.a * RAD) * 48)], a.loft ? '#ffd23f' : '#fff', 2);
  state.men.forEach((m, i) => { const [mx, my] = put(m.x, m.z), s = lerp(2.4, 6, zoom); if (zoom > .5) disc(mx, my, s + 1.5, '#17141f'); disc(mx, my, s, i < 2 ? '#ffb3a6' : '#ff4a35'); });
  disc(ox, oy, lerp(2.4, 6, zoom), '#3b82f6');
  if (zoom > .6) {
    ctx.globalAlpha = clamp((zoom - .6) * 2.5);
    for (const [from, to, name] of SHOTS) { const fine = Math.abs(from + to) > 200, m = (fine ? Math.sign(from + to) * 132 : (from + to) / 2) * RAD, far = fine ? 35 : 48, [tx, ty] = put(Math.sin(m) * far, Math.cos(m) * far); words(name, tx, ty, 14, '#fff', '#17141f'); }
    ctx.globalAlpha = 1;
  }
  if (b) disc(...put(b.x, b.z), 2.8, '#fff');
}
// How early or late the last swipe was.
function meter(t) {
  const x = W / 2, y = 560, half = 110, at = v => x + clamp(v / 200, -1, 1) * half;
  rect(x - half - 8, y - 22, half * 2 + 16, 44, '#120d26cc', 12);
  rect(x - half, y - 2, half * 2, 8, '#ff4f6d', 4); rect(at(-Over.OKAY), y - 2, at(Over.OKAY) - at(-Over.OKAY), 8, '#ffd23f'); rect(at(-Over.PERFECT), y - 2, at(Over.PERFECT) - at(-Over.PERFECT), 8, '#3ddc84');
  words('EARLY', x - half + 20, y - 12, 10, '#d9d6ea'); words('LATE', x + half - 16, y - 12, 10, '#d9d6ea'); words(Math.abs(t) <= Over.PERFECT ? 'ON TIME' : `${Math.abs(t)} ms`, x, y - 12, 10, '#fff');
  disc(at(t), y + 2, 8, '#17141f'); disc(at(t), y + 2, 5.5, '#fff');
}

function frame(now) {
  if (round && !$('game').hidden && !Help.open) { controller(); update(now); if (!$('game').hidden) draw(now); }
  requestAnimationFrame(frame);
}

// ---------- Controls ----------
const point = e => { const box = canvas.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top, at: Math.min(performance.now(), e.timeStamp || performance.now()) }; };
canvas.onpointerdown = e => {
  if (finger.down || e.button) return;
  using(e.pointerType === 'mouse' ? 'mouse' : 'touch');
  if (state.phase === 'shown' && performance.now() - state.shownAt > 700) wait();
  else if (state.phase === 'ready') bowl();
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  Object.assign(finger, { down: true, id: e.pointerId, points: [point(e)], from: null, idle: state.phase !== 'fly' });
};
canvas.onpointermove = e => {
  if (!finger.down || e.pointerId !== finger.id) return;
  const add = p => {
    finger.points.push(p);
    if (finger.from || state.phase !== 'fly') return;
    // A resting finger may drift; only a quick movement is a shot.
    const from = finger.points.find(q => p.at - q.at < 110);
    if (Math.hypot(p.x - from.x, p.y - from.y) > 13) { finger.from = from; swing(p.at); if (!state.swung) finger.from = null; }
  };
  const all = e.getCoalescedEvents?.() || [];
  for (const q of all.length ? all : [e]) add(point(q));
};
canvas.onpointerup = canvas.onpointercancel = e => {
  if (e.pointerId !== finger.id || !finger.down) return;
  finger.down = false;
  const first = finger.points[0], now = point(e);
  if (e.type === 'pointerup' && !finger.idle && !finger.from && state.phase === 'fly' && !state.swung && now.at - first.at < 260) {
    swing(first.at);
    if (!state.swung) return;
    if (e.pointerType !== 'mouse') { state.swung.block = 1; return; }
    // A mouse click hits towards the pointer; on the batter it is a block.
    const k = W / canvas.clientWidth, at = spot(BAT.x, .9, BAT.z), dx = first.x * k - at.x, dy = at.y - first.y * k;
    if (Math.hypot(dx, dy) < 60) state.swung.block = 1; else state.swung.key = { a: Math.round(Math.atan2(dx, dy) / RAD), loft: e.shiftKey ? 1 : 0 };
  }
};
// Keyboard: arrows or WASD (two together for a diagonal), Shift for in the air, Space or Enter to face the ball and to block.
const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
const held = new Set();
// One press for "go on": face the next ball, or block the one that is coming.
function press() {
  if (state.phase === 'ready') return bowl();
  if (state.phase === 'shown') { if (performance.now() - state.shownAt > 700) wait(); return; }
  if (state.phase === 'fly' && !state.swung) { swing(performance.now()); if (state.swung) state.swung.block = 1; }
}
function steer(x, y, loft) { // a shot from keys or a controller; it can still be adjusted until bat meets ball
  if (state.phase !== 'fly' || state.swung && !state.swung.key || !x && !y) return;
  if (!state.swung) swing(performance.now());
  if (state.swung) state.swung.key = { a: Math.round(Math.atan2(x, y) / RAD), loft: loft || state.swung.key?.loft ? 1 : 0 };
}
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => held.clear());
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('game').hidden) return;
  const go = e.code === 'Space' || e.code === 'Enter';
  if (go && e.target.closest?.('button,a')) return; // it presses that button instead
  if (!go && !WAY[e.code] && e.key !== 'Shift') return;
  if (e.key !== 'Shift') e.preventDefault();
  if (e.repeat) return;
  using('keys');
  if (!$('intro').hidden) { if (go) $('go').click(); return; }
  if (go) return press();
  held.add(e.code);
  const [x, y] = [...held].reduce((sum, k) => WAY[k] ? [sum[0] + WAY[k][0], sum[1] + WAY[k][1]] : sum, [0, 0]);
  if (e.key === 'Shift' && !state.swung) return; // Shift alone is not a shot
  steer(x, y, e.shiftKey);
});
// Game controller: stick or pad to hit, a shoulder button or trigger for in the air, any face button to face and to block.
let padDown = false;
function controller() {
  const pad = navigator.getGamepads?.().find(q => q?.connected); if (!pad) return;
  const on = i => pad.buttons[i]?.pressed, face = on(0) || on(1) || on(2) || on(3), fresh = face && !padDown;
  let x = pad.axes[0] || 0, y = -(pad.axes[1] || 0);
  if (Math.hypot(x, y) < .55) { x = (on(15) ? 1 : 0) - (on(14) ? 1 : 0); y = (on(12) ? 1 : 0) - (on(13) ? 1 : 0); }
  padDown = face;
  if (!face && !x && !y) return;
  using('pad');
  if (!$('intro').hidden) { if (fresh) $('go').click(); return; }
  if (fresh) press();
  steer(x, y, on(4) || on(5) || on(6) || on(7));
}

// Words that fit whatever is being used. It starts from the kind of device and changes with the first press.
const WORDS = {
  touch: ['TAP TO FACE', 'tap to face', 'Swipe where you want to hit it, as the ring closes.'],
  mouse: ['CLICK TO FACE', 'click to face', 'Click or swipe where you want to hit it, as the ring closes.'],
  keys: ['SPACE TO FACE', 'press Space to face', 'Arrow key as the ring closes. Hold Shift to go big.'],
  pad: ['PRESS TO FACE', 'press a button to face', 'Push the stick as the ring closes. Hold a trigger to go big.']
};
let input = matchMedia('(hover:hover) and (pointer:fine)').matches ? 'mouse' : 'touch';
function using(kind) {
  if (kind === input) return;
  input = kind; document.body.dataset.input = kind;
  if (state?.phase === 'ready') $('say').textContent = facing();
}
const facing = () => `${Over.FIELDS[state.ball.field].name}. Pick a shot that finds a gap, then ${WORDS[input][1]}.`;
document.body.dataset.input = input;

$('go').onclick = () => { $('intro').hidden = true; canvas.focus({ preventScroll: true }); bowl(); };

// Reading the rules stops the game. A ball on its way is bowled again; anything later carries on where it was.
Help.on(() => { finger.down = false; held.clear(); }, ms => {
  if ($('game').hidden) return;
  if ((state.phase === 'run' || state.phase === 'fly') && !state.swung) wait();
  else {
    state.at += ms;
    if (state.shownAt) state.shownAt += ms;
    if (state.swung) state.swung.at += ms;
  }
  if ($('intro').hidden) canvas.focus({ preventScroll: true });
});

// ---------- The result ----------
function element(tag, props) { return Object.assign(document.createElement(tag), props); }
async function result() {
  const s = soFar();
  state = { phase: 'done', at: 0, ball: Over.delivery(round.key, 0), men: [] };
  $('game').hidden = true;
  const panel = $('panel'); panel.hidden = false;
  const row = element('div', { className: 'overballs' });
  row.append(...s.balls.map(b => element('span', { className: kindOf(b), textContent: mark(b), title: `${b.name}, ${b.timing}` })));
  panel.replaceChildren(
    element('h2', { textContent: s.won ? 'You chased it! 🏆' : `Short by ${s.target - s.runs}` }),
    element('div', { className: 'score', textContent: `${s.runs}/${s.wickets}` }),
    element('p', { className: 'soft', textContent: `Target ${s.target} · ${s.balls.length} ${s.balls.length === 1 ? 'ball' : 'balls'} · ${s.points} points` }),
    row);
  const rank = element('p', { className: 'soft' }); rank.setAttribute('role', 'status');
  const share = element('button', { className: 'ghost-btn', textContent: 'Challenge a friend', onclick: async () => {
    const marks = s.balls.map(b => ({ six: '6️⃣', four: '4️⃣', run: '🔵', dot: '⚪', wicket: '❌' })[kindOf(b)]).join('');
    const text = `Super Over ${day}\n${marks}\n${s.won ? 'Chased' : 'Fell short of'} ${s.target}: ${s.runs}/${s.wickets}\nCan you do better? ${location.origin}/over/`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); share.textContent = 'Copied'; } } catch {}
  } });
  panel.append(rank, element('button', { className: 'btn', textContent: 'Play again', onclick: again }), share, element('p', { className: 'soft', textContent: 'A new over every time. Your best each day counts.' }));
  const board = await Club.score('over', day, 'daily', { shots: saved.shots, round: saved.round });
  rank.textContent = Club.place(board);
  if (board?.rank) Names.ask(rank);
}

// A phone may take the graphics away while the page is in the background.
$('stage').addEventListener('webglcontextlost', e => e.preventDefault());
$('stage').addEventListener('webglcontextrestored', () => Stage.setup($('stage')));
muteLabel();
if (Stage.setup($('stage'))) { start(); requestAnimationFrame(frame); }
else { $('panel').hidden = false; $('game').hidden = true; $('panel').textContent = 'This browser cannot draw the 3D ground. Please try a newer one.'; }
