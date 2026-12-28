require('../public/photocopier/score.js'); require('../public/photocopier/game.js');
const assert = require('assert');
for (const level of ['easy', 'medium', 'hard']) {
  const d = Game.decode(Game.encode('2026-12-28', level, 91.4));
  assert.deepStrictEqual([d.day, d.level, d.score], ['2026-12-28', level, 91.4]);
  assert.deepStrictEqual(Game.daily('2026-12-29', level), Game.daily('2026-12-29', level));
  const t = Game.daily('2026-12-29', level);
  assert(Game.looksLike(t, t), 'the shape itself must count');
}
assert.strictEqual(Game.decode('nonsense'), null);
console.log('ok');
