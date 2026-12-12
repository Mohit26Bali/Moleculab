import { empiricalFromPercent, type EmpiricalResult } from "@/chem-engine/basic-concepts/composition";
import { parseFormula } from "@/chem-engine/basic-concepts/formula";

/**
 * Quantitative analysis of organic compounds (NCERT 8.10). Masses use NCERT's
 * rounded values (C 12, H 1, N 14, O 16, S 32, Cl 35.5, Br 80, I 127, Ag 108,
 * Ba 137) so the worked answers match the book. Worked numbers checked against NCERT 8.10.
 */

const M = { C: 12, H: 1, N: 14, O: 16, S: 32, Cl: 35.5, Br: 80, I: 127, Ag: 108, Ba: 137 } as const;
export const M_CO2 = M.C + 2 * M.O;
export const M_H2O = 2 * M.H + M.O;
export const M_BASO4 = M.Ba + M.S + 4 * M.O;
export type Halogen = "Cl" | "Br" | "I";
export const M_AGX: Record<Halogen, number> = { Cl: M.Ag + M.Cl, Br: M.Ag + M.Br, I: M.Ag + M.I };

export interface Combustion {
  cG: number;
  hG: number;
  pctC: number;
  pctH: number;
  /** By difference, assuming the rest is oxygen. */
  pctO: number;
}

/** Carbon from the CO₂ caught in KOH, hydrogen from the water caught in CaCl₂; oxygen by difference. */
export function fromCombustion(sampleG: number, co2G: number, h2oG: number): Combustion {
  if (!(sampleG > 0)) throw new Error("The sample mass must be above zero.");
  const cG = (co2G * M.C) / M_CO2;
  const hG = (h2oG * 2 * M.H) / M_H2O;
  const pctC = (cG / sampleG) * 100;
  const pctH = (hG / sampleG) * 100;
  return { cG, hG, pctC, pctH, pctO: 100 - pctC - pctH };
}

/** The masses of CO₂ and H₂O a pure sample of `formula` gives: the inverse, for generating bench data. */
export function combustionProducts(formula: string, sampleG: number) {
  const el = parseFormula(formula).elements;
  const molar = Object.entries(el).reduce((t, [e, n]) => t + (M as Record<string, number>)[e] * n, 0);
  const mol = sampleG / molar;
  return { co2G: mol * (el.C ?? 0) * M_CO2, h2oG: (mol * (el.H ?? 0) * M_H2O) / 2, molar };
}

/** Empirical formula from the combustion result (C, H, and O by difference if it's above 0.5 %). */
export function empiricalFromCombustion(c: Combustion): EmpiricalResult {
  const rows = [
    { element: "C", percent: c.pctC },
    { element: "H", percent: c.pctH },
  ];
  if (c.pctO > 0.5) rows.push({ element: "O", percent: c.pctO });
  return empiricalFromPercent(rows);
}

export interface Dumas {
  pDryMm: number;
  vStpML: number;
  nG: number;
  pct: number;
}

/**
 * Dumas: N₂ collected over KOH solution. Dry pressure = P − aqueous tension;
 * volume corrected to 273 K, 760 mm; 22 400 mL of N₂ at STP weighs 28 g.
 */
export function dumasN(sampleG: number, vML: number, tK: number, pMm: number, aqueousTensionMm = 0): Dumas {
  const pDryMm = pMm - aqueousTensionMm;
  const vStpML = (pDryMm * vML * 273) / (760 * tK);
  const nG = (28 * vStpML) / 22400;
  return { pDryMm, vStpML, nG, pct: (nG / sampleG) * 100 };
}

export interface Kjeldahl {
  acidMmol: number;
  nh3Mmol: number;
  pct: number;
}

/**
 * Kjeldahl: N → (NH₄)₂SO₄ → NH₃, absorbed in a known volume of acid.
 * `basicity` 2 for H₂SO₄ (each mole takes 2 NH₃), 1 for HCl.
 * %N = 1.4 × M × basicity × V / m (V in mL, m in g).
 */
export function kjeldahlN(sampleG: number, acidMolarity: number, acidML: number, basicity: 1 | 2 = 2): Kjeldahl {
  const acidMmol = acidMolarity * acidML;
  const nh3Mmol = acidMmol * basicity;
  return { acidMmol, nh3Mmol, pct: (nh3Mmol * M.N * 100) / (1000 * sampleG) };
}

/** Carius: halogen → AgX, weighed. %X = Ar(X) × mass(AgX) × 100 / (M(AgX) × m). */
export function cariusHalogen(sampleG: number, agxG: number, x: Halogen) {
  const xG = (agxG * M[x]) / M_AGX[x];
  return { xG, pct: (xG / sampleG) * 100, mAgX: M_AGX[x] };
}

/** Carius for sulfur: S → H₂SO₄ → BaSO₄, weighed. */
export function cariusSulfur(sampleG: number, baso4G: number) {
  const sG = (baso4G * M.S) / M_BASO4;
  return { sG, pct: (sG / sampleG) * 100 };
}
