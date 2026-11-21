import { lewis, type LewisStructure } from "@/chem-engine/bonding/lewis";
import { netDipole, vsepr, type Shape, type Vec } from "@/chem-engine/bonding/vsepr";
import type { Outer } from "@/components/chem/Molecule3D";

export interface Model {
  structure: LewisStructure;
  shape: Shape;
  centre: string;
  outer: Outer[];
  lonePairs: Vec[];
  dipole: { vector: Vec; magnitude: number; polar: boolean };
}

/** Everything the 3D viewer and the shape panels need for a single-centre molecule. */
export function modelFor(formula: string): Model {
  const s = lewis(formula);
  const shape = vsepr(s);
  const order = (n: number) => s.bonds.find((b) => (b.a === s.centre && b.b === n) || (b.b === s.centre && b.a === n))?.order ?? 1;
  return {
    structure: s,
    shape,
    centre: s.atoms[s.centre].el,
    outer: shape.neighbours.map((n, i) => ({ el: s.atoms[n].el, dir: shape.bondDirs[i], order: order(n) })),
    lonePairs: shape.lonePairDirs,
    dipole: netDipole(s, shape),
  };
}

/** Single-centre molecules and ions for the shape bench (no H on an outer atom, no second centre). */
export const SHAPE_LIBRARY = ["BeCl2", "CO2", "HCN", "BF3", "SO2", "SO3", "CO3^2-", "NO3-", "O3", "CH4", "NH3", "H2O", "H2S", "PH3", "NH4+", "H3O+", "CCl4", "CHCl3", "NF3", "PCl3", "SO4^2-", "PCl5", "SF4", "ClF3", "XeF2", "I3-", "SF6", "XeF4"];
