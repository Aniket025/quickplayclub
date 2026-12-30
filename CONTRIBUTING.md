# Contributing

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the site fits together.

## How changes get in
1. Fork the repository (or make a branch, if you have been invited).
2. Make your change on a new branch. `main` is locked, because it is the live site.
3. Run `npm test` and try it with `node dev.js`, on a phone-sized window.
4. Add yourself to the Contributors table in `README.md`, if you would like the credit.
5. Open a pull request saying what it does and how you tried it. The owner reviews and merges.

## Add a game
Say the game is called `ten` (lowercase letters only).

1. **Page:** `public/ten/index.html` and its scripts. Link `/site.css` for the shared look if you like.
2. **List it** in `public/games.js`:
   ```js
   ten: { name: 'Dead on Ten', path: '/ten/', plays: 0, levels: {}, note: '' }
   ```
3. **Homepage:** add a picture at `public/art/ten.svg` (400 by 300), then copy one `<a class="game">` card in `public/index.html` and change the link, `data-game`, picture and words. Play counts and the played-today tick then work by themselves. A shortcut in `.picks` (phones) and a scene in the top phone (`public/home.js`) are optional.
4. **Count plays:** load `/club.js` in your page and call `Club.played('ten', playId)` when a game starts. `playId` is 5 to 40 characters of `a-z 0-9 : -`, different for each game played. Also load `/name.css` and `/name.js`, and put `<div class="nametag" data-me></div>` under your title: players see and change their name there. Call `Names.ask(line)` after showing their rank.

5. **Rules:** decide if the game needs the rules popup, below.

### Rules popup
Add it only if a player can forget something mid-game that the screen no longer shows. First try to make the screen say it.

1. Link `/help.css`. Before your scripts, add the rules: three to five lines and one example or tip.
   ```html
   <template id="rules">
     <ul>
       <li><i>⏱</i>Stop the clock at exactly ten seconds.</li>
     </ul>
     <p class="rules-eg"><b>Example:</b> 9.98 beats 10.05.</p>
   </template>
   ```
2. Load `/help.js` after `/club.js` and before your game. It puts a Help button beside the player's name, so the page needs `<div class="nametag" data-me></div>`.
3. Stop the game while the rules are open:
   ```js
   Help.on(() => { /* stop */ }, ms => { /* carry on; the rules were open for ms */ });
   ```
   `Help.open` says if they are open now. A game with nothing moving and no clock can skip this.
4. If the server keeps the clock, use `Help.timed()` and `api/_games/_clock.js`, as in `public/liar/app.js` and `api/_games/liar.js`. The clock stops for 30 seconds a puzzle at most, so it cannot be used to think for free. If a pause would let people look up an answer, do not pause, and say so in the popup.

For a reminder on the first round, show `<p class="remind">` with one short line, and add the class `gone` after the first move. One Liar does this.

### Weekly leaderboard (optional)
1. Give the game levels in `games.js`, for example `levels: { normal: 'Normal' }`, and a `note` to show under names.
2. Add `api/_games/ten.js` and list it in `api/_games/index.js`:
   ```js
   module.exports = {
     incomplete: 'Finish the round to get on the board.',
     // `data` is what the page sent. Work out the score here; return null if it is not complete or valid.
     score(day, level, data) { return null; }
   };
   ```
3. When a round ends, call `Club.score('ten', day, level, data)`. It returns `{ rank, of, best }`; show it with `Club.place()`. Call it as soon as the last answer is in, not when a button is pressed, or players who leave early lose their score.

Let people play again as often as they like, and make every round count: the best one of the day goes on the board. Take the puzzle from `Rounds.key(day, round)` (`public/rounds.js`), send `round` with the score, and use the same key on the server. No practice rounds: players take their points for real ones.

Higher scores rank first. The best result per browser per day counts, and the board adds them up from Monday to Sunday. Send what the player did, not a finished score.

## Rules
- No outside scripts, fonts, images or trackers. The site's security policy blocks them.
- Every page includes `<script defer src="/_vercel/insights/script.js"></script>` to count views (Vercel Web Analytics). `npm test` checks it.
- Every page has a title, description, canonical link and `og:` tags, and a line in `public/sitemap.xml`, so search engines can find it. Copy them from another game and change the words. `npm test` checks the main ones.
- No build step, and no new packages without asking first.
- Never commit passwords, keys, `.env` files or anything about real people.
- If your game sends or keeps anything new about players, say so in the pull request and update `public/privacy/`.
- Use only art, names and music you made or have the right to use.
