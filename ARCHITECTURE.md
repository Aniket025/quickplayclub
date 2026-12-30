# Architecture

Plain HTML, CSS and JavaScript with no build step, a few server functions, and a Postgres database (Neon). Hosted on Vercel.

```
Browser                          Vercel                          Neon Postgres
───────                          ──────                          ─────────────
public/  pages and games   ───►  static files
public/club.js             ───►  api/community.js          ───►  players, plays, scores,
  random ID and name               api/_games/<game>.js            votes, requests, builders
                                   scores the result
```

## Files

| Path | What |
|---|---|
| `public/` | Everything the browser gets: homepage, leaderboards, vote, build, privacy |
| `public/games.js` | The list of games, read by the pages and the server |
| `public/club.js` | Shared by all games: player ID and name, play counts, weekly boards |
| `public/name.js` | Shared by all games: the name tag players can edit |
| `public/help.js` | Shared: the Help button and rules popup, for games that need it |
| `public/<game>/` | One folder per game |
| `public/site.css` | Shared look |
| `api/community.js` | The one server address: boards, votes, forms |
| `api/_db.js` | Database connection, tables, rate limits. Tables are created on first use |
| `api/_games/` | One file per game that scores results for its board |
| `api/_games/_clock.js` | Stops a puzzle's clock while the rules are open, for a limited time |
| `dev.js` | Local preview with the same security headers as the live site |
| `review.js`, `review/` | The owner's tool for reading requests; runs only on the owner's computer |
| `vercel.json` | Publishing settings and security headers |
| `test/` | `npm test` |

## How a round works
1. The game runs in the browser. Progress is saved in that browser (`localStorage`).
2. When a game starts, `Club.played()` adds it to the play count.
3. When a set is finished, `Club.score()` sends what the player did (for Human Photocopier, the drawings).
4. The server scores it with the same rules as the game, stores only the score, and returns the rank.

## Players
There are no accounts. Each browser gets a random ID and a random name the player can change. Names and scores are public.

## Limits to know
- Clearing the browser gives a new identity, so boards, votes and play counts can be gamed.
- The best round per browser, level and day is the one that counts. `public/rounds.js` gives every round its own puzzle.
- The server accepts only JSON from the site's own pages and limits how often one address can post.
- The security policy blocks outside scripts, fonts, images and trackers.

## Publishing
Merging into `main` publishes the site. The database password is given only to the live site: previews and local copies do not get it.
