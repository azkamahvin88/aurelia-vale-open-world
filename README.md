# Aurelia Vale — Open World

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/azkamahvin88/aurelia-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/azkamahvin88/aurelia-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

[![make.fun](https://img.shields.io/badge/make.fun-open%20world%20bounty-ffd166)](https://make.fun/c/best-open-world-game-20261224-0000)
[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
[![offline](https://img.shields.io/badge/plays-offline-blue)](#play)
[![no dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)](#play)

A complete, original open world game in plain canvas — no libraries, no network,
no build step. Cross a whole valley on foot or by cart: eight named landmarks,
a river with one great bridge, a golden quest route, NPCs, sky shards and a
persistent map/compass/quest HUD.

![Aurelia Vale cover](screenshots/01-cover.jpg)

## Play

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
python3 -m http.server 8000
# then open the game/index.html page on localhost:8000
```

- **WASD / arrows** — walk (or drive, once you are in the cart)
- **Shift** — sprint (stamina)
- **E / F** — enter or leave the cart, talk to NPCs
- **M** — full world map with the golden route
- **Click** — set a waypoint on the minimap

## The world

Sunspire Tower, Crystal Falls, Lantern Harbor, Whisper Pines, Sky Ruins,
Ember Peak, Amber Dunes and Frostcrown — linked by roads and one golden route
that crosses the Great Bridge. Six quests chain across the whole map
(harbor → tower → bridge → ruins → volcano → snow), ten sky shards hide off
the road, and discovering each landmark pays gold.

## Structure

- `game/index.html` + `game/style.css` — the static page
- `game/js/world.js` — landmarks, quests, NPCs, route, scatter, collision
- `game/js/render.js` — oblique 2.5D valley renderer, depth-sorted actors
- `game/js/hud.js` — quest panel, compass, minimap, full map
- `game/js/main.js` — game loop, movement, driving, quests, discovery
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — four real renders of the game

Built for the make.fun bounty “Make the best open world game” by @monafayola.
Referral: `d7ry1fct`
