# TANKER MOTH: You Burn Your Own Cargo — 36 Routes × 60 Days = 2,160 Sorties, One Tank

Entry for the make.fun bounty [Make the best flight game](https://make.fun/c/best-flight-game-20261220-1200) ($100 pool, top 50). Free entry.

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/gevakenzie7/tanker-moth-flight-game/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/gevakenzie7/tanker-moth-flight-game/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

One mechanism drives everything: **fuel is cargo, in a single 900-litre tank.**
Every litre the engine burns is a litre that will not be delivered, and the
BURNED counter never resets inside a sortie. Full throttle and a steep climb
get you there fast and poor; cutting the engine and gliding burns exactly
0 L/s, but altitude and speed are the price.

## The numbers are real

- **36 routes** — 12 island airfields, each flying three named legs a day
  (`game/src/world.js` builds all 36, with real distances).
- **60 days** — the campaign calendar on the HUD; one day is all 36 routes.
- **2,160 sorties** — 36 × 60, counted live as SORTIE n/2,160.
- **One tank** — 900 L shared between engine and delivery. Burn rate is
  `0.35 + throttle² × 3.1 + climb` litres per second; the split tank bar shows
  BURNED (orange, gone) against DELIVERABLE (green, still yours to land with).

Land gently on the destination runway and whatever is left in the tank is
delivered. Arrive fast, steep, or off-runway and the remaining cargo is lost.

## Play

Open `game/index.html` in a browser (no network, no assets, no build step).

- Arrow keys / WASD — pitch and bank
- Shift / Ctrl — throttle up / down (throttle is a throttle on your cargo)
- Space — cut the engine and glide (0 L/s), or restart it
- Mouse — steers toward the pointer
- R — next sortie, P — pause

## Structure

- `game/src/config.js` — campaign constants and palette
- `game/src/world.js` — 12 airfields, 36 routes, deterministic terrain
- `game/src/flight.js` — flight model and the burn-equals-cargo rule
- `game/src/render.js` — chase view, terrain mesh, runways, the aircraft
- `game/src/hud.js` — instruments, route panel, map, split tank bar
- `game/src/main.js` — input, loop, screenshot states
- `main.ts` — copies `game/` and `screenshots/` out and writes `dossier.json`
