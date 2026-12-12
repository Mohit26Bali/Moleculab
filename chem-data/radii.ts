/**
 * Atomic and ionic radii, in pm. Four different measurements, kept in four
 * separate tables and never mixed in one series (lesson 3.3):
 *
 * - COVALENT: half the distance between two bonded atoms. Source: Cordero et al.,
 *   "Covalent radii revisited", Dalton Trans. 2008, 2832. Single-bond values; for
 *   C the sp³ value; for Mn, Fe, Co the low-spin values. Values match the paper's table.
 * - NCERT_ATOMIC: NCERT's printed "atomic radius" (Class XI Table 3.6; Ga from the
 *   p-block chapter; Zr and Hf from Class XII's d-block chapter). NCERT uses the
 *   metallic radius for metals and the covalent radius for non-metals, and says so;
 *   `kind` records which. Table 3.6's values checked against the 2026-27 reprint;
 *   Zr 160 and Hf 159 checked in NCERT XII Ch. 4; Ga 135 is the older XI p-block table.
 * - VAN_DER_WAALS: half the closest distance between atoms that touch but don't bond.
 *   Source: Bondi, J. Phys. Chem. 1964, 68, 441; Mantina et al., J. Phys. Chem. A
 *   2009, 113, 5806 for the main-group elements Bondi lacks (Be, Ca, Sr, Ba, Rb, Cs,
 *   Al, Ga, Ge, As, Sb). Cross-checked against PubChem by scripts/verify-periodic-data.
 * - IONIC: Shannon, Acta Cryst. 1976, A32, 751, effective ionic radii at coordination
 *   number 6 (high-spin where it matters). Ionic radii depend on coordination number;
 *   the *order* within a series doesn't. Values match the paper's table.
 */

export const COVALENT_RADIUS_PM: Readonly<Record<string, number>> = {
  H: 31, He: 28, Li: 128, Be: 96, B: 84, C: 76, N: 71, O: 66, F: 57, Ne: 58,
  Na: 166, Mg: 141, Al: 121, Si: 111, P: 107, S: 105, Cl: 102, Ar: 106,
  K: 203, Ca: 176, Sc: 170, Ti: 160, V: 153, Cr: 139, Mn: 139, Fe: 132, Co: 126, Ni: 124, Cu: 132, Zn: 122,
  Ga: 122, Ge: 120, As: 119, Se: 120, Br: 120, Kr: 116,
  Rb: 220, Sr: 195, Zr: 175, I: 139, Xe: 140, Cs: 244, Ba: 215, Hf: 175,
};

export type NcertRadiusKind = "metallic" | "covalent";

export const NCERT_ATOMIC_RADIUS_PM: Readonly<Record<string, { pm: number; kind: NcertRadiusKind }>> = {
  Li: { pm: 152, kind: "metallic" },
  Be: { pm: 111, kind: "metallic" },
  B: { pm: 88, kind: "covalent" },
  C: { pm: 77, kind: "covalent" },
  N: { pm: 74, kind: "covalent" },
  O: { pm: 66, kind: "covalent" },
  F: { pm: 64, kind: "covalent" },
  Na: { pm: 186, kind: "metallic" },
  Mg: { pm: 160, kind: "metallic" },
  Al: { pm: 143, kind: "metallic" },
  Si: { pm: 117, kind: "covalent" },
  P: { pm: 110, kind: "covalent" },
  S: { pm: 104, kind: "covalent" },
  Cl: { pm: 99, kind: "covalent" },
  K: { pm: 231, kind: "metallic" },
  Rb: { pm: 244, kind: "metallic" },
  Cs: { pm: 262, kind: "metallic" },
  Br: { pm: 114, kind: "covalent" },
  I: { pm: 133, kind: "covalent" },
  Ga: { pm: 135, kind: "metallic" },
  Zr: { pm: 160, kind: "metallic" },
  Hf: { pm: 159, kind: "metallic" },
};

export const VAN_DER_WAALS_RADIUS_PM: Readonly<Record<string, number>> = {
  H: 120, He: 140, Li: 182, Be: 153, B: 192, C: 170, N: 155, O: 152, F: 147, Ne: 154,
  Na: 227, Mg: 173, Al: 184, Si: 210, P: 180, S: 180, Cl: 175, Ar: 188,
  K: 275, Ca: 231, Ni: 163, Cu: 140, Zn: 139, Ga: 187, Ge: 211, As: 185, Se: 190, Br: 185, Kr: 202,
  Rb: 303, Sr: 249, I: 198, Xe: 216, Cs: 343, Ba: 268,
};

export interface Ion {
  /** e.g. "Na+", "O2-" */
  id: string;
  symbol: string;
  charge: number;
  pm: number;
}

const ion = (symbol: string, charge: number, pm: number): Ion => ({ id: `${symbol}${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "+" : "-"}`, symbol, charge, pm });

export const IONIC_RADIUS_PM: readonly Ion[] = [
  ion("Li", 1, 76), ion("Na", 1, 102), ion("K", 1, 138), ion("Rb", 1, 152), ion("Cs", 1, 167),
  ion("Be", 2, 45), ion("Mg", 2, 72), ion("Ca", 2, 100), ion("Sr", 2, 118), ion("Ba", 2, 135),
  ion("Al", 3, 53.5), ion("Ga", 3, 62), ion("Ag", 1, 115),
  ion("O", -2, 140), ion("S", -2, 184), ion("Se", -2, 198),
  ion("F", -1, 133), ion("Cl", -1, 181), ion("Br", -1, 196), ion("I", -1, 220),
];

/** NCERT's own printed ionic radii (Pauling's older values), quoted in the text of Ch. 3 (checked). */
export const NCERT_IONIC_RADIUS_PM: Readonly<Record<string, number>> = { "Na+": 95, "F-": 136 };

export function ionRadius(id: string): Ion {
  const i = IONIC_RADIUS_PM.find((x) => x.id === id);
  if (!i) throw new Error(`No ionic radius for '${id}'`);
  return i;
}
