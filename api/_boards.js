const { text, hash } = require('./_db');
require('../public/games.js');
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
async function top(q, game, day, level, me) {
  const rows = await q(`select s.visitor = $3 as me, p.nick, p.continent, s.score from $S.scores s join $S.players p on p.id = s.visitor
    where s.day = $1 and s.level = $2 and not p.hidden order by s.score desc, s.at limit 200`, [day, boardKey(game, level), me]);
  const at = rows.findIndex(r => r.me);
  const regions = Object.fromEntries(Object.keys(CONTINENTS).map(c => [c, rows.filter(r => r.continent === c).slice(0, 20)]));
  return { top: rows.slice(0, 20), regions, rank: at < 0 ? 0 : at + 1, of: rows.length };
}


module.exports = { area, boardKey, randomName, player, top, nickname };
