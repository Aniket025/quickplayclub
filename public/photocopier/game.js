// Game rules with no screen code: shapes, the "does it count" check and share codes. Needs score.js.
(function (root) {
  const LEVELS = { easy: { name: 'Easy', look: 3 }, medium: { name: 'Medium', look: 4 }, hard: { name: 'Hard', look: 6 } };
  const KEYS = Object.keys(LEVELS);

  // AI-drawn picture shapes for weekends, on a 260 x 210 grid. Only M, L, C, Q and Z are used.
  const PICTURES = {
    easy: [
      'M130 25 C160 70 195 110 195 140 C195 176 166 205 130 205 C94 205 65 176 65 140 C65 110 100 70 130 25 Z',
      'M130 185 C40 125 35 55 85 45 C110 40 128 60 130 80 C132 60 150 40 175 45 C225 55 220 125 130 185 Z',
      'M45 170 C50 70 120 25 215 40 C225 135 160 195 45 170 Z',
      'M55 100 L130 30 L205 100 L185 100 L185 180 L75 180 L75 100 Z'],
    medium: [
      'M40 105 C80 45 150 45 185 95 L225 60 L215 105 L225 150 L185 115 C150 165 80 165 40 105 Z',
      'M40 105 C45 20 215 20 220 105 L155 105 C150 140 170 175 160 185 L100 185 C90 175 110 140 105 105 Z',
      'M160 25 C60 20 30 130 90 175 C130 200 185 190 210 155 C130 170 80 90 160 25 Z',
      'M60 160 C20 160 25 100 70 105 C65 55 140 35 160 85 C200 60 240 110 205 130 C235 160 190 170 170 160 Z'],
    hard: [
      'M60 185 C35 140 45 100 60 80 L55 25 L100 55 C120 48 140 48 160 55 L205 25 L200 80 C215 100 225 140 200 185 C170 165 150 195 130 180 C110 195 90 165 60 185 Z',
      'M130 15 C165 45 170 85 165 125 L205 165 L200 190 L160 170 L150 190 L130 170 L110 190 L100 170 L60 190 L55 165 L95 125 C90 85 95 45 130 15 Z',
      'M50 130 C60 115 90 110 115 118 C95 90 100 40 145 35 C175 32 188 55 188 65 L230 75 L188 88 C175 100 170 112 180 125 C200 160 170 185 120 185 C75 185 50 165 30 120 Z',
      'M110 190 L110 140 L65 140 L60 80 L85 80 L90 115 L110 115 L110 45 C110 15 155 15 155 45 L155 95 L175 95 L178 60 L205 60 L200 120 L155 122 L155 190 Z']
  };

  // Turns a path string into points on the 600 x 600 board.
  function points(d) {
    const out = [], at = (x, y) => ({ x: 300 + (x - 130) * 2.2, y: 300 + (y - 105) * 2.2 });
    let cur, start;
    for (const [, cmd, rest] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
      const n = (rest.match(/-?[\d.]+/g) || []).map(Number), p = [];
      for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]);
      if (cmd === 'M') { cur = start = p[0]; out.push(at(...cur)); continue; }
      if (cmd === 'Z') p.push(start);
      const ctrl = [cur, ...p];
      for (let s = 1; s <= 16; s++) {                       // de Casteljau: lines and curves alike
        let q = ctrl;
        while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * s / 16, q[i][1] + (b[1] - q[i][1]) * s / 16]);
        out.push(at(...q[0]));
      }
      cur = p[p.length - 1];
    }
    return out;
  }

  // The same seed and level always give the same shape.
  // Corners sit at increasing angles around the centre, which keeps the line from crossing itself.
  function generate(seed, level) {
    let h = 2166136261;
    for (const ch of seed + level) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rand = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ h >>> 15, h | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let [count, spread, curves] = { easy: [4, 45, 0.4], medium: [7, 40, 0.5], hard: [11, 55, 0.5] }[level];
    if (level === 'easy') count = 3 + Math.floor(rand() * 3);
    const at = (a, r) => `${(130 + Math.cos(a) * r * 1.15).toFixed(1)} ${(105 + Math.sin(a) * r).toFixed(1)}`;
    const corners = Array.from({ length: count }, (_, i) => ({
      a: (i + (rand() - 0.5) * 0.4) / count * Math.PI * 2 - Math.PI / 2,
      r: 62 + (rand() - 0.5) * spread + (level === 'easy' ? 0 : (i % 2 ? -12 : 12))
    }));
    return points(corners.reduce((d, p, i) => {
      const q = corners[(i + 1) % count], end = q.a + (i === count - 1 ? Math.PI * 2 : 0);
      if (rand() > curves) return d + ` L${at(q.a, q.r)}`;
      return d + ` Q${at((p.a + end) / 2, (p.r + q.r) / 2 * (rand() > 0.5 ? 1.35 : 0.75))} ${at(q.a, q.r)}`;
    }, `M${at(corners[0].a, corners[0].r)}`) + ' Z');
  }

  // Days are counted from 1 January 2026, using the calendar date only.
  const dayNumber = iso => Math.round((Date.parse(iso) - Date.parse('2026-01-01')) / 864e5);
  const isoDay = n => new Date(Date.parse('2026-01-01') + n * 864e5).toISOString().slice(0, 10);
  const isWeekend = iso => [0, 6].includes(new Date(iso).getUTCDay());
  function daily(iso, level) {
    if (!isWeekend(iso)) return generate(iso, level);
    const week = Math.floor((dayNumber(iso) + 4) / 7), sunday = new Date(iso).getUTCDay() === 0 ? 1 : 0;
    const list = PICTURES[level];
    return points(list[((week * 2 - sunday) % list.length + list.length) % list.length]);
  }

  // A try counts only if each drawing looks like the shown shape, whatever its size.
  function fit(p) {
    const xs = p.map(q => q.x), ys = p.map(q => q.y);
    const k = 400 / (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1);
    return p.map(q => ({ x: q.x * k, y: q.y * k }));
  }
  const circle = Array.from({ length: 73 }, (_, i) => ({ x: Math.cos(i * Math.PI / 36) * 200, y: Math.sin(i * Math.PI / 36) * 200 }));
  function looksLike(drawing, target) {
    const a = fit(drawing), like = root.Score.match(a, fit(target));
    // Far from the shape, or closer to a plain circle than to the shape.
    return like >= 80 || (like >= 30 && like >= root.Score.match(a, circle));
  }

  // A day's set: five shapes per level, the same for everyone. The first is the daily shape.
  const SET = 5, POOL = 30;
  function set(iso, level) {
    const first = daily(iso, level);
    const others = isWeekend(iso) ? PICTURES[level].map(points).filter(p => JSON.stringify(p) !== JSON.stringify(first)) : [];
    while (others.length < SET - 1) others.push(generate(`${iso}#${others.length + 1}`, level));
    return [first, ...others.slice(0, SET - 1)];
  }
  // Extra shapes for later visits: a fixed library of 30 per level.
  function pool(level, i) {
    const pictures = PICTURES[level], n = i % POOL;
    return n % 6 === 5 && (n - 5) / 6 < pictures.length ? points(pictures[(n - 5) / 6]) : generate(`pool${n}`, level);
  }

  // Which parts of the shape did a drawing cover? It is first slid and resized onto the shape.
  function spread(p, n) {
    const d = [0];
    for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
    let j = 1;
    return Array.from({ length: n }, (_, k) => {
      const at = d[d.length - 1] * k / (n - 1);
      while (j < p.length - 1 && d[j] < at) j++;
      const t = (at - d[j - 1]) / (d[j] - d[j - 1] || 1);
      return { x: p[j - 1].x + t * (p[j].x - p[j - 1].x), y: p[j - 1].y + t * (p[j].y - p[j - 1].y) };
    });
  }
  const box = p => {
    const xs = p.map(q => q.x), ys = p.map(q => q.y), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    return { cx: x + w / 2, cy: y + h / 2, size: Math.max(w, h) || 1 };
  };
  const nearest = (q, list) => {
    let best = list[0], d = Infinity;
    for (const p of list) { const e = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (e < d) { d = e; best = p; } }
    return { p: best, d: Math.sqrt(d) };
  };
  const mean = p => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });
  function lay(stroke, target) {
    const T = spread(target, 140), D = spread(stroke, 140), a = box(T), b = box(D), k0 = a.size / b.size, tol = 0.08 * a.size;
    let best;
    for (const f of [1, 0.85, 0.7, 0.55]) {
      let k = k0 * f, x = a.cx - b.cx * k, y = a.cy - b.cy * k;
      const move = p => ({ x: p.x * k + x, y: p.y * k + y });
      for (let step = 0; step < 8; step++) {
        const to = D.map(p => nearest(move(p), T).p), md = mean(D), mt = mean(to);
        const top = D.reduce((s, p, i) => s + (p.x - md.x) * (to[i].x - mt.x) + (p.y - md.y) * (to[i].y - mt.y), 0);
        const under = D.reduce((s, p) => s + (p.x - md.x) ** 2 + (p.y - md.y) ** 2, 0) || 1;
        k = Math.min(k0 * 1.3, Math.max(k0 * 0.5, top / under)); x = mt.x - k * md.x; y = mt.y - k * md.y;
      }
      const moved = D.map(move);
      const hit = T.map(q => nearest(q, moved).d < tol);
      const covered = hit.filter(Boolean).length / T.length, stray = moved.filter(p => nearest(p, T).d > tol).length / D.length;
      if (!best || covered - stray / 2 > best.fit) {
        const first = moved[0], last = moved[moved.length - 1];
        best = { fit: covered - stray / 2, hit, covered, stray, open: Math.hypot(first.x - last.x, first.y - last.y) > 0.16 * a.size, moved };
      }
    }
    return { ...best, T };
  }
  // Average distance from each point of one line to the other line.
  const gapTo = (from, line) => from.reduce((sum, q) => {
    let d = Infinity;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], x = line[i].x - a.x, y = line[i].y - a.y;
      const t = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.y - a.y) * y) / (x * x + y * y || 1)));
      d = Math.min(d, Math.hypot(q.x - a.x - t * x, q.y - a.y - t * y));
    }
    return sum + d;
  }, 0) / from.length;
  // How close one attempt is to the original. Position and size do not matter.
  function attempt(stroke, target) {
    const l = lay(stroke, target), gap = (gapTo(l.T, l.moved) + gapTo(l.moved, l.T)) / 2 / box(l.T).size;
    // An unfinished line that stays on the outline is this shape with a part left out, not another shape.
    const like = looksLike(stroke, target) || (l.open && l.covered >= 0.5 && l.stray < 0.15);
    const score = Math.round(Math.max(0, 100 * (1 - gap / 0.15)) * Math.min(1, l.covered / 0.95) * (like ? 1 : 0.5) * 10) / 10;
    return { ...l, like, score };
  }
  // Scores one shape from one or two attempts. The better attempt counts.
  function review(strokes, target) {
    const tries = strokes.map(s => attempt(s, target)), scores = tries.map(t => t.score);
    const best = scores.indexOf(Math.max(...scores)), { T, hit, covered, like, open, score } = tries[best];
    // Longest stretch of the outline that the better attempt skipped.
    const miss = hit.map(h => !h);
    let run = [], longest = [];
    for (let i = 0; i < T.length * 2; i++) {
      if (miss[i % T.length] && run.length < T.length) run.push(T[i % T.length]); else run = [];
      if (run.length > longest.length) longest = run.slice();
    }
    const b = box(T), m = longest.length ? mean(longest) : null;
    const where = m ? [m.y < b.cy - b.size * 0.15 ? 'top' : m.y > b.cy + b.size * 0.15 ? 'bottom' : '', m.x < b.cx - b.size * 0.15 ? 'left' : m.x > b.cx + b.size * 0.15 ? 'right' : ''].filter(Boolean).join(' ') || 'middle' : '';
    const missedSome = covered < 0.96 && longest.length > 4;
    const note = !like ? 'That looked quite different from the shape.'
      : missedSome ? `${covered >= 0.6 ? 'So close! You missed a bit' : 'You missed a big part'} ${where === 'middle' ? 'in the middle' : 'on the ' + where}.`
      : open ? 'Nearly there! Your line didn’t quite close.'
      : score >= 85 ? 'Very close to the original!'
      : 'You got every part. Now get the edges closer.';
    return { score, scores, best, covered, like, open, note, outline: T, miss: missedSome ? miss : [], laid: tries.map(t => t.moved) };
  }

  // Share code: day (12 bits), level (2), score in tenths (10), check (6) = six characters.
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const check = body => (Math.imul(body ^ 0x5A5A5A, 2654435761) >>> 26);
  function encode(iso, level, score) {
    const body = dayNumber(iso) * 4096 + KEYS.indexOf(level) * 1024 + Math.round(score * 10);
    let n = body * 64 + check(body), out = '';
    for (let i = 0; i < 6; i++) { out = ABC[n % 32] + out; n = Math.floor(n / 32); }
    return out.slice(0, 3) + '-' + out.slice(3);
  }
  function decode(text) {
    const s = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length !== 6 || [...s].some(c => !ABC.includes(c))) return null;
    const n = [...s].reduce((v, c) => v * 32 + ABC.indexOf(c), 0), body = Math.floor(n / 64);
    const level = KEYS[Math.floor(body / 1024) % 4], tenths = body % 1024;
    if (n % 64 !== check(body) || !level || tenths > 1000) return null;
    return { day: isoDay(Math.floor(body / 4096)), level, score: tenths / 10, code: s.slice(0, 3) + '-' + s.slice(3) };
  }

  root.Game = { LEVELS, PICTURES, SET, POOL, set, pool, review, points, generate, daily, isWeekend, dayNumber, isoDay, looksLike, encode, decode };
})(typeof window === 'undefined' ? globalThis : window);
