# Quick Play Club

Small games at [quickplayclub.com](https://quickplayclub.com). Plain HTML, CSS and JavaScript with no build step, a few server functions in `api/`, and a Postgres database (Neon), all on Vercel.

**A push or merge to `main` publishes the site at once.**

| Path | What |
|---|---|
| `public/` | Everything the browser gets: homepage, leaderboards, vote, build, privacy |
| `public/games.js` | The list of games, read by the pages and the server |
| `public/club.js` | Shared by all games: player ID and name, play counts, daily boards |
| `public/<game>/` | One folder per game |
| `api/community.js` | Server: boards, votes, forms |
| `api/_games/` | One file per game that scores results for its board |
| `review.js`, `review/` | The owner's review tool; runs only on the owner's computer |
| `test/` | `npm test` |

To add a game or change one, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it on your computer
```bash
node dev.js
```
Then open http://localhost:4175. Games work without any setup. Play counts, boards and forms need the database, which is private to the owner.

The owner's preview uses a separate test database (`DATABASE_URL` in `.env.local`). `npm run review` reads the live one from `.env.live`. Neither file is ever committed.
