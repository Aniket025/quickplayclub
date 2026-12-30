// Games whose answers stay on the server. The saved round moves on one step at a time; a finished one goes on its board.
const { handler, allow, body } = require('./_db');
const { player, saveScore } = require('./_boards');
require('../public/rounds.js');

// Without a database (local previews) rounds last as long as the process.
const memory = new Map();
const temporary = {
  load: async (day, me) => memory.get(day + me),
  async save(day, me, before, after) {
    const key = day + me;
    if (memory.has(key) && memory.get(key) !== before) return false;
    if (memory.size >= 2000 && !memory.has(key)) memory.delete(memory.keys().next().value);
    memory.set(key, after);
    return true;
  }
};
const stored = (q, table) => ({
  load: async (day, me) => (await q(`select state from $S.${table} where day = $1 and visitor = $2`, [day, me]))[0]?.state,
  // Only write over the state just read, so two quick taps cannot both count.
  save: async (day, me, before, after) => (await q(`insert into $S.${table} as run (day, visitor, state) values ($1, $2, $3::jsonb)
    on conflict (day, visitor) do update set state = excluded.state
    where run.state = $4::jsonb returning visitor`, [day, me, JSON.stringify(after), JSON.stringify(before)])).length > 0
});

// Play again: only once this round is finished. A repeated request changes nothing.
function again(state, asked, finished, empty) {
  const round = state.round || 0;
  if (asked !== round) return state;
  return finished && round < globalThis.Rounds.MOST ? { ...empty, round: round + 1 } : null;
}

// empty(req): a new round. step(content, state, body, now): the next state, the same state, or null if not allowed.
// view(day, state, q): what the browser may see. `content` is the day whose puzzle this round uses.
function game({ name, table, actions, empty, step, view, score }) {
  async function play(req, res, q) {
    const b = body(req);
    const bad = () => res.status(400).json({ error: 'Invalid round.' });
    if (req.method !== 'POST' || !b || typeof b.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
    const { day, me, action } = b;
    const utc = new Date().toISOString().slice(0, 10);
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !(Math.abs(Date.parse(day) - Date.parse(utc)) <= 86400000) ||
        new Date(day).toISOString().slice(0, 10) !== day) return bad();
    if (action !== 'load' && action !== 'again' && !actions.includes(action)) return bad();
    if (q && !await allow(q, req, name, 900)) return res.status(429).json({ error: 'Try again later.' });
    if (q && action === 'load') await q(`delete from $S.${table} where day < current_date - 1`);

    const runs = q ? stored(q, table) : temporary;
    const load = async () => await runs.load(day, me) || empty(req);
    // The best round of the day counts. Saved here, so it does not depend on another request from the browser.
    const record = async state => {
      const points = score(day, 'daily', state);
      if (points === null) return false;
      if (q) { await player(q, me, b.nick, b.continent); await saveScore(q, day, `${name}:daily`, me, points); }
      return true;
    };
    let state = await load();
    while (action !== 'load') {
      const moved = action === 'again' ? again(state, b.round, await record(state), empty(req))
        : step(globalThis.Rounds.key(day, state.round), state, b, Date.now());
      if (!moved) return bad();
      if (moved === state) break;
      const next = action === 'again' || !state.round ? moved : { ...moved, round: state.round };
      if (await runs.save(day, me, state, next)) { state = next; await record(state); break; }
      state = await load();
    }
    res.status(200).json({ ...await view(day, state, q), round: state.round || 0 });
  }
  return play;
}
module.exports = { game, again, handler };
