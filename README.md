# tidewind-kart-cup

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/myfufufafa/tidewind-kart-cup/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/myfufufafa/tidewind-kart-cup/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Tidewind Kart Cup** — a complete pseudo-3D kart racer on the sunset Lantern
Coast: 8 karts on a starting grid, 3 laps, drift-boost corners, item boxes
with 4 items (Ember Boost, Tide Shield, Peel Slick, Magnet Star), boost pads,
AI rivals with bounded rubber-banding, a live position tower, minimap, lap
counter, countdown start, and a finish you can cross first. Original art,
names and synth sounds; no network requests, no build step.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Controls: `W/↑` drive, `S/↓` brake, `A/D` steer, `Shift` drift (release for
boost), `Space`/click use item, `P` pause, `R` restart. Mouse and touch
buttons are on screen. Three difficulties: Rookie, Pro, Legend.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/`)
- `game/src/logic.js` — pure race logic, unit-tested in `tests/`
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out and writes
  `dossier.json` with the kit library in `vendor/`
- `screenshots/` — real renders of the game (race, grid, item boost, finish)

```sh
node --test tests/logic.test.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
