// The server replays the over ball by ball, so a typed-in score is never trusted.
require('../../public/over/rules.js');
const { play, valid, BALLS } = globalThis.Over;

require('../../public/rounds.js');
const { key } = globalThis.Rounds;

module.exports = {
  incomplete: 'Finish the over to get on the board.',
  score(day, level, { shots, round }) {
    const content = key(day, round);
    if (!content || !Array.isArray(shots) || !shots.length || shots.length > BALLS || !shots.every(valid)) return null;
    const out = play(content, shots);
    return out?.over ? out.points : null;
  }
};
