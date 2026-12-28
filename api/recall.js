const { handler, allow, body } = require('./_db');
const { daily, advance, view } = require('./_games/recall');

// Local development and database-free previews can play for the life of the process.
const preview = new Map();
const empty = () => ({ rounds: [], hints: 0, hint: false });

async function load(q, day, me) {
  if (!q) return preview.get(day + me) || empty();
  const [row] = await q(`select state from $S.recall_runs where day = $1 and visitor = $2`, [day, me]);
  return row?.state || empty();
}

// Compare the previous state in the write itself. A concurrent hint or lock
// must be seen before another request can change this round.
async function save(q, day, me, before, after) {
  if (!q) {
    const key = day + me;
    if (preview.has(key) && preview.get(key) !== before) return false;
    if (preview.size >= 2000 && !preview.has(key)) preview.delete(preview.keys().next().value);
    preview.set(key, after);
    return true;
  }
  const rows = await q(`insert into $S.recall_runs as run (day, visitor, state) values ($1, $2, $3::jsonb)
    on conflict (day, visitor) do update set state = excluded.state
    where run.state = $4::jsonb returning visitor`, [day, me, JSON.stringify(after), JSON.stringify(before)]);
  return rows.length > 0;
}

async function play(req, res, q) {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || !b || typeof b.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { day, me, action, index, picks } = b;
  const utc = new Date().toISOString().slice(0, 10);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !(Math.abs(Date.parse(day) - Date.parse(utc)) <= 86400000) ||
      new Date(day).toISOString().slice(0, 10) !== day) return bad();
  if (!['load', 'hint', 'lock'].includes(action)) return bad();
  if (q && !await allow(q, req, 'recall', 240)) return res.status(429).json({ error: 'Try again later.' });

  if (action === 'load' && q) {
    await q(`delete from $S.recall_runs where day < current_date - 1`);
  }
  const logos = daily(day);
  let state = await load(q, day, me);
  while (action !== 'load') {
    const next = advance(logos, state, b);
    if (!next) return bad();
    if (next === state) break;
    if (await save(q, day, me, state, next)) {
      state = next;
      break;
    }
    state = await load(q, day, me);
  }
  res.status(200).json(view(day, state));
}

module.exports = !process.env.DATABASE_URL && process.env.VERCEL_ENV !== 'production'
  ? (req, res) => play(req, res, null)
  : handler(play);
