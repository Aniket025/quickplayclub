// The server replays the five kicks, so a typed-in score is never trusted.
require('../../public/shootout/rules.js');
const { kick, KICKS } = globalThis.Shootout;
const unit = v => typeof v === 'number' && v >= 0 && v <= 1;

module.exports = {
  incomplete: 'Take all five penalties to get on the board.',
  score(day, level, { kicks }) {
    if (!Array.isArray(kicks) || kicks.length !== KICKS || !kicks.every(k => k && unit(k.x) && unit(k.y) && unit(k.power))) return null;
    return kicks.reduce((sum, k, i) => sum + kick(day, i, k).points, 0);
  }
};
