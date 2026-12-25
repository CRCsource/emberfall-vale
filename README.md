# emberfall-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/CRCsource/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/CRCsource/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale — Lanterns of the Wilds** is a complete, original open-world adventure painted entirely in code and playable offline in any desktop browser. Five ember shards lie scattered across pine forests, snow peaks, desert ruins and a mirror lake. Gather them on foot, gallop Biscuit along the roads, sail to the Shrine of the Lake, light the three beacons, and bring the Lantern Festival home.

## Screenshots

![Emberbrook Village at golden hour — quest, route, Biscuit and minimap](screenshots/1-cover.jpg)
![Parchment map with fast travel, chests, waystones and dotted route](screenshots/2-map.jpg)
![Sailing the Mirror Lake to the Shrine of the Lake at dusk](screenshots/3-sailing.jpg)
![The Lantern Festival finale with sky lanterns and fireworks](screenshots/4-festival.jpg)

## Highlights

- **5200×3800 painterly vale** — smooth noise-warped biomes, turquoise shorelines, two stone-abutted river bridges, shoreline docks, ~1,500 seeded trees, wildflowers, road lanterns, dynamic sunbeams, passing rain, and post-night additive light blooms.
- **Rich exploration & rewards** — 10 landmarks (click any visited landmark on the map to **fast travel**), **8 treasure chests**, **6 lore waystones**, road coins, wildlife (deer, sheep, rabbits, foxes), and thorn-slime combat.
- **Three ways to travel** — smooth momentum movement on foot, **Biscuit the horse** (`B` to whistle him to your side!), and a tilting **sailboat** across the Mirror Lake and western sea.
- **Seven-stage quest & festival finale** — collect shards in any order, real road-graph Dijkstra routing, compass bearing, minimap, parchment map, rising paper sky-lanterns, fireworks, and `S+ / S / A / B` rank screen.
- **Synthesised WebAudio** — lowpass-filtered warm chords, birdsong, chimes, whistles, splashes and bells; saves full progress to `localStorage`. Zero external assets, zero network calls.

## Run it

Double-click `game/index.html` in a desktop browser (`file://` works directly), or run `node serve.ts` and open `http://localhost:8080`.

**Controls**: `WASD`/arrows move, ride & sail · `Shift` sprint/gallop/full sail · `E` talk, mount, board, open chests/waystones, light flames · `B` whistle for Biscuit · click/`Space` swing sword · `M` parchment map (click visited pin to fast travel) · wheel zoom · `H` help · `P` pause.

## Layout

- `game/` — offline static game (`index.html`, classic scripts in `src/`: `world.js`, `audio.js`, `render.js`, `game.js`)
- `screenshots/` — four 1280×800 JPEG captures (`?shot=cover|map|boat|festival`)
- `main.ts` — competition packager (`vendor/makefun-game.ts`)
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
