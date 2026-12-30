const bank = require('./celebrity-portraits.json');
const rules = require('../../public/celebrity/rules');
const { createHash } = require('node:crypto');
const duration = 3 * 86400000;
const epoch = Date.UTC(2026, 11, 30);

function period(now = Date.now()) {
  const start = epoch + Math.floor((now - epoch) / duration) * duration;
  return new Date(start).toISOString().slice(0, 10);
}

function set(day, region, practice = 0) {
  const people = bank[region];
  const cycle = Math.floor((Date.parse(day) - epoch) / duration);
  const offset = ((cycle * 15 % people.length) + people.length) % people.length;
  const ordered = people.slice(offset).concat(people.slice(0, offset));
  const pool = practice ? ordered.slice(15) : ordered;
  return Array.from({ length: 15 }, (_, i) => {
    const person = pool[(practice + i) % pool.length];
    const pattern = createHash('sha256').update(person.portrait).digest()[0] % 6;
    return { ...person, pattern };
  });
}

function score(day, region, state) {
  const faces = state?.faces;
  if (!Object.hasOwn(bank, region) || !Array.isArray(faces) || faces.length > 15) return null;
  for (const [index, face] of faces.entries()) {
    if (typeof face?.correct !== 'boolean' || ![0, 1, 2].includes(face.hints) ||
        ![0, 1, 2].includes(face.misses) || (face.correct && face.misses === 2) ||
        (index < faces.length - 1 && !rules.done(face))) return null;
  }
  const count = Math.floor(faces.filter(rules.done).length / 5) * 5;
  if (!count) return null;
  return faces.slice(0, count).reduce((total, face) => total + rules.points(face), 0);
}

module.exports = { period, set, score, ...rules, incomplete: 'Finish five faces to join the board.' };
