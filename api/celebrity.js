const { handler, allow, body } = require('./_db');
const { again } = require('./_play');
const { area, player, saveScore, top, boardKey } = require('./_boards');
const quiz = require('./_games/celebrity');

module.exports = handler(async (req, res, q) => {
  const b = body(req);
  const bad = () => res.status(400).json({ error: 'Invalid round.' });
  if (req.method !== 'POST' || typeof b?.me !== 'string' || !/^[a-z0-9-]{16,40}$/.test(b.me)) return bad();
  const { category, me, action } = b;
  const audience = area(b.continent);
  if (typeof category !== 'string' || !Object.hasOwn(GAMES.celebrity.levels, category)) return bad();
  if (!['load', 'answer', 'hint', 'again'].includes(action)) return bad();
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
  let state = await load();
  const people = () => quiz.set(day, category, audience, state.round);
  while (action !== 'load') {
    let next;
    if (action === 'again') next = again(state, b.round, state.faces.filter(quiz.done).length === 15, { faces: [] });
    else {
      const faces = quiz.advance(people(), state.faces, b);
      next = faces && (faces === state.faces ? state : { ...state, faces });
    }
    if (!next) return bad();
    if (next === state) break;
    const rows = await q(`insert into $S.celebrity_sets as run (day, region, visitor, state)
      values ($1, $2, $3, $4::jsonb) on conflict (day, region, visitor) do update set state = excluded.state
      where run.state = $5::jsonb returning visitor`, [...key, JSON.stringify(next), JSON.stringify(state)]);
    if (rows.length) { state = next; break; }
    state = await load();
  }

  const visible = quiz.view(people(), state.faces);
  const total = quiz.score(day, category, state);
  if (total !== null && (action === 'load' || visible.results.length % 5 === 0)) {
    await player(q, me, b.nick, b.continent);
    await saveScore(q, day, boardKey('celebrity', level), me, total);
    const [{ score: best }] = await q(`select score from $S.scores where day = $1 and level = $2 and visitor = $3`, [day, boardKey('celebrity', level), me]);
    const { rank, of } = await top(q, 'celebrity', new Date().toISOString().slice(0, 10), level, me);
    visible.board = { rank, of, best };
  }
  res.status(200).json({ day, audience, lineup: level, round: state.round || 0, ...visible });
});
