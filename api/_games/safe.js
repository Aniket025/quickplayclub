// Crack the Safe: the code and the clock stay on the server until a safe is open or lost.
const crypto = require('crypto'), clock = require('./_clock');
require('../../public/safe/codes.js');
const { make } = globalThis.Codes;
const WORTH = [100, 200, 300], FADE = 180000; // the speed bonus, up to half again, is gone after three minutes

// As in One Liar: the code is public, so the day alone must not give the safes away.
const secret = day => crypto.createHash('sha256').update(`safe:${day}:${process.env.DATABASE_URL || ''}`).digest('hex');
const kept = new Map(); // making safes is slow, and people can be on different rounds
function daily(day) {
  if (!kept.has(day)) {
    if (kept.size >= 100) kept.delete(kept.keys().next().value);
    kept.set(day, WORTH.map((_, level) => make(secret(day), level)));
  }
  return kept.get(day);
}

// state.safes: { at: when it was opened, tries: codes tried so far, points: once it is over }
const over = s => s?.points !== undefined;
const same = (a, b) => a.join() === b.join();
// One step at a time, in order. A repeated request changes nothing.
function advance(safes, state, { action, index, pick }, now) {
  if (!Number.isInteger(index) || index < 0 || index >= safes.length || index > state.safes.length) return null;
  const s = state.safes[index], put = next => ({ safes: [...state.safes.slice(0, index), next] });
  if (action === 'open') return s ? state : index && !over(state.safes[index - 1]) ? null : put({ at: now, tries: [] });
  if (action === 'pause' || action === 'resume') {
    if (!s) return null;
    const next = over(s) ? s : clock[action](s, now);
    return next === s ? state : put(next);
  }
  const { size, code } = safes[index];
  if (!s || !Array.isArray(pick) || pick.length !== size || new Set(pick).size !== size || !pick.every(d => Number.isInteger(d) && d >= 0 && d <= 9)) return null;
  if (over(s) || s.tries.some(t => same(t, pick))) return state;
  const tries = [...s.tries, pick], right = same(pick, code);
  if (!right && tries.length < 2) return put({ ...clock.resume(s, now), tries });
  const speed = Math.min(1, Math.max(0, 1 - clock.spent(s, now) / FADE));
  return put({ ...s, tries, points: !right ? 0 : tries.length === 2 ? WORTH[index] / 2 : Math.round(WORTH[index] * (1 + speed / 2)) });
}
// What the browser may see: only opened safes, and the code only once a safe is over.
function view(safes, state, now) {
  return { safes: safes.map(({ size, clues, code }, i) => {
    const s = state.safes[i];
    if (!s) return null;
    return { size, clues, tries: s.tries, ...over(s) ? { code, points: s.points } : { spent: clock.spent(s, now) } };
  }) };
}
function score(day, level, { safes }) {
  if (!Array.isArray(safes) || safes.length !== WORTH.length || !safes.every(over)) return null;
  return safes.reduce((sum, s) => sum + s.points, 0);
}
module.exports = { incomplete: 'Finish all three safes to get on the board.', daily, advance, view, score };
