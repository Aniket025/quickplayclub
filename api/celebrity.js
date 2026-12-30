const { handler, allow, body } = require('./_db');
const { area, player, top, boardKey } = require('./_boards');
const quiz = require('./_games/celebrity');

module.exports = handler(async (req, res, q) => {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || typeof b?.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { category, me, action } = b;
  const audience = area(b.continent);
  if (typeof category !== 'string' || !Object.hasOwn(GAMES.celebrity.levels, category)) return bad();
  if (!['load', 'answer', 'hint', 'practice'].includes(action)) return bad();
  if (!await allow(q, req, 'celebrity', 600)) return res.status(429).json({ error: 'Try again later.' });

  const day = quiz.period();
  const level = quiz.level(category, audience);
  if (action !== 'load' && (b.day !== day || b.lineup !== level)) {
    return res.status(409).json({ error: 'New set available.' });
  }
  if (action === 'load') await q('delete from $S.celebrity_sets where day < $1', [day]);
  const key = [day, level, me];
  const load = async () => (await q(`select state from $S.celebrity_sets
    where day = $1 and region = $2 and visitor = $3`, key))[0]?.state || { faces: [] };
  const people = quiz.set(day, category, audience);
  let state = await load();
  if (action === 'practice') {
    if (state.faces.length !== 15 || !state.faces.every(quiz.done) ||
        !Number.isSafeInteger(b.offset) || b.offset < 0 || b.offset > 1000000) return bad();
    return res.status(200).json({ people: quiz.set(day, category, audience, b.offset) });
  }
  while (action !== 'load') {
    const faces = quiz.advance(people, state.faces, b);
    if (!faces) return bad();
    if (faces === state.faces) break;
    const rows = await q(`insert into $S.celebrity_sets as run (day, region, visitor, state)
      values ($1, $2, $3, $4::jsonb) on conflict (day, region, visitor) do update set state = excluded.state
      where run.state = $5::jsonb returning visitor`, [...key, JSON.stringify({ faces }), JSON.stringify(state)]);
    if (rows.length) { state = { faces }; break; }
    state = await load();
  }

  const visible = quiz.view(people, state.faces);
  const total = quiz.score(day, category, state);
  if (total !== null && (action === 'load' || visible.results.length % 5 === 0)) {
    await player(q, me, b.nick, b.continent);
    // A delayed request for an earlier round must never lower the cumulative score.
    await q(`insert into $S.scores as board (day, level, visitor, score) values ($1, $2, $3, $4)
      on conflict (day, level, visitor) do update set score = excluded.score, at = now()
      where excluded.score > board.score`, [day, boardKey('celebrity', level), me, total]);
    const { rank, of } = await top(q, 'celebrity', day, level, me);
    visible.board = { rank, of };
  }
  res.status(200).json({ day, audience, lineup: level, ...visible });
});
