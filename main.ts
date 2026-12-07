// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
//
// Strategy: Herbert Kociemba's two-phase algorithm (the kit's twophase.mjs, cubejs 1.3.2),
// beaten by searching for SHORTER solutions than its first one:
//   Phase A — first solution under all 24 whole-cube orientations plus the inverse cube
//             (maxLength 22, first=true). Each orientation searches a different two-phase
//             decomposition; the best first solution wins.
//   Phase B — continued search (first=false) on the original and inverse cubes at
//             maxLength 20 with a fixed 20M-node budget each, keeping the shortest found.
//   Safety net — if somehow nothing was found, a plain first solution at maxLength 22.
// Every produced solution is verified by replaying it on the cube before writing; an
// unverified solution is never written (the instance would score 0 either way, but a
// wrong solution is worse than none).
//
// Deterministic: the search counts nodes, never the clock; no randomness, no environment
// reads beyond the input/output dirs. Two runs on the same set write byte-identical output.
// Node budget for the whole set is bounded (phase A <= 25 x 8M, phase B 2 x 20M per cube),
// so the run finishes well inside the 60 s wall on 1 CPU.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotations, rotationCube, inverseCube, conjugate, mapMovesBack } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Node budgets (deterministic; the search never reads the clock).
const PHASE_A_NODES = 8000000; // per first-solution call (worst seen on practice: 2.6M)
const PHASE_B_NODES = 20000000; // per continued-search call (all practice gains land <= 19.6M)
const PHASE_B_MAXLEN = 20;
const FALLBACK_NODES = 50000000;

const invMove = (m) => {
  const f = (m / 3) | 0;
  const p = m % 3;
  return f * 3 + (p === 1 ? 1 : 2 - p);
};
const invMoves = (ms) => ms.map(invMove).reverse();

initTables();
const ROTS = rotations();
const ROT_CUBES = ROTS.map(rotationCube);
const ROT_INVS = ROT_CUBES.map(inverseCube);

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  const consider = (moves) => {
    if (moves && (!best || moves.length < best.length)) {
      // Verify by replay before accepting: a solution that does not solve scores 0.
      if (cube.clone().apply(moves).isSolved()) best = moves;
    }
  };

  // Phase A: first solution under every orientation, plus the inverse cube.
  for (let oi = 0; oi < 24; oi++) {
    const relabelled = conjugate(cube, ROT_INVS[oi]);
    const { moves } = solve(relabelled, { maxLength: 22, nodes: PHASE_A_NODES, first: true });
    if (moves) consider(mapMovesBack(moves, ROTS[oi]));
  }
  const inv = inverseCube(cube);
  const rInv = solve(inv, { maxLength: 22, nodes: PHASE_A_NODES, first: true });
  if (rInv.moves) consider(invMoves(rInv.moves));

  // Phase B: keep searching for shorter solutions on the cube and its inverse.
  const b1 = solve(cube, { maxLength: PHASE_B_MAXLEN, nodes: PHASE_B_NODES });
  if (b1.moves) consider(b1.moves);
  const b2 = solve(inv, { maxLength: PHASE_B_MAXLEN, nodes: PHASE_B_NODES });
  if (b2.moves) consider(invMoves(b2.moves));

  // Safety net: a plain first solution, so no instance is ever left unanswered.
  if (!best) {
    const fb = solve(cube, { maxLength: 22, nodes: FALLBACK_NODES, first: true });
    if (fb.moves) consider(fb.moves);
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
