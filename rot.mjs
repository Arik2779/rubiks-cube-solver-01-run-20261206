// Whole-cube rotations as cubie permutations, for trying the two-phase solver under every
// orientation of the cube. The solver's phase-1 subgroup is tied to the U/D axis, so the same
// cube relabelled under a different axis searches a different decomposition and usually finds
// a shorter first solution. Relabelling a state C by a rotation rho gives C' = [rho^-1][C][rho]
// (apply rho^-1, then C, then rho); a solution S' for C' maps back move by move, each move on
// face f' becoming the same-power move on face rho^-1(f'). All 24 rotations are generated from
// the choice of which face goes to U and which to F; the third axis follows from handedness.
// Pure and deterministic: no clock, no randomness, no I/O.

import { Cube } from './cube.mjs';

export const FACES = 'URFDLB';

// Face direction vectors in (x, y, z) = (R, U, F): U +y, D -y, R +x, L -x, F +z, B -z.
const VEC = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const OPP = [3, 4, 5, 0, 1, 2];
const faceOfVec = (v) => VEC.findIndex((w) => w[0] === v[0] && w[1] === v[1] && w[2] === v[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** All 24 rotations as face permutations rho[oldFace] = newFace. */
export function rotations() {
  const out = [];
  for (let u = 0; u < 6; u++) {
    for (let f = 0; f < 6; f++) {
      if (f === u || f === OPP[u]) continue;
      // (R, U, F) is right-handed, so the R image is U x F of the images.
      const r = faceOfVec(cross(VEC[u], VEC[f]));
      const rho = new Array(6);
      rho[u] = 0; rho[OPP[u]] = 3;
      rho[f] = 2; rho[OPP[f]] = 5;
      rho[r] = 1; rho[OPP[r]] = 4;
      out.push(rho);
    }
  }
  return out;
}

// Corner slots in the model's order, as face triples; edge slots likewise.
const CORNER_FACES = [
  [0, 1, 2], [0, 2, 4], [0, 4, 5], [0, 5, 1], [3, 2, 1], [3, 4, 2], [3, 5, 4], [3, 1, 5],
];
const EDGE_FACES = [
  [0, 1], [0, 2], [0, 4], [0, 5], [3, 1], [3, 2], [3, 4], [3, 5], [2, 1], [2, 4], [5, 4], [5, 1],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const fidx = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [fidx('U', 9), fidx('R', 1), fidx('F', 3)], [fidx('U', 7), fidx('F', 1), fidx('L', 3)],
  [fidx('U', 1), fidx('L', 1), fidx('B', 3)], [fidx('U', 3), fidx('B', 1), fidx('R', 3)],
  [fidx('D', 3), fidx('F', 9), fidx('R', 7)], [fidx('D', 1), fidx('L', 9), fidx('F', 7)],
  [fidx('D', 7), fidx('B', 9), fidx('L', 7)], [fidx('D', 9), fidx('R', 9), fidx('B', 7)],
];
const EDGE_FACELET = [
  [fidx('U', 6), fidx('R', 2)], [fidx('U', 8), fidx('F', 2)], [fidx('U', 4), fidx('L', 2)], [fidx('U', 2), fidx('B', 2)],
  [fidx('D', 6), fidx('R', 8)], [fidx('D', 2), fidx('F', 8)], [fidx('D', 4), fidx('L', 8)], [fidx('D', 8), fidx('B', 8)],
  [fidx('F', 6), fidx('R', 4)], [fidx('F', 4), fidx('L', 6)], [fidx('B', 6), fidx('L', 4)], [fidx('B', 4), fidx('R', 6)],
];
const slotOfFaces = (faces, table) =>
  table.findIndex((t) => t.length === faces.length && t.every((x) => faces.includes(x)));
const faceOfFacelet = (p) => (p / 9) | 0;

/**
 * The rotation cube for face permutation rho: the cubie permutation that moves every piece
 * from its slot to the slot its faces rotate to. Corner twist is the index of the facelet
 * carrying the piece's U/D colour; edge flip is whether that colour sits on the slot's
 * primary (U/D, or F/B for middle-slice) facelet.
 */
export function rotationCube(rho) {
  const R = new Cube();
  for (let i = 0; i < 8; i++) {
    const j = slotOfFaces(CORNER_FACES[i].map((f) => rho[f]), CORNER_FACES);
    R.cp[j] = i;
    const target = rho[FACES.indexOf(CORNER_COLOR[i][0])];
    R.co[j] = CORNER_FACELET[j].findIndex((p) => faceOfFacelet(p) === target);
  }
  for (let i = 0; i < 12; i++) {
    const j = slotOfFaces(EDGE_FACES[i].map((f) => rho[f]), EDGE_FACES);
    R.ep[j] = i;
    const target = rho[FACES.indexOf(EDGE_COLOR[i][0])];
    R.eo[j] = faceOfFacelet(EDGE_FACELET[j][0]) === target ? 0 : 1;
  }
  return R;
}

/** The inverse of a cubie state. */
export function inverseCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = c.eo[i]; }
  return inv;
}

/**
 * Conjugate cube C by rotation X: [X][C][X^-1] (apply X, then C, then X^-1). With X = R^-1
 * this relabels C under rho: C' = [R^-1][C][R]. (Cube.multiply applies its argument first,
 * then the receiver, so X.clone().multiply(C).multiply(X^-1) composes in that order.)
 */
export function conjugate(C, X) {
  const Xinv = inverseCube(X);
  return X.clone().cornerMultiply(C).edgeMultiply(C).cornerMultiply(Xinv).edgeMultiply(Xinv);
}

/** Map a solution for the relabelled cube back to the original: face f' -> rho^-1(f'), same power. */
export function mapMovesBack(moves, rho) {
  const rhoInv = new Array(6);
  for (let f = 0; f < 6; f++) rhoInv[rho[f]] = f;
  return moves.map((m) => rhoInv[(m / 3) | 0] * 3 + (m % 3));
}
