# Emberfall Vale 🏮

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jp979690/emberfall-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jp979690/emberfall-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Entered in [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) on [make.fun](https://make.fun).

An original open-world courier game that runs in a desktop browser from
static files — no build step, no network requests, keyboard and mouse.

You are the Lantern Guild's courier. One big valley (3600×2600) lies open
in every direction: cross it **on foot** or hop aboard an **ember cart**,
follow the dashed lantern road on the map, and light all seven landmarks.

## The world

- **Map & route** — a live minimap plus a full parchment map (`M`) showing
  the courier route, every landmark, your waypoint and the next delivery.
- **Character** — a cloaked courier with a lit lantern, walking animation,
  and eight named villagers to talk to (`F`).
- **Landmarks** — Emberfall Town under its ember oak, Windmill Fields,
  Crystal Lake with its dock and boat, Pinewatch Tower, the Sunspire
  Ruins, Frostpeak Shrine in the snow, and the Harbor of Bells.
- **Task** — a seven-delivery quest chain with a task card, distance
  readout, objective arrow and coin rewards; collect 46 ember shards
  scattered off the road along the way.
- **Crossing the world** — walk anywhere (the lake shore stops you, the
  wooden bridge carries you over the river) or drive an ember cart at
  triple speed with dust trails. Click the world, the minimap or the big
  map to set a waypoint and travel there hands-free.
- **Living valley** — a full day cycle (dawn, golden hour, lantern-lit
  night), flickering road lanterns, wandering NPCs, particle celebrations
  and soft WebAudio chimes.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move on foot or drive the cart |
| Shift | Hurry |
| E | Board / leave an ember cart |
| F | Talk to a villager |
| M / Esc | Open / close the valley map |
| Mouse click | Set a waypoint (world, minimap or big map) |

## Run it

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # http://localhost:8080
```

The entrypoint `main.ts` (Node 22) copies `game/` and `screenshots/` to
`/output` and writes the dossier with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game's own code
(`?shot=town|route|lake|map`). MIT licensed; all art, names and sounds
are original and drawn/generated in code.
