import type { Vec } from "@/chem-engine/bonding/vsepr";
import type { Atom3D, Bond3D, Lobe3D } from "@/components/chem/Model3D";

/**
 * 3D models of ethane, ethene and ethyne for lesson 4.5, with their unhybridised
 * p orbitals and π bonds as lobes. Geometry is idealised (sp³ 109.5°, sp² 120°,
 * sp 180°; the C–C bond shortening with bond order), in the viewer's model units.
 */
export interface Hydrocarbon {
  atoms: Atom3D[];
  bonds: Bond3D[];
  /** Unhybridised p orbitals before they overlap (a dumbbell on each carbon). */
  pOrbitals: Lobe3D[];
  /** The π bonds they make (above and below the σ axis). */
  piBonds: Lobe3D[];
}

const P = "#f97316";
const at = (p: Vec, d: Vec, k: number): Vec => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];

function dumbbell(origin: Vec, axis: Vec): Lobe3D[] {
  return [1, -1].map((s) => ({ centre: at(origin, axis, 0.38 * s), axis: [axis[0] * s, axis[1] * s, axis[2] * s] as Vec, halfLength: 0.34, width: 9, colour: P, opacity: 0.3 }));
}

function piPair(c1: Vec, c2: Vec, normal: Vec): Lobe3D[] {
  const mid: Vec = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, (c1[2] + c2[2]) / 2];
  return [1, -1].map((s) => ({ centre: at(mid, normal, 0.46 * s), axis: [1, 0, 0] as Vec, halfLength: 0.62, width: 11, colour: P, opacity: 0.4 }));
}

export function ethane(): Hydrocarbon {
  const c1: Vec = [-0.72, 0, 0];
  const c2: Vec = [0.72, 0, 0];
  const d1: Vec[] = [
    [-0.333, 0.943, 0],
    [-0.333, -0.471, 0.816],
    [-0.333, -0.471, -0.816],
  ];
  const d2: Vec[] = d1.map(([x, y, z]) => [-x, -y, -z]);
  const atoms: Atom3D[] = [{ el: "C", pos: c1 }, { el: "C", pos: c2 }, ...d1.map((d) => ({ el: "H", pos: at(c1, d, 0.9) })), ...d2.map((d) => ({ el: "H", pos: at(c2, d, 0.9) }))];
  const bonds: Bond3D[] = [{ a: 0, b: 1, order: 1 }, ...[2, 3, 4].map((b) => ({ a: 0, b, order: 1 })), ...[5, 6, 7].map((b) => ({ a: 1, b, order: 1 }))];
  return { atoms, bonds, pOrbitals: [], piBonds: [] };
}

export function ethene(): Hydrocarbon {
  const c1: Vec = [-0.62, 0, 0];
  const c2: Vec = [0.62, 0, 0];
  const s = Math.sqrt(3) / 2;
  const atoms: Atom3D[] = [
    { el: "C", pos: c1 },
    { el: "C", pos: c2 },
    { el: "H", pos: at(c1, [-0.5, s, 0], 0.9) },
    { el: "H", pos: at(c1, [-0.5, -s, 0], 0.9) },
    { el: "H", pos: at(c2, [0.5, s, 0], 0.9) },
    { el: "H", pos: at(c2, [0.5, -s, 0], 0.9) },
  ];
  const bonds: Bond3D[] = [
    { a: 0, b: 1, order: 2 },
    { a: 0, b: 2, order: 1 },
    { a: 0, b: 3, order: 1 },
    { a: 1, b: 4, order: 1 },
    { a: 1, b: 5, order: 1 },
  ];
  const z: Vec = [0, 0, 1];
  return { atoms, bonds, pOrbitals: [...dumbbell(c1, z), ...dumbbell(c2, z)], piBonds: piPair(c1, c2, z) };
}

export function ethyne(): Hydrocarbon {
  const c1: Vec = [-0.58, 0, 0];
  const c2: Vec = [0.58, 0, 0];
  const atoms: Atom3D[] = [
    { el: "C", pos: c1 },
    { el: "C", pos: c2 },
    { el: "H", pos: [-1.45, 0, 0] },
    { el: "H", pos: [1.45, 0, 0] },
  ];
  const bonds: Bond3D[] = [
    { a: 0, b: 1, order: 3 },
    { a: 0, b: 2, order: 1 },
    { a: 1, b: 3, order: 1 },
  ];
  const y: Vec = [0, 1, 0];
  const z: Vec = [0, 0, 1];
  return { atoms, bonds, pOrbitals: [...dumbbell(c1, y), ...dumbbell(c1, z), ...dumbbell(c2, y), ...dumbbell(c2, z)], piBonds: [...piPair(c1, c2, y), ...piPair(c1, c2, z)] };
}

export const HYDROCARBONS = { C2H6: ethane, C2H4: ethene, C2H2: ethyne } as const;
