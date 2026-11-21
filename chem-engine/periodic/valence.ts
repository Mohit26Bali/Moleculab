import { ELEMENTS } from "./table";

/**
 * Typical valence from the group (NCERT XI §3.7.2), and the formula two typical
 * valences give. "Typical" is the honest word: many elements have more than one
 * common valence (C in CO and CO₂, S in SO₂ and SO₃), and the predictor says so.
 */

const bySymbol = (s: string) => {
  const e = ELEMENTS.find((x) => x.symbol === s);
  if (!e) throw new Error(`Unknown element '${s}'`);
  return e;
};

/** Groups 1, 2, 13 → the group number (13 → 3); groups 14–17 → 18 − group; group 18 → 0. */
export function typicalValence(symbol: string): number {
  const g = bySymbol(symbol).group;
  if (g === null || (g >= 3 && g <= 12)) throw new RangeError(`${symbol}: d- and f-block elements have several valences; there is no single typical one`);
  if (symbol === "H") return 1;
  if (g <= 2) return g;
  if (g === 13) return 3;
  return 18 - g;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const sub = (n: number) => (n === 1 ? "" : String(n));

/** Formula from two typical valences (metal or less electronegative element first): swap and cancel. */
export function typicalFormula(a: string, b: string): { formula: string; working: string } {
  const va = typicalValence(a);
  const vb = typicalValence(b);
  if (!va || !vb) throw new RangeError("A noble gas has valence 0: no typical compound");
  const g = gcd(va, vb);
  const na = vb / g;
  const nb = va / g;
  return { formula: `${a}${sub(na)}${b}${sub(nb)}`, working: `${a} valence ${va}, ${b} valence ${vb}: swap and cancel → ${a}${sub(na)}${b}${sub(nb)}` };
}

/** Pairs where the "typical" formula is only one of several common ones. */
const OTHERS: Record<string, string[]> = {
  "C O": ["CO", "CO2"],
  "S O": ["SO2", "SO3"],
  "P Cl": ["PCl3", "PCl5"],
  "N O": ["N2O", "NO", "NO2", "N2O5"],
  "P O": ["P4O6", "P4O10"],
};

export function otherFormulas(a: string, b: string): string[] {
  return OTHERS[`${a} ${b}`] ?? [];
}

/**
 * Oxidation-state range for a p-block group: from (group − 10) down to (group − 18).
 * The negative end applies only to non-metals and metalloids of groups 14–17:
 * metals (and group 13) form no anions. F and O are the exceptions: nothing is
 * more electronegative than F, so it is only −1; O reaches +2 only in OF₂.
 */
export function oxidationRange(symbol: string): { max: number; min: number } {
  const e = bySymbol(symbol);
  const g = e.group;
  if (g === null || g < 13 || g > 17) throw new RangeError(`${symbol}: the (group − 10) to (group − 18) range is for p-block groups 13–17`);
  if (symbol === "F") return { max: 0, min: -1 };
  if (symbol === "O") return { max: 2, min: -2 };
  const negative = g >= 14 && e.character !== "metal";
  return { max: g - 10, min: negative ? g - 18 : 0 };
}

/** The diagonal relationship: second-period elements resembling the next group's third-period element. */
export const DIAGONAL_PAIRS: [string, string][] = [
  ["Li", "Mg"],
  ["Be", "Al"],
  ["B", "Si"],
];
