# emberfall-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/CRCsource/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/CRCsource/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Emberfall Vale — Lanterns of the Wilds** is a complete, original open-world adventure that runs offline in a desktop browser. Five ember shards are scattered across a living vale of pine forest, snow peaks, desert ruins and a mirror lake. As Rowan, you gather them on foot, gallop Biscuit the horse along the old roads, sail to the Shrine of the Lake, light the three beacons of Windmill, Castle and Frostpeak, and bring the Lantern Festival home to Emberbrook Village.

## Screenshots

![Emberbrook Village at golden hour — quest, route and minimap](screenshots/1-cover.jpg)
![Parchment map with the dotted route to Castle Emberfall](screenshots/2-map.jpg)
![Sailing the Mirror Lake to the island shrine at dusk](screenshots/3-sailing.jpg)
![The Lantern Festival at night](screenshots/4-festival.jpg)

## The world

- **A 5200×3800 vale, painted entirely in code** — noise-warped biomes (meadow, pine forest, cherry groves, snowfields, rock, desert, coast, river and lake), pre-rendered painterly terrain, ~1,500 seeded trees, grass, flowers, rocks and road lanterns. No image or audio assets, no network requests.
- **Ten landmarks** — Emberbrook Village, Windmill Hill (rotating sails), Crystal Cave, Frostpeak Observatory (tracking telescope), Castle Emberfall (banners and portcullis), Lantern Harbor, the Great Lighthouse (rotating night beams), the Shrine of the Lake (torii gate and altar flame), Sunscar Temple and Biscuit's Stable.
- **Cross it three ways** — on foot with sprint and stamina, on horseback at a gallop, and by sailboat across the lake and western sea, boarding and stepping ashore at docks.
- **A seven-stage quest chain** with a dotted route that follows the real road graph (Dijkstra over the roads, docks and lake crossing), objective beam and marker, quest card, compass bearing, circular minimap and a full parchment map with legend.
- **Alive** — ten named NPCs with dialogue portraits, deer, sheep, rabbits and foxes, thorn-slime combat with sword swings, coins and hearts, a full day/night cycle with dawn and dusk tints, stars, moon, fireflies, drifting clouds, bird flocks, passing rain showers, and a fireworks-and-paper-lantern festival finale with rank screen.
- **Synthesised WebAudio** — pad chords, birdsong, footsteps, splashes, swings, chimes and beacon bells. Progress saves to `localStorage`.

## Run it

Double-click `game/index.html` in any desktop browser (`file://` works directly), or run `node serve.ts` and open `http://localhost:8080`.

**Controls**: `WASD`/arrows move, ride and sail · `Shift` sprint/gallop/full sail · `E` talk, mount, board, light flames · mouse aim + click (or `Space`) swing sword · `M` parchment map · wheel zoom · `H` help · `P` pause.

## Layout

- `game/` — offline static game (`index.html`, classic scripts in `src/`: `world.js` geography and terrain, `render.js` all painting, `game.js` quests/HUD/logic, `audio.js` synthesised sound)
- `screenshots/` — four 1280×800 JPEG captures (`?shot=cover|map|boat|festival` stages the real game)
- `main.ts` — competition packager (`vendor/makefun-game.ts`)
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
