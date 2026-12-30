const { text, hash } = require('./_db');
require('../public/games.js');
const { week, setsFrom } = require('./_week');
const { CONTINENTS } = globalThis;
const area = v => Object.hasOwn(CONTINENTS, String(v)) ? String(v) : '';
// Human Photocopier scores are stored under the level alone; other games add their own name, so they never clash.
const boardKey = (game, level) => game === 'photocopier' ? level : `${game}:${level}`;
const nickname = v => text(v, 40).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
// Everyone starts with a random name; it can be changed.
const randomName = me => 'Player ' + hash(me).slice(0, 4).toUpperCase();
async function player(q, me, nick, continent) {
  const [row] = await q(`insert into $S.players as p (id, nick, continent) values ($1, $2, $3) on conflict (id) do update set updated = now(), continent = coalesce(nullif(excluded.continent, ''), p.continent) returning nick`, [me, nickname(nick) || randomName(me), area(continent)]);
  return row.nick;
}
// The best round of the day is the one that counts, so playing again can only help.
async function saveScore(q, day, key, me, score) {
  await q(`insert into $S.scores as board (day, level, visitor, score) values ($1, $2, $3, $4)
    on conflict (day, level, visitor) do update set score = excluded.score, at = now() where excluded.score > board.score`, [day, key, me, score]);
}
// The week that `day` is in: each player's best scores added up, so every day played counts.
async function top(q, game, day, level, me) {
  const [monday, sunday] = week(day);
  const rows = await q(`select p.id = $4 as me, p.nick, p.continent, sum(s.score)::real as score, count(*)::int as days from $S.scores s join $S.players p on p.id = s.visitor
    where s.day between $1 and $2 and s.level = $3 and not p.hidden group by p.id order by sum(s.score) desc, max(s.at) limit 200`, [game === 'celebrity' ? setsFrom(monday) : monday, sunday, boardKey(game, level), me]);
  const at = rows.findIndex(r => r.me);
  const regions = Object.fromEntries(Object.keys(CONTINENTS).map(c => [c, rows.filter(r => r.continent === c).slice(0, 20)]));
  return { top: rows.slice(0, 20), regions, rank: at < 0 ? 0 : at + 1, of: rows.length };
}

module.exports = { area, boardKey, randomName, player, saveScore, top, nickname };
