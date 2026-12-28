const { handler, allow, body } = require('./_db');
const { daily, advance, view } = require('./_games/trivia');

async function play(req, res, q) {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || !b || typeof b.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { day, me, action } = b;
  const utc = new Date().toISOString().slice(0, 10);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !(Math.abs(Date.parse(day) - Date.parse(utc)) <= 86400000) ||
      new Date(day).toISOString().slice(0, 10) !== day) return bad();
  if (!['load', 'answer'].includes(action)) return bad();
  if (!await allow(q, req, 'trivia', 240)) return res.status(429).json({ error: 'Try again later.' });
  if (action === 'load') await q(`delete from $S.trivia_runs where day < current_date - 1`);

  const load = async () => (await q(`select state from $S.trivia_runs where day = $1 and visitor = $2`, [day, me]))[0]?.state || { picks: [] };
  let state = await load();
  while (action === 'answer') {
    const next = advance(daily(day), state, b);
    if (!next) return bad();
    if (next === state) break;
    // Only write over the state just read, so two quick taps cannot both count.
    const rows = await q(`insert into $S.trivia_runs as run (day, visitor, state) values ($1, $2, $3::jsonb)
      on conflict (day, visitor) do update set state = excluded.state
      where run.state = $4::jsonb returning visitor`, [day, me, JSON.stringify(next), JSON.stringify(state)]);
    if (rows.length) { state = next; break; }
    state = await load();
  }
  res.status(200).json(view(day, state));
}

module.exports = handler(play);
