require('../../public/photocopier/score.js');
require('../../public/photocopier/game.js');
const Game = globalThis.Game;
const stroke = s => Array.isArray(s) && s.length >= 8 && s.length <= 220 && s.every(p => Number.isFinite(p?.x) && Number.isFinite(p?.y) && Math.abs(p.x) < 5000 && Math.abs(p.y) < 5000);

require('../../public/rounds.js');
const { key } = globalThis.Rounds;

module.exports = {
  incomplete: 'Draw all five shapes to get on the board.',
  // Scores a whole set from the drawings. Returns null unless all five shapes are there.
  score(day, level, { rounds, round }) {
    const content = key(day, round);
    if (!content || !Array.isArray(rounds) || rounds.length !== Game.SET) return null;
    if (!rounds.every(r => Array.isArray(r) && r.length >= 1 && r.length <= 2 && r.every(stroke))) return null;
    const shapes = Game.set(content, level);
    return Math.round(rounds.reduce((sum, r, i) => sum + Game.review(r, shapes[i]).score, 0) / Game.SET * 10) / 10;
  }
};
