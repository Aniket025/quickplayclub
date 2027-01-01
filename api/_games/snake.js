// Rebuild the round and replay the tile selections, rewinds and hints. The browser reports each trail’s time.
require('../../public/juice.js');
require('../../public/snake/rules.js');
require('../../public/rounds.js');
const { SumSnake, Rounds } = globalThis;
const { shift } = require('../_week');

// On each already validated trail, count only the first move away from the unique route.
function turns(day, trails) {
  const wrong = [];
  for (const [trail, moves] of trails.entries()) {
    const b = SumSnake.puzzle(day, trail);
    let s = SumSnake.begin(b);
    for (const tile of moves) {
      const step = s.path.length;
      s = SumSnake.move(b, s, tile);
      if (s.path.length > step && tile !== b.route[step]) {
        wrong.push({ trail, step, tile });
        break;
      }
    }
  }
  return wrong;
}

// Use the existing unique daily score to deduplicate votes, even on simultaneous submissions.
// If it already exists, let the normal best-score update handle the round.
async function firstScore(q, day, key, me, score, submission) {
  if (submission.round) return false;
  const wrong = turns(day, submission.trails);
  if (!wrong.length) return false;
  const rows = await q(`with first_score as (
    insert into $S.scores (day, level, visitor, score) values ($1, $2, $3, $4) on conflict do nothing returning day
  ) insert into $S.snake_traps as t (day, trail, step, tile)
    select day, trail, step, tile from first_score cross join jsonb_to_recordset($5::jsonb) as turns(trail int, step int, tile int)
    on conflict (day, trail, step, tile) do update set hits = t.hits + 1 returning day`,
    [day, key, me, score, JSON.stringify(wrong)]);
  return rows.length > 0;
}

async function yesterday(q, day) {
  const [trap] = await q(`select day, trail, step, tile, hits from $S.snake_traps
    where day = $1 and hits >= 2 order by hits desc, trail, step, tile limit 1`, [shift(day, -1)]);
  return trap;
}

module.exports = {
  firstScore, yesterday, turns,
  incomplete: 'Finish all three trails to get on the board.',
  score(day, level, { round, trails, times }) {
    const key = Rounds.key(day, round);
    if (!key || !Array.isArray(trails) || trails.length !== SumSnake.LEVELS.length) return null;
    if (!Array.isArray(times) || times.length !== trails.length) return null;
    let elapsed = 0;
    for (const [n, moves] of trails.entries()) {
      const board = SumSnake.puzzle(key, n);
      const state = SumSnake.replay(board, moves);
      if (!state || !SumSnake.done(board, state)) return null;
      if (!Number.isSafeInteger(times[n]) || times[n] < 1) return null;
      elapsed += times[n];
    }
    return SumSnake.points(elapsed);
  }
};
