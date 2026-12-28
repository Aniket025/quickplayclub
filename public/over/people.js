// The players. Every pose sets each joint by hand, on a figure 100 units tall with its feet at (0,0).
// x is to the right and y is up. Limbs are thick rounded strokes with a dark outline.
(function (root) {
  const INK = '#1c1430';
  const KITS = {
    batter: { shirt: '#2563eb', shade: '#1b47b5', trim: '#ffd23f', trouser: '#2a5bd7', skin: '#c68a5e', helmet: '#172a66' },
    bowler: { shirt: '#ef4a35', shade: '#bd2f1f', trim: '#ffffff', trouser: '#d93a27', skin: '#8f5b3c', cap: '#8e1f13', hair: '#20130d' },
    field: { shirt: '#ef4a35', shade: '#bd2f1f', trim: '#ffffff', trouser: '#d93a27', skin: '#e0ab80', cap: '#8e1f13', hair: '#3b2314' },
    umpire: { shirt: '#f6f3ec', shade: '#d5d0c4', trim: '#1c1430', trouser: '#343442', skin: '#a9714c', cap: '#ffffff', hair: '#8a8a8a' }
  };

  // joints: hip, chest, head, left knee and foot, right knee and foot, left elbow and hand, right elbow and hand
  const P = (hip, chest, head, lk, lf, rk, rf, le, lh, re, rh) => ({ hip, chest, head, lk, lf, rk, rf, le, lh, re, rh });
  const POSES = {
    stand: P([0, 40], [0, 62], [0, 80], [-7, 22], [-8, 3], [7, 22], [8, 3], [-18, 50], [-19, 36], [18, 50], [19, 36]),
    ready: P([0, 34], [0, 54], [0, 72], [-13, 20], [-15, 3], [13, 20], [15, 3], [-19, 42], [-9, 30], [19, 42], [9, 30]),
    catching: P([0, 41], [0, 64], [0, 82], [-8, 22], [-10, 3], [8, 22], [10, 3], [-18, 77], [-6, 95], [18, 77], [6, 95]),
    six: P([0, 40], [0, 62], [0, 80], [-7, 22], [-8, 3], [7, 22], [8, 3], [-17, 77], [-15, 97], [17, 77], [15, 97]),
    // batter, seen from behind
    stance: P([-2, 39], [3, 62], [9, 79], [-13, 22], [-16, 3], [9, 22], [13, 3], [8, 46], [20, 42], [22, 50], [23, 43]),
    backlift: P([-3, 39], [0, 63], [6, 81], [-13, 22], [-16, 3], [9, 22], [13, 3], [2, 54], [17, 60], [23, 56], [21, 63]),
    contact: P([2, 38], [9, 60], [15, 76], [-10, 22], [-19, 3], [17, 23], [21, 3], [16, 45], [29, 43], [28, 50], [32, 44]),
    finishOn: P([1, 40], [2, 63], [3, 81], [-10, 22], [-17, 3], [12, 22], [17, 3], [-6, 68], [17, 86], [25, 70], [21, 89]),
    finishLeft: P([-1, 40], [-4, 63], [-1, 81], [-12, 22], [-19, 3], [9, 22], [15, 3], [-21, 63], [-19, 79], [8, 68], [-13, 80]),
    finishRight: P([3, 40], [8, 63], [11, 81], [-9, 22], [-18, 3], [16, 23], [21, 3], [13, 66], [27, 79], [30, 66], [31, 81]),
    // bowler, facing us; the ball is in the left hand on screen
    hold: P([0, 40], [0, 62], [0, 80], [-7, 22], [-8, 3], [7, 22], [8, 3], [-19, 49], [-11, 56], [17, 49], [7, 54]),
    runA: P([0, 42], [0, 64], [0, 82], [-9, 29], [-10, 16], [7, 23], [8, 3], [-19, 55], [-12, 68], [19, 52], [21, 38]),
    runB: P([0, 42], [0, 64], [0, 82], [-7, 23], [-8, 3], [9, 29], [10, 16], [-19, 52], [-21, 38], [19, 55], [12, 68]),
    gather: P([0, 48], [1, 70], [1, 88], [-11, 34], [-9, 18], [11, 35], [9, 19], [-19, 62], [-12, 55], [13, 87], [7, 104]),
    release: P([0, 43], [-2, 65], [-4, 83], [-13, 29], [-20, 21], [7, 23], [8, 3], [-17, 84], [-13, 103], [15, 57], [6, 46]),
    follow: P([2, 39], [7, 56], [10, 73], [-9, 26], [-17, 17], [11, 21], [10, 3], [-16, 42], [-9, 24], [23, 52], [27, 39])
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)]]));

  function draw(ctx, x, y, h, kit, pose, look = {}) {
    const u = h / 100, at = ([px, py]) => [x + px * u, y - py * u];
    const j = Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, at(v)]));
    const edge = Math.max(1, u * 1.7);
    ctx.lineCap = ctx.lineJoin = 'round';
    const path = points => { ctx.beginPath(); points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); };
    const stroke = (points, width, colour) => { path(points); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
    const tube = (points, width, colour) => { stroke(points, width * u + edge * 2, INK); stroke(points, width * u, colour); };
    const oval = (cx, cy, rx, ry, fill, outline = true) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx * u, ry * u, 0, 0, 7); ctx.fillStyle = fill; ctx.fill();
      if (outline) { ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke(); }
    };
    const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

    oval(x, y + u, 24, 4.5, '#00000040', false);

    const leg = (side, knee, foot) => {
      const top = [j.hip[0] + side * 6 * u, j.hip[1]];
      tube([top, knee, foot], 11.5, kit.trouser);
      if (look.pads) {
        tube([between(top, knee, .7), knee, between(knee, foot, .92)], 13, '#f7f6f1');
        for (const t of [.2, .5]) { const c = between(knee, foot, t); stroke([[c[0] - 5 * u, c[1]], [c[0] + 5 * u, c[1]]], u * 1.4, '#c4c2b8'); }
      }
      oval(foot[0] + side * 2.5 * u, foot[1] + 1.5 * u, 8, 4.2, '#f7f7f7');
    };
    leg(-1, j.lk, j.lf); leg(1, j.rk, j.rf);

    // Shoulders are at the top of the chest, hips narrower.
    const dx = j.chest[0] - j.hip[0], dy = j.chest[1] - j.hip[1], n = Math.hypot(dx, dy) || 1, sx = -dy / n, sy = dx / n;
    const off = (p, w) => [p[0] + sx * w * u, p[1] + sy * w * u];
    const shoulder = side => off(between(j.hip, j.chest, .95), side * 12.5);
    const arm = (side, elbow, hand) => {
      const top = shoulder(side);
      tube([top, elbow, hand], 7.4, kit.skin);
      stroke([top, between(top, elbow, .85)], 7.6 * u, kit.shirt);
      oval(hand[0], hand[1], look.gloves ? 5.8 : 4.4, look.gloves ? 5.8 : 4.4, look.gloves ? '#f7f6f1' : kit.skin);
    };
    const torso = () => {
      const a = off(j.chest, -15), b = off(j.chest, 15), c = off(j.hip, 10.5), d = off(j.hip, -10.5), top = [j.chest[0] + dx * .28, j.chest[1] + dy * .28];
      const trace = () => {
        ctx.beginPath(); ctx.moveTo(...d); ctx.quadraticCurveTo(...off(between(j.hip, j.chest, .5), -11), ...a);
        ctx.quadraticCurveTo(...top, ...b); ctx.quadraticCurveTo(...off(between(j.hip, j.chest, .5), 11), ...c); ctx.closePath();
      };
      trace(); ctx.fillStyle = kit.shirt; ctx.fill();
      ctx.save(); ctx.clip(); stroke([off(j.hip, 10), off(j.chest, 14)], 10 * u, kit.shade); stroke([off(between(j.hip, j.chest, .92), -16), off(between(j.hip, j.chest, .92), 16)], 3 * u, kit.trim); ctx.restore();
      trace(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
      stroke([off(j.hip, -10), off(j.hip, 10)], 4.5 * u, kit.trouser);
      if (look.number) {
        const c2 = between(j.hip, j.chest, .48);
        ctx.fillStyle = kit.trim; ctx.font = `900 ${14 * u}px Futura, "Avenir Next", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(look.number, c2[0], c2[1]);
      }
    };
    const head = () => {
      const [hx, hy] = j.head, r = 12;
      tube([between(j.chest, j.head, .3), between(j.chest, j.head, .6)], 7, kit.skin);
      oval(hx, hy, r, r, kit.skin);
      const dome = (colour, lift, wide) => {
        ctx.beginPath(); ctx.arc(hx, hy - lift * u, wide * u, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fillStyle = colour; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
      };
      if (kit.helmet) { // from behind
        ctx.beginPath(); ctx.arc(hx, hy - u, 13.4 * u, Math.PI * .84, Math.PI * 2.16); ctx.closePath(); ctx.fillStyle = kit.helmet; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
        stroke([[hx - 12 * u, hy - u], [hx + 12 * u, hy - u]], 2 * u, kit.trim);
        stroke([[hx + 9 * u, hy + 5 * u], [hx + 15 * u, hy + 7 * u]], 2 * u, '#c9cfe0');
        oval(hx - 4.5 * u, hy - 8 * u, 4, 2.2, '#ffffff55', false);
      } else {
        dome(kit.hair, 2, 12.2);
        for (const s of [-1, 1]) oval(hx + s * 4.4 * u, hy + 1.5 * u, 1.7, 2, INK, false);
        stroke([[hx - 3.5 * u, hy + 7 * u], [hx, hy + 8.2 * u], [hx + 3.5 * u, hy + 7 * u]], 1.5 * u, '#5b2a1e');
        dome(kit.cap, 4, 12.4);
        stroke([[hx - 11 * u, hy - 4 * u], [hx + 11 * u, hy - 4 * u]], 3.6 * u, INK);
        stroke([[hx - 10.5 * u, hy - 4 * u], [hx + 10.5 * u, hy - 4 * u]], 2 * u, kit.cap);
      }
    };

    if (look.back) {
      // From behind, the far arm is hidden by the body and the bat sits in front of both gloves' wrists.
      arm(-1, j.le, j.lh); torso(); head(); arm(1, j.re, j.rh);
      if (look.bat !== undefined) bat(ctx, between(j.lh, j.rh, .5), look.bat, 40 * u, edge);
      for (const hand of [j.lh, j.rh]) oval(hand[0], hand[1], 5.6, 5.6, '#f7f6f1');
    } else {
      torso(); head(); arm(-1, j.le, j.lh); arm(1, j.re, j.rh);
    }
    return j;
  }

  function bat(ctx, grip, angle, len, edge = 1.5) {
    const at = (d, w = 0) => [grip[0] + Math.cos(angle) * d - Math.sin(angle) * w, grip[1] + Math.sin(angle) * d + Math.cos(angle) * w];
    const line = (a, b, width, colour) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke(); };
    line(at(-len * .12), at(len * .3), len * .085 + edge * 2, INK); line(at(-len * .12), at(len * .3), len * .085, '#3b2f45');
    const w = len * .1;
    ctx.beginPath(); ctx.moveTo(...at(len * .27, w * .6)); ctx.lineTo(...at(len, w)); ctx.quadraticCurveTo(...at(len * 1.07), ...at(len, -w)); ctx.lineTo(...at(len * .27, -w * .6)); ctx.closePath();
    ctx.fillStyle = '#efc877'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
    line(at(len * .34), at(len * .96), len * .04, '#fbe3ab');
    line(at(len * .5), at(len * .72), len * .13, '#2563eb');
  }

  root.People = { KITS, POSES, blend, draw, bat };
})(window);
