// The 3D ground: a small renderer, the stadium, and players built from joints. No models or images are loaded.
// Metres, as in rules.js: x to the right, y up, z towards the bowler.
(function (root) {
  const RAD = Math.PI / 180, R0 = 10; // R0: the middle of the ground is 10 m up the pitch
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const size = a => Math.hypot(a[0], a[1], a[2]);
  const unit = a => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const right = deg => [Math.cos(deg * RAD), 0, -Math.sin(deg * RAD)], ahead = deg => [Math.sin(deg * RAD), 0, Math.cos(deg * RAD)];
  const SUN = unit([-.5, .72, -.55]);

  // ---------- Meshes: position, normal, colour, and a phase that makes the crowd jump ----------
  class Mesh {
    constructor(points) { this.v = new Float32Array(points * 10); this.i = new Uint32Array(points * 6); this.clear(); }
    clear() { this.n = 0; this.m = 0; }
    point(p, n, c, phase = 0) { const v = this.v, k = this.n * 10; v[k] = p[0]; v[k + 1] = p[1]; v[k + 2] = p[2]; v[k + 3] = n[0]; v[k + 4] = n[1]; v[k + 5] = n[2]; v[k + 6] = c[0]; v[k + 7] = c[1]; v[k + 8] = c[2]; v[k + 9] = phase; return this.n++; }
    tri(a, b, c) { this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
    quad(a, b, c, d, colour, facing, phase = 0) { // flat, with its normal turned towards `facing`
      let n = unit(cross(sub(b, a), sub(d, a))); if (facing && dot(n, facing) < 0) n = [-n[0], -n[1], -n[2]];
      const q = [a, b, c, d].map(p => this.point(p, n, colour, phase)); this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]);
    }
    box(o, x, y, z, colour) { // centre and three half-axes
      const at = (i, j, k) => add(add(add(o, x, i), y, j), z, k);
      for (const s of [-1, 1]) {
        this.quad(at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1), colour, [x[0] * s, x[1] * s, x[2] * s]);
        this.quad(at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1), colour, [y[0] * s, y[1] * s, y[2] * s]);
        this.quad(at(-1, -1, s), at(1, -1, s), at(1, 1, s), at(-1, 1, s), colour, [z[0] * s, z[1] * s, z[2] * s]);
      }
    }
    // A smooth skin over rings: each ring is [centre, half-width, half-depth, colour, side].
    tube(rings, side, sides = 10) {
      let before = -1;
      rings.forEach(([p, w, d, c, own], i) => {
        const t = unit(sub(rings[Math.min(rings.length - 1, i + 1)][0], rings[Math.max(0, i - 1)][0]));
        const want = own || side, r = unit(add(want, t, -dot(want, t))), f = cross(t, r), start = this.n;
        for (let k = 0; k < sides; k++) {
          const a = k / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
          this.point(add(add(p, r, x * w), f, y * d), unit(add([r[0] * x / w, r[1] * x / w, r[2] * x / w], f, y / d)), typeof c[0] === 'number' ? c : c[Math.abs(x) > .8 ? 1 : 0]);
        }
        if (before >= 0) for (let k = 0; k < sides; k++) { const l = (k + 1) % sides; this.tri(before + k, before + l, start + l); this.tri(before + k, start + l, start + k); }
        before = start;
      });
    }
    ball(o, x, y, z, colour, from = 0, to = 1, long = 12, lat = 8) { // an ellipsoid from top (0) to bottom (1)
      const L = [size(x), size(y), size(z)], start = this.n;
      for (let i = 0; i <= lat; i++) for (let k = 0; k <= long; k++) {
        const v = (from + (to - from) * i / lat) * Math.PI, u = k / long * Math.PI * 2, a = Math.sin(v) * Math.cos(u), b = Math.cos(v), c = Math.sin(v) * Math.sin(u);
        this.point(add(add(add(o, x, a), y, b), z, c), unit(add(add([x[0] * a / L[0] ** 2, x[1] * a / L[0] ** 2, x[2] * a / L[0] ** 2], y, b / L[1] ** 2), z, c / L[2] ** 2)), typeof colour === 'function' ? colour(a, b, c) : colour);
        if (i && k) { const q = start + i * (long + 1) + k; this.tri(q, q - 1, q - long - 2); this.tri(q, q - long - 2, q - long - 1); }
      }
    }
  }

  // ---------- Players ----------
  const K = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && v[0] === '#' ? hex(v) : v]));
  const KITS = {
    batter: K({ shirt: '#2f6bff', side: '#ffd23f', trouser: '#1f3fae', skin: '#a8693f', shoe: '#f4f4f4', head: 'helmet', lid: '#1a2f86', pad: '#f3f1ea', glove: '#f7f5ee' }),
    bowler: K({ shirt: '#ff6a3d', side: '#ffd23f', trouser: '#e24a24', skin: '#8f5a38', shoe: '#ffffff', hair: '#17100c', head: 'hair', band: '#ffffff' }),
    field: K({ shirt: '#ff5a36', side: '#5b1a8f', trouser: '#d8401f', skin: '#c98f63', shoe: '#ffffff', lid: '#5b1a8f', hair: '#2a1a10', head: 'cap' }),
    keeper: K({ shirt: '#ff5a36', side: '#5b1a8f', trouser: '#d8401f', skin: '#c98f63', shoe: '#ffffff', lid: '#5b1a8f', hair: '#2a1a10', head: 'cap', pad: '#f3f1ea', glove: '#ffd23f' }),
    umpire: K({ shirt: '#f3efe6', side: '#d8d2c4', trouser: '#22242e', skin: '#b67a50', shoe: '#1b1b1b', lid: '#f6f2e8', hair: '#8b8b8b', head: 'hat' })
  };
  const WOOD = hex('#e8c48a'), GRIP = hex('#ffd23f'), STICKER = hex('#7c3aed'), SOLE = hex('#d9d9d9'), DARK = hex('#15131f');

  // p pelvis, n base of the neck, l/r f feet (ankles), l/r h hands; kl kr el er: which way knees and elbows point.
  // py sy hy: which way the hips, shoulders and head face, in degrees; tl tr: the feet. hp: nod.
  const base = {
    p: [0, .92, 0], n: [0, 1.46, .02], lf: [-.12, .08, 0], rf: [.12, .08, 0], lh: [-.27, .86, .06], rh: [.27, .86, .06],
    kl: [-.1, 0, 1], kr: [.1, 0, 1], el: [-1, -.2, -.7], er: [1, -.2, -.7], a: [0, 0, 0], t: [-8, 8, 0]
  }; // a = [py, sy, hy], t = [tl, tr, hp]
  const pose = o => ({ ...base, ...o });
  const side = o => pose({ kl: [1, 0, .4], kr: [1, 0, -.25], el: [.3, .1, 1], er: [-.35, -1, -.5], ...o });
  const POSES = {
    stand: pose({}),
    ready: pose({ p: [0, .68, -.14], n: [0, 1.12, .2], lf: [-.26, .08, 0], rf: [.26, .08, 0], lh: [-.2, .6, .36], rh: [.2, .6, .36], kl: [-.5, 0, 1], kr: [.5, 0, 1], t: [-20, 20, 0] }),
    crouch: pose({ p: [0, .4, -.12], n: [0, .88, .12], lf: [-.22, .08, 0], rf: [.22, .08, 0], lh: [-.09, .5, .42], rh: [.09, .5, .42], kl: [-.8, .3, 1], kr: [.8, .3, 1], t: [-25, 25, 0] }),
    catching: pose({ p: [0, .88, 0], n: [0, 1.42, -.04], lf: [-.18, .08, .05], rf: [.18, .08, -.05], lh: [-.07, 1.86, .26], rh: [.07, 1.86, .26], el: [-1, -.4, .4], er: [1, -.4, .4], t: [-12, 12, -35] }),
    hold: pose({ lh: [-.05, 1.2, .3], rh: [.05, 1.2, .3], el: [-1, -.7, -.1], er: [1, -.7, -.1] }),
    cheer: pose({ lh: [-.34, 1.98, .05], rh: [.34, 1.98, .05], el: [-1, 0, .2], er: [1, 0, .2], t: [-8, 8, -14] }),
    six: pose({ lh: [-.2, 2.06, 0], rh: [.2, 2.06, 0], el: [-1, 0, .1], er: [1, 0, .1] }),
    // bowling, right arm over
    gather: pose({ p: [0, 1.04, 0], n: [.02, 1.57, -.08], lf: [-.1, .42, .26], rf: [.1, .3, -.12], lh: [-.12, 2.05, .3], rh: [.12, 1.3, .3], a: [20, 45, 0] }),
    stride: pose({ p: [0, .92, -.05], n: [.03, 1.42, -.2], lf: [-.05, .28, .55], rf: [.1, .08, -.36], lh: [-.24, 1.72, .45], rh: [.3, .92, -.62], er: [1, 0, -1], a: [30, 62, 0] }),
    arm: pose({ p: [0, .9, .1], n: [.0, 1.42, .08], lf: [-.05, .08, .56], rf: [.1, .12, -.4], lh: [-.3, 1.3, .4], rh: [.36, 1.82, -.38], er: [1, .5, -1], a: [10, 25, 0] }),
    release: pose({ p: [0, .91, .26], n: [-.07, 1.42, .36], lf: [-.05, .08, .54], rf: [.1, .3, -.42], lh: [-.28, 1.0, .2], rh: [.12, 2.05, .52], er: [1, 0, .2], a: [-8, -14, 0], t: [-4, 8, 0] }),
    follow: pose({ p: [0, .84, .42], n: [-.12, 1.2, .74], lf: [-.06, .08, .3], rf: [.08, .16, .74], lh: [-.34, 1.2, .1], rh: [-.32, .74, .82], a: [-30, -62, 0], t: [-4, 0, 6] }),
    // batting, right-handed: side-on, so the body faces the off side. g is the grip, b the way the bat points.
    stance: side({ p: [-.05, .87, 0], n: [.17, 1.33, .05], lf: [.02, .08, .22], rf: [0, .08, -.2], g: [.33, .93, -.02], b: [-.04, -.86, -.46], a: [88, 82, 12], t: [72, 92, 8] }),
    backlift: side({ p: [-.07, .85, -.05], n: [.13, 1.34, .02], lf: [.04, .12, .32], rf: [0, .08, -.22], g: [.2, 1.13, -.25], b: [.12, .66, -.74], a: [92, 98, 8], t: [66, 92, 6] }),
    drive: side({ p: [.1, .79, .27], n: [.27, 1.22, .46], lf: [.2, .08, .74], rf: [0, .12, -.22], a: [72, 66, 6], t: [35, 85, 20] }),
    pull: side({ p: [-.06, .88, -.08], n: [.06, 1.4, .02], lf: [-.04, .08, .3], rf: [.08, .08, -.3], a: [62, 48, 0], t: [40, 80, 6] }),
    cut: side({ p: [.0, .84, -.12], n: [.2, 1.3, -.02], lf: [0, .1, .22], rf: [.26, .08, -.34], a: [95, 92, 30], t: [75, 98, 10] }),
    sweep: side({ p: [.02, .5, .1], n: [.25, .95, .32], lf: [.24, .08, .62], rf: [-.08, .1, -.6], kr: [.5, -1, .5], a: [72, 58, 0], t: [30, 60, 12] }),
    onEnd: side({ p: [.1, .84, .3], n: [.12, 1.36, .42], lf: [.2, .08, .72], rf: [.02, .16, -.14], g: [-.06, 1.68, .5], b: [-.3, .28, -.9], el: [-.6, -.3, 1], er: [.8, -.6, .4], a: [48, 26, 0], t: [25, 62, -10] }),
    pullEnd: side({ p: [-.02, .88, .02], n: [-.02, 1.4, .08], lf: [-.08, .08, .28], rf: [.1, .14, -.24], g: [-.4, 1.46, .28], b: [-.7, .3, -.64], el: [-.6, -.5, 1], er: [.9, -.7, .3], a: [18, -22, -28], t: [10, 48, 2] }),
    cutEnd: side({ p: [.04, .86, -.1], n: [.22, 1.34, .02], lf: [0, .1, .22], rf: [.28, .08, -.3], g: [.52, 1.5, .26], b: [.1, .7, .7], a: [92, 78, 45], t: [72, 95, 4] }),
    sweepEnd: side({ p: [.02, .52, .12], n: [.1, 1.0, .3], lf: [.24, .08, .6], rf: [-.08, .1, -.55], kr: [.5, -1, .5], g: [-.3, 1.2, .46], b: [-.75, .25, -.6], a: [45, 5, -30], t: [20, 50, 0] })
  };
  // On the way from the ball to the finish the bat swings out in front.
  const via = (from, to, g, b) => ({ ...blend(from, to, .5), g, b });
  POSES.defend = POSES.driveEnd = POSES.drive;
  function blend(a, b, t) { const o = {}; for (const k in a) if (b[k]) o[k] = mix(a[k], b[k], t); for (const k of ['g', 'b']) if (!o[k] && (a[k] || b[k])) o[k] = a[k] || b[k]; return o; }
  POSES.driveMid = via(POSES.drive, POSES.onEnd, [.17, 1.38, .8], [.02, .4, .92]); POSES.driveEnd = POSES.onEnd;
  POSES.pullMid = via(POSES.pull, POSES.pullEnd, [.08, 1.26, .46], [-.45, .08, .88]);
  POSES.cutMid = via(POSES.cut, POSES.cutEnd, [.5, 1.22, .16], [.55, .15, .82]);
  POSES.sweepMid = via(POSES.sweep, POSES.sweepEnd, [.1, .86, .62], [-.35, .05, .93]);
  function running(turn, bat) {
    const s = Math.sin(turn), c = Math.cos(turn), o = pose({
      p: [0, .88 + .05 * Math.abs(c), 0], n: [0, 1.42 + .05 * Math.abs(c), .16], lf: [-.09, .1 + .36 * Math.max(0, c), .46 * s - .05], rf: [.09, .1 + .36 * Math.max(0, -c), -.46 * s - .05],
      lh: [-.2, 1.08 + .12 * -s, -.34 * s + .14], rh: [.2, 1.08 + .12 * s, .34 * s + .14], a: [8 * s, -14 * s, 0]
    });
    if (bat) { o.g = [.24, 1.02, .16 + .2 * s]; o.b = [.25, .1, 1]; }
    return o;
  }
  // The middle joint of a limb, bent towards `pole`.
  function bend(a, b, l1, l2, pole) {
    const v = sub(b, a), d = Math.min(size(v), (l1 + l2) * .999), u = unit(v), along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const out = unit(add(pole, u, -dot(pole, u))), h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    return [add(add(a, u, along), out, h), add(a, u, d)];
  }

  function figure(mesh, x, z, yaw, scale, q, kit, look = {}) {
    const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), S = scale;
    const D = v => [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s], T = v => { const d = D(v); return [x + d[0] * S, (d[1] + (look.lift || 0)) * S, z + d[2] * S]; };
    const [py, sy, hy] = q.a, [tl, tr, nod] = q.t, hips = right(py), shoulders = right(sy);
    let { lh, rh } = q, dir;
    if (q.g) { dir = unit(q.b); lh = q.g; rh = add(q.g, dir, .11); }

    // Legs
    for (const [sgn, foot, pole, toe] of [[-1, q.lf, q.kl, tl], [1, q.rf, q.kr, tr]]) {
      const hip = add(add(q.p, hips, sgn * .095), [0, -.03, 0]), [knee, ankle] = bend(hip, foot, .43, .43, pole), t = kit.trouser;
      const rings = [[hip, .105, .112], [mix(hip, knee, .45), .092, .1], [mix(hip, knee, .86), .068, .074], [knee, .064, .07], [mix(knee, ankle, .16), .062, .068], [mix(knee, ankle, .38), .064, .072], [mix(knee, ankle, .92), .054, .058]];
      mesh.tube(rings.map(([p, w, d]) => [T(p), w * S, d * S, t]), D(right(toe)));
      const f = ahead(toe);
      if (kit.pad) {
        const front = unit(add(pole, unit(sub(ankle, hip)), -dot(pole, unit(sub(ankle, hip))))), o = p => add(p, front, .035), wide = D(cross(front, [0, 1, 0]));
        const strip = [[mix(hip, knee, .62), .07, .05], [mix(hip, knee, .72), .1, .072], [mix(hip, knee, .95), .1, .078], [mix(knee, ankle, .04), .108, .092], [mix(knee, ankle, .16), .1, .082], [mix(knee, ankle, .5), .094, .08], [mix(knee, ankle, .9), .082, .074], [mix(knee, ankle, 1.02), .06, .06]];
        mesh.tube(strip.map(([p, w, d], i) => [T(o(p)), w * S, d * S, i === 3 ? kit.side.map(v => v * .95) : kit.pad]), wide);
      }
      const at = add(ankle, f, .06);
      mesh.ball(T(add(at, [0, -.02, 0])), D(f).map(v => v * .145 * S), [0, .058 * S, 0], D(right(toe)).map(v => v * .054 * S), (a, b) => b < -.45 ? SOLE : kit.shoe, 0, 1, 10, 6);
    }

    // Body
    const up = k => mix(q.p, q.n, k), turn = k => D(unit(mix(hips, shoulders, k))), shirt = [kit.shirt, kit.side];
    const low = unit(sub(q.n, q.p));
    mesh.tube([[add(q.p, low, -.1), .13, .1, kit.trouser, turn(0)], [add(q.p, low, -.03), .168, .122, kit.trouser, turn(0)], [add(q.p, low, -.03), .176, .13, shirt, turn(0)], [up(.2), .16, .118, shirt, turn(.2)],
      [up(.45), .165, .118, shirt, turn(.5)], [up(.7), .19, .128, shirt, turn(.8)], [up(.86), .192, .118, shirt, turn(1)], [up(.95), .15, .095, shirt, turn(1)], [up(1.0), .085, .075, kit.side, turn(1)], [up(1.02), .06, .06, kit.side, turn(1)]]
      .map(([p, w, d, col, r]) => [T(p), w * S, d * S, col, r]), D(hips), 14);

    // Arms
    const hands = [];
    for (const [sgn, hand, pole] of [[-1, lh, q.el], [1, rh, q.er]]) {
      const top = add(add(q.n, shoulders, sgn * .185), low, -.085), [elbow, wrist] = bend(top, hand, .29, .28, pole);
      const sleeve = mix(top, elbow, .62), r = D(shoulders);
      mesh.ball(T(top), D([.078 * S, 0, 0]), [0, .08 * S, 0], D([0, 0, .078 * S]), kit.shirt, 0, 1, 10, 6);
      mesh.tube([[top, .07, kit.shirt], [mix(top, elbow, .35), .067, kit.shirt], [sleeve, .068, kit.shirt], [sleeve, .068, kit.side], [mix(top, elbow, .68), .067, kit.side], [mix(top, elbow, .68), .049, kit.skin], [mix(top, elbow, .92), .045, kit.skin], [elbow, .046, kit.skin], [mix(elbow, wrist, .12), .046, kit.skin], [mix(elbow, wrist, .35), .045, kit.skin], [wrist, .031, kit.skin]]
        .map(([p, w, col]) => [T(p), w * S, w * S, col]), Math.abs(dot(unit(sub(elbow, top)), shoulders)) > .9 ? [0, 1, 0] : r);
      const reach = unit(sub(wrist, elbow)), palm = add(wrist, reach, .045), g = kit.glove ? 1.55 : 1, w = unit(cross(reach, [.3, .2, 1]));
      if (kit.glove) mesh.tube([[mix(elbow, wrist, .72), .05], [mix(elbow, wrist, .8), .062], [wrist, .058]].map(([p, m]) => [T(p), m * S, m * S, kit.glove]), Math.abs(dot(reach, shoulders)) > .9 ? [0, 1, 0] : r);
      mesh.ball(T(palm), D(reach).map(v => v * .066 * S * (g > 1 ? 1.15 : 1)), D(w).map(v => v * .036 * S * g), D(cross(reach, w)).map(v => v * .042 * S * g), kit.glove || kit.skin, 0, 1, 10, 6);
      hands.push(T(palm));
    }

    // Head
    const yawed = ahead(hy), across = right(hy), tilt = nod * RAD, face = [yawed[0] * Math.cos(tilt), -Math.sin(tilt), yawed[2] * Math.cos(tilt)];
    const crown = [yawed[0] * Math.sin(tilt), Math.cos(tilt), yawed[2] * Math.sin(tilt)]; // hp above 0 looks down
    const skull = add(add(q.n, [0, 1, 0], .2), yawed, .035), ax = (v, k) => D(v).map(e => e * k * S), H = (a, b, e) => add(add(add(skull, across, a), crown, b), face, e);
    mesh.tube([[add(q.n, low, -.02), .058, .058, kit.skin], [add(skull, [0, -1, 0], .08), .054, .056, kit.skin]].map(([p, w, d, col]) => [T(p), w * S, d * S, col]), D(across));
    mesh.ball(T(skull), ax(across, .088), ax(crown, .122), ax(face, .104), kit.skin, 0, 1, 14, 10);
    mesh.ball(T(H(0, -.01, .1)), ax(across, .016), ax(crown, .026), ax(face, .024), kit.skin, 0, 1, 6, 4);
    for (const e of [-1, 1]) { mesh.ball(T(H(e * .036, .02, .092)), ax(across, .013), ax(crown, .01), ax(face, .01), DARK, 0, 1, 6, 4); mesh.ball(T(H(e * .088, 0, 0)), ax(across, .014), ax(crown, .03), ax(face, .02), kit.skin, 0, 1, 6, 4); }
    if (kit.head === 'helmet') {
      mesh.ball(T(H(0, .022, -.008)), ax(across, .122), ax(crown, .132), ax(face, .142), (a, b) => b < .06 && b > -.06 ? kit.side : kit.lid, 0, .62, 16, 8);
      for (const e of [-1, 1]) mesh.ball(T(H(e * .1, -.05, .0)), ax(across, .018), ax(crown, .07), ax(face, .06), kit.lid, 0, 1, 8, 6);
      mesh.box(T(H(0, .05, .16)), ax(across, .085), ax(crown, .008), ax(face, .05), kit.lid);
      for (const y of [.0, -.035, -.07]) { const arc = []; for (let i = 0; i <= 8; i++) { const a = (-75 + i * 18.75) * RAD; arc.push([T(H(Math.sin(a) * .118, y, Math.cos(a) * .155)), .005 * S, .005 * S, [.78, .8, .86]]); } mesh.tube(arc, [0, 1, 0], 5); }
    } else {
      mesh.ball(T(H(0, .012, -.014)), ax(across, .096), ax(crown, .126), ax(face, .108), kit.hair, 0, .5, 14, 6);
      mesh.ball(T(H(0, -.01, -.03)), ax(across, .094), ax(crown, .1), ax(face, .092), kit.hair, 0, .72, 12, 6);
      if (kit.band) mesh.ball(T(H(0, .035, -.006)), ax(across, .102), ax(crown, .11), ax(face, .115), kit.band, .4, .55, 14, 3);
      if (kit.head === 'cap') { mesh.ball(T(H(0, .026, -.004)), ax(across, .104), ax(crown, .122), ax(face, .116), kit.lid, 0, .48, 14, 6); mesh.ball(T(H(0, .036, .125)), ax(across, .076), ax(crown, .01), ax(face, .075), kit.side, 0, 1, 12, 4); }
      if (kit.head === 'hat') { mesh.ball(T(H(0, .03, 0)), ax(across, .108), ax(crown, .125), ax(face, .118), kit.lid, 0, .5, 14, 6); mesh.ball(T(H(0, .045, 0)), ax(across, .19), ax(crown, .012), ax(face, .2), kit.lid, 0, 1, 16, 4); }
    }

    // Bat
    if (dir) {
      const flat = unit(add([.15, 0, 1], dir, -dot([.15, 0, 1], dir))), wide = cross(dir, flat), at = d => add(lh, dir, d - .06);
      mesh.tube([[T(at(-.06)), .02 * S, .02 * S, GRIP], [T(at(.27)), .019 * S, .019 * S, GRIP], [T(at(.3)), .03 * S, .02 * S, WOOD]], D(wide), 8);
      const blade = [[.29, .024, .014], [.35, .054, .018], [.5, .056, .024], [.7, .056, .032], [.82, .055, .028], [.86, .046, .016]];
      mesh.tube(blade.map(([d, w, k], i) => [T(at(d)), w * S, k * S, i === 1 || i === 2 ? STICKER : WOOD]), D(wide), 8);
      mesh.tube([[T(at(.5)), .0562 * S, .0242 * S, WOOD], [T(at(.52)), .0562 * S, .0245 * S, WOOD]], D(wide), 8);
    }
    return { lh: hands[0], rh: hands[1], head: T(skull) };
  }
  // The grip that puts the middle of the bat on the ball. `ball` is relative to the batter.
  function meet(ball, kind) {
    const high = { drive: 1.34, defend: 1.3, pull: 1.12, cut: 1.1, sweep: .72 }[kind], y = Math.max(-.97, Math.min(.25, (ball[1] - high) / .6)), rest = Math.sqrt(1 - y * y);
    const b = kind === 'drive' || kind === 'defend' ? unit([rest * .8, y, kind === 'defend' ? -.12 : rest * .5]) : unit([rest * .93, y, rest * .36]);
    return { g: add(ball, b, -.58), b };
  }

  // ---------- The stadium ----------
  const ring = (r, a, y = 0) => [r * Math.sin(a * RAD), y, R0 + r * Math.cos(a * RAD)];
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CROWD = ['#ffd23f', '#ff4f8b', '#33d1ed', '#ffffff', '#3ddc84', '#ff7a45', '#8b5cf6', '#2f6bff', '#ff5a36'].map(hex), SKIN = ['#e3b28a', '#c98d63', '#8d5a3b', '#6d4229'].map(hex);
  function fan(m, p, a, tall) {
    const inn = [-Math.sin(a * RAD), 0, -Math.cos(a * RAD)], r = [Math.cos(a * RAD), 0, -Math.sin(a * RAD)], n = unit([inn[0], .5, inn[2]]), c = CROWD[Math.floor(rand() * CROWD.length)], k = SKIN[Math.floor(rand() * 4)], ph = .05 + rand();
    const put = (x, y, col) => m.point(add(add(p, r, x * tall), [0, 1, 0], y * tall), n, col, ph), q = (...v) => { const i = v.map(([x, y, col]) => put(x, y, col)); m.tri(i[0], i[1], i[2]); m.tri(i[0], i[2], i[3]); };
    q([-.2, 0, c], [.2, 0, c], [.27, .62, c], [-.27, .62, c]);
    q([-.13, .66, k], [.13, .66, k], [.13, .95, k], [-.13, .95, k]);
    if (ph < .4) { q([-.38, .5, k], [-.29, .5, k], [-.32, 1.08, k], [-.42, 1.08, k]); q([.29, .5, k], [.38, .5, k], [.42, 1.08, k], [.32, 1.08, k]); }
  }
  function stadium() {
    const m = new Mesh(170000), STEP = 3.75, C = (h, k = 1) => hex(h).map(v => v * k), inward = a => [-Math.sin(a * RAD), .4, -Math.cos(a * RAD)];
    const panel = (r1, y1, r2, y2, a, b, col, face) => m.quad(ring(r1, a, y1), ring(r1, b, y1), ring(r2, b, y2), ring(r2, a, y2), col, face || inward((a + b) / 2));
    for (let a = 0; a < 360; a += STEP) {
      const b = a + STEP, mid = a + STEP / 2, off = Math.abs((mid + 180) % 360 - 180);
      if (off < 11) continue; // the pavilion stands here
      const aisle = Math.round(a / STEP) % 5 === 0;
      const tier = (r, y, rows, deep, rise) => {
        for (let i = 0; i < rows; i++) {
          const r1 = r + i * deep, y1 = y + i * rise, seat = aisle ? C('#b9b4c9') : i % 2 ? C('#4b3a8f') : C('#5544a3');
          panel(r1, y1, r1, y1 + rise, a, b, seat); panel(r1, y1 + rise, r1 + deep, y1 + rise, a, b, seat.map(v => v * .8), [0, 1, 0]);
          if (!aisle) for (let s = 0; s < 4; s++) if (rand() < .8) fan(m, ring(r1 + deep * .45, a + (s + .25 + rand() * .5) * STEP / 4, y1 + rise), a, 1.25);
        }
        return [r + rows * deep, y + rows * rise];
      };
      const [r2, y2] = tier(68, 1.1, 8, 1.35, .72);
      panel(r2, y2, r2, y2 + 3.4, a, b, C('#2b2150'));
      panel(r2 - 3, y2 + 3.4, r2 - 3, y2 + 5, a, b, C('#ece8f5')); panel(r2 - 3, y2 + 3.4, r2 + 2, y2 + 3.4, a, b, C('#8f88a8'), [0, -1, 0]);
      const [r3, y3] = tier(r2 - 3, y2 + 4.6, 9, 1.3, .92);
      panel(r3, y3, r3, y3 + 5.5, a, b, C('#392c68'));
      // A sail-shaped roof on ribs.
      const lift = k => y3 + 5.6 + k * 2.6;
      panel(r3 + 1.5, lift(0), r3 - 6, lift(.9), a, b, C('#f4efe6')); panel(r3 - 6, lift(.9), r3 - 13, lift(1), a, b, C('#fffaf0'));
      panel(r3 + 1.5, lift(0) - .12, r3 - 13, lift(1) - .12, a, b, C('#c9bfae'), [0, -1, 0]);
      panel(r3 - 13, lift(1) - .5, r3 - 13, lift(1) + .15, a, b, C('#ffd23f'));
      if (aisle) {
        const foot = ring(r3 + .6, a, y3), tip = ring(r3 - 11.5, a, lift(1) - .5), w = [Math.cos(a * RAD), 0, -Math.sin(a * RAD)], n = C('#d8d0c2');
        m.tube([[foot, .45, .45, n], [ring(r3 - .5, a, y3 + 3), .4, .4, n], [tip, .16, .22, n]], w, 6); m.tube([[foot, .3, .3, n], [ring(r3 - 6, a, lift(.9) - .3), .16, .16, n]], w, 6);
      }
    }
    // The pavilion behind the bowler, with a dark sightscreen so that the white ball shows up.
    const block = (x, y, z, w, h, d, c) => m.box([x, y + h / 2, z], [w / 2, 0, 0], [0, h / 2, 0], [0, 0, d / 2], hex(c));
    block(0, 0, 84, 31, 13, 14, '#5d5475'); block(0, 0, 76.9, 16, 10.4, .5, '#0d0b16'); block(0, 13, 82, 33, 1, 17, '#efe9dd'); block(0, 14, 85, 30, 6, 12, '#463c66');
    block(0, 15.2, 78.7, 26, 3.2, .4, '#a7dcef'); for (let i = -6; i <= 6; i++) block(i * 2, 15.2, 78.5, .18, 3.2, .3, '#2c2348'); block(0, 20, 83, 34, .9, 17, '#ffd23f');
    for (const s of [-1, 1]) { block(s * 11.4, 2, 76.8, 5.6, 2.6, .5, '#a7dcef'); block(s * 11.4, 6.4, 76.8, 5.6, 2.6, .5, '#a7dcef'); block(s * 15.6, 0, 80, 2.4, 24, 6, '#e6dfd2'); }
    for (const a of [32, 148, 212, 328]) { // floodlights
      const o = ring(104, a), w = [Math.cos(a * RAD), 0, -Math.sin(a * RAD)], n = [-Math.sin(a * RAD), -.35, -Math.cos(a * RAD)];
      m.tube([[o, 1.5, 1.5, hex('#cfc8d8')], [add(o, [0, 50, 0]), .8, .8, hex('#cfc8d8')]], w, 8);
      m.box(add(o, [0, 54, 0]), w.map(v => v * 7), [0, 4.2, 0], n.map(v => v * .4), hex('#4a4460'));
      for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) m.ball(add(add(add(o, [0, 54 + j * 2.5, 0]), w, i * 1.9), n, .8), w.map(v => v * .8), [0, .8, 0], n.map(v => v * .3), [3, 2.9, 2.4], 0, 1, 8, 4);
    }
    const rope = []; for (let a = 0; a <= 360; a += 3) rope.push([ring(62, a, .1), .16, .13, a % 12 < 6 ? [1, 1, 1] : hex('#ffd23f')]);
    m.tube(rope, [0, 1, 0], 6);
    return m;
  }
  function boards() { // advertising boards: position, and texture place in the normal
    const m = new Mesh(4000);
    const strip = (r, y1, y2, row, skip) => { for (let a = 0; a < 360; a += 3.75) { const off = Math.abs((a + 1.875 + 180) % 360 - 180); if (skip && off < 11) continue; const u = a / 15, e = 1 / 4, p = [[ring(r, a, y1), u, 1], [ring(r, a + 3.75, y1), u + e, 1], [ring(r, a + 3.75, y2), u + e, 0], [ring(r, a, y2), u, 0]].map(([q, s, t]) => m.point(q, [s, (row + t) / 2, 0], [1, 1, 1])); m.tri(p[0], p[1], p[2]); m.tri(p[0], p[2], p[3]); } };
    strip(66.4, 0, 1.45, 0, true); // left open at the sightscreen, so that the bowler and ball stand out
    strip(75.7, 10.4, 12, 1, true);
    return m;
  }

  // ---------- The renderer ----------
  const VERT = `#version 300 es
  precision highp float; precision highp int; layout(location=0) in vec3 P; layout(location=1) in vec3 N; layout(location=2) in vec3 C; layout(location=3) in float F;
  uniform vec4 cam; uniform vec2 look; uniform vec4 view; uniform vec3 sun; uniform float time, cheer; uniform int mode;
  out vec3 p, n, c; out float d;
  void main(){
    vec3 w = P; if (F > 0.) w.y += max(0., sin(time * 8. + F * 40.)) * cheer * .7;
    if (mode == 3) { w -= sun * (w.y / sun.y); w.y = .015; }
    p = w; n = N; c = C; vec3 q = w - cam.xyz; float s = sin(cam.w), k = cos(cam.w), f = q.x * s + q.z * k;
    float r = q.x * k - q.z * s, u = q.y * cos(look.x) + f * sin(look.x); d = f * cos(look.x) - q.y * sin(look.x);
    gl_Position = vec4(2. * look.y * r / view.x, d * (1. - 2. * view.z / view.y) + 2. * look.y * u / view.y, d * 1.001 - .4, d);
  }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp int; in vec3 p, n, c; in float d; out vec4 o;
  uniform vec4 cam; uniform vec2 look; uniform vec4 view; uniform vec3 sun; uniform float time, wide; uniform int mode; uniform sampler2D tex; uniform vec4 mark;
  float h(vec2 v){ v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
  float no(vec2 v){ vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  float ln(float v, float w){ float a = fwidth(v) * .8 + .004; return 1. - smoothstep(w - a, w + a, abs(v)); }
  float in_(float v, float a, float b){ float e = fwidth(v) + .004; return smoothstep(a - e, a + e, v) * (1. - smoothstep(b - e, b + e, v)); }
  vec3 sky(vec3 r){
    float e = clamp(r.y, 0., 1.); vec3 k = mix(vec3(1., .66, .42), vec3(.93, .42, .5), smoothstep(0., .16, e)); k = mix(k, vec3(.42, .25, .62), smoothstep(.12, .4, e)); k = mix(k, vec3(.12, .1, .36), smoothstep(.35, .9, e));
    vec2 q = r.xz / (r.y + .12); float cl = no(q * 1.6 + time * .01) * .6 + no(q * 4.1) * .3 + no(q * 9.) * .1; return mix(k, vec3(1., .8, .68), smoothstep(.52, .8, cl) * .55 * smoothstep(.02, .15, e)); }
  void main(){
    if (mode == 3) { o = vec4(.03, .05, .1, .42); return; }
    if (mode == 4) { vec2 s = vec2(gl_FragCoord.x / wide - view.x * .5, view.z - (view.y - gl_FragCoord.y / wide)) ; vec3 v = vec3(s.x, s.y, look.y); float cp = cos(look.x), sp = sin(look.x); float up = v.y * cp - v.z * sp, f = v.z * cp + v.y * sp; float sy = sin(cam.w), cy = cos(cam.w); o = vec4(sky(normalize(vec3(v.x * cy + f * sy, up, f * cy - v.x * sy))), 1); return; }
    vec3 k; float fog = 1. - exp(-max(0., d - 40.) * .0022);
    if (mode == 2) { k = texture(tex, n.xy).rgb * 1.05; }
    else if (mode == 1) {
      float R = length(vec2(p.x, p.z - 10.)), near = exp(-d * .05);
      float st = smoothstep(-.06, .06, sin(p.z * .5236)) , cr = smoothstep(-.06, .06, sin(p.x * .5236));
      k = mix(vec3(.17, .47, .13), vec3(.25, .58, .17), st * .65 + cr * .35);
      float g = no(p.xz * 1.3) * .5 + no(p.xz * 6.) * .3; k *= .86 + g * .3;
      k *= 1. + (no(p.xz * vec2(70., 38.)) - .5) * .5 * near + (no(p.xz * vec2(23., 14.)) - .5) * .3 * exp(-d * .02);
      if (R > 62.) k *= .8;
      float ed = (no(p.xz * 3.) - .5) * .16 + (no(p.xz * 14.) - .5) * .06, pit = (1. - smoothstep(1.5, 1.68, abs(p.x) + ed)) * smoothstep(-2.9, -2.6, p.z + ed) * (1. - smoothstep(22.3, 22.6, p.z + ed));
      vec3 t = mix(vec3(.80, .62, .38), vec3(.88, .72, .47), no(p.xz * vec2(5., .7))); t *= .92 + .16 * no(p.xz * vec2(9., 7.)); t *= 1. + (no(p.xz * 60.) - .5) * .2 * near;
      t *= 1. - .16 * exp(-pow(p.x / .55, 2.)) * smoothstep(.2, .8, no(p.xz * vec2(2.2, 1.1)));
      t *= 1. - .12 * exp(-pow((abs(p.z - 9.8) - 9.2) / .9, 2.)); // worn where batters stand
      k = mix(k, t, pit);
      float z = abs(p.z - 9.825), L = 0.; // both ends alike: stumps at 10.175 from here
      L = max(L, ln(z - 8.955, .028) * in_(abs(p.x), -1., 2.6)); L = max(L, ln(z - 10.175, .028) * in_(abs(p.x), -1., 1.34)); L = max(L, ln(abs(p.x) - 1.32, .028) * in_(z, 8.955, 11.6));
      k = mix(k, vec3(1.), L * (.82 + .18 * no(p.xz * 30.)));
      float A = atan(p.x, p.z - 10.); k = mix(k, vec3(.95), ln(R - 27.4, .06) * step(.5, fract(A * 14.)) * .8);
      if (mark.w > 0.) {
        float q = length((p.xz - mark.xy) * vec2(1., .55)), z2 = smoothstep(18., 14., p.z) * smoothstep(.6, 1.4, p.z);
        k = mix(k, vec3(1., .82, .25), (ln(q - .3 - .03 * sin(time * 12.), .035) + smoothstep(.3, 0., q) * .35) * mark.w * pit);
        k = mix(k, vec3(.25, .12, .05), (1. - smoothstep(.06, .1, abs(p.x - mix(mark.z, mark.x, clamp((19. - p.z) / (19. - mark.y), 0., 1.))))) * .22 * mark.w * z2 * step(mark.y, p.z));
      }
      k *= 1.08 - .25 * smoothstep(10., 75., R);
    } else {
      vec3 N = normalize(n), V = normalize(cam.xyz - p); 
      float l = max(0., dot(N, sun)), hemi = N.y * .5 + .5; k = c * (mix(vec3(.38, .36, .42), vec3(.66, .62, .74), hemi) + vec3(.82, .68, .5) * l);
      if (d < 45.) { float rim = pow(1. - max(0., dot(N, V)), 3.); k += rim * vec3(.5, .32, .3) * .45 * (.4 + hemi); k += pow(max(0., dot(reflect(-sun, N), V)), 24.) * .12; }
    }
    k = mix(k, vec3(.93, .58, .5), fog * .75);
    o = vec4(k, 1);
  }`;
  let gl, prog, at = {}, still, signs, ground, moving, movers, texture, sheet, skyMesh;
  function buffer(mesh, use) {
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, use === gl.DYNAMIC_DRAW ? mesh.v.byteLength : mesh.v.subarray(0, mesh.n * 10), use);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, use === gl.DYNAMIC_DRAW ? mesh.i.byteLength : mesh.i.subarray(0, mesh.m), use);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    return { vao, vb, ib, count: mesh.m };
  }
  function setup(canvas) {
    gl = canvas.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    skyMesh = sheet = null;
    prog = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    for (const u of ['cam', 'look', 'view', 'sun', 'time', 'cheer', 'mode', 'tex', 'wide', 'mark']) at[u] = gl.getUniformLocation(prog, u);
    still = buffer(stadium(), gl.STATIC_DRAW); signs = buffer(boards(), gl.STATIC_DRAW);
    const g = new Mesh(8); g.quad([-140, 0, -130], [140, 0, -130], [140, 0, 150], [-140, 0, 150], [0, 0, 0], [0, 1, 0]); ground = buffer(g, gl.STATIC_DRAW);
    movers = new Mesh(60000); moving = buffer(movers, gl.DYNAMIC_DRAW);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#5b21b6'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#ffd23f'; x.fillRect(0, 128, 1024, 128);
    x.font = '900 84px Futura, "Avenir Next", "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffd23f'; x.fillText('QUICK PLAY CLUB', 512, 68, 900); x.fillStyle = '#3b1683'; x.fillText('SUPER OVER', 512, 196, 700);
    texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return true;
  }
  // view: { W, H, focal, cy } in overlay units; mark: where the ball will land.
  function render(cam, view, { time, cheer = 0, mark = [0, 0, 0, 0] }) {
    if (gl.isContextLost()) return;
    const { width, height } = gl.canvas; gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(prog); gl.uniform4f(at.cam, cam.x, cam.y, cam.z, cam.yaw); gl.uniform2f(at.look, cam.pitch, view.focal); gl.uniform4f(at.view, view.W, view.H, view.cy, 0); gl.uniform3fv(at.sun, SUN);
    gl.uniform1f(at.time, time); gl.uniform1f(at.cheer, cheer); gl.uniform1f(at.wide, width / view.W); gl.uniform4fv(at.mark, mark); gl.uniform1i(at.tex, 0); gl.bindTexture(gl.TEXTURE_2D, texture);
    const paint = (b, mode) => { gl.uniform1i(at.mode, mode); gl.bindVertexArray(b.vao); gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0); };
    gl.disable(gl.DEPTH_TEST); sheet ||= gl.createVertexArray(); skyQuad();
    gl.enable(gl.DEPTH_TEST); paint(ground, 1);
    gl.bindVertexArray(moving.vao); gl.bindBuffer(gl.ARRAY_BUFFER, moving.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, movers.v.subarray(0, movers.n * 10)); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, movers.i.subarray(0, movers.m)); moving.count = movers.m;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); paint(moving, 3); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
    paint(still, 0); paint(signs, 2); paint(moving, 0);
  }
  function skyQuad() { // a big square in front of the camera, whatever way it faces
    if (!skyMesh) { const p = gl.createProgram(), v = VERT.replace(/void main\(\)\{[\s\S]*\}$/, 'void main(){ p = n = c = vec3(0); d = 1.; gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }'); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, FRAG]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); skyMesh = { p, at: Object.fromEntries(['cam', 'look', 'view', 'time', 'mode', 'wide'].map(u => [u, gl.getUniformLocation(p, u)])) }; }
    const a = skyMesh.at, get = n => gl.getUniform(prog, at[n]), cam = get('cam'), look = get('look'), view = get('view');
    gl.useProgram(skyMesh.p); gl.uniform4fv(a.cam, cam); gl.uniform2fv(a.look, look); gl.uniform4fv(a.view, view); gl.uniform1f(a.time, 0); gl.uniform1i(a.mode, 4); gl.uniform1f(a.wide, gl.canvas.width / view[0]);
    gl.bindVertexArray(sheet); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(prog);
  }
  function stumps(z, broken) {
    const c = hex('#ffd23f'), red = hex('#ff3d5a');
    for (const [i, dx] of [-.114, 0, .114].entries()) {
      const k = broken ? Math.min(1, broken * 4) : 0, lean = [-.5, .15, .75][i] * k, back = [-.5, -.9, -.4][i] * k, foot = [dx, 0, z], top = add(foot, [Math.sin(lean) * .71, Math.cos(lean) * Math.cos(back) * .71, Math.sin(back) * .71]);
      movers.tube([[foot, .022, .022, c], [mix(foot, top, .8), .022, .022, c], [mix(foot, top, .8), .0225, .0225, red], [top, .0225, .0225, red], [add(top, [0, .004, 0]), .002, .002, red]], [1, 0, 0], 8);
    }
    for (const s of [-1, 1]) {
      const t = broken || 0, o = [s * .057 + s * t * 1.1, Math.max(.02, .725 + t * 2.6 - 4.9 * t * t), z - t * 1.6], a = t * 14;
      movers.tube([[add(o, [Math.cos(a) * .055, Math.sin(a) * .055, 0], -1), .012, .012, c], [add(o, [Math.cos(a) * .055, Math.sin(a) * .055, 0]), .012, .012, c]], [0, 0, 1], 6);
    }
  }
  const SEAM = hex('#c8102e');
  root.Stage = {
    setup, render, KITS, POSES, blend, running, meet, stumps, clear: () => movers.clear(),
    person: (x, z, yaw, scale, q, kit, look) => figure(movers, x, z, yaw, scale, q, kit, look),
    ball(p, r, spin) { const c = Math.cos(spin), s = Math.sin(spin); movers.ball(p, [r, 0, 0], [0, c * r, s * r], [0, -s * r, c * r], a => Math.abs(a) < .16 ? SEAM : [1.05, 1.05, 1.02], 0, 1, 14, 10); }
  };
})(window);
