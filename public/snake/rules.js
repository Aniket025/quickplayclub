// Sum Snake. The browser and the leaderboard generate the same three trails from a round key.
(function (root) {
  const VERSION = 2;
  const LEVELS = [
    { cols: 3, rows: 3, sizes: [2, 3, 4], traps: 7, forks: 1, deep: 0 },
    { cols: 4, rows: 3, sizes: [2, 3, 3, 4], traps: 16, forks: 2, deep: 1 },
    { cols: 4, rows: 4, sizes: [2, 3, 3, 4, 4], traps: 38, forks: 3, deep: 2 }
  ];
  const HINT = -1;
  const cells = n => Array.from({ length: n }, (_, i) => i);

  // These little grids have at most 552 full paths. List them once, before adding numbers.
  const grids = LEVELS.map(({ cols, rows }, n) => {
    const ids = cells(cols * rows);
    const near = ids.map(i => ids.filter(j =>
      Math.abs(i % cols - j % cols) + Math.abs(Math.floor(i / cols) - Math.floor(j / cols)) === 1));
    const paths = [];
    function visit(path) {
      if (path.length === ids.length) paths.push(path);
      else for (const j of near[path.at(-1)]) if (!path.includes(j)) visit([...path, j]);
    }
    for (const i of ids) if (n || near[i].length === 2) visit([i]);
    const from = ids.map(i => paths.filter(path => path[0] === i));
    // Avoid solutions that just sweep across the board in straight rows or columns.
    const winding = paths.filter(path => {
      let bends = 0;
      for (let i = 2; i < path.length; i++) {
        if (path[i] - path[i - 1] !== path[i - 1] - path[i - 2]) bends++;
      }
      return bends >= Math.floor(path.length / 2);
    });
    return { near, winding, from };
  });

  // A trap is a legal path that runs out of moves. Count these as well as full solutions.
  function analyse({ numbers, start, near }) {
    let solutions = 0, traps = 0;
    function walk(i, used, remaining, bite) {
      if (!remaining) { solutions++; return; }
      let end = true;
      for (const j of near[i]) {
        const next = bite + numbers[j];
        if (used & (1 << j) || next > 10) continue;
        end = false;
        walk(j, used | (1 << j), remaining - 1, next % 10);
        if (solutions > 1) return;
      }
      if (end) traps++;
    }
    walk(start, 1 << start, numbers.length - 1, numbers[start]);
    return { solutions, traps };
  }

  // Only count a wrong turn if the shape still allows a full trail and the numbers
  // let you finish the current bite. A deep fork lets you finish the next bite too.
  // Several detours from the same step count as a single decision.
  function decoys({ numbers, route, start }, n) {
    const forks = new Set(), deep = new Set();
    for (const path of grids[n].from[start]) {
      let bite = 0, turn = 0, tens = 0;
      for (let i = 0; i < path.length; i++) {
        if (!turn && path[i] !== route[i]) turn = i;
        bite += numbers[path[i]];
        if (bite > 10) break;
        if (bite === 10) {
          if (turn) {
            forks.add(turn);
            if (++tens >= 2) deep.add(turn);
          }
          bite = 0;
        }
      }
    }
    return { opening: forks.has(1), forks: forks.size, deep: deep.size };
  }

  // Split tens along a path, then rule out alternate solutions and obvious openings.
  function puzzle(key, n) {
    const { cols, sizes, traps, forks, deep } = LEVELS[n], { near, winding } = grids[n];
    // Alternate ends of the grid so even consecutive warm-ups cannot repeat.
    const top = Date.parse(key) / 86400000 % 2 !== 0;
    const choices = n ? winding : winding.filter(path => (path[0] < cols) === top);
    const random = root.Juice.random('snake:v' + VERSION + ':' + key + ':' + n);
    const pick = a => a[Math.floor(random() * a.length)];
    for (let attempt = 0; attempt < 2048; attempt++) {
      const route = pick(choices), start = route[0], numbers = [];
      const lengths = [...sizes];
      let pos = 0;
      while (lengths.length) {
        const at = Math.floor(random() * lengths.length);
        const [size] = lengths.splice(at, 1);
        const cuts = [0, 10], inside = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        while (cuts.length <= size) cuts.push(...inside.splice(Math.floor(random() * inside.length), 1));
        cuts.sort((a, b) => a - b);
        for (let j = 1; j < cuts.length; j++) numbers[route[pos++]] = cuts[j] - cuts[j - 1];
      }
      if (new Set(numbers).size < 5) continue;
      const board = { cols, near, start, numbers, route };
      const count = analyse(board);
      if (count.solutions !== 1 || count.traps < traps || (LEVELS[n + 1] && count.traps >= LEVELS[n + 1].traps)) continue;
      const turns = decoys(board, n);
      if (turns.opening && turns.forks >= forks && turns.deep >= deep) return board;
    }
    // Bounded fallback boards meet the same difficulty and uniqueness requirements.
    const [numbers, route] = [
      [[4,2,1,2,4,4,4,3,6], [0,3,6,7,4,1,2,5,8]],
      [[2,1,1,8,2,6,1,3,5,4,6,1], [1,0,4,8,9,5,6,2,3,7,11,10]],
      [[2,3,4,3,1,4,3,4,1,1,4,2,1,7,3,7], [1,0,4,5,6,2,3,7,11,10,9,8,12,13,14,15]]
    ][n];
    if (!n && !top) return { cols, near, start: 8, numbers: numbers.reverse(), route: route.map(i => 8 - i) };
    return { cols, near, start: route[0], numbers, route };
  }

  const begin = b => ({ path: [b.start], total: b.numbers[b.start], hints: 0, tip: null });
  const done = (b, state) => state.path.length === b.numbers.length;
  // Count whole seconds across all trails so the score matches the displayed time.
  const points = ms => Math.max(300, 900 - 2 * Math.floor(ms / 1000));
  const canEat = (b, s, i) => b.near[s.path.at(-1)].includes(i) && !s.path.includes(i) && s.total % 10 + b.numbers[i] <= 10;

  // Only accepted actions are recorded. An earlier tile rewinds to it. Rewinding is free.
  function move(b, s, i) {
    if (done(b, s) || !Number.isInteger(i)) return null;
    const { path } = s;
    if (i === HINT) {
      if (s.tip !== null) return null;
      const wrong = path.findIndex((v, k) => v !== b.route[k]);
      return { ...s, hints: s.hints + 1, tip: wrong < 0 ? b.route[path.length] : path[wrong - 1] };
    }
    const old = path.indexOf(i);
    if (old >= 0) {
      if (old === path.length - 1) return null;
      const keep = path.slice(0, old + 1);
      const total = keep.reduce((sum, j) => sum + b.numbers[j], 0);
      return { ...s, path: keep, total, tip: null };
    }
    if (!canEat(b, s, i)) return null;
    return { ...s, path: [...path, i], total: s.total + b.numbers[i], tip: null };
  }

  function replay(b, moves) {
    if (!Array.isArray(moves)) return null;
    let state = begin(b);
    for (const i of moves) {
      state = move(b, state, i);
      if (!state) return null;
    }
    return state;
  }

  root.SumSnake = { VERSION, LEVELS, HINT, puzzle, analyse, decoys, begin, done, points, canEat, move, replay };
})(typeof window === 'undefined' ? globalThis : window);
