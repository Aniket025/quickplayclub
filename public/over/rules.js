// What each ball does. The page uses it to play and the server to score, so they always agree.
(function (root) {
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const BALLS = 6, WICKETS = 2;
  const TYPES = { pace: { name: 'Fast ball', ms: 820 }, yorker: { name: 'Yorker', ms: 880 }, slow: { name: 'Slower ball', ms: 1250 } };
  // Sides: 0 left, 1 straight, 2 right. The line of the ball uses the same numbers.
  const target = day => 10 + hash(`${day}:target`) % 7; // 10 to 16
  function delivery(day, n) {
    const h = hash(`${day}:ball:${n}`);
    return { type: ['pace', 'pace', 'slow', 'yorker'][h % 4], line: (h >>> 3) % 3, open: (h >>> 7) % 3 }; // `open` is the gap in the field
  }
  // shot: { side, t } where t is how many milliseconds early (-) or late (+) the bat came through. null means no shot.
  function hit(day, n, shot) {
    const ball = delivery(day, n);
    const miss = () => ball.line === 1 || ball.type === 'yorker' ? { runs: 0, out: 'Bowled' } : { runs: 0, out: null };
    if (!shot) return { ...miss(), timing: 'No shot', ball };
    const across = Math.abs(shot.side - ball.line) === 2; // swinging across the line is harder
    const k = across ? .7 : 1, t = Math.abs(shot.t), gap = shot.side === ball.open;
    const when = shot.t < 0 ? 'early' : 'late';
    if (t <= 40 * k) return { runs: 6, out: null, timing: 'Perfect', ball };
    if (t <= 85 * k) return { runs: gap ? 4 : 2, out: null, timing: 'Great', ball };
    if (t <= 140 * k) return { runs: gap ? 2 : 1, out: null, timing: `Bit ${when}`, ball };
    if (t <= 200 * k) return { runs: gap ? 1 : 0, out: gap ? null : 'Caught', timing: `Too ${when}`, ball };
    return { ...miss(), timing: `Missed, ${when}`, ball };
  }
  // The over so far. `shots` has one entry per ball faced.
  function play(day, shots) {
    const goal = target(day), balls = [];
    let runs = 0, wickets = 0, points = 0;
    for (const shot of shots) {
      if (balls.length >= BALLS || wickets >= WICKETS || runs >= goal) return null; // no balls after the over ends
      const out = hit(day, balls.length, shot);
      balls.push(out);
      runs += out.runs; if (out.out) wickets++;
      points += out.runs * 100 + (out.runs && shot ? Math.max(0, 50 - Math.round(Math.abs(shot.t) / 4)) : 0);
    }
    const won = runs >= goal;
    if (won) points += 500 + (BALLS - balls.length) * 100 + (WICKETS - wickets) * 50;
    return { target: goal, balls, runs, wickets, won, points, over: won || wickets >= WICKETS || balls.length >= BALLS };
  }
  root.Over = { BALLS, WICKETS, TYPES, target, delivery, hit, play };
})(globalThis);
