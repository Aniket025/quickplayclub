require('../../public/recall/game.js');

module.exports = {
  incomplete: 'Color all three logos to get on the board.',
  score(day, level, { rounds, hints }) {
    return Recall.score(day, rounds, hints);
  }
};
