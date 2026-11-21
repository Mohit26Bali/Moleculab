import { PAULING } from "@/chem-data/electronegativity";
import type { LewisStructure } from "./lewis";

/**
 * VSEPR (NCERT XI §4.4): electron domains around the central atom (each bonded
 * atom counts once, whatever the bond order; each lone pair once) spread as far
 * apart as possible. Lone pairs take the roomiest places: equatorial in a trigonal
 * bipyramid, opposite each other in an octahedron.
 */

export type Vec = [number, number, number];

export interface Shape {
  /** e.g. "AX3E" */
  notation: string;
  bonded: number;
  lonePairs: number;
  steric: number;
  electronGeometry: string;
  shape: string;
  /** Ideal angles between bonds, degrees (two for a trigonal bipyramid). */
  idealAngles: number[];
  /** Unit vectors: one per bonded neighbour (in the order of `neighbours`), and one per lone pair. */
  bondDirs: Vec[];
  lonePairDirs: Vec[];
  /** Indices of the bonded neighbours in the Lewis structure. */
  neighbours: number[];
}

const norm = (v: Vec): Vec => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const S3 = Math.sqrt(3) / 2;

/** Domain positions for each steric number, ordered so that lone pairs fill the first slots. */
const POSITIONS: Record<number, Vec[]> = {
  1: [[1, 0, 0]],
  2: [
    [1, 0, 0],
    [-1, 0, 0],
  ],
  3: [
    [0, 1, 0],
    [-S3, -0.5, 0],
    [S3, -0.5, 0],
  ],
  4: [
    norm([0, 1, 0]),
    norm([0.9428, -0.3333, 0]),
    norm([-0.4714, -0.3333, 0.8165]),
    norm([-0.4714, -0.3333, -0.8165]),
  ],
  // Equatorial slots first (lone pairs go there), then the two axial ones.
  5: [
    [1, 0, 0],
    [-0.5, 0, S3],
    [-0.5, 0, -S3],
    [0, 1, 0],
    [0, -1, 0],
  ],
  // A trans pair first (two lone pairs end up opposite), then the square.
  6: [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
};

const GEOMETRY = ["", "", "linear", "trigonal planar", "tetrahedral", "trigonal bipyramidal", "octahedral"];

const SHAPES: Record<string, { shape: string; angles: number[] }> = {
  AX2: { shape: "linear", angles: [180] },
  AX3: { shape: "trigonal planar", angles: [120] },
  AX2E: { shape: "bent", angles: [120] },
  AX4: { shape: "tetrahedral", angles: [109.5] },
  AX3E: { shape: "trigonal pyramidal", angles: [109.5] },
  AX2E2: { shape: "bent", angles: [109.5] },
  AX5: { shape: "trigonal bipyramidal", angles: [90, 120] },
  AX4E: { shape: "see-saw", angles: [90, 120] },
  AX3E2: { shape: "T-shaped", angles: [90] },
  AX2E3: { shape: "linear", angles: [180] },
  AX6: { shape: "octahedral", angles: [90] },
  AX5E: { shape: "square pyramidal", angles: [90] },
  AX4E2: { shape: "square planar", angles: [90] },
};

export function vsepr(s: LewisStructure): Shape {
  const c = s.centre;
  const neighbours = s.bonds.filter((b) => b.a === c || b.b === c).map((b) => (b.a === c ? b.b : b.a));
  const bonded = neighbours.length;
  const lonePairs = Math.floor(s.atoms[c].lone / 2);
  if (s.atoms.length === 2) {
    return { notation: "AX", bonded: 1, lonePairs, steric: 1 + lonePairs, electronGeometry: "—", shape: "linear (diatomic)", idealAngles: [], bondDirs: [[1, 0, 0]], lonePairDirs: [], neighbours };
  }
  const steric = bonded + lonePairs;
  const pos = POSITIONS[steric];
  if (!pos) throw new RangeError(`${s.formula}: steric number ${steric} is outside VSEPR's 2–6`);
  const notation = `AX${bonded > 1 ? bonded : ""}${lonePairs ? `E${lonePairs > 1 ? lonePairs : ""}` : ""}`;
  const known = SHAPES[notation];
  if (!known) throw new RangeError(`${s.formula}: no VSEPR shape for ${notation}`);
  // Lone pairs fill the first slots: for 5 and 6 those are the roomy ones (equatorial; a trans pair); for 3 and 4
  // every slot is equivalent, and the first points up, so NH₃ and H₂O appear as textbook pyramids and bent shapes.
  const lpFirst = steric >= 3;
  const lonePairDirs = lpFirst ? pos.slice(0, lonePairs) : pos.slice(steric - lonePairs);
  const bondDirs = lpFirst ? pos.slice(lonePairs) : pos.slice(0, steric - lonePairs);
  return { notation, bonded, lonePairs, steric, electronGeometry: GEOMETRY[steric], shape: known.shape, idealAngles: known.angles, bondDirs, lonePairDirs, neighbours };
}

export const angleBetween = (a: Vec, b: Vec) => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI;

/** Weight of a lone pair's contribution to the dipole, in electronegativity units: a stated model (makes NF₃ nearly non-polar, NH₃ strongly polar). */
export const LONE_PAIR_DIPOLE = 1;

/**
 * Net dipole by vector sum: each bond contributes (χ_outer − χ_centre) along the
 * bond (pointing to the more electronegative end); each lone pair LONE_PAIR_DIPOLE
 * along its direction. A model for *whether* a molecule is polar and for ranking,
 * not for debye values.
 */
export function netDipole(s: LewisStructure, shape: Shape = vsepr(s)): { vector: Vec; magnitude: number; polar: boolean } {
  const xc = PAULING[s.atoms[s.centre].el] ?? 2.5;
  const v: Vec = [0, 0, 0];
  shape.neighbours.forEach((n, i) => {
    const d = (PAULING[s.atoms[n].el] ?? 2.5) - xc;
    const b = shape.bondDirs[i];
    for (let k = 0; k < 3; k++) v[k] += d * b[k];
  });
  for (const lp of shape.lonePairDirs) for (let k = 0; k < 3; k++) v[k] += LONE_PAIR_DIPOLE * lp[k];
  const magnitude = Math.hypot(...v);
  return { vector: v, magnitude, polar: magnitude > 0.05 };
}
