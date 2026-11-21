import { ATOMIC_MASS, isElement } from "@/chem-data/atomicMasses";
import { molarMass, parseFormula } from "./formula";

/**
 * Percentage composition, and working back from percentages to empirical
 * and molecular formulas (NCERT Class XI Ch. 1).
 */

export interface PercentRow {
  element: string;
  percent: number;
}

/** Mass percent of each element in a compound. */
export function percentComposition(formula: string): { element: string; count: number; mass: number; percent: number }[] {
  const { elements } = parseFormula(formula);
  const M = molarMass(formula);
  return Object.entries(elements).map(([element, count]) => {
    const mass = count * ATOMIC_MASS[element];
    return { element, count, mass, percent: (100 * mass) / M };
  });
}

/** Writes element counts in Hill order (C, then H, then alphabetical; alphabetical if there's no carbon). */
export function hillFormula(counts: Record<string, number>): string {
  const els = Object.keys(counts).filter((e) => counts[e] > 0);
  const order = els.includes("C") ? ["C", ...(els.includes("H") ? ["H"] : []), ...els.filter((e) => e !== "C" && e !== "H").sort()] : [...els].sort();
  return order.map((e) => `${e}${counts[e] === 1 ? "" : counts[e]}`).join("");
}

/**
 * Carbon compounds in Hill order (CH₂Cl, C₂H₄Cl₂, as NCERT writes organic
 * formulas); anything else keeps the order its elements were given in
 * (CuSO₄, not Hill's alphabetical CuO₄S).
 */
export function writeFormula(counts: Record<string, number>): string {
  if ("C" in counts) return hillFormula(counts);
  return Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([e, n]) => `${e}${n === 1 ? "" : n}`)
    .join("");
}

export const WHOLE_NUMBER_TOLERANCE = 0.1;
export const MAX_MULTIPLIER = 6;

export interface MultiplierTrial {
  k: number;
  scaled: number[];
  fits: boolean;
}

/**
 * Finds the smallest multiplier k (1–6) that turns every ratio into a whole
 * number, allowing each scaled value to be within ±0.1 of a whole number
 * (lab data is never exact: 1.98 → 2, 1.49 × 2 = 2.98 → 3). Returns every
 * trial, so a lesson can show the search; `k` is null if nothing fits.
 */
export function wholeNumberRatio(ratios: number[], tolerance = WHOLE_NUMBER_TOLERANCE): { k: number | null; whole: number[] | null; trials: MultiplierTrial[] } {
  const trials: MultiplierTrial[] = [];
  for (let k = 1; k <= MAX_MULTIPLIER; k++) {
    const scaled = ratios.map((r) => r * k);
    const fits = scaled.every((x) => Math.abs(x - Math.round(x)) <= tolerance && Math.round(x) >= 1);
    trials.push({ k, scaled, fits });
    if (fits) return { k, whole: scaled.map(Math.round), trials };
  }
  return { k: null, whole: null, trials };
}

export interface EmpiricalRow {
  element: string;
  percent: number;
  /** Grams in a 100 g sample. */
  grams: number;
  moles: number;
  /** moles ÷ the smallest moles. */
  ratio: number;
}

export type EmpiricalResult =
  | { ok: true; rows: EmpiricalRow[]; percentTotal: number; k: number; trials: MultiplierTrial[]; subscripts: Record<string, number>; formula: string }
  | { ok: false; rows: EmpiricalRow[]; percentTotal: number; trials: MultiplierTrial[]; message: string };

/**
 * % → grams in a 100 g sample → moles → ÷ smallest → smallest whole-number
 * multiplier → empirical formula.
 */
export function empiricalFromPercent(input: PercentRow[]): EmpiricalResult {
  for (const r of input) {
    if (!isElement(r.element)) throw new Error(`Unknown element '${r.element}'.`);
    if (!(r.percent > 0)) throw new Error(`Give ${r.element} a percentage above zero.`);
    if (!(r.percent <= 100)) throw new Error(`A mass percentage can't be more than 100 (${r.element}).`);
  }
  if (new Set(input.map((r) => r.element)).size !== input.length) throw new Error("Each element should appear once.");

  const percentTotal = input.reduce((a, r) => a + r.percent, 0);
  const withMoles = input.map((r) => ({ element: r.element, percent: r.percent, grams: r.percent, moles: r.percent / ATOMIC_MASS[r.element] }));
  const smallest = Math.min(...withMoles.map((r) => r.moles));
  const rows: EmpiricalRow[] = withMoles.map((r) => ({ ...r, ratio: r.moles / smallest }));

  const { k, whole, trials } = wholeNumberRatio(rows.map((r) => r.ratio));
  if (k === null || whole === null) {
    return { ok: false, rows, percentTotal, trials, message: `No multiplier up to ×${MAX_MULTIPLIER} gives whole numbers. Check the data: do the percentages add up to 100?` };
  }
  const subscripts = Object.fromEntries(rows.map((r, i) => [r.element, whole[i]]));
  return { ok: true, rows, percentTotal, k, trials, subscripts, formula: writeFormula(subscripts) };
}

/** Molecular formula = (empirical formula) × n, where n = molar mass ÷ empirical formula mass, which must be (close to) a whole number. */
/** Far above any molecule in the course; keeps the molecular formula (and its drawing) a sensible size. */
export const MAX_MOLAR_MASS = 10000;

export function molecularFromEmpirical(empirical: string, molarMassGPerMol: number, tolerance = WHOLE_NUMBER_TOLERANCE): { n: number; empiricalMass: number; formula: string } {
  if (!(molarMassGPerMol > 0 && molarMassGPerMol <= MAX_MOLAR_MASS)) throw new Error(`Give a molar mass between 0 and ${MAX_MOLAR_MASS} g mol⁻¹.`);
  const empiricalMass = molarMass(empirical);
  const exactN = molarMassGPerMol / empiricalMass;
  const n = Math.round(exactN);
  if (n < 1 || Math.abs(exactN - n) > tolerance) {
    throw new Error(`${molarMassGPerMol} ÷ ${empiricalMass.toFixed(2)} = ${exactN.toFixed(2)}, not a whole number: the molar mass doesn't fit this empirical formula.`);
  }
  const counts = Object.fromEntries(Object.entries(parseFormula(empirical).elements).map(([e, c]) => [e, c * n]));
  return { n, empiricalMass, formula: writeFormula(counts) };
}
