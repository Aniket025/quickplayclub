// The replays. Everything is drawn here: a 300 by 260 picture, moved by the time in ms.
(function () {
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, k) => a + (b - a) * clamp(k);
  const path = (c, points, colour, width) => {
    c.strokeStyle = colour; c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  };
  const disc = (c, x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const box = (c, x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  const red = (c, x, y, r = 6) => { disc(c, x, y, r, '#e11d48'); path(c, [[x - r * 0.5, y - r * 0.5], [x + r * 0.5, y + r * 0.5]], '#fff', 1.5); };
  const trail = (c, at, from, to) => { for (let s = from; s < to; s += 60) { const [x, y] = at(s); disc(c, x, y, 2, '#ffffff66'); } };
  const side = c => { box(c, 0, 0, 300, 200, '#14532d'); box(c, 0, 200, 300, 60, '#c8a165'); };
  const crease = (c, x) => box(c, x - 2.5, 200, 5, 34, '#fff');
  const stumps = (c, x) => [0, 10, 20].forEach(d => path(c, [[x + d, 198], [x + d, 130]], '#f5e6c8', 5));
  // Two bails on the stumps. `since` is the time after they were broken: they light up and fly.
  const bails = (c, x, since = -1) => {
    const p = clamp(since / 500), lit = since >= 0;
    if (lit) disc(c, x + 10, 127, 17, '#ff3b3b55');
    const colour = lit ? '#ff3b3b' : '#ffd23f';
    path(c, [[x + 11 + p * 16, 125 - p * 34 + p * p * 90], [x + 19 + p * 20, 125 - p * 22 + p * p * 90]], colour, 4);
    path(c, [[x + 1 - p * 7, 125 - p * 22 + p * p * 70], [x + 9 - p * 6, 125 - p * 34 + p * p * 70]], colour, 4);
  };
  const person = (c, x, back, front, colour, lift = 0) => {
    disc(c, x, 92, 13, colour);
    path(c, [[x, 108], [x, 150]], colour, 12);
    path(c, [[x, 150], [back + 9, 195 - lift]], colour, 9);
    path(c, [[x, 150], [front, 195]], colour, 9);
    box(c, back, 192 - lift, 20, 8, '#fff'); box(c, front - 6, 192, 20, 8, '#fff');
    if (lift) box(c, back + 2, 201, 16, 2, '#0004');
  };
  // A running batter whose bat tip is at `tip`.
  const runner = (c, tip, t) => {
    const x = tip - 5, swing = Math.sin(t / 70) * 12;
    disc(c, x - 104, 104, 13, '#33e1ed');
    path(c, [[x - 94, 118], [x - 70, 155], [x - 90 + swing, 196]], '#33e1ed', 10);
    path(c, [[x - 70, 155], [x - 44 - swing, 195]], '#33e1ed', 10);
    path(c, [[x - 88, 132], [x - 52, 148]], '#33e1ed', 9);
    path(c, [[x - 52, 148], [x, 195]], '#ffd23f', 10);
  };
  const fielder = (c, x, t, colour = '#33e1ed') => {
    const swing = Math.sin(t / 80) * 9;
    disc(c, x, 150, 9, colour);
    path(c, [[x, 162], [x, 180], [x - 7 + swing, 197]], colour, 7);
    path(c, [[x, 180], [x + 7 - swing, 197]], colour, 7);
    path(c, [[x, 166], [x + 3, 152]], colour, 5);
  };

  const scenes = {
    runout(c, b, t) {
      side(c); crease(c, 190); stumps(c, 238);
      // The tip is `margin` short of the line, or past it, at the moment the bails light up.
      const want = b.answer === 0 ? 187.5 - b.margin : 192.5 + b.margin;
      runner(c, Math.min(want + (t - b.at) * 0.14, 232), t);
      if (t > b.at - 550) { const k = (t - b.at + 550) / 550; red(c, mix(-10, 240, k), mix(70, 132, k)); }
      bails(c, 238, t - b.at);
    },
    stumping(c, b, t) {
      side(c); crease(c, 140); stumps(c, 66);
      const want = b.air ? 126 - b.margin : b.answer === 0 ? 142.5 + b.margin : 137.5 - b.margin;
      const back = want + clamp((b.at - t) * 0.11, -12, 55);
      person(c, back + 44, back, back + 76, '#33e1ed', b.air ? 2 + b.margin * 0.7 : 0);
      path(c, [[back + 44, 120], [back + 78, 150], [back + 96, 188]], '#ffd23f', 7);
      const k = clamp((t - b.at + 500) / 500);
      disc(c, 24, 130, 13, '#ff4f8b'); path(c, [[24, 146], [30, 170], [16, 197]], '#ff4f8b', 11);
      path(c, [[24, 150], [mix(34, 62, k), mix(150, 128, k)]], '#ff4f8b', 8);
      red(c, mix(34, 62, k), mix(150, 128, k));
      bails(c, 66, t - b.at);
    },
    caught(c, b, t, slow) {
      box(c, 0, 0, 300, 210, '#14532d'); box(c, 0, 210, 300, 50, '#1f7a3f');
      const low = b.answer === 0 ? 200 - b.margin * 0.8 : 201, k = clamp(t / b.at), after = Math.max(0, t - b.at);
      const bx = t < b.at ? mix(30, 150, k) : 150 + after * 0.02, by = t < b.at ? mix(30, low, k * k) : low - after * 0.06;
      const reach = clamp((t - b.at + 650) / 650), hx = mix(232, bx + 2, reach), hy = mix(165, by + 9, reach);
      disc(c, hx + 74, hy - 40, 14, '#33e1ed');
      path(c, [[hx + 68, hy - 26], [hx + 88, hy - 6], [300, hy]], '#33e1ed', 15);
      path(c, [[hx + 66, hy - 22], [hx + 12, hy - 1]], '#33e1ed', 8);
      red(c, bx, by, 9);
      path(c, [[hx - 12, hy - 7], [hx - 9, hy], [hx + 12, hy]], '#ffe0c2', 5);
      for (let x = 112; x < 196; x += 7) path(c, [[x, 214], [x + 2, 208]], '#1f7a3f', 2);
      // Flying grass only shows on the slow-motion replay.
      if (slow && b.answer === 1 && after > 0) [-1, 1].forEach(s => path(c, [[150 + s * 9, 209], [150 + s * (14 + after / 20), 209 - after / 18]], '#a7f3d0', 2));
    },
    hitwicket(c, b, t) {
      side(c); crease(c, 150); stumps(c, 66);
      // The stumps end at 88.5. The foot moves in, stops at `want` and comes back.
      const want = b.answer === 0 ? 86.5 - b.margin * 0.3 : 89.5 + b.margin * 0.6;
      const back = want + Math.abs(t - b.at) * 0.09;
      person(c, back + 38, back, back + 72, '#33e1ed');
      path(c, [[back + 38, 120], [back + 70, 146], [back + 92, 176]], '#ffd23f', 7);
      const k = clamp(t / (b.at - 200));
      red(c, t < b.at - 200 ? mix(290, back + 94, k) : back + 94 + (t - b.at + 200) * 0.25, mix(110, 172, k));
      bails(c, 66, b.answer === 0 ? t - b.at - 300 : -1);
    },
    twice(c, b, t) {
      side(c); crease(c, 150); stumps(c, 40);
      const first = b.at - 900, rest = b.answer === 0 ? 156 + b.margin * 2 : 146 - b.margin * 2;
      let x, y;
      if (t < first) { x = mix(295, 151, t / first); y = mix(100, 186, t / first); }
      else if (t < b.at) { const k = (t - first) / 900; x = mix(151, rest, k); y = mix(186, 194, k * 2) - Math.abs(Math.sin(k * Math.PI * 3)) * 9 * (1 - k); }
      else { x = rest + (t - b.at) * 0.25; y = 194 - (t - b.at) * 0.14; }
      person(c, 112, 80, 134, '#33e1ed');
      const swing = t > b.at - 150 && t < b.at + 250 ? rest : 152;
      path(c, [[112, 118], [(112 + swing) / 2 + 4, 150], [swing - 6, 188]], '#ffd23f', 8);
      red(c, x, y, 7);
    },
    noball(c, b, t) {
      box(c, 0, 0, 300, 260, '#c8a165'); box(c, 165, 0, 10, 260, '#fff');
      box(c, 0, 40, 170, 5, '#fff8'); box(c, 0, 215, 170, 5, '#fff8');
      // The heel is the left end of the shoe. It lands, then slides forward.
      const want = b.answer === 0 ? 175 + b.margin : 165 - b.margin;
      const k = clamp(t / b.at), x = t < b.at ? mix(20, want, k) : want + (t - b.at) * 0.05, up = (1 - k) * 34;
      const shoe = (dx, dy, colour) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x + dx + 36, 128 + dy, 36, 17, 0, 0, 7); c.fill(); };
      shoe(up * 0.6, up, '#0004');
      shoe(0, 0, '#1d4ed8');
      path(c, [[x + 14, 128], [x + 46, 128]], '#fff', 3);
      if (t >= b.at) [[-4, -20], [-4, 20], [74, -16], [74, 16]].forEach(([dx, dy]) => disc(c, want + dx, 128 + dy, 2.5, '#7c5c2e'));
    },
    boundary(c, b, t) {
      box(c, 0, 0, 300, 260, '#1f7a3f'); box(c, 232, 0, 68, 260, '#14532d');
      for (let y = -10; y < 270; y += 26) path(c, [[229, y], [229, y + 18]], '#ffd23f', 10);
      // The rope starts at 224. The hand is furthest out at the deciding moment, then rolls back.
      const peak = (b.answer === 0 ? 224 + Math.min(b.margin, 6) * 0.7 : 224 - b.margin) - 6;
      const x = t < b.at ? peak - (b.at - t) * 0.11 : peak - (t - b.at) * 0.06, y = 70 + b.p * 120;
      path(c, [[x - 92, y - 14], [x - 60, y], [x - 94, y + 16]], '#33e1ed', 11);
      path(c, [[x - 60, y], [x - 30, y]], '#33e1ed', 17);
      disc(c, x - 22, y, 13, '#33e1ed');
      path(c, [[x - 30, y - 8], [x, y], [x - 30, y + 8]], '#33e1ed', 7);
      red(c, x - 6, y, 6);
      disc(c, x, y, 6, '#ffe0c2');
    },
    stumps(c, b, t) {
      side(c); crease(c, 215); stumps(c, 240);
      // It bounces at `bx`; after that only the height and curve at the freeze tell where it ends up.
      const bx = 115 + b.p * 45, d = 250 - bx, g = 0.004, h = b.answer === 0 ? 68 - b.margin : 80 + b.margin;
      const u = (h + g * d * d) / d, bounce = b.at - 45 / 0.12;
      const where = s => {
        if (s < bounce) { const k = clamp(s / bounce); return [mix(0, bx, k), mix(70 + b.p * 40, 197, k * k)]; }
        const x = bx + (s - bounce) * 0.12, dx = x - bx;
        return [x, 197 - (u * dx - g * dx * dx)];
      };
      const [x, y] = where(t);
      trail(c, where, 0, Math.min(t, b.at));
      const struck = b.answer === 0 && x >= 244;
      red(c, struck ? 244 - (x - 244) * 0.3 : x, struck ? 200 - h + (x - 244) * 0.6 : y);
      bails(c, 240, struck ? (x - 244) / 0.12 : -1);
    },
    skied(c, b, t) {
      side(c);
      box(c, 250, 195, 8, 8, '#ffd23f'); path(c, [[254, 200], [254, 232]], '#ffd23f', 6);
      const land = b.answer === 0 ? 260 + b.margin * 2 : 235 - b.margin - b.p * 12, k = t / 3000;
      const from = 112 + b.p * 30, to = b.answer === 0 ? 244 : b.answer === 1 ? land : land - 18 - b.margin * 1.5;
      fielder(c, mix(from, to, k), k < 1 ? t : 0);
      person(c, 34, 18, 46, '#ff4f8b'); path(c, [[34, 118], [58, 108], [70, 72]], '#ffd23f', 7);
      const where = s => [mix(62, land, s / 3000), 165 - 4 * 140 * (s / 3000) * (1 - s / 3000)];
      trail(c, where, 0, Math.min(t, b.at));
      if (k < 1) red(c, ...where(t), 7);
      else {
        const after = t - 3000;
        if (b.answer === 1) red(c, land + 3, 152, 7);
        else red(c, land + after * 0.04, Math.min(194, 165 + after * 0.18), 7);
      }
    },
    run(c, b, t) {
      side(c); crease(c, 190); stumps(c, 238);
      const arrive = b.at + 800, miss = b.answer === 2;
      // Where the bat tip is when the throw gets to the stumps.
      const home = b.answer === 0 ? 182 - b.margin : miss ? 178 + b.p * 30 : 198 + b.margin;
      runner(c, Math.min(home + (t - arrive) * 0.11, 232), t);
      const k = (t - 500) / (arrive - 500), end = miss ? 108 - b.margin : 142 + b.p * 10;
      const x = mix(-10, 244, k), y = 45 + (end - 45) * clamp(k) - Math.sin(clamp(k) * Math.PI) * 16;
      if (t > 500) { if (miss && k > 1) red(c, 244 + (t - arrive) * 0.3, end + (t - arrive) * 0.08); else red(c, x, y); }
      bails(c, 238, !miss && k >= 1 ? t - arrive : -1);
    },
    chase(c, b, t) {
      box(c, 0, 0, 300, 260, '#1f7a3f'); box(c, 268, 0, 32, 260, '#14532d');
      for (let y = -10; y < 270; y += 26) path(c, [[265, y], [265, y + 18]], '#ffd23f', 8);
      // The ball slows evenly and would stop 3 s after being hit.
      const stop = b.answer === 1 ? 250 - b.margin * 1.6 : 290 + b.margin, v = (stop - 30) / 1500;
      const at = s => { const q = Math.min(s, 3000); return 30 + v * q - v * q * q / 6000; };
      const meetTime = 1600, meet = b.answer === 2 ? at(meetTime) : at(meetTime) - 34 - b.margin;
      const saved = b.answer === 2 && t >= meetTime;
      const bx = saved ? meet : Math.min(at(t), 278), by = 80 + b.p * 40;
      const k = clamp(t / meetTime), fx = mix(20 + b.p * 30, meet, k) + Math.max(0, Math.min(t, 3000) - meetTime) * (b.answer === 2 ? 0 : 0.03);
      const fy = mix(235, by + 12, k), swing = k < 1 ? Math.sin(t / 80) * 8 : 0;
      path(c, [[fx - 22, fy + 12 + swing], [fx - 4, fy], [fx - 22, fy - 2 - swing]], '#33e1ed', 8);
      path(c, [[fx - 4, fy], [fx + 8, fy - 4]], '#33e1ed', 14); disc(c, fx + 13, fy - 6, 9, '#33e1ed');
      red(c, bx, by, 7);
    }
  };

  // Where to zoom on the slow-motion replay of a review, and the line it is judged against.
  const focus = {
    runout: () => ({ x: 190, y: 196, line: 190 }),
    stumping: () => ({ x: 134, y: 190, line: 140 }),
    caught: () => ({ x: 150, y: 198, zoom: 3 }),
    hitwicket: () => ({ x: 90, y: 186 }),
    twice: () => ({ x: 130, y: 150, zoom: 1.2, at: -250 }),
    noball: () => ({ x: 176, y: 128, line: 170 }),
    boundary: b => ({ x: 214, y: 70 + b.p * 120, line: 224 })
  };

  function draw(c, ball, t, { zoomed = false, slow = false } = {}) {
    const s = c.canvas.width / 300, f = zoomed && focus[ball.kind]?.(ball), z = f ? f.zoom || 2.8 : 1;
    c.setTransform(s, 0, 0, s, 0, 0);
    if (f) { c.translate(150, 130); c.scale(z, z); c.translate(-f.x, -f.y); }
    scenes[ball.kind](c, ball, f ? ball.at + (f.at || 0) : t, slow);
    if (f?.line) { c.setLineDash([3, 3]); path(c, [[f.line, f.y - 60], [f.line, f.y + 60]], '#120d26', 0.8); c.setLineDash([]); }
  }

  // Words over the picture: a dark board when the replay is cut, a banner when it is frozen.
  function cover(c, words, whole) {
    const s = c.canvas.width / 300;
    c.setTransform(s, 0, 0, s, 0, 0);
    box(c, 0, 0, 300, whole ? 260 : 36, whole ? '#07040f' : '#07040fcc');
    c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${whole ? 22 : 16}px system-ui`;
    c.fillText(words, 150, whole ? 130 : 18);
  }

  window.Replay = { draw, cover };
})();
