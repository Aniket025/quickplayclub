// The server rebuilds each puzzle and replays the moves. The time is the browser's own.
require('../../public/juice.js');
require('../../public/number/rules.js');
require('../../public/rounds.js');
const { Numbers, Rounds } = globalThis;

module.exports = {
  incomplete: 'Finish all three targets to get on the board.',
  score(day, level, { puzzles, round }) {
    const key = Rounds.key(day, round);
    if (!key || !Array.isArray(puzzles) || puzzles.length !== Numbers.LEVELS.length) return null;
    let total = 0;
    for (const [n, p] of puzzles.entries()) {
      if (!p || !Array.isArray(p.moves) || p.moves.length > 5 || !p.moves.every(m => Array.isArray(m) && m.length === 3 && Number.isInteger(m[0]) && Number.isInteger(m[2])) || !Number.isFinite(p.ms) || p.ms < 1000) return null;
      const { numbers, target } = Numbers.puzzle(key, n), list = Numbers.replay(numbers, p.moves);
      if (!list) return null;
      total += Numbers.points(n, target, list, p.ms);
    }
    return total;
  }
};
