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

function set(day, category, audience = '', practice = 0) {
  const people = bank[category];
  const cycle = Math.floor((Date.parse(day) - epoch) / duration);
  const regional = audience ? people.filter(person => person.markets.includes(audience)) : [];
  const worldwide = people.filter(person => person.crossover && !person.markets.includes(audience));
  const favored = rotate(regional, cycle * 11).slice(0, 11);
  const outsideCount = 15 - favored.length;
  const globalPicks = rotate(worldwide, cycle * outsideCount).slice(0, outsideCount);
  const ranked = [];
  // Open each round with a familiar crossover, then lean into regional picks.
  for (let i = 0; i < 15; i++) {
    const globalSlot = i % 5 === 0 || i === 7;
    ranked.push(globalSlot ? globalPicks.shift() || favored.shift() : favored.shift() || globalPicks.shift());
  }
  const chosen = new Set(ranked);
  const practicePool = [...regional, ...worldwide].filter(person => !chosen.has(person));
  const lineup = practice ? rotate(practicePool, cycle * 15 + practice).slice(0, 15) : ranked;
  return lineup.map(({ markets, crossover, ...person }) => {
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
