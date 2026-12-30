const { handler, allow, body } = require('./_db');
const { daily, advance, view } = require('./_games/liar');

async function play(req, res, q) {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || !b || typeof b.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { day, me, action } = b;
  const utc = new Date().toISOString().slice(0, 10);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !(Math.abs(Date.parse(day) - Date.parse(utc)) <= 86400000) ||
      new Date(day).toISOString().slice(0, 10) !== day) return bad();
  if (!['load', 'open', 'pause', 'resume', 'accuse'].includes(action)) return bad();
  if (!await allow(q, req, 'liar', 240)) return res.status(429).json({ error: 'Try again later.' });
  if (action === 'load') await q(`delete from $S.liar_runs where day < current_date - 1`);

  const load = async () => (await q(`select state from $S.liar_runs where day = $1 and visitor = $2`, [day, me]))[0]?.state || { cases: [] };
  const cases = daily(day);
  let state = await load();
  while (action !== 'load') {
    const next = advance(cases, state, b, Date.now());
    if (!next) return bad();
    if (next === state) break;
    // Only write over the state just read, so two quick taps cannot both count.
    const rows = await q(`insert into $S.liar_runs as run (day, visitor, state) values ($1, $2, $3::jsonb)
      on conflict (day, visitor) do update set state = excluded.state
      where run.state = $4::jsonb returning visitor`, [day, me, JSON.stringify(next), JSON.stringify(state)]);
    if (rows.length) { state = next; break; }
    state = await load();
  }
  res.status(200).json(view(cases, state, Date.now()));
}

module.exports = handler(play);
