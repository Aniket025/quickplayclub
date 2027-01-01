// Hit the Number: combine the tiles with + − × ÷ until one of them is the target. Page and server both read this.
(function (root) {
  const LEVELS = [
    { tiles: 4, need: 3, from: 20, to: 99, base: 100 },
    { tiles: 5, need: 4, from: 100, to: 399, base: 200 },
    { tiles: 6, need: 5, from: 300, to: 999, base: 300 }
  ];
  const FADE = 180000, OPS = ['+', '−', '×', '÷'];
  // Only whole, positive results.
  function apply(a, op, b) {
    if (op === '+') return a + b;
    if (op === '−') return a > b ? a - b : null;
    if (op === '×') return a * b;
    if (op === '÷') return b && a % b === 0 ? a / b : null;
    return null;
  }
  // The shortest way to `target`: a list of steps, or null.
  function solve(numbers, target, most) {
    let best = null;
    (function look(list, steps) {
      if (list.includes(target)) { if (!best || steps.length < best.length) best = steps; return; }
      if (steps.length >= (best ? best.length - 1 : most)) return;
      for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const a = list[i], b = list[j];
        if (a < b) continue;
        for (const op of OPS) {
          const v = apply(a, op, b);
          if (v === null || (a === b && i > j)) continue;
          look([...list.filter((_, k) => k !== i && k !== j), v], [...steps, `${a} ${op} ${b} = ${v}`]);
        }
      }
    })(numbers, []);
    return best;
  }
  const made = new Map();
  // Numbers first, then a target built from them, then a check that no shorter road reaches it.
  function puzzle(key, n) {
    const id = `${key}:${n}`;
    if (made.has(id)) return made.get(id);
    const random = root.Juice.random('number:' + id), pick = l => l[Math.floor(random() * l.length)];
    const { tiles, need, from, to } = LEVELS[n];
    let found;
    while (!found) {
      const numbers = Array.from({ length: tiles }, (_, i) => i === 0 && n === 2 ? pick([25, 50, 75, 100]) : pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, n ? 25 : 12]));
      let list = [...numbers];
      for (let s = 1; s < need; s++) {
        const i = Math.floor(random() * list.length);
        let j = Math.floor(random() * (list.length - 1)); if (j >= i) j++;
        const v = apply(Math.max(list[i], list[j]), pick(OPS), Math.min(list[i], list[j]));
        if (v === null || v > 2000) break;
        list = [...list.filter((_, k) => k !== i && k !== j), v];
      }
      const target = list.at(-1);
      if (list.length !== tiles - need + 1 || target < from || target > to || numbers.includes(target) || solve(numbers, target, need - 2)) continue;
      found = { numbers, target, solution: solve(numbers, target, need - 1) };
      if (!found.solution) found = null;
    }
    if (made.size > 200) made.clear();
    made.set(id, found);
    return found;
  }
  // moves: [[i, op, j]] by position in the tiles as they stand; the result takes the first one's place.
  function replay(numbers, moves) {
    let list = [...numbers];
    for (const [i, op, j] of moves) {
      if (i === j || list[i] === undefined || list[j] === undefined) return null;
      const v = apply(list[i], op, list[j]);
      if (v === null) return null;
      list = list.map((x, k) => k === i ? v : x).filter((_, k) => k !== j);
    }
    return list;
  }
  // Exact scores in full, with up to half again for speed; within ten of the target scores a quarter.
  function points(n, target, list, ms) {
    const off = Math.min(...list.map(x => Math.abs(x - target))), { base } = LEVELS[n];
    if (off === 0) return Math.round(base * (1 + Math.max(0, 1 - ms / FADE) / 2));
    return off <= 10 ? base / 4 : 0;
  }
  root.Numbers = { LEVELS, OPS, apply, solve, puzzle, replay, points };
})(typeof window === 'undefined' ? globalThis : window);
