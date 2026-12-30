const { game, handler } = require('./_play');
const { daily, step, view, score } = require('./_games/cup');
const NEEDED = 10; // a country joins the table once this many people have played for it

// Countries by average score today. Only totals leave the server.
async function table(q, day) {
  return q(`select r.state->>'country' as code, round(avg(s.score))::int as score, count(*)::int as n
    from $S.scores s join $S.cup_runs r on r.visitor = s.visitor and r.day::text = s.day join $S.players p on p.id = s.visitor
    where s.day = $1 and s.level = 'cup:daily' and r.state->>'country' <> '' and not p.hidden
    group by 1 order by (count(*) >= ${NEEDED}) desc, 2 desc, 3 desc`, [day]);
}

// Vercel says which country the connection is from. DEV_COUNTRY stands in for it on a local preview.
function country(req) {
  const from = String(req.headers['x-vercel-ip-country'] || process.env.DEV_COUNTRY || '');
  return /^[A-Z]{2}$/.test(from) ? from : '';
}

module.exports = handler(game({
  name: 'cup', table: 'cup_runs', actions: ['show', 'answer'], score,
  empty: req => ({ country: country(req), picks: [] }),
  step: (content, state, b, now) => step(daily(content), state, b, now),
  view: async (day, state, q) => ({
    ...view(day, state), country: state.country, needed: NEEDED,
    table: q && state.picks.length === 5 ? await table(q, day) : []
  })
}));
