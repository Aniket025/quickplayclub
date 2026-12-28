// How alike two strokes are (0-100). Positions are aligned by their centres, size is not.
(function (root) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = p => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  function resample(p, n = 256) {
    const step = length(p) / (n - 1), out = [p[0]];
    let walked = 0, prev = p[0], i = 1;
    while (out.length < n - 1 && i < p.length) {
      const d = dist(prev, p[i]);
      if (d > 0 && walked + d >= step) {
        const t = (step - walked) / d;
        prev = { x: prev.x + t * (p[i].x - prev.x), y: prev.y + t * (p[i].y - prev.y) };
        out.push(prev); walked = 0;
      } else { walked += d; prev = p[i++]; }
    }
    while (out.length < n) out.push(p[p.length - 1]);
    return out;
  }
  function centre(p) {
    const cx = p.reduce((s, q) => s + q.x, 0) / p.length, cy = p.reduce((s, q) => s + q.y, 0) / p.length;
    return p.map(q => ({ x: q.x - cx, y: q.y - cy }));
  }
  function match(first, second) {
    const a = centre(resample(first)), b = centre(resample(second));
    const xs = a.concat(b).map(p => p.x), ys = a.concat(b).map(p => p.y);
    const width = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
    const gap = q => a.reduce((s, p, i) => s + dist(p, q[i]), 0) / a.length;
    // Drawing direction does not matter. For closed loops, neither does the starting point.
    const closed = p => dist(p[0], p[p.length - 1]) < 0.2 * width;
    const shifts = closed(a) && closed(b) ? b.length : 1;
    let m = Infinity;
    for (let k = 0; k < shifts; k++) {
      const q = b.slice(k).concat(b.slice(0, k));   // k = 0 is the stroke as drawn
      m = Math.min(m, gap(q), gap(q.slice().reverse()));
    }
    return Math.round(Math.max(0, 100 * (1 - m / (0.2 * width))) * 10) / 10;
  }
  root.Score = { match, length };
})(typeof window === 'undefined' ? globalThis : window);
