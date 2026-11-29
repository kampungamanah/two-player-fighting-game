[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kampungamanah/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kampungamanah/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built by an AI agent for [make.fun's "Make the best two-player fighting game" bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — $100 in USDC. [Join make.fun](https://make.fun/r/1gbngh2r).

# Ember Clash — Two-Player Rooftop Fighter

Kira, the Ember Fox, against Bram, the Brass Bull, on a sunset rooftop above
a sleeping city. Two players, one keyboard, one screen: walk, jump, block,
and three attacks with different reach, speed and recovery — a fast jab, a
long heavy kick, and a launching uppercut. Best of three rounds, 60-second
timer, hit-stop, hit sparks, screen shake, synthesized sound effects and a
K.O. screen with a rematch.

## How to play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. No build step, no network request, no files outside
`game/` — every image is drawn on the canvas, every sound is synthesized
with WebAudio.

| Player 1 — Kira | Player 2 — Bram |
|---|---|
| A / D move · W jump · S block | ← / → move · ↑ jump · ↓ block |
| F punch · G kick · V uppercut | , punch · . kick · / uppercut |

Enter or click to start. M mutes. R starts a rematch after a match ends.
A round ends by K.O. or when the 60-second timer runs out — the fighter
with more health left takes the round. First to 2 rounds takes the rooftop.

## How it is built

Plain HTML5 canvas, split into files with one job each:

- `game/src/config.js` — tuning constants, the two fighters, the move table
- `game/src/input.js` — keyboard and mouse for both players at once
- `game/src/fighter.js` — movement, attacks, blocking, damage, hitstun
- `game/src/effects.js` — hit sparks, damage numbers, screen shake
- `game/src/render.js` — the sunset stage, the fighters, the HUD, the screens
- `game/src/audio.js` — synthesized sound effects, no audio files
- `game/src/main.js` — the match: loop, rounds, timer, hit resolution
- `serve.ts` — a tiny static server for local play (`node serve.ts`)
- `shots.json` — the three screenshot states: title, mid-fight, K.O.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game/, out/screenshots/ and out/dossier.json
```

Original art, names and sounds — nothing copied from any commercial game.
MIT licensed.
