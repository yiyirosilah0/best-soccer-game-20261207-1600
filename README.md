# Sunset Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yiyirosilah0/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yiyirosilah0/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A five-a-side arcade soccer game for the make.fun best soccer game bounty:
**Ember Coast** take on **Tidepool United** in a two-minute match under the
lights. Pass your way up the pitch, press the ball carrier, charge a rising
shot, and hear the crowd roar when the ball crosses the line.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, every
sound is synthesized live.

- **WASD / arrow keys** — move (you drive the player nearest the ball)
- **Shift** — sprint (drains stamina; ease off to recover)
- **Space** — pass to the best-placed teammate
- **Hold K, release** — shoot; longer hold, harder and higher
- **Click the pitch** — pass toward that spot
- **Enter** — kick off · **R** — play again after full time · **P** — pause

## What is in the game

- A complete match: kick-off, goals, goal kicks, a 2:00 clock and full time.
- Passing, pressing, shooting and stamina — shaping a move beats chasing the
  ball. Teammates make runs; opponents press in pairs and shoot in range.
- A pass that travels, a shot that rises with a shadow on the grass, and a
  crowd that bounces and cheers when a goal goes in.
- A marked pitch with penalty areas, arcs and corner flags, readable kits
  (orange Ember Coast vs teal Tidepool United), a ball that reads at speed,
  and a scoreboard with the clock.
- Original art, sounds, music and team names — nothing copied from a
  commercial game.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page and canvas |
| `game/src/main.js` | Match flow: phases, possession, goals, restarts |
| `game/src/config.js` | Pitch, teams, physics and timing constants |
| `game/src/players.js` | The footballers: movement, stamina, kits |
| `game/src/ai.js` | Team brains: pressing, runs, shooting decisions |
| `game/src/ball.js` | Ball physics: pace, bounce, rising shots |
| `game/src/pitch.js` | Drawing the pitch, goals and nets |
| `game/src/crowd.js` | The stands and their goal celebrations |
| `game/src/hud.js` | Scoreboard, clock, stamina, banners, screens |
| `game/src/audio.js` | Synthesized whistles, kicks, cheers and music |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/rng.js` | Seeded random and small helpers |
| `main.ts` | Hands the game in: writes `/output/dossier.json` |
