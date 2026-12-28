# Quick Play Club

Small games you can finish in under a minute, live at [quickplayclub.com](https://quickplayclub.com). No sign-up, no download.

The first game is **Human Photocopier**: see a shape, then draw it from memory.

## Contributor access

The code is public and anyone can contribute. You do not need to ask first.

| You want to | How |
|---|---|
| Fix something or add a game | Fork this repository and open a pull request |
| Suggest a game without writing code | Use [Vote](https://quickplayclub.com/vote/) on the site |
| Be listed as a builder | Fill in [Build with us](https://quickplayclub.com/build/) |
| Get invited as a regular contributor | Open an issue saying what you have built or want to build |

- **`main` is the live site.** It is locked: changes come in through a pull request that the owner approves.
- **You never need a password or key.** Games run on your computer without any setup. Database access is not shared.

## Run it
```bash
git clone https://github.com/Aniket025/quickplayclub.git
```
```bash
cd quickplayclub && node dev.js
```
Open http://localhost:4175. Play counts, boards and forms stay empty without a database; that is expected.

## Guides
- [CONTRIBUTING.md](CONTRIBUTING.md): how to send a change and how to add a game
- [ARCHITECTURE.md](ARCHITECTURE.md): how the site is put together
