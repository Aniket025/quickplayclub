// Every game can be played as often as you like. Round 0 is the day's own puzzle; each later round borrows the puzzle
// of a day far ahead, so it is new to the player and the same for everyone who gets that far.
(function (root) {
  const MOST = 2000, APART = 101; // a prime, so short lists of questions do not come round again quickly
  function key(day, n = 0) {
    if (!Number.isInteger(n) || n < 0 || n > MOST) return null;
    return n ? new Date(Date.parse(day) + n * APART * 86400000).toISOString().slice(0, 10) : day;
  }
  root.Rounds = { key, MOST };
})(globalThis);
