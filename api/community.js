const { handler, allow, body, text, hash } = require('./_db');
// The game's own scoring code, so the board never trusts a number sent by a browser.
require('../public/photocopier/score.js');
require('../public/photocopier/game.js');
const Game = globalThis.Game;
const LEVELS = ['easy', 'medium', 'hard'];

const IDEAS = ['pakka', 'ten', 'blink'];
// Each game's play count starts here (owner's choice); every game played is added on top.
const START = { photocopier: 25 };
const plays = async (q, game) => START[game] + (await q(`select count(*)::int as n from $S.plays where game = $1`, [game]))[0].n;
const id = v => /^[a-z0-9-]{16,40}$/.test(v) ? v : '';
const nickname = v => text(v, 40).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
const contactOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^\+?[\d\s()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, '')));

// Everyone starts with a random name; it can be changed.
const randomName = me => 'Player ' + hash(me).slice(0, 4).toUpperCase();
async function player(q, me, nick) {
  const [row] = await q(`insert into $S.players (id, nick) values ($1, $2) on conflict (id) do update set updated = now() returning nick`, [me, nickname(nick) || randomName(me)]);
  return row.nick;
}
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && Math.abs(Game.dayNumber(v) - Game.dayNumber(new Date().toISOString().slice(0, 10))) <= 1;
const stroke = s => Array.isArray(s) && s.length >= 8 && s.length <= 220 && s.every(p => Number.isFinite(p?.x) && Number.isFinite(p?.y) && Math.abs(p.x) < 5000 && Math.abs(p.y) < 5000);
// Scores a whole set from the drawings. Returns null unless all five shapes are there.
function score(day, level, rounds) {
  if (!Array.isArray(rounds) || rounds.length !== Game.SET) return null;
  if (!rounds.every(r => Array.isArray(r) && r.length >= 1 && r.length <= 2 && r.every(stroke))) return null;
  const shapes = Game.set(day, level);
  return Math.round(rounds.reduce((sum, r, i) => sum + Game.review(r, shapes[i]).score, 0) / Game.SET * 10) / 10;
}
async function top(q, day, level, me) {
  const rows = await q(`select s.visitor = $3 as me, p.nick, s.score from $S.scores s join $S.players p on p.id = s.visitor
    where s.day = $1 and s.level = $2 and not p.hidden order by s.score desc, s.at limit 200`, [day, level, me]);
  const at = rows.findIndex(r => r.me);
  return { top: rows.slice(0, 20), rank: at < 0 ? 0 : at + 1, of: rows.length };
}

module.exports = handler(async (req, res, q) => {
  if (req.method === 'GET') {
    const params = new URL(req.url, 'http://x').searchParams;
    const me = id(params.get('me') || ''), day = params.get('day') || '';
    const [players, builders, votes, requests, count] = await Promise.all([
      q(`select p.id = $1 as me, p.nick, count(*)::int as played from $S.players p join $S.plays x on x.visitor = p.id where not p.hidden group by p.id order by played desc, p.updated limit 50`, [me]),
      // Contact details and IDs stay private; only the credited name and work are public.
      q(`select name, credit from $S.builders where status = 'approved' order by created limit 100`),
      q(`select idea, count(*)::int as n, bool_or(voter = $1) as mine from $S.votes group by idea`, [me]),
      q(`select id, title, how from $S.requests where status = 'approved' order by created limit 30`),
      plays(q, 'photocopier'),
    ]);
    const scores = {};
    if (isDay(day)) for (const level of LEVELS) scores[level] = await top(q, day, level, me);
    const [own] = me ? await q(`select nick from $S.players where id = $1`, [me]) : [];
    const you = me ? own?.nick || randomName(me) : '';
    return res.status(200).json({ players, builders, votes, requests, scores, you, plays: { photocopier: count } });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Not allowed.' });
  const b = body(req, 60000);
  if (!b) return res.status(400).json({ error: 'That request could not be read.' });
  const bad = error => res.status(400).json({ error });
  const busy = () => res.status(429).json({ error: 'Too many tries. Please come back later.' });
  const done = () => res.status(200).json({ ok: true });

  if (b.action === 'visit' || b.action === 'play') {
    const me = id(b.me), game = String(b.game), play = String(b.play ?? '');
    if (!me || !Object.hasOwn(START, game)) return bad('Unknown visit.');
    if (b.action === 'play' && !/^[a-z0-9:-]{5,40}$/.test(play)) return bad('Unknown game.');
    // A flood from one address stops adding but still gets the number.
    if (await allow(q, req, b.action, 60)) {
      // Visits are only for the owner's review; the public number is games played.
      if (b.action === 'visit') await q(`insert into $S.visits (game, visitor) values ($1, $2) on conflict (game, visitor) do update set opens = $S.visits.opens + 1`, [game, me]);
      else {
        await player(q, me, b.nick);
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
    await q(`insert into $S.players (id, nick) values ($1, $2) on conflict (id) do update set nick = $2, updated = now()`, [me, nick]);
    return res.status(200).json({ ok: true, nick });
  }
  if (b.action === 'score') {
    const me = id(b.me), day = String(b.day), level = String(b.level);
    if (!me || !LEVELS.includes(level) || !isDay(day)) return bad('That score could not be read.');
    if (!await allow(q, req, 'score', 30)) return busy();
    const result = score(day, level, b.rounds);
    if (result === null) return bad('Draw all five shapes to get on the board.');
    await player(q, me, b.nick);
    await q(`insert into $S.scores (day, level, visitor, score) values ($1, $2, $3, $4) on conflict do nothing`, [day, level, me, result]);
    const { rank, of } = await top(q, day, level, me);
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
