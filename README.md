<div align="center">

<img src="docs/logo.png" alt="Quick Play Club logo" width="96">

# Quick Play Club

**Tiny games. Big bragging rights.**

Free browser games you can finish in under a minute. No sign-up, no download.

[**Play now**](https://quickplayclub.com) · [Leaderboards](https://quickplayclub.com/leaderboards/) · [Vote for the next game](https://quickplayclub.com/vote/) · [Instagram](https://www.instagram.com/quickplayclub/) · [Contribute](#contributor-access)

[![Live site](https://img.shields.io/badge/live-quickplayclub.com-ffd23f?style=flat-square)](https://quickplayclub.com)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ee6ff?style=flat-square)](CONTRIBUTING.md)
![No build step](https://img.shields.io/badge/build_step-none-ff4f8b?style=flat-square)

<a href="https://quickplayclub.com"><img src="docs/home.png" alt="The Quick Play Club homepage" width="820"></a>

</div>

## Contents
- [Human Photocopier](#human-photocopier)
- [Features](#features)
- [Quick start](#quick-start)
- [How it is built](#how-it-is-built)
- [Contributor access](#contributor-access)
- [Add your own game](#add-your-own-game)
- [Privacy and security](#privacy-and-security)
- [What is next](#what-is-next)
- [Licence](#licence)

## Human Photocopier

<a href="https://quickplayclub.com/photocopier/"><img src="docs/game.png" alt="Human Photocopier start screen: Can you copy yourself?" width="260" align="right"></a>

Look at a shape. It disappears. Draw it from memory with one line.

1. **Pick a level.** The level sets how long you get to look.

   | Level | Time to look |
   |---|---|
   | Easy | 3 seconds |
   | Medium | 4 seconds |
   | Hard | 6 seconds, for harder shapes |

2. **Draw five shapes.** You get two attempts at each, and the closer one counts.
3. **Get your score.** Each line is compared with the original: how close it runs and how much of the shape it covers. Size and position do not matter.
4. **Challenge a friend** with a link or a code, and see who got closer.

New shapes arrive every day, with picture shapes at weekends.

**[Play it →](https://quickplayclub.com/photocopier/)**

<br clear="all">

## Features

| Feature | What you get |
|---|---|
| 🎯 **Daily challenge** | Everyone gets the same shapes each day |
| 🌍 **Public boards** | Today's best scores per level, and most games played |
| 👥 **Friend challenges** | Share a link or a code |
| 🎲 **No accounts** | A random name you can change, saved in your browser |
| 🗳️ **Players choose** | Vote for the next game or request your own |
| 📱 **Made for phones** | Draw with a finger, or a mouse on a computer |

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
  club.js          shared: player name, play counts, daily boards
  photocopier/     one folder per game
api/               server code and per-game scoring
test/              game checks
```

Scores on the public boards are worked out on the server from what you drew, so a typed-in number is never trusted. More detail is in [ARCHITECTURE.md](ARCHITECTURE.md).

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

## Add your own game

A game is a folder in `public/` and an entry in `public/games.js`. Player names, play counts and daily boards are shared, so you only build the game.

```js
ten: { name: 'Dead on Ten', path: '/ten/', plays: 0, levels: {}, note: '' }
```

Follow the steps in [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy and security

- No accounts, no advertising and no third-party trackers.
- Names and scores on the boards are public. Drawings are used to work out a score and are not kept. See [what we keep](https://quickplayclub.com/privacy/).
- A strict security policy blocks outside scripts, fonts and images.
- **Found a security problem?** Please do not post it in an issue. [Report it privately](https://github.com/Aniket025/quickplayclub/security/advisories/new) so it can be fixed before anyone else sees it.

## What is next

Ideas being considered. [Vote for the one you want](https://quickplayclub.com/vote/).

- **Pakka Local:** how well do you know your own city?
- **Dead on Ten:** stop the clock at exactly ten seconds.
- **Blink Count:** a flash of dots. How many did you see?

## Licence

No open-source licence has been chosen yet, so all rights are reserved. You are welcome to read the code and send pull requests. Please ask before using it elsewhere.

---

<div align="center">

**[quickplayclub.com](https://quickplayclub.com)** · If you enjoyed a round, a ⭐ helps others find it.

</div>
