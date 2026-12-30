const bank = require('./celebrity-portraits.json');
const rules = require('../../public/celebrity/rules');
const { createHash } = require('node:crypto');
const duration = 3 * 86400000;
const epoch = Date.UTC(2026, 11, 30);

function period(now = Date.now()) {
  const start = epoch + Math.floor((now - epoch) / duration) * duration;
  return new Date(start).toISOString().slice(0, 10);
}

function rotate(people, offset) {
  if (!people.length) return [];
  const start = (offset % people.length + people.length) % people.length;
  return people.slice(start).concat(people.slice(0, start));
}

// Places for regional faces, spread across the three rounds. Places 0, 5, 7 and 10 stay with well-known world faces.
const REGIONAL = [1, 6, 11, 3, 8, 13, 2, 9, 12, 4, 14];

// Playing again uses the faces of later sets: the one after next, then the next, so one more go never gives away
// the next set and three rounds in a row share nobody.
const ahead = n => 3 * Math.floor(n / 3) + [0, 2, 1][n % 3];

function set(day, category, audience = '', round = 0) {
  const people = bank[category];
  const cycle = Math.floor((Date.parse(day) - epoch) / duration) + ahead(round);
  // The set that began on 30 December was already being played when this changed, so it keeps its faces and order.
  const opening = cycle < 1;
  const regional = audience ? people.filter(person => person.markets.includes(audience)) : [];
  const first = Math.min(11, regional.length);
  // A quarter of the regional faces at most, so nobody comes back for at least four sets.
  const share = opening ? first : Math.min(11, Math.floor(regional.length / 4));
  const worldwide = people.filter(person => person.crossover && !person.markets.includes(audience));
  // Later sets carry on from where the opening one stopped.
  const from = (start, step) => opening ? 0 : start + (cycle - 1) * step;
  const favored = rotate(regional, from(first, share)).slice(0, share);
  const outside = 15 - share;
  const globalPicks = rotate(worldwide, from(15 - first, outside)).slice(0, outside);
  const places = new Set((opening ? [...REGIONAL].sort((a, b) => a - b) : REGIONAL).slice(0, share));
  const ranked = Array.from({ length: 15 }, (_, i) => places.has(i) ? favored.shift() : globalPicks.shift());
  return ranked.map(({ markets, crossover, ...person }) => {
    const pattern = createHash('sha256').update(person.portrait).digest()[0] % 6;
    return { ...person, pattern };
  });
}

// Keep scores comparable by putting players with the same lineup on the same board.
function level(category, audience) {
  return category + ':v3:' + (audience || 'global');
}

function score(day, category, state) {
  const faces = state?.faces;
  if (!Object.hasOwn(bank, category) || !Array.isArray(faces) || faces.length > 15) return null;
  for (const [index, face] of faces.entries()) {
    if (typeof face?.correct !== 'boolean' || ![0, 1, 2].includes(face.hints) ||
        ![0, 1, 2].includes(face.misses) || (face.correct && face.misses === 2) ||
        (index < faces.length - 1 && !rules.done(face))) return null;
  }
  const count = Math.floor(faces.filter(rules.done).length / 5) * 5;
  if (!count) return null;
  return faces.slice(0, count).reduce((total, face) => total + rules.points(face), 0);
}

module.exports = { period, set, score, level, ...rules, incomplete: 'Finish five faces to join the board.' };
