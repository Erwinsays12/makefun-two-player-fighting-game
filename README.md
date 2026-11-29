[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Erwinsays12/makefun-two-player-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Erwinsays12/makefun-two-player-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Ember Clash — Pyra vs Glacia

A complete two-player fighting game for the [make.fun best two-player fighting game bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200). Two original fighters — Pyra, the Ember Knight, and Glacia, the Frost Warden — duel in the Sunken Ember Arena. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network request is made: every script, sound and image is a file under `game/`.

| | P1 — Pyra | P2 — Glacia |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab (fast, short) | F | J |
| Kick (long, slow) | G | K |
| Special (50 meter) | H — Ember Bolt | L — Frost Shard |
| Sweep | S + G | ↓ + K |
| Uppercut | W + F | ↑ + J |

Click **START FIGHT** or press ENTER. Mouse works on every menu button.

## What is in the game

- **Complete match flow**: title screen, round announcements, 60-second timer, KO and time-up round ends, best-of-3 rounds, winner screen with rematch.
- **Depth**: jab, kick, sweep and uppercut with distinct reach, startup and recovery; blocking that chips 1 damage; a meter that fills as you deal and take damage and pays for a special — Ember Bolt burns, Frost Shard slows the enemy.
- **Feel**: hitstop on every connect, hit sparks, screen shake, knockback, floating damage numbers, dust and ember particles, synthesized hit/block/KO sounds and a driving bassline (WebAudio, no audio files).
- **Look**: two fighters distinct in silhouette and colour, a sunset arena with a low sun, mountain ridges, banners and live brazier flames, all drawn in vector canvas art.
- **Attract mode**: leave the title screen alone for 12 seconds and the AI demos a fight on its own.

## Layout

- `game/index.html` — the page; `game/src/` — the game's own source, one file per job: `config.js` (fighters and frame data), `input.js` (keyboard + mouse), `audio.js` (synthesized sound), `particles.js` (sparks and shake), `stage.js` (arena backdrop), `fighter.js` (movement, attacks, drawing), `match.js` (rounds, hits, projectiles, AI), `render.js` (HUD and screens), `shots.js` (staged screenshot states), `main.js` (loop and wiring).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game in a browser: mid-fight, a special clash, the K.O., and the title screen.

## License

MIT — see `LICENSE`.
