import { WATER_MOL_PER_L } from "@/chem-data/solutions";

/**
 * Concentration of a two-component solution (NCERT XII 1.2) and the
 * solubility of gases (1.3.2, Henry's law).
 *
 * Masses in g, volumes in mL, density in g mL⁻¹. Molar masses are passed in,
 * so a lesson can use NCERT's rounded ones (glycol 62, water 18) when it
 * reproduces a worked example.
 */

function positive(name: string, x: number) {
  if (!(x > 0) || !Number.isFinite(x)) throw new RangeError(`${name} must be a positive number`);
}
function nonNegative(name: string, x: number) {
  if (!(x >= 0) || !Number.isFinite(x)) throw new RangeError(`${name} can't be negative`);
}

export interface Mixture {
  soluteG: number;
  solventG: number;
  soluteM: number;
  solventM: number;
  /** Density of the solution, g mL⁻¹; needed only for molarity and w/V. */
  density?: number;
}

export interface Composition {
  massPercent: number;
  /** Mole fractions of solute and solvent (they sum to 1). */
  xSolute: number;
  xSolvent: number;
  /** mol kg⁻¹ of solvent: independent of temperature. */
  molality: number;
  /** mol L⁻¹ of solution: needs the density, and changes with temperature. */
  molarity: number | null;
  /** g of solute per 100 mL of solution. */
  massByVolumePercent: number | null;
  /** Parts per million by mass. */
  ppm: number;
  solutionMl: number | null;
  soluteMol: number;
  solventMol: number;
}

/** Every NCERT measure of one mixture at once. */
export function compose({ soluteG, solventG, soluteM, solventM, density }: Mixture): Composition {
  nonNegative("Solute mass", soluteG);
  positive("Solvent mass", solventG);
  positive("Solute molar mass", soluteM);
  positive("Solvent molar mass", solventM);
  if (density !== undefined) positive("Density", density);
  const n2 = soluteG / soluteM;
  const n1 = solventG / solventM;
  const total = soluteG + solventG;
  const solutionMl = density ? total / density : null;
  return {
    massPercent: (soluteG / total) * 100,
    xSolute: n2 / (n1 + n2),
    xSolvent: n1 / (n1 + n2),
    molality: n2 / (solventG / 1000),
    molarity: solutionMl ? n2 / (solutionMl / 1000) : null,
    massByVolumePercent: solutionMl ? (soluteG / solutionMl) * 100 : null,
    ppm: (soluteG / total) * 1e6,
    solutionMl,
    soluteMol: n2,
    solventMol: n1,
  };
}

/** The masses of solute and solvent in 100 g of a solution of the given mass per cent. */
export function from100g(massPercent: number): { soluteG: number; solventG: number } {
  if (!(massPercent > 0 && massPercent < 100)) throw new RangeError("Mass per cent must be between 0 and 100");
  return { soluteG: massPercent, solventG: 100 - massPercent };
}

/**
 * Warming a solution: the masses (and so molality and mole fraction) stay the
 * same; the volume grows, so molarity falls. `expansion` is the fractional
 * volume increase (water from 25 to 50 °C: about 0.0091).
 */
export function warmed(c: Composition, expansion: number): Composition {
  nonNegative("Expansion", expansion);
  if (c.molarity === null || c.solutionMl === null) return c;
  const solutionMl = c.solutionMl * (1 + expansion);
  return { ...c, solutionMl, molarity: c.soluteMol / (solutionMl / 1000), massByVolumePercent: c.massByVolumePercent! / (1 + expansion) };
}

// ── Henry's law (1.3.2): p = K_H x ──

/** Mole fraction of a dissolved gas at partial pressure p (bar), K_H in kbar. */
export function henryX(pBar: number, kbar: number): number {
  nonNegative("Pressure", pBar);
  positive("K_H", kbar);
  return pBar / (kbar * 1000);
}

/**
 * Moles of gas dissolved in `litres` of water, as NCERT's Example 1.4 does it:
 * x = n / (n + 55.5) ≈ n / 55.5 per litre. Returns both the exact solution of
 * x = n/(n + N) and NCERT's approximation.
 */
export function henryMoles(pBar: number, kbar: number, litres = 1): { exact: number; approx: number; x: number } {
  positive("Volume", litres);
  const x = henryX(pBar, kbar);
  if (x >= 1) throw new RangeError("That pressure is beyond Henry's law: the gas would be the whole solution");
  const N = WATER_MOL_PER_L * litres;
  return { x, approx: x * N, exact: (x * N) / (1 - x) };
}

/** Dissolved gas in mol L⁻¹ of water at partial pressure p (bar). */
export const henryMolPerL = (pBar: number, kbar: number) => henryMoles(pBar, kbar, 1).exact;

export const ATM_TO_BAR = 1.01325;
export const MMHG_TO_BAR = 1.01325 / 760;
