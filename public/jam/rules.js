// Jam Out: a street full of vehicles. Each drives straight the way it points, and only if nothing is in the way.
// The page and the server both read this file, so a board and its score are worked out the same way.
(function (root) {
  const BOARDS = [{ size: 5, cars: 10, base: 100 }, { size: 6, cars: 16, base: 200 }, { size: 7, cars: 23, base: 300 }];
  const LIVES = 3, FADE = 90000;
  const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left
  // A vehicle covers `len` squares from its front (x, y) back against the way it points.
  const cells = c => Array.from({ length: c.len }, (_, i) => [c.x - STEP[c.dir][0] * i, c.y - STEP[c.dir][1] * i]);
  function lane(c, size) {
    const out = [];
    for (let x = c.x + STEP[c.dir][0], y = c.y + STEP[c.dir][1]; x >= 0 && y >= 0 && x < size && y < size; x += STEP[c.dir][0], y += STEP[c.dir][1]) out.push(x + ',' + y);
    return out;
  }
  // Which vehicle is in the way of `id`, among those not yet gone.
  function blocker(cars, size, gone, id) {
    const path = lane(cars[id], size);
    return cars.findIndex((c, i) => i !== id && !gone.has(i) && cells(c).some(p => path.includes(p.join())));
  }
  // Vehicles are placed one at a time with a clear road past everything placed before, so leaving in the
  // opposite order always works. A vehicle can never be stuck for good: removing one only clears roads.
  function build(random, level) {
    let cars = [];
    while (cars.length < level.cars) cars = fill(random, level); // now and then a street runs out of room
    return cars;
  }
  function fill(random, { size, cars: want }) {
    const cars = [], full = new Set(), free = new Set(); // free: vehicles with an empty road so far
    const pick = n => Math.floor(random() * n);
    while (cars.length < want) {
      // Of several places that fit, take the one that shuts in the most vehicles still free to leave.
      let best = null;
      for (let tries = 0, found = 0; tries < 600 && found < 24; tries++) {
        const c = { x: pick(size), y: pick(size), dir: pick(4), len: random() < .55 ? 1 : random() < .7 ? 2 : 3 };
        const body = cells(c);
        if (body.some(([x, y]) => x < 0 || y < 0 || x >= size || y >= size || full.has(x + ',' + y))) continue;
        if (lane(c, size).some(p => full.has(p))) continue;
        found++;
        const shuts = [...free].filter(i => body.some(p => lane(cars[i], size).includes(p.join())));
        const score = shuts.length * 10 + lane(c, size).length + c.len;
        if (!best || score > best.score) best = { c, body, shuts, score };
      }
      if (!best) break;
      best.shuts.forEach(i => free.delete(i));
      free.add(cars.push(best.c) - 1);
      best.body.forEach(p => full.add(p.join()));
    }
    return cars;
  }
  const board = (key, n) => build(root.Juice.random(`jam:${key}:${n}`), BOARDS[n]);
  // Play the taps back. Returns what has left, the mistakes and whether the board is over.
  function replay(key, n, taps) {
    const cars = board(key, n), gone = new Set();
    let mistakes = 0;
    for (const id of taps) {
      if (!Number.isInteger(id) || id < 0 || id >= cars.length || gone.has(id) || mistakes >= LIVES || gone.size === cars.length) return null;
      if (blocker(cars, BOARDS[n].size, gone, id) < 0) gone.add(id); else mistakes++;
    }
    const cleared = gone.size === cars.length;
    return { cars, gone, mistakes, cleared, over: cleared || mistakes >= LIVES };
  }
  function points(n, state, ms) {
    if (!state.cleared) return 0;
    const speed = Math.max(0, 1 - ms / FADE);
    return Math.round(BOARDS[n].base * (1 - .2 * state.mistakes) * (1 + speed / 2));
  }
  root.Jam = { BOARDS, LIVES, STEP, cells, blocker, board, replay, points };
})(typeof window === 'undefined' ? globalThis : window);
