// The server rebuilds each street and replays the taps. The time is the browser's own.
require('../../public/juice.js');
require('../../public/jam/rules.js');
require('../../public/rounds.js');
const { Jam, Rounds } = globalThis;

module.exports = {
  incomplete: 'Finish all three streets to get on the board.',
  score(day, level, { boards, round }) {
    const key = Rounds.key(day, round);
    if (!key || !Array.isArray(boards) || boards.length !== Jam.BOARDS.length) return null;
    let total = 0;
    for (const [n, b] of boards.entries()) {
      if (!b || !Array.isArray(b.taps) || b.taps.length > 40 || !Number.isFinite(b.ms) || b.ms < 1000) return null;
      const state = Jam.replay(key, n, b.taps);
      if (!state?.over) return null;
      total += Jam.points(n, state, b.ms);
    }
    return total;
  }
};
