# Skyfall Isles

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/kahao84/make-minecraft-01-v2/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/kahao84/make-minecraft-01-v2/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A 2D canvas voxel sandbox of floating islands, played in a desktop browser. Gravity
turns over every forty seconds: the sky you were standing under becomes the floor,
the mirrored islands below become a ceiling, and sand and water fall whichever way
the world is currently pulling. Mine six sky-gems from both bands, then wake the Sky
Anchor on the central island.

**Original work:** its own name, islands, block set, art, UI and synthesised sound.
No external assets, libraries or network requests at runtime.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or hand it in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies
`game/` and `screenshots/` to the output folder and writes `dossier.json`.

## The twist

The isles hang in two mirror bands. When gravity is **down**, the lower islands' tops
are your floor. When gravity flips, you fall **up** and land on the upper islands'
undersides. Sand and water obey the same pull, so a pond drains upward when the sky
turns over, and a sand bridge you built against one gravity may pour away on the next
flip. Jump direction flips with gravity too. A good build has to work in both worlds.

- **Goal:** 6 sky-gems — three buried in the upper isles' bellies, three under the
  lower isles' grass. Then stand in the Sky Anchor's ring on the central island.
- **Danger:** the void beyond either edge, and storm wisps that drift the middle sky.
  Three lives, then the run ends.
- **Every 40 s:** a five-second warning (screen pulse, countdown, beeps) and then the
  sky turns over with a whoosh.
- **Blocks:** skygrass, cloudstone, cloudwood, leaves, crystal ore, sky-gem, sand,
  water, lantern and bouncy cloud. Sand and water are loose; lanterns glow; ores
  sparkle. A three-minute day cycle repaints the sky.

## Controls

| Action | Input |
| --- | --- |
| Walk | A / D or left / right arrows |
| Jump (follows gravity) | W / Up / Space |
| Mine | hold left mouse |
| Place | right mouse |
| Swap mine / place for trackpads | Q (left mouse then places) |
| Pick a block | 1–9 |
| Pause | Esc / P |
| Mute | M |
| Restart (from pause, with confirm) | R |

Mined blocks refill the hotbar. Water can be scooped and poured. Cloud blocks bounce.

## Layout

- `game/index.html` — the page; one canvas, no dependencies.
- `game/src/config.js` — tuning, the ten block kinds, sky palettes.
- `game/src/random.js` — seeded randomness and stable cell hashes.
- `game/src/world.js` — mirrored island generation, ores, gems, anchor, gravity settle.
- `game/src/player.js` — gravity-aware movement, collision, step-up, reach.
- `game/src/game.js` — gravity cycle, mining/placing, lives, wisps, win/loss, camera.
- `game/src/render.js` — mirrored sky, blocks, islander, wisps, anchor, HUD.
- `game/src/screens.js` — title, how-to, pause, victory and loss screens.
- `game/src/audio.js` — every sound, synthesised with WebAudio.
- `game/src/input.js` — keyboard, mouse, UI clicks.
- `game/src/shots.js` — staged `?shot=` scenes used for the screenshots.
- `game/src/main.js` — boot, fixed-step loop, menus, seed field.
- `main.ts` — the make.fun hand-in program.
- `serve.ts` — local static server for `game/`.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged.

`?seed=N` fixes the world. `?shot=start|play|under|win|end&seed=N` stages a screenshot
scene and sets `window.__shotReady` once it is painted; `shots.json` lists the four
screenshots and their scenes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
