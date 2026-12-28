require('../../public/umpire/rules.js');
const Umpire = globalThis.Umpire;
const call = c => c === null || (Array.isArray(c) && c.length === 2 && [0, 1, 2].includes(c[0]) && Number.isInteger(c[1]) && c[1] >= 0 && c[1] <= Umpire.LIMIT);

module.exports = {
  incomplete: 'Finish all ten balls to get on the board.',
  // Rebuilds the day's balls and scores the calls, so the board never takes a score from a browser.
  score(day, level, { calls }) {
    if (!Array.isArray(calls) || calls.length !== Umpire.BALLS || !calls.every(call)) return null;
    return Umpire.result(Umpire.set(day), calls).score;
  }
};
