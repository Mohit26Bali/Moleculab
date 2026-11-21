import { HYDRIDE_BP } from "@/chem-data/boilingPoints";
import { lewis, type LewisStructure } from "./lewis";

/**
 * Hydrogen bonding (NCERT XI §4.10): donors and acceptors from a Lewis
 * structure, and how far period 2's hydrides lie above their group's trend.
 */

const STRONG = new Set(["N", "O", "F"]);

export interface HBondSites {
  structure: LewisStructure;
  /** Indices of H atoms bonded to N, O or F. */
  donors: number[];
  /** Indices of N, O or F atoms with at least one lone pair. */
  acceptors: number[];
  /** Can its molecules hydrogen-bond to each other? */
  selfBonds: boolean;
}

export function hBondSites(formula: string): HBondSites {
  const s = lewis(formula);
  const neighbour = (i: number) => s.bonds.filter((b) => b.a === i || b.b === i).map((b) => (b.a === i ? b.b : b.a));
  const donors = s.atoms.map((a, i) => ({ a, i })).filter(({ a, i }) => a.el === "H" && neighbour(i).some((n) => STRONG.has(s.atoms[n].el))).map(({ i }) => i);
  const acceptors = s.atoms.map((a, i) => ({ a, i })).filter(({ a }) => STRONG.has(a.el) && a.lone >= 2).map(({ i }) => i);
  return { structure: s, donors, acceptors, selfBonds: donors.length > 0 && acceptors.length > 0 };
}

export type HydrideGroup = keyof typeof HYDRIDE_BP;
export const HYDRIDE_GROUPS: HydrideGroup[] = [14, 15, 16, 17];

/** Least-squares line through periods 3–5 of a group, as bp = a + b × period. */
export function groupTrend(g: HydrideGroup): { a: number; b: number } {
  const pts = HYDRIDE_BP[g].filter((h) => h.period >= 3);
  const n = pts.length;
  const mx = pts.reduce((t, p) => t + p.period, 0) / n;
  const my = pts.reduce((t, p) => t + p.bpC, 0) / n;
  const b = pts.reduce((t, p) => t + (p.period - mx) * (p.bpC - my), 0) / pts.reduce((t, p) => t + (p.period - mx) ** 2, 0);
  return { a: my - b * mx, b };
}

/** The period-2 hydride's boiling point predicted from the trend, and the gap to the real one. */
export function extrapolate(g: HydrideGroup): { formula: string; predicted: number; actual: number; gap: number } {
  const { a, b } = groupTrend(g);
  const h = HYDRIDE_BP[g].find((x) => x.period === 2)!;
  const predicted = Math.round(a + 2 * b);
  return { formula: h.formula, predicted, actual: h.bpC, gap: h.bpC - predicted };
}
