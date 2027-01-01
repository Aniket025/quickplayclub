require('../../public/rounds.js');
require('../../public/beenhere/places.js');
require('../../public/beenhere/rules.js');
const { Rounds, BeenHere } = globalThis;

module.exports = {
  incomplete: 'Finish all five Bengaluru spots to get on the board.',
  score(day, level, { round, spots }) {
    const key = Rounds.key(day, round);
    if (!key || level !== 'daily' || !Array.isArray(spots) || spots.length !== BeenHere.size) return null;
    let total = 0;
    for (const [i, place] of BeenHere.itinerary(day, round).entries()) {
      const points = BeenHere.score(place, spots[i]);
      if (points === null) return null;
      total += points;
    }
    return total;
  }
};
