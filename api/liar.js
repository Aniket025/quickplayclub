const { game, handler } = require('./_play');
const { daily, advance, view, score } = require('./_games/liar');

module.exports = handler(game({
  name: 'liar', table: 'liar_runs', actions: ['open', 'pause', 'resume', 'accuse'], score,
  empty: () => ({ cases: [] }),
  step: (content, state, b, now) => advance(daily(content), state, b, now),
  view: (day, state) => view(daily(Rounds.key(day, state.round)), state, Date.now())
}));
