const { handler, allow, body } = require('./_db');
const { daily, step, view } = require('./_games/cup');
const NEEDED = 10; // a country joins the table once this many people have played for it

// Countries by average score today. Only totals leave the server.
async function table(q, day) {
  return q(`select r.state->>'country' as code, round(avg(s.score))::int as score, count(*)::int as n
    from $S.scores s join $S.cup_runs r on r.visitor = s.visitor and r.day::text = s.day join $S.players p on p.id = s.visitor
    where s.day = $1 and s.level = 'cup:daily' and r.state->>'country' <> '' and not p.hidden
    group by 1 order by (count(*) >= ${NEEDED}) desc, 2 desc, 3 desc`, [day]);
}

async function play(req, res, q) {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || !b || typeof b.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { day, me, action } = b;
  const utc = new Date().toISOString().slice(0, 10);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !(Math.abs(Date.parse(day) - Date.parse(utc)) <= 86400000) ||
      new Date(day).toISOString().slice(0, 10) !== day) return bad();
  if (!['load', 'show', 'answer'].includes(action)) return bad();
  if (!await allow(q, req, 'cup', 240)) return res.status(429).json({ error: 'Try again later.' });
  if (action === 'load') await q(`delete from $S.cup_runs where day < current_date - 1`);

  // Vercel says which country the connection is from. DEV_COUNTRY stands in for it on a local preview.
  const from = String(req.headers['x-vercel-ip-country'] || process.env.DEV_COUNTRY || '');
  const country = /^[A-Z]{2}$/.test(from) ? from : '';
  const load = async () => (await q(`select state from $S.cup_runs where day = $1 and visitor = $2`, [day, me]))[0]?.state || { country, picks: [] };
  let state = await load();
  while (action !== 'load') {
    const next = step(daily(day), state, b, Date.now());
    if (!next) return bad();
    if (next === state) break;
    // Only write over the state just read, so two quick taps cannot both count.
    const rows = await q(`insert into $S.cup_runs as run (day, visitor, state) values ($1, $2, $3::jsonb)
      on conflict (day, visitor) do update set state = excluded.state
      where run.state = $4::jsonb returning visitor`, [day, me, JSON.stringify(next), JSON.stringify(state)]);
    if (rows.length) { state = next; break; }
    state = await load();
  }
  const done = state.picks.length === 5;
  res.status(200).json({ ...view(day, state), country: state.country, needed: NEEDED, table: done ? await table(q, day) : [] });
}

module.exports = handler(play);
