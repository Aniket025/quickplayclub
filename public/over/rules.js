// The cricket: what is bowled, where the ball goes, who fields it. The page draws this and the server
// scores with it. Only + - * / and square roots are used, so a phone and the server always agree.
// Metres and seconds. The batter is at (0,0), the bowler's stumps at z = 20. x is the off side (right).
// Angles are in degrees: 0 is straight back past the bowler, 90 is square on the off side, -90 square on leg.
(function (root) {
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const BALLS = 6, WICKETS = 2, ROPE = 62, MIDDLE = 10; // the rope is a circle around the middle of the pitch
  const turn = d => ((d % 360) + 540) % 360 - 180;
  function sin(d) { // degrees, within 0.0002
    d = turn(d); if (d > 90) d = 180 - d; if (d < -90) d = -180 - d;
    const x = d * 0.017453292519943295, q = x * x;
    return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42)));
  }
  const cos = d => sin(d + 90);

  // ms: from the bowler's hand to the bat. land: how far in front of the batter it pitches. height: at the bat.
  const TYPES = {
    length: { name: 'Good length', ms: 1250, land: 6.5, height: .75 },
    full: { name: 'Full', ms: 1230, land: 3.2, height: .4 },
    short: { name: 'Bouncer', ms: 1180, land: 10, height: 1.35 },
    yorker: { name: 'Yorker', ms: 1180, land: 1.4, height: .12 },
    slow: { name: 'Slower ball', ms: 1650, land: 5, height: .65 }
  };
  // Fielders as [angle, distance]. Each field leaves a clear gap somewhere.
  const FIELDS = [
    { name: 'Off side packed', men: [[18, 31], [42, 28], [68, 30], [96, 26], [32, 61], [74, 57], [140, 44], [-58, 29], [-18, 64]] },
    { name: 'Leg side packed', men: [[-18, 31], [-42, 28], [-68, 30], [-96, 27], [-32, 61], [-76, 56], [-140, 42], [58, 29], [20, 64]] },
    { name: 'Boundary guarded', men: [[-13, 66], [14, 66], [44, 61], [-45, 61], [82, 55], [-86, 55], [135, 43], [-62, 27], [60, 27]] },
    { name: 'Field up close', men: [[-15, 30], [15, 30], [40, 28], [-42, 28], [70, 28], [-72, 28], [112, 28], [-28, 63], [28, 63]] }
  ];
  const place = ([a, d]) => ({ x: d * sin(a), z: d * cos(a) });
  const crew = field => [{ x: .1, z: -9, role: 'keeper' }, { x: 1, z: 16.5, role: 'bowler' }, ...FIELDS[field].men.map(place)];

  const target = () => 15; // the same for every over
  function delivery(day, n) {
    const h = hash(`${day}:delivery:${n}`), g = hash(`${n}:field:${day}`);
    return {
      type: ['length', 'full', 'short', 'yorker', 'slow', 'full', 'length', 'short'][(h >>> 2) % 8],
      line: (h >>> 9) % 3 - 1,             // -1 leg stump, 0 middle, 1 outside off
      swing: ((h >>> 14) % 3 - 1) * .35,   // how far it bends in the air
      field: (g >>> 5) % 4
    };
  }

  const zone = a => { const s = Math.abs(a); return s <= 20 ? 'straight' : s <= 62 ? 'drive' : s <= 118 ? 'square' : 'fine'; };
  const NAMES = {
    straight: ['Straight drive', 'Straight drive'], drive: ['On drive', 'Cover drive'], square: ['Pull shot', 'Square cut'], fine: ['Leg glance', 'Late cut']
  };
  const named = (a, loft) => { const z = zone(a), n = NAMES[z][a > 0 ? 1 : 0]; return !loft ? n : z === 'fine' && a < 0 ? 'Lofted sweep' : 'Lofted ' + n.toLowerCase(); };
  // How well each shot suits each ball.
  const SUITS = {
    length: { straight: .92, drive: .95, square: .86, fine: .7 },
    full: { straight: 1, drive: 1, square: .74, fine: .72 },
    short: { straight: .66, drive: .78, square: 1, fine: .9 },
    yorker: { straight: .74, drive: .64, square: .5, fine: .55 },
    slow: { straight: .95, drive: .97, square: .93, fine: .85 }
  };
  const PERFECT = 45, GOOD = 90, OKAY = 135, EDGE = 180;

  // Follows the ball in steps of 1/50 s until it is caught, fielded or over the rope.
  const STEP = .02, REACT = .42, PACE = 5.2;
  function travel(speed, angle, rise, height, field) {
    const men = crew(field), out = speed * cos(rise);
    let x = 0, y = height, z = .8, vx = out * sin(angle), vz = out * cos(angle), vy = speed * sin(rise), bounced = false;
    const path = [[x, y, z]];
    let four = false, six = false, fielder = -1, caught = false;
    for (let i = 1; i < 600; i++) {
      const v = Math.sqrt(vx * vx + vy * vy + vz * vz), t = i * STEP;
      if (y > 0 || vy > 0) {
        const drag = 1 - .0062 * v * STEP;
        vx *= drag; vz *= drag; vy = vy * drag - 9.8 * STEP;
      } else {
        const slow = Math.max(0, 1 - 4.2 * STEP / Math.max(v, .01));
        vx *= slow; vz *= slow;
      }
      x += vx * STEP; y += vy * STEP; z += vz * STEP;
      if (y <= 0) { y = 0; bounced = true; vy = vy < -1.6 ? -vy * .42 : 0; if (vy) { vx *= .86; vz *= .86; } }
      path.push([x, y, z]);
      const dz = z - MIDDLE, far = Math.sqrt(x * x + dz * dz);
      if (four || six) { if (six ? y < 1.5 + (far - ROPE - 4) * .55 : far > ROPE + 3) break; continue; }
      if (far >= ROPE) { if (bounced) four = true; else six = true; continue; }
      if (y <= (bounced ? 1.6 : 2.3)) {
        let best = 1e9;
        for (let m = 0; m < men.length; m++) {
          const close = m < 2, late = close ? .3 : REACT;
          if (t < late * .5) continue;
          const mx = men[m].x - x, mz = men[m].z - z, gap = Math.sqrt(mx * mx + mz * mz);
          // The keeper and bowler have almost no time, so only what comes to them counts.
          const reach = (bounced ? 1.1 : 1.2) + (close ? 3 : PACE) * Math.max(0, t - late);
          if (gap <= reach && gap < best) { best = gap; fielder = m; caught = !bounced; }
        }
        if (fielder >= 0) break;
      }
      if (v < .3 && y === 0) break;
    }
    const time = (path.length - 1) * STEP, [ex, , ez] = path[path.length - 1];
    let runs = 0;
    if (six) runs = 6; else if (four) runs = 4;
    else if (!caught) {
      const away = Math.min(Math.sqrt(ex * ex + ez * ez), Math.sqrt(ex * ex + (ez - 20) * (ez - 20)));
      const back = time + .55 + away / 27;
      runs = back < 2.3 ? 0 : back < 6.1 ? 1 : back < 8.4 ? 2 : 3;
    }
    return { runs, out: caught ? 'Caught' : null, path, time, fielder, men, distance: Math.round(Math.sqrt(ex * ex + ez * ez)) };
  }

  // shot: { a, t, loft } - the direction swiped, how many ms early (-) or late (+), and 1 for in the air.
  // { block: 1, t } is a tap. null is no shot.
  function hit(day, n, shot) {
    const ball = delivery(day, n), type = TYPES[ball.type];
    const miss = timing => {
      const bowled = ball.line !== 1 && ball.type !== 'short';
      return { runs: 0, out: bowled ? 'Bowled' : null, timing, name: shot ? 'Missed' : 'Left alone', ball, hit: false, quality: 0 };
    };
    if (!shot) return miss('No shot');
    const t = Math.abs(shot.t), when = shot.t < 0 ? 'early' : 'late';
    if (shot.block) {
      if (t > 200) return miss(`Too ${when}`);
      return { ...travel(8, ball.line * 14 + shot.t * .1, 1, .3, ball.field), timing: 'Solid', name: 'Blocked', ball, hit: true, quality: .3 };
    }
    if (t > EDGE) return miss(`Too ${when}`);
    const loft = shot.loft ? 1 : 0, name = named(shot.a, loft);
    if (t > OKAY) {
      if (shot.t > 0) { // late: it takes the outside edge and flies behind
        const thick = shot.t < 160;
        return { ...travel(thick ? 23 : 19, thick ? 150 : 178, thick ? 12 : 9, .8, ball.field), timing: 'Too late', name: 'Edged', ball, hit: true, quality: .2 };
      }
      return { ...travel(loft ? 19 : 11, shot.a - 18, loft ? 58 : 3, .8, ball.field), timing: 'Too early', name: 'Mistimed', ball, hit: true, quality: .2 };
    }
    const across = ball.line === 1 && shot.a < -20 || ball.line === -1 && shot.a > 20 ? .87 : 1;
    const crisp = t <= PERFECT ? 1 : 1 - .42 * ((t - PERFECT) / (OKAY - PERFECT));
    const suit = SUITS[ball.type][zone(shot.a)] * across, power = suit * crisp;
    // Early drags the ball to the leg side, late slides it to the off side.
    const angle = shot.a + (t <= PERFECT ? 0 : (shot.t - (shot.t < 0 ? -PERFECT : PERFECT)) * .22);
    const speed = loft ? 9.5 + 25.5 * power : 14 + 22 * power;
    const rise = loft ? 33 + (1 - crisp) * 34 - (ball.type === 'yorker' ? 14 : 0) : 0;
    return {
      ...travel(speed, angle, rise, loft ? Math.max(.3, type.height) : .25, ball.field), ball, hit: true, name, quality: power,
      timing: t <= PERFECT ? 'Perfect timing' : t <= GOOD ? `Good, a touch ${when}` : `A bit ${when}`,
      tip: t <= GOOD && suit < .8 ? { short: 'Bouncers: swipe sideways', yorker: 'Yorkers: keep it straight and low', full: 'Full balls: swipe up the ground' }[ball.type] || 'Hit it on the side it is bowled' : undefined
    };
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
      points += out.runs * 100 + (out.runs && !shot.block ? Math.max(0, 50 - Math.round(Math.abs(shot.t) / 3)) : 0);
    }
    const won = runs >= goal;
    if (won) points += 500 + (BALLS - balls.length) * 100 + (WICKETS - wickets) * 50;
    return { target: goal, balls, runs, wickets, won, points, over: won || wickets >= WICKETS || balls.length >= BALLS };
  }
  const valid = s => s === null || (!!s && Number.isInteger(s.t) && Math.abs(s.t) <= 1000 &&
    (s.block === 1 || (Number.isInteger(s.a) && Math.abs(s.a) <= 180 && (s.loft === 0 || s.loft === 1))));
  root.Over = { BALLS, WICKETS, TYPES, FIELDS, ROPE, MIDDLE, STEP, PERFECT, OKAY, EDGE, target, delivery, crew, hit, play, valid };
})(globalThis);
