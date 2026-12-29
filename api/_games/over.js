// The server replays the over ball by ball, so a typed-in score is never trusted.
require('../../public/over/rules.js');
const { play, valid, BALLS } = globalThis.Over;

module.exports = {
  incomplete: 'Finish the over to get on the board.',
  score(day, level, { shots }) {
    if (!Array.isArray(shots) || !shots.length || shots.length > BALLS || !shots.every(valid)) return null;
    const out = play(day, shots);
    return out?.over ? out.points : null;
  }
};
