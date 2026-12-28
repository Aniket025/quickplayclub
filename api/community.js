const { handler, allow, body, text } = require('./_db');

const IDEAS = ['pakka', 'ten', 'blink'];
// Each game's play count starts here (owner's choice); every game played is added on top.
const START = { photocopier: 25 };
const plays = async (q, game) => START[game] + (await q(`select count(*)::int as n from $S.plays where game = $1`, [game]))[0].n;
const id = v => /^[a-z0-9-]{16,40}$/.test(v) ? v : '';
const nickname = v => text(v, 40).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12);
const contactOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^\+?[\d\s()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, '')));

module.exports = handler(async (req, res, q) => {
  if (req.method === 'GET') {
    const me = id(new URL(req.url, 'http://x').searchParams.get('me') || '');
    const [players, builders, votes, requests, count] = await Promise.all([
      q(`select id = $1 as me, nick, played from $S.players where not hidden order by played desc, updated limit 50`, [me]),
      // Contact details and IDs stay private; only the credited name and work are public.
      q(`select name, credit from $S.builders where status = 'approved' order by created limit 100`),
      q(`select idea, count(*)::int as n, bool_or(voter = $1) as mine from $S.votes group by idea`, [me]),
      q(`select id, title, how from $S.requests where status = 'approved' order by created limit 30`),
      plays(q, 'photocopier'),
    ]);
    return res.status(200).json({ players, builders, votes, requests, plays: { photocopier: count } });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Not allowed.' });
  const b = body(req);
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
      else await q(`insert into $S.plays (game, visitor, play) values ($1, $2, $3) on conflict do nothing`, [game, me, play]);
    }
    return res.status(200).json({ plays: await plays(q, game) });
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
    const me = id(b.me), nick = nickname(b.nick), played = Math.min(1000, Math.max(0, Math.floor(Number(b.played)) || 0));
    if (!me || !nick) return bad('Use letters or numbers for your nickname.');
    if (!await allow(q, req, 'player', 60)) return busy();
    await q(`insert into $S.players (id, nick, played) values ($1, $2, $3)
      on conflict (id) do update set nick = $2, played = greatest($S.players.played, $3), updated = now()`, [me, nick, played]);
    return done();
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
