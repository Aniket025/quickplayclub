// One Liar: the thief and the clock stay on the server until a case is over.
const crypto = require('crypto'), clock = require('./_clock');
require('../../public/liar/cases.js');
const { make } = globalThis.Cases;
const WORTH = [100, 200, 300], FADE = 120000; // the speed bonus, up to half again, is gone after two minutes

// The code is public, so the day alone must not give the cases away. The database address is never sent anywhere.
const secret = day => crypto.createHash('sha256').update(`liar:${day}:${process.env.DATABASE_URL || ''}`).digest('hex');
const daily = day => WORTH.map((_, level) => make(secret(day), level));

// state.cases: { at: when it was opened, picks: accused so far, points: once it is over }
const over = c => c?.points !== undefined;
// One step at a time, in order. A repeated request changes nothing.
function advance(cases, state, { action, index, pick }, now) {
  if (!Number.isInteger(index) || index < 0 || index >= cases.length || index > state.cases.length) return null;
  const c = state.cases[index], put = next => ({ cases: [...state.cases.slice(0, index), next] });
  if (action === 'open') return c ? state : index && !over(state.cases[index - 1]) ? null : put({ at: now, picks: [] });
  if (action === 'pause' || action === 'resume') {
    if (!c) return null;
    const next = over(c) ? c : clock[action](c, now);
    return next === c ? state : put(next);
  }
  if (!c || !Number.isInteger(pick) || pick < 0 || pick >= cases[index].people.length) return null;
  if (over(c) || c.picks.includes(pick)) return state;
  const picks = [...c.picks, pick], right = pick === cases[index].thief;
  if (!right && picks.length < 2) return put({ ...clock.resume(c, now), picks });
  const speed = Math.min(1, Math.max(0, 1 - clock.spent(c, now) / FADE));
  return put({ ...c, picks, points: !right ? 0 : picks.length === 2 ? WORTH[index] / 2 : Math.round(WORTH[index] * (1 + speed / 2)) });
}
// What the browser may see: only opened cases, and the thief only once a case is over.
function view(cases, state, now) {
  return { cases: cases.map(({ people, says, thief, liar }, i) => {
    const c = state.cases[i];
    if (!c) return null;
    return { people, says, picks: c.picks, ...over(c) ? { thief, liar, points: c.points } : { spent: clock.spent(c, now) } };
  }) };
}
function score(day, level, { cases }) {
  if (!Array.isArray(cases) || cases.length !== WORTH.length || !cases.every(over)) return null;
  return cases.reduce((sum, c) => sum + c.points, 0);
}
module.exports = { incomplete: 'Close all three cases to get on the board.', daily, advance, view, score };
