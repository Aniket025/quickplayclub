const { game, handler } = require('./_play');
const { daily, advance, view, score } = require('./_games/trivia');

module.exports = handler(game({
  name: 'trivia', table: 'trivia_runs', actions: ['answer'], score, view,
  empty: () => ({ picks: [] }),
  step: (content, state, b) => advance(daily(content), state, b)
}));
