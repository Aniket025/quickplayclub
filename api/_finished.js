// Games whose answers stay on the server: the score comes from the saved round, never from the browser.
const SCORERS = require('./_games');
const RUNS = { recall: 'recall_runs', trivia: 'trivia_runs', cup: 'cup_runs', liar: 'liar_runs', safe: 'safe_runs' };

// Puts every finished round of the day on its board. The browser also asks for its own score when a game ends,
// but that request is lost if the player leaves or the connection drops, so a board does not depend on it.
async function catchUp(q, day, games, player) {
  await Promise.all(games.filter(game => RUNS[game]).map(async game => {
    const level = `${game}:daily`;
    const rows = await q(`select r.visitor, r.state from $S.${RUNS[game]} r where r.day::text = $1
      and not exists (select 1 from $S.scores s where s.day = $1 and s.level = $2 and s.visitor = r.visitor)`, [day, level]);
    for (const { visitor, state } of rows) {
      const score = SCORERS[game].score(day, 'daily', state);
      if (score === null) continue; // still playing
      await player(q, visitor, '', ''); // keeps the name they have
      await q(`insert into $S.scores (day, level, visitor, score) values ($1, $2, $3, $4) on conflict do nothing`, [day, level, visitor, score]);
    }
  }));
}
module.exports = { RUNS, catchUp };
