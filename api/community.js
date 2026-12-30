const { handler, allow, body, text, hash } = require('./_db');
require('../public/games.js');
const SCORERS = require('./_games');
const { GAMES, IDEAS, CONTINENTS } = globalThis;
const area = v => Object.hasOwn(CONTINENTS, String(v)) ? String(v) : '';
// Games whose answers stay on the server: the score comes from the saved round.
const RUNS = { recall: 'recall_runs', trivia: 'trivia_runs', cup: 'cup_runs', liar: 'liar_runs', safe: 'safe_runs', celebrity: 'celebrity_runs' };
const known = game => Object.hasOwn(GAMES, game);
// A game's play count starts at its `plays` number; every game played is added on top.
const plays = async (q, game) => GAMES[game].plays + (await q(`select count(*)::int as n from $S.plays where game = $1`, [game]))[0].n;
// Human Photocopier scores are stored under the level alone; other games add their own name, so they never clash.
const boardKey = (game, level) => game === 'photocopier' ? level : `${game}:${level}`;
const id = v => /^[a-z0-9-]{16,40}$/.test(v) ? v : '';
const nickname = v => text(v, 40).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
const contactOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^\+?[\d\s()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, '')));

// Everyone starts with a random name; it can be changed.
const randomName = me => 'Player ' + hash(me).slice(0, 4).toUpperCase();
async function player(q, me, nick, continent) {
  const [row] = await q(`insert into $S.players as p (id, nick, continent) values ($1, $2, $3) on conflict (id) do update set updated = now(), continent = coalesce(nullif(excluded.continent, ''), p.continent) returning nick`, [me, nickname(nick) || randomName(me), area(continent)]);
  return row.nick;
}
// Today, allowing for the player's time zone.
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && Math.abs(Date.parse(v) - Date.parse(new Date().toISOString().slice(0, 10))) <= 86400000;
async function top(q, game, day, level, me) {
  const rows = await q(`select s.visitor = $3 as me, p.nick, p.continent, s.score from $S.scores s join $S.players p on p.id = s.visitor
    where s.day = $1 and s.level = $2 and not p.hidden order by s.score desc, s.at limit 200`, [day, boardKey(game, level), me]);
  const at = rows.findIndex(r => r.me);
  const regions = Object.fromEntries(Object.keys(CONTINENTS).map(c => [c, rows.filter(r => r.continent === c).slice(0, 20)]));
  return { top: rows.slice(0, 20), regions, rank: at < 0 ? 0 : at + 1, of: rows.length };
}

// Who is first in every game today, on the level each board opens with.
async function leaders(q, day, me) {
  const rows = await q(`select distinct on (s.level) s.level, s.visitor = $2 as me, p.nick, s.score from $S.scores s join $S.players p on p.id = s.visitor
    where s.day = $1 and not p.hidden order by s.level, s.score desc, s.at`, [day, me]);
  const first = Object.fromEntries(rows.map(({ level, ...r }) => [level, r]));
  return Object.fromEntries(Object.keys(GAMES).map(g => {
    const levels = Object.keys(GAMES[g].levels);
    return [g, first[boardKey(g, levels[Math.floor(levels.length / 2)])]];
  }).filter(([, r]) => r));
}

module.exports = handler(async (req, res, q) => {
  if (req.method === 'GET') {
    const params = new URL(req.url, 'http://x').searchParams;
    const me = id(params.get('me') || ''), day = params.get('day') || '';
    const asked = params.get('game'), game = known(asked) ? asked : 'photocopier';
    const [players, builders, votes, requests, counts, race] = await Promise.all([
      q(`select p.id = $1 as me, p.nick, count(*)::int as played from $S.players p join $S.plays x on x.visitor = p.id where not p.hidden group by p.id order by played desc, p.updated limit 50`, [me]),
      // Contact details and IDs stay private; only the credited name and work are public.
      q(`select name, credit from $S.builders where status = 'approved' order by created limit 100`),
      q(`select idea, count(*)::int as n, bool_or(voter = $1) as mine from $S.votes group by idea`, [me]),
      q(`select id, title, how from $S.requests where status = 'approved' order by created limit 30`),
      Promise.all(Object.keys(GAMES).map(async g => [g, await plays(q, g)])),
      q(`select p.continent, count(*)::int as n from $S.plays x join $S.players p on p.id = x.visitor where p.continent <> '' and not p.hidden and x.at > now() - interval '7 days' group by p.continent order by n desc`),
    ]);
    const scores = {};
    if (isDay(day)) for (const level of Object.keys(GAMES[game].levels)) scores[level] = await top(q, game, day, level, me);
    const firsts = params.get('leaders') && isDay(day) ? await leaders(q, day, me) : undefined;
    const [own] = me ? await q(`select nick from $S.players where id = $1`, [me]) : [];
    const you = me ? own?.nick || randomName(me) : '';
    return res.status(200).json({ players, builders, votes, requests, scores, leaders: firsts, you, race, plays: Object.fromEntries(counts) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Not allowed.' });
  const b = body(req, 60000);
  if (!b) return res.status(400).json({ error: 'That request could not be read.' });
  const bad = error => res.status(400).json({ error });
  const busy = () => res.status(429).json({ error: 'Too many tries. Please come back later.' });
  const done = () => res.status(200).json({ ok: true });

  if (b.action === 'visit' || b.action === 'play') {
    const me = id(b.me), game = String(b.game), play = String(b.play ?? '');
    if (!me || !known(game)) return bad('Unknown visit.');
    if (b.action === 'play' && !/^[a-z0-9:-]{5,40}$/.test(play)) return bad('Unknown game.');
    // A flood from one address stops adding but still gets the number.
    if (await allow(q, req, b.action, 60)) {
      // Visits are only for the owner's review; the public number is games played.
      if (b.action === 'visit') await q(`insert into $S.visits (game, visitor) values ($1, $2) on conflict (game, visitor) do update set opens = $S.visits.opens + 1`, [game, me]);
      else {
        await player(q, me, b.nick, b.continent);
        await q(`insert into $S.plays (game, visitor, play) values ($1, $2, $3) on conflict do nothing`, [game, me, play]);
      }
    }
    return res.status(200).json({ plays: await plays(q, game), you: randomName(me) });
  }
  if (b.action === 'vote') {
    const me = id(b.me), idea = String(b.idea);
    const known = IDEAS.includes(idea) || (/^r\d{1,9}$/.test(idea) && (await q(`select 1 from $S.requests where id = $1 and status = 'approved'`, [idea.slice(1)])).length);
    if (!me || !known) return bad('That vote could not be counted.');
    if (!await allow(q, req, 'vote', 60)) return busy();
    if (b.on) await q(`insert into $S.votes (idea, voter) values ($1, $2) on conflict do nothing`, [idea, me]);
    else await q(`delete from $S.votes where idea = $1 and voter = $2`, [idea, me]);
    return done();
  }
  if (b.action === 'player') {
    const me = id(b.me);
    if (!me) return bad('Unknown player.');
    if (!await allow(q, req, 'player', 60)) return busy();
    const nick = nickname(b.nick) || randomName(me);
    await q(`insert into $S.players as p (id, nick, continent) values ($1, $2, $3) on conflict (id) do update set nick = $2, updated = now(), continent = coalesce(nullif(excluded.continent, ''), p.continent)`, [me, nick, area(b.continent)]);
    return res.status(200).json({ ok: true, nick });
  }
  if (b.action === 'score') {
    const me = id(b.me), day = String(b.day), level = String(b.level);
    const game = String(b.game || 'photocopier'); // pages opened before games had names send none
    if (!me || !known(game) || !Object.hasOwn(SCORERS, game) || !Object.hasOwn(GAMES[game].levels, level) || !isDay(day)) return bad('That score could not be read.');
    if (!await allow(q, req, 'score', 30)) return busy();
    let submission = b;
    if (RUNS[game]) {
      const [run] = await q(`select state from $S.${RUNS[game]} where day = $1 and visitor = $2`, [day, me]);
      if (!run || 'score' in b || 'rounds' in b || 'hints' in b || 'picks' in b) return bad(SCORERS[game].incomplete);
      submission = run.state;
    }
    const result = SCORERS[game].score(day, level, submission);
    if (result === null) return bad(SCORERS[game].incomplete);
    await player(q, me, b.nick, b.continent);
    await q(`insert into $S.scores (day, level, visitor, score) values ($1, $2, $3, $4) on conflict do nothing`, [day, boardKey(game, level), me, result]);
    const { rank, of } = await top(q, game, day, level, me);
    return res.status(200).json({ ok: true, rank, of });
  }
  if (b.action === 'request') {
    const title = text(b.title, 40), how = text(b.how, 300), who = text(b.who, 30), contact = text(b.contact, 80);
    if (!title || !how) return bad('Tell us the name and how it would work.');
    if (!contactOk(contact)) return bad('Enter a phone number or an email address.');
    if (!await allow(q, req, 'form', 5)) return busy();
    const [{ n }] = await q(`select count(*)::int as n from $S.requests where status = 'new'`);
    if (n >= 500) return busy();
    await q(`insert into $S.requests (title, how, who, contact) values ($1, $2, $3, $4)`, [title, how, who, contact]);
    return done();
  }
  if (b.action === 'join') {
    const name = text(b.name, 30), handle = text(b.handle, 40), kind = text(b.kind, 30), about = text(b.about, 600), link = text(b.link, 200);
    if (!name || !handle || !about || b.agree !== true) return bad('Fill in your name, ID and what you want to do.');
    if (link && !/^https?:\/\//i.test(link)) return bad('The link must start with http.');
    if (!await allow(q, req, 'form', 5)) return busy();
    const [{ n }] = await q(`select count(*)::int as n from $S.builders where status = 'new'`);
    if (n >= 500) return busy();
    await q(`insert into $S.builders (name, handle, kind, about, link) values ($1, $2, $3, $4, $5)`, [name, handle, kind, about, link]);
    return done();
  }
  return bad('Unknown action.');
});
