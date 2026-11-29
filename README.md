# PYRE DUEL — Two-Player Fighting Game

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/IqbalRebel21/musecloe-fighting/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/IqbalRebel21/musecloe-fighting/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**PYRE DUEL** is an original two-player arena fighter for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): Bram, the Ember Brawler, meets Sera, the Gale Blade, on the broken ring of a mountain shrine at dusk. Two players share one keyboard and one screen; the first to two rounds takes the duel.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no build step — every file lives under `game/`.

| | Player 1 — BRAM | Player 2 — SERA |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab — fast, short | F | K |
| Round kick — slow, long | G | L |
| Special — costs a full meter | H (ember throw) | ; (gale lunge) |

Health bars, a 60-second clock and round orbs sit across the top; the meter under each bar fills as you land and block hits. A clean hit freezes the action for a few frames, throws sparks and shakes the ring; a blocked hit chips a little health. M mutes the synthesized sound, Enter starts a rematch.

## What makes the match-up learnable

Every move is data in `game/src/fighters.js` — startup, active frames, reach, damage, recovery — so the jab, kick and special genuinely differ: the jab is fast but short, the kick reaches far but recovers slowly, and the special spends the whole meter on a fireball (Bram) or a lunging slash (Sera). Rounds reward reading your opponent, not mashing.

## Layout

- `game/index.html` — the page; `game/style.css` — the page around the ring
- `game/src/main.js` — fixed-timestep loop, input, rematch
- `game/src/engine.js` — movement, hits, rounds, timer, hitstop, shake
- `game/src/fighters.js` — the two fighters and every move's data
- `game/src/render.js` — stage, fighters, HUD, sparks, banners
- `game/src/audio.js` — WebAudio synth: thuds, whooshes, bell, K.O. sting
- `game/src/shots.js` — the four frozen screenshot scenes (`?shot=1..4`)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
