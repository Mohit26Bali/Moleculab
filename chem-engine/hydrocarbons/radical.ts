import { canonicalForm } from "@/chem-engine/organic/isomers";
import { neighbours, withHydrogens, type Molecule } from "@/chem-engine/organic/molecule";

/**
 * Reactions of alkanes (NCERT 9.2.4).
 *
 * Monohalogenation by free radicals: every H can be replaced, so the product
 * share is (number of equivalent H) × (relative reactivity of that kind of H).
 * Hydrogens are equivalent when replacing either gives the same compound.
 *
 * FLAG: relative reactivities per H at about 25 °C, typical textbook values:
 * chlorination 1° : 2° : 3° = 1 : 3.8 : 5; bromination (127 °C) 1 : 82 : 1600.
 */

export type Halogen = "Cl" | "Br";
export type HKind = "primary" | "secondary" | "tertiary";
export const REACTIVITY: Record<Halogen, Record<HKind, number>> = {
  Cl: { primary: 1, secondary: 3.8, tertiary: 5 },
  Br: { primary: 1, secondary: 82, tertiary: 1600 },
};

export interface HalogenationProduct {
  molecule: Molecule;
  /** Carbons whose H give this product. */
  carbons: number[];
  hCount: number;
  kind: HKind;
  factor: number;
  /** hCount × factor */
  weight: number;
  percent: number;
  /** Share if every H were equally reactive. */
  statistical: number;
}

export class AlkaneError extends Error {}

const kindOf = (m: Molecule, c: number): HKind => {
  const k = neighbours(m, c).filter((n) => m.atoms[n.atom].el === "C").length;
  return k >= 3 ? "tertiary" : k === 2 ? "secondary" : "primary";
};

/** Every monohalogenated product of an alkane, with its expected percentage. */
export function monohalogenation(m: Molecule, x: Halogen): HalogenationProduct[] {
  if (m.atoms.some((a) => a.el !== "C") || m.bonds.some((b) => b.order > 1)) throw new AlkaneError("Give an alkane: carbons and single bonds only.");
  if (m.bonds.length >= m.atoms.length) throw new AlkaneError("Rings aren't handled here: try an open-chain alkane.");
  const groups = new Map<string, HalogenationProduct>();
  m.atoms.forEach((a, c) => {
    if (!a.h) return;
    const p: Molecule = { atoms: [...m.atoms.map((q) => ({ ...q })), { el: x, h: 0 }], bonds: [...m.bonds.map((b) => ({ ...b })), { a: c, b: m.atoms.length, order: 1 }] };
    const key = canonicalForm(p);
    const kind = kindOf(m, c);
    const g = groups.get(key);
    if (g) {
      g.carbons.push(c);
      g.hCount += a.h;
    } else groups.set(key, { molecule: withHydrogens(p), carbons: [c], hCount: a.h, kind, factor: REACTIVITY[x][kind], weight: 0, percent: 0, statistical: 0 });
  });
  const list = [...groups.values()];
  const totalH = list.reduce((t, g) => t + g.hCount, 0);
  for (const g of list) g.weight = g.hCount * g.factor;
  const total = list.reduce((t, g) => t + g.weight, 0);
  for (const g of list) {
    g.percent = (g.weight / total) * 100;
    g.statistical = (g.hCount / totalH) * 100;
  }
  return list.sort((a, b) => b.percent - a.percent);
}

/** Balanced combustion of CₙH₂ₙ₊₂ with whole-number coefficients. */
export function combustionEquation(n: number): { alkane: number; o2: number; co2: number; h2o: number } {
  const o2 = (3 * n + 1) / 2;
  const k = Number.isInteger(o2) ? 1 : 2;
  return { alkane: k, o2: o2 * k, co2: n * k, h2o: (n + 1) * k };
}

/**
 * Standard enthalpies of combustion of the straight-chain alkanes, kJ mol⁻¹.
 * C1–C5 and C8 are NCERT XI Appendix VI (pentane as the gas, as NCERT lists it;
 * the liquid is −3509). FLAG: hexane and heptane (liquids) are CRC values. VERIFY.
 */
export const COMBUSTION_KJ: Record<number, number> = { 1: -890, 2: -1560, 3: -2220, 4: -2878, 5: -3537, 6: -4163, 7: -4817, 8: -5471 };

/** Ways one alkane CₙH₂ₙ₊₂ can crack into a smaller alkane and an alkene (at least C₂ for the alkene). */
export function crackings(n: number): { alkane: number; alkene: number }[] {
  const out: { alkane: number; alkene: number }[] = [];
  for (let alkene = 2; alkene <= n - 1; alkene++) out.push({ alkane: n - alkene, alkene });
  return out;
}
