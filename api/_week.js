// Boards run Monday to Sunday, by the player's own date. Scores stay in the database after that.
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
// First and last day of the week that `day` is in.
function week(day) {
  const monday = shift(day, -((new Date(day).getUTCDay() + 6) % 7));
  return [monday, shift(monday, 6)];
}
// Celebrity sets are stored under their first day and run for three, so one that began just before Monday still counts.
const setsFrom = monday => shift(monday, -2);
module.exports = { shift, week, setsFrom };
