// The server replays the over ball by ball, so a typed-in score is never trusted.
require('../../public/over/rules.js');
const { play, BALLS } = globalThis.Over;
const shot = s => s === null || (s && [0, 1, 2].includes(s.side) && Number.isInteger(s.t) && Math.abs(s.t) <= 1000);

module.exports = {
  incomplete: 'Finish the over to get on the board.',
  score(day, level, { shots }) {
    if (!Array.isArray(shots) || !shots.length || shots.length > BALLS || !shots.every(shot)) return null;
    const out = play(day, shots);
    return out?.over ? out.points : null;
  }
};
