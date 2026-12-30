const { game, handler } = require('./_play');
const { daily, advance, view, score } = require('./_games/recall');

const play = game({
  name: 'recall', table: 'recall_runs', actions: ['hint', 'lock'], score, view,
  empty: () => ({ rounds: [], hints: 0, hint: false }),
  step: (content, state, b) => advance(daily(content), state, b)
});

// Local development and database-free previews can play for the life of the process.
module.exports = !process.env.DATABASE_URL && process.env.VERCEL_ENV !== 'production'
  ? (req, res) => play(req, res, null)
  : handler(play);
