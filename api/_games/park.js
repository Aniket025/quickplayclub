require('../../public/games.js');
require('../../public/rounds.js');
require('../../public/park/rules.js');
const { GAMES, Rounds, Park } = globalThis;

module.exports = {
  incomplete: 'Stop inside the parking bay before time runs out.',
  score(day, level, { round, inputs }) {
    const difficulty = Object.keys(GAMES.park.levels).indexOf(level);
    const key = Rounds.key(day, round);
    if (difficulty < 0 || !key || !Array.isArray(inputs) || inputs.length > 3600) return null;
    const state = Park.start(difficulty, key);
    // One five-bit control mask per simulation tick. Never trust a supplied position or score.
    for (const input of inputs) {
      if (state.done || !Number.isInteger(input) || input < 0 || input > 31) return null;
      Park.step(state, input);
    }
    return state.score ?? null;
  }
};
