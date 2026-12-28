// Third Umpire's rules. The page and the server both load this file, so a day's balls and the score match.
(function (root) {
  const BALLS = 10, FULL = 1200, LIMIT = 4000;
  const OUT = ['OUT', 'NOT OUT'];
  // `review` balls: the replay runs once and is cut; then judge it. `next` balls: it freezes; say what happens.
  // `tail` is how long a review keeps running after the deciding moment, or a `next` ball after the freeze.
  const KINDS = {
    runout: { type: 'review', tail: 450, name: 'Run out', ask: 'Run out?', options: OUT, hint: 'Where was the bat when the bails lit up?',
      why: ['The bat was not behind the line when the bails lit up. On the line is out.', 'The bat was grounded behind the line in time.'] },
    stumping: { type: 'review', tail: 400, name: 'Stumping', ask: 'Stumped?', options: OUT, hint: 'Watch the back foot when the bails light up.',
      why: ['No part of the back foot was grounded behind the line. On the line, or in the air, is out.', 'Part of the back foot was grounded behind the line.'] },
    caught: { type: 'review', tail: 500, name: 'Caught', ask: 'Clean catch?', options: OUT, hint: 'Did it touch the grass?',
      why: ['The fingers got under the ball before it reached the grass.', 'The ball touched the grass.'] },
    hitwicket: { type: 'review', tail: 250, name: 'Hit wicket', ask: 'Hit wicket?', options: OUT, hint: 'Did the back foot touch the stumps?',
      why: ['The back foot touched the stumps and a bail fell.', 'The back foot stopped short of the stumps.'] },
    twice: { type: 'review', tail: 400, name: 'Double hit', ask: 'Hit twice. Out?', options: OUT, hint: 'Which way was the ball rolling before the second hit?',
      why: ['The ball was rolling away from the stumps. A second hit for runs is out.', 'The ball was rolling back to the stumps. Guarding the wicket is allowed.'] },
    noball: { type: 'review', tail: 350, name: 'Front foot', ask: 'No-ball?', options: ['NO BALL', 'FAIR'], hint: 'Judge where the foot first lands, not where it slides.',
      why: ['When the foot landed, no part of it was behind the line.', 'When the foot landed, part of it was behind the line.'] },
    boundary: { type: 'review', tail: 450, name: 'Boundary', ask: 'Is it four?', options: ['FOUR', 'SAVED'], hint: 'Did the hand reach the rope?',
      why: ['The hand holding the ball touched the rope.', 'The hand stopped short of the rope.'] },
    stumps: { type: 'next', tail: 1000, name: 'What next?', ask: 'Where does it go?', options: ['HITS STUMPS', 'GOES OVER'], hint: 'It freezes after the bounce.',
      why: ['The bounce kept it low enough to hit.', 'It bounced too high and cleared the bails.'] },
    skied: { type: 'next', tail: 1900, name: 'What next?', ask: 'Up in the air!', options: ['SIX', 'CAUGHT', 'DROPS SAFE'], hint: 'Watch the ball and the fielder.',
      why: ['It carried over the rope.', 'The fielder got under it.', 'It fell short of the running fielder.'] },
    run: { type: 'next', tail: 950, name: 'What next?', ask: 'Quick single!', options: ['RUN OUT', 'SAFE', 'THROW MISSES'], hint: 'Watch the batter and the throw.',
      why: ['The throw beat the batter.', 'The batter got home before the ball arrived.', 'The throw sailed over the stumps.'] },
    chase: { type: 'next', tail: 2300, name: 'What next?', ask: 'Racing to the rope!', options: ['FOUR', 'STOPS SHORT', 'FIELDER SAVES'], hint: 'The ball is slowing down.',
      why: ['It had enough pace to reach the rope.', 'It ran out of pace before the rope.', 'The fielder cut it off.'] }
  };

  // The same text always gives the same numbers.
  function random(text) {
    let a = 2166136261;
    for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // One day's ten balls, five of each type; n > 0 gives practice sets. Margins tighten.
  function set(day, n = 0) {
    const rnd = random(`${day}:${n}`);
    const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    const of = type => Object.keys(KINDS).filter(k => KINDS[k].type === type);
    const next = of('next');
    const kinds = shuffle(['runout', ...shuffle(of('review').filter(k => k !== 'runout')).slice(0, 4), ...next, next[Math.floor(rnd() * next.length)]]);
    let answers;
    const firsts = () => kinds.filter((k, i) => KINDS[k].type === 'review' && answers[i] === 0).length;
    do { answers = kinds.map(k => Math.floor(rnd() * KINDS[k].options.length)); } while (firsts() < 2 || firsts() > 3);
    return kinds.map((kind, i) => ({
      kind, answer: answers[i],
      margin: KINDS[kind].type === 'review' ? Math.round(8.5 - i * 0.6 + rnd()) : Math.round(13 - i + rnd() * 2), // picture units
      at: kind === 'skied' ? 1500 : kind === 'chase' ? 1100 : kind === 'run' ? 1400 : Math.round(1600 + rnd() * 600), // deciding moment or freeze, ms
      p: rnd(), // varies positions so balls do not look alike
      air: kind === 'stumping' && answers[i] === 0 && rnd() < 0.35 // foot raised behind the line
    }));
  }

  // A call is [option number, ms after the buttons appeared, capped at LIMIT], or null for a ball left unfinished.
  // A right call never drops below 500, however long it takes.
  function points(ball, call) {
    if (!Array.isArray(call)) return 0;
    const [c, t] = call;
    if (c !== ball.answer || !(t >= 0 && t <= LIMIT)) return 0;
    return t <= FULL ? 1000 : Math.round(1000 - 500 * (t - FULL) / (LIMIT - FULL));
  }
  function result(balls, calls) {
    const each = balls.map((b, i) => points(b, calls[i]));
    return { each, score: each.reduce((a, b) => a + b, 0), right: each.filter(Boolean).length };
  }
  const title = right => right >= 9 ? 'Elite Panel' : right >= 7 ? 'Test Umpire' : right >= 5 ? 'County Umpire' : right >= 3 ? 'Club Umpire' : 'Gully Umpire';

  root.Umpire = { BALLS, FULL, LIMIT, KINDS, set, points, result, title };
})(typeof window === 'undefined' ? globalThis : window);
