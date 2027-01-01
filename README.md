<div align="center">

<img src="docs/logo.png" alt="Quick Play Club logo" width="96">

# Quick Play Club

**Tiny games. Big bragging rights.**

Free browser games you can finish in under a minute. No sign-up, no download.

[**Play now**](https://quickplayclub.com) · [Leaderboards](https://quickplayclub.com/leaderboards/) · [Vote for the next game](https://quickplayclub.com/vote/) · [Instagram](https://www.instagram.com/quickplayclub/) · [Contributors](#contributors) · [Contribute](#contributor-access)

[![Live site](https://img.shields.io/badge/live-quickplayclub.com-ffd23f?style=flat-square)](https://quickplayclub.com)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ee6ff?style=flat-square)](CONTRIBUTING.md)
![No build step](https://img.shields.io/badge/build_step-none-ff4f8b?style=flat-square)

<a href="https://quickplayclub.com"><img src="docs/home.png" alt="The Quick Play Club homepage" width="820"></a>

</div>

## Contents
- [Games](#games)
- [Contributors](#contributors)
- [Add your own game](#add-your-own-game)
- [Features](#features)
- [Quick start](#quick-start)
- [How it is built](#how-it-is-built)
- [Contributor access](#contributor-access)
- [Privacy and security](#privacy-and-security)
- [What is next](#what-is-next)
- [Licence](#licence)

## Games

| | Game | What you do |
|---|---|---|
| <a href="https://quickplayclub.com/beenhere/"><img src="public/art/beenhere.svg" alt="Been Here?" width="120"></a> | **[Been Here?](https://quickplayclub.com/beenhere/)** | Name five Bengaluru spots from three photos each, or try a map pin |
| <a href="https://quickplayclub.com/photocopier/"><img src="docs/photocopier.png" alt="Human Photocopier" width="120"></a> | **[Human Photocopier](https://quickplayclub.com/photocopier/)** | See a shape, then draw it from memory. New shapes daily, three levels |
| <a href="https://quickplayclub.com/umpire/"><img src="docs/umpire.png" alt="Third Umpire" width="120"></a> | **[Third Umpire](https://quickplayclub.com/umpire/)** | Call 10 tight cricket moments: judge them, or guess what happens next |
| <a href="https://quickplayclub.com/recall/"><img src="docs/recall.png" alt="Logo Recall" width="120"></a> | **[Logo Recall](https://quickplayclub.com/recall/)** | Color 3 famous logos from memory. Close colors earn half marks. By [flingo777](https://github.com/flingo777) |
| <a href="https://quickplayclub.com/shootout/"><img src="public/art/shootout.svg" alt="Shootout" width="120"></a> | **[Shootout](https://quickplayclub.com/shootout/)** | Five penalties against the keeper |
| <a href="https://quickplayclub.com/trivia/"><img src="public/art/trivia.svg" alt="Football Trivia" width="120"></a> | **[Football Trivia](https://quickplayclub.com/trivia/)** | Five football questions a round |
| <a href="https://quickplayclub.com/over/"><img src="public/art/over.svg" alt="Super Over" width="120"></a> | **[Super Over](https://quickplayclub.com/over/)** | Chase a target in six balls |
| <a href="https://quickplayclub.com/cup/"><img src="public/art/cup.svg" alt="Country Cup" width="120"></a> | **[Country Cup](https://quickplayclub.com/cup/)** | Five quick rounds about the world, scored for your country |
| <a href="https://quickplayclub.com/liar/"><img src="public/art/liar.svg" alt="One Liar" width="120"></a> | **[One Liar](https://quickplayclub.com/liar/)** | Three logic cases: work out who took the trophy, when exactly one suspect is lying |
| <a href="https://quickplayclub.com/safe/"><img src="public/art/safe.svg" alt="Crack the Safe" width="120"></a> | **[Crack the Safe](https://quickplayclub.com/safe/)** | Three safes: use the clues to find the only code that fits |
| <a href="https://quickplayclub.com/jam/"><img src="public/art/jam.svg" alt="Jam Out" width="120"></a> | **[Jam Out](https://quickplayclub.com/jam/)** | Clear three jammed streets without a bump |
| <a href="https://quickplayclub.com/crickillion/"><img src="public/art/crickillion.svg" alt="Crickillion" width="120"></a> | **[Crickillion](https://quickplayclub.com/crickillion/)** | Seven cricket prompts: rarer right answers score more |
| <a href="https://quickplayclub.com/number/"><img src="public/art/number.svg" alt="Hit the Number" width="120"></a> | **[Hit the Number](https://quickplayclub.com/number/)** | Reach three targets with + − × ÷ |
| <a href="https://quickplayclub.com/celebrity/"><img src="public/art/celebrity.svg" alt="Guess the Celebrity" width="120"></a> | **[Guess the Celebrity](https://quickplayclub.com/celebrity/)** | Name 15 famous faces in three rounds. New sets every three days. By [flingo777](https://github.com/flingo777) |

The club is made to grow. **[Add your own game](#add-your-own-game)** and it sits alongside the others.

### Adding Bengaluru photos

Run `node tools/beenhere-photos.js 12.93030 77.61430 100` to list Wikimedia Commons photos geotagged within 100 metres of a venue. Use the venue’s latitude and longitude. The tool returns preview links and credit information for review.

Verify that all three photos show the same place, with no people or readable place names. Check each source’s license. Save three cropped JPEGs without metadata in `public/beenhere/photos/`, add their credits to `credits.json` and register the spot in the matching group in `places.js`. The last view is also the reveal. Run `npm test` after editing.

## Contributors

The people who make the club. Thank you.

| | Who | What they made |
|---|---|---|
| <a href="https://github.com/flingo777"><img src="https://github.com/flingo777.png?size=120" alt="flingo777" width="60"></a> | **[flingo777](https://github.com/flingo777)** | Built **[Logo Recall](https://quickplayclub.com/recall/)**, our first game from a contributor ([see the pull request](https://github.com/Aniket025/quickplayclub/pull/2)), and **[Guess the Celebrity](https://quickplayclub.com/celebrity/)** ([pull request](https://github.com/Aniket025/quickplayclub/pull/3)) |
| <a href="https://github.com/Aniket025"><img src="https://github.com/Aniket025.png?size=120" alt="Aniket025" width="60"></a> | **[Aniket025](https://github.com/Aniket025)** | Started the club and looks after it |
| ➕ | **You?** | [Add a game](#add-your-own-game), fix a bug or draw something |

**What you get when your work is merged**
- **Real players.** Your work goes live on [quickplayclub.com](https://quickplayclub.com), not into a demo folder.
- **Your name on it.** You are listed here, and a game you build carries your name in the [games list](#games).
- **Something to show.** A live link and a merged pull request for your portfolio.

It does not have to be a whole game. Fixes, art and new questions count too.

## Add your own game

A game is a folder in `public/` and an entry in `public/games.js`. Player names, play counts and weekly leaderboards are already there, so you only build the game.

```js
ten: { name: 'Dead on Ten', path: '/ten/', plays: 0, levels: {}, note: '' }
```

1. Make `public/ten/index.html`.
2. Add it to `public/games.js`, as above, and give it a card on the homepage.
3. Call `Club.played('ten', playId)` when a round starts.
4. Want a leaderboard? Add one scoring file in `api/_games/`.
5. Go through [Before you open a pull request](#before-you-open-a-pull-request) below.
6. Run `npm test`, add yourself to [Contributors](#contributors), then open a pull request.

### Before you open a pull request

Players told us they forgot the rules as soon as a game started. Check these for every game:

- [ ] **It explains itself while you play.** The screen says what to do now, in one short line. This is better than any instructions page.
- [ ] **A Help button, only if it is needed.** Ask: *can a player forget something mid-game that the screen no longer shows?* If yes, add the [rules popup](CONTRIBUTING.md#rules-popup). If no, leave it out. A quiz with four answers to tap does not need one.
- [ ] **The popup is short.** Three to five lines and one example or tip.
- [ ] **Opening it is fair.** The game stops, the puzzle is hidden, and closing it puts the player back where they were.
- [ ] **A reminder line** on the first round, if the first move is not obvious. It goes away once the player moves.
- [ ] **Players can see and change their name** under the title, and are asked for one after a ranked score.
- [ ] **It works on a phone** 360 pixels wide, with nothing cut off.

| Game | Help button | Why |
|---|---|---|
| Been Here? | Yes | Photo choices, scoring and the 250 m map rescue |
| One Liar | Yes | Exactly one is lying, two guesses, and what ✕ does |
| Crack the Safe | Yes | What the green and yellow lights mean |
| Super Over | Yes | The controls are shown once, before the first ball |
| Human Photocopier | Its own "?" on the home screen | Each step says what to do |
| Guess the Celebrity | No | The screen says what to do as you play |
| Third Umpire, Logo Recall, Shootout, Football Trivia, Country Cup | No | The screen says what to do as you play |

The full steps are in [CONTRIBUTING.md](CONTRIBUTING.md). For a working example, read [`public/photocopier/`](public/photocopier/).

## Features

| Feature | What you get |
|---|---|
| 🎯 **Weekly leaderboards** | Your best round each day adds up from Monday to Sunday |
| 🌍 **Public boards** | World and continent boards, a continent race, and most games played |
| 🔥 **Trending now** | Three games at the top, with ticks for what you have played today |
| 🎲 **No accounts** | A random name you can change, saved in your browser |
| 🗳️ **Players choose** | Vote for the next game or request your own |
| 📱 **Made for phones** | Also works with a mouse on a computer |

## Quick start

You need [Node.js](https://nodejs.org) and Git. There is nothing to install or configure to play the games locally.

```bash
git clone https://github.com/Aniket025/quickplayclub.git
```
```bash
cd quickplayclub && node dev.js
```

Open http://localhost:4175. Play counts, boards and forms stay empty without a database, which is expected.

To run the game checks:

```bash
npm test
```

## How it is built

Plain HTML, CSS and JavaScript with no framework and no build step. A small server function on Vercel saves boards and votes in Postgres (Neon).

```mermaid
flowchart LR
  P[Your browser<br/>public/] -->|plays, votes, drawings| A[Server function<br/>api/community.js]
  A --> S[Scoring per game<br/>api/_games/]
  A --> D[(Postgres)]
```

```
public/            what the browser gets
  games.js         the list of games
  club.js          shared: player name, play counts, weekly boards
  name.js          shared: the name tag players can edit
  help.js          shared: the Help button and rules popup
  photocopier/     one folder per game (also shootout/, trivia/, recall/, umpire/, over/, cup/, liar/, safe/)
  art/             game pictures and the mascot logo
api/               server code and per-game scoring
test/              game checks
```

Scores on the public boards are worked out on the server from what you did in the game, so a typed-in number is never trusted. More detail is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Contributor access

The code is public and anyone can contribute. You do not need to ask first.

| You want to | How |
|---|---|
| Report a bug or suggest an improvement | [Open an issue](https://github.com/Aniket025/quickplayclub/issues) |
| Fix something or add a game | Fork this repository and open a pull request |
| Suggest a game without writing code | Use [Vote](https://quickplayclub.com/vote/) on the site |
| Be listed as a builder | Fill in [Build with us](https://quickplayclub.com/build/) |
| Get invited as a regular contributor | Open an issue saying what you have built or want to build |

- **`main` is the live site.** It is locked: changes come in through a pull request that the owner approves.
- **You never need a password or key.** Database access is not shared.

Good first contributions: trying the game on your phone and reporting what felt wrong, accessibility fixes, new shapes, and small new games.

## Privacy and security

- No accounts, no advertising and no tracking cookies. Page views are counted with Vercel Web Analytics.
- Names and scores on the boards are public. Drawings are used to work out a score and are not kept. See [what we keep](https://quickplayclub.com/privacy/).
- A strict security policy blocks outside scripts, fonts and images.
- **Found a security problem?** Please do not post it in an issue. [Report it privately](https://github.com/Aniket025/quickplayclub/security/advisories/new) so it can be fixed before anyone else sees it.

## What is next

Ideas being considered. [Vote for the one you want](https://quickplayclub.com/vote/).

- **Home Turf:** how well do you know your own city?
- **Dead on Ten:** stop the clock at exactly ten seconds.
- **Blink Count:** a flash of dots. How many did you see?

## Licence

No open-source licence has been chosen yet, so all rights are reserved. You are welcome to read the code and send pull requests. Please ask before using it elsewhere. Brand names and logos in Logo Recall belong to their owners.

---

<div align="center">

**[quickplayclub.com](https://quickplayclub.com)** · If you enjoyed a round, a ⭐ helps others find it.

</div>
