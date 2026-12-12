# 🍜 Warung Tengah Malam — Roguelike Deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jakwifiid78-png/warung-tengah-malam-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jakwifiid78-png/warung-tengah-malam-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

[![make.fun contest](https://img.shields.io/badge/make.fun-best--roguelike--deckbuilder--game--20261212--1600-ffb703)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![GitHub repo](https://img.shields.io/badge/GitHub-jakwifiid78--png%2Fwarung--tengah--malam--deckbuilder-181717?logo=github)](https://github.com/jakwifiid78-png/warung-tengah-malam-deckbuilder)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Entry for the make.fun contest **"Make the best roguelike deckbuilder game"**
(`best-roguelike-deckbuilder-game-20261212-1600`).

You are the night keeper of an Indonesian coffee stall (*warung kopi*). One
shift, eight floors of kampung alleys, and a deck of recipe cards — Tusuk
Sate, Sambal Level 5, Wajan Sakti, Indomie Telur — between you and the
begal, preman, debt collectors and ghosts of the night. Survive until dawn
and drive off the **Juragan Parkir Liar**, the illegal-parking boss.

![Combat: hand, energy, enemy intent](screenshots/1-combat.jpg)

## How to play

- **Map:** choose your route through 8 branching floors — battles, elites,
  a rest post (*pos ronda*), a 24-hour shop, random events, then the boss.
- **Combat:** draw 5 cards, spend 3 Energy. Enemies telegraph their exact
  next move as an **intent** above their head — block it, weaken them, or
  finish them first. Block absorbs damage and expires next turn; your hand
  is discarded, and the discard pile reshuffles into the draw pile.
- **Statuses:** 🌶️ *Pedas* burns each turn, 💤 *Lemas* cuts damage by 25%,
  🎯 *Rentan* makes a target take +50%, 🔥 *Semangat* adds damage per hit.
- **Deckbuilding:** after every win, draft 1 of 3 recipe cards (or skip to
  stay lean). Elites drop permanent relics (*jimat*). Rest to heal or
  upgrade a card to its **+** version; spend gold in the shop.
- **Controls:** mouse, plus keyboard — `1–9` play a card, `←/→` switch
  target, `E` end turn, `D` view deck, `H` help, `M` mute, `R` new run
  after a win/lose. A run is winnable in about 10 minutes; death starts a
  fresh seeded run.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Requires Node 22.18+ for `serve.ts`/`main.ts`; the game itself is plain
HTML/CSS/ES modules under `game/` and plays offline in a desktop browser.
Add `?seed=7` for a deterministic run.

## Layout

| Path | What |
| --- | --- |
| `game/index.html` | Page shell |
| `game/src/state.js` | Pure seeded engine (map, combat, rewards) — no DOM |
| `game/src/cards.js` | 26 recipe cards, rarities, upgrades |
| `game/src/enemies.js` | Enemies + intents, encounters, relics, events |
| `game/src/render.js` | DOM rendering + inline-SVG night-kampung backdrop |
| `game/src/main.js` | Input wiring, screen flow, screenshot states |
| `game/src/audio.js` | Procedural WebAudio sound effects (no audio files) |
| `tests/sim.mjs` | Greedy-bot autoplay balance simulator |
| `main.ts` | make.fun hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | Kit library, unchanged |
| `screenshots/` | 4 real renders (combat, map, reward draft, dawn victory) |

## Balance evidence

`node tests/sim.mjs 500` — a greedy bot playing full runs through the same
engine the browser uses wins **33.4%** of 500 seeded runs (average floor
reached 7.65/8, average 15.3 HP left on a win), so the game is challenging
but genuinely winnable, with most deaths at the boss.

## License

MIT — see [LICENSE](LICENSE).
