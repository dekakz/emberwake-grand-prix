# EMBERWAKE GP — your drift-fire trail boosts you and spins rivals who cross it: 8 karts, 4 tracks, 6 comeback items, 3 laps, 320 lanterns

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dekakz/emberwake-grand-prix/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dekakz/emberwake-grand-prix/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

A complete eight-kart racer in plain canvas 2D — no libraries, no network, no audio files
(every sound is synthesised with WebAudio).

**The one twist:** drifting lays a burning **ember trail** along your racing line. Cross your
own fresh fire and it boosts you; a rival who crosses it spins exactly once, and that stretch
of fire is spent. Defence and attack are the same painted line, so every corner asks: drift
for the boost, or drift to wall off the kart behind?

## The cup

- **4 circuits**, 3 laps each, 80 lit lanterns per circuit (320 across the cup):
  Dusk Harbour, Pinewood Hollow, Salt-Flat Mirage, Lantern Rooftops. Each hides a shortcut
  chord with its own item box — found by trying the gap.
- **8 karts** distinct by colour, helmet, number and name. Seven AI rivals follow the racing
  line, drift the corners, grab boxes, fire items, brave shortcuts and rubber-band.
- **6 comeback items**, weighted by position so trailing racers draw the strong tools:
  comet shell (homing, spins once), tide shield, spark boost, ink slick, magnet bell
  (drags you to the leader, slows them), star lantern (brief invincible speed).
- Drift sparks climb blue → orange → violet; release for a tiered boost. Boost pads, item-box
  rows that respawn, lap counter, position, timer, best lap, live standings, minimap,
  countdown start, scored podium with all eight times and championship points.

## Controls

- **WASD / arrows** drive · **Space** drift · **E / click** use item
- **Enter / click** start cup · **1–4** single race · **R** restart · **M** mute

## Run it

```sh
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in dossier
```

Screenshot staging: `?shot=cover|drift|shortcut|podium` renders honest mid-game states.

## Structure (one job per file)

- `game/src/track-definitions.js` — four circuits, biomes, racers, cup points
- `game/src/racing-line-checkpoints.js` — spline racing line, laps/positions, grid, boxes, pads
- `game/src/kart-physics-drift.js` — arcade physics, drift charge tiers, ember crossing
- `game/src/ember-trail.js` — the mechanic: lay fire, boost on your own, spin rivals once
- `game/src/ai-rivals.js` — racing-line AI, corner drifting, shortcut bravery, rubber-banding
- `game/src/items-comeback.js` — six items, position-weighted tables, shells and slicks
- `game/src/render-track-terrain.js` — biomes, kerbs, finish line, item boxes, lanterns
- `game/src/render-karts-effects.js` — distinct karts, sparks, flames, ember glow, confetti
- `game/src/hud-lap-position.js` — lap/position/item HUD, standings, minimap, countdown
- `game/src/cup-podium.js` — scored podium, eight times, championship table, trophy
- `game/src/sound-engine.js` — synthesised engine, screech, whoosh, chimes, fanfare
- `game/src/main.js` — race director: menu, countdown, laps, camera, screenshot staging

MIT licensed. Original fiction, original art, no commercial-game assets or names.
