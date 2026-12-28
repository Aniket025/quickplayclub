// What a penalty does. The page uses it to play and the server to score, so they always agree.
(function (root) {
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  // Where the keeper can dive, as fractions of the goal (0,0 is the top left corner).
  const SPOTS = [[.17, .25], [.5, .22], [.83, .25], [.17, .75], [.5, .72], [.83, .75]];
  function kick(day, n, { x, y, power }) {
    const [kx, ky] = SPOTS[hash(`${day}:${n}`) % SPOTS.length]; // the same keeper for everyone that day
    const by = y - Math.max(0, power - .8) * 1.6; // too hard and the ball rises
    const reach = .25 + Math.max(0, .7 - power) * .4; // slow shots are easier to reach
    const result = x < .03 || x > .97 || by < .04 || by > 1 ? 'missed'
      : Math.hypot(x - kx, (by - ky) * .48) < reach ? 'saved' : 'goal';
    // Nearer the post is worth more.
    const points = result === 'goal' ? 100 + Math.round(Math.abs(x - .5) * 120) : 0;
    return { result, points, keeper: [kx, ky], ball: [x, by] };
  }
  root.Shootout = { kick, KICKS: 5 };
})(globalThis);
