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

  root.Game = { LEVELS, PICTURES, points, generate, daily, isWeekend, dayNumber, isoDay, looksLike, encode, decode };
})(typeof window === 'undefined' ? globalThis : window);
