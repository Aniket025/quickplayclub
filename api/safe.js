const { game, handler } = require('./_play');
const { daily, advance, view, score } = require('./_games/safe');

module.exports = handler(game({
  name: 'safe', table: 'safe_runs', actions: ['open', 'pause', 'resume', 'try'], score,
  empty: () => ({ safes: [] }),
  step: (content, state, b, now) => advance(daily(content), state, b, now),
  view: (day, state) => view(daily(Rounds.key(day, state.round)), state, Date.now())
}));
