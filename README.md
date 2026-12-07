[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Arik2779/rubiks-cube-solver-01-run-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Arik2779/rubiks-cube-solver-01-run-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

# Rubik's Cube solver — rubiks-cube-solver-01-run-20261206

A deterministic Rubik's Cube solver (Node 22, `node /bot/main.ts`) built on Herbert
Kociemba's two-phase algorithm as cubejs 1.3.2 implements it (`twophase.mjs` + `cube.mjs`,
MIT, see `NOTICE`). The house baseline takes the algorithm's first solution of at most 22
moves; this entry searches for shorter ones:

- **Phase A** — first solution under all 24 whole-cube orientations (`rot.mjs`) plus the
  inverse cube. Each orientation searches a different two-phase decomposition.
- **Phase B** — continued search on the cube and its inverse at maxLength 20 with a fixed
  20M-node budget each, keeping the shortest solution found.

Practice set: 10/10 solved, average 19.1 moves, score ~703,000 (house baseline two-phase
1.0.0: 585,405). The whole set runs in ~16 s on one CPU, well inside the 60 s wall.
The search counts nodes, never the clock, so two runs write byte-identical output.

Run locally: `MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts`
