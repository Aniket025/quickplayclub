// Makes a safe: clues that leave exactly one code, with no clue to spare. Used by the page (practice) and the server (daily).
(function (root) {
  // easy: one clue says that nothing is right, which clears several digits at once
  const LEVELS = [{ size: 3, clues: 4, easy: true }, { size: 3, clues: 4 }, { size: 4, clues: 5 }];
  // How a try compares with a code: right digits in the right place, and right digits in the wrong place.
  function check(code, digits) {
    let place = 0, near = 0;
    digits.forEach((d, i) => { if (code[i] === d) place++; else if (code.includes(d)) near++; });
    return { place, near };
  }
  const fits = (code, clue) => { const c = check(code, clue.digits); return c.place === clue.place && c.near === clue.near; };
  const all = {};
  function codes(size) {
    if (all[size]) return all[size];
    let list = [[]];
    for (let i = 0; i < size; i++) list = list.flatMap(c => [...Array(10).keys()].filter(d => !c.includes(d)).map(d => [...c, d]));
    return all[size] = list;
  }
  const solve = (size, clues) => clues.reduce((left, clue) => left.filter(c => fits(c, clue)), codes(size));

  function random(seed) { // the same seed gives the same safe everywhere
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function make(seed, level) {
    const { size, clues: count, easy } = LEVELS[level], rnd = random(`${seed}:${level}`), any = () => codes(size)[Math.floor(rnd() * codes(size).length)];
    for (;;) {
      const code = any(), clues = [];
      let left = codes(size);
      while (clues.length < count && left.length > 1) {
        const digits = any(), clue = { digits, ...check(code, digits) }, right = clue.place + clue.near;
        if (right >= size || (!right && (!easy || clues.some(c => !(c.place + c.near))))) continue;
        const next = left.filter(c => fits(c, clue));
        if (next.length === left.length || (next.length === 1 && clues.length < count - 1)) break; // no help, or solved too soon
        clues.push(clue); left = next;
      }
      if (clues.length !== count || left.length !== 1) continue;
      if (easy && !clues.some(c => !(c.place + c.near))) continue;
      if (clues.some((_, i) => solve(size, clues.filter((_, j) => j !== i)).length === 1)) continue; // every clue is needed
      return { size, clues, code };
    }
  }
  root.Codes = { make, check, fits, solve, LEVELS };
})(typeof window === 'undefined' ? globalThis : window);
