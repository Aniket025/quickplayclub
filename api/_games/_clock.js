// Reading the rules stops a puzzle's clock, for 30 seconds a puzzle at most, so it cannot be used to think for free.
// On the puzzle: `at` when it was opened, `held` when the rules were opened, `rest` the time already given back.
const MOST = 30000;
const given = (c, now) => Math.min(MOST, (c.rest || 0) + (c.held === undefined ? 0 : Math.max(0, now - c.held)));
const pause = (c, now) => c.held === undefined ? { ...c, held: now } : c;
function resume(c, now) {
  if (c.held === undefined) return c;
  const { held, ...rest } = c;
  return { ...rest, rest: given(c, now) };
}
const spent = (c, now) => Math.max(0, now - c.at - given(c, now));
module.exports = { MOST, pause, resume, spent };
