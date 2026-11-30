# best-survival-game-20261130

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/zxpast/best-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/zxpast/best-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberfall Vale — a complete, original survival game for make.fun's "Make the best survival game" bounty ($100 in USDC): gather wood, stone and berries by day, build campfires, torches and thorn fences before dark, and survive 7 nights of gloomwolves in a living vale with a day-night cycle, rain, and synthesized sound. No build step, no network: every script, image and sound is a file under game/ or synthesized at runtime.

## The one idea

Your **fire is your wall**. By day you gather and build; by night the gloomwolves rise, and only campfire light holds them back — so every log you chop is a choice between a fence, a torch, or a hotter fire, and every berry you eat is health you will need after dark.

## How to play

- **WASD / arrows** move Wren the forager. **Click** (or **Space**) to gather the nearest tree, rock or berry bush — and to swing at wolves.
- **1–4** pick a craft: **Campfire** (5 wood, 3 stone), **Torch** (2 wood), **Stone Axe** (3 wood, 2 stone — gathers twice as fast, hits twice as hard), **Thorn Fence** (4 wood). Click the ground near Wren to build it.
- **Q** eats a berry (+26 hunger). Hunger drains faster at night; at zero hunger your health drains.
- Survive **7 nights** to win — wolves grow in number each night, and firelight is the only thing they fear. **P** pauses, **M** mutes, **R** restarts after the end.
- 3 mothdeer wander the vale, rain sometimes falls, and every sound is a synthesized WebAudio oscillator — no audio files.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Open `game/index.html` in desktop Chrome. No build step, no network: every script, image and sound is a file under `game/` or synthesized at runtime.

## Verify it (headless)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Screenshots in `screenshots/` are real renders of the game's own code in headless Chromium, one per `shots.json` scene (`?shot=start|day|night|end&seed=1`), converted to JPEG under 256 KiB at 1280x720.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6hmpy1rq&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
