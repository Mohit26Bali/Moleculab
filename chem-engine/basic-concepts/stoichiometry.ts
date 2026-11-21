import type { Equation } from "./balance";
import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { molarMass, parseFormula } from "./formula";

/**
 * Amounts in a balanced reaction that goes to completion, starting from the
 * amount of one species. (The limiting-reagent version, for two or more
 * given amounts, arrives with lesson 1.8.)
 */

function coefficientOf(eq: Equation, formula: string): number {
  const t = [...eq.reactants, ...eq.products].find((x) => x.formula === formula);
  if (!t) throw new Error(`'${formula}' is not in this equation.`);
  return t.coefficient;
}

/** Moles of every species that react or form, given the moles of one of them. */
export function molesFrom(eq: Equation, formula: string, moles: number): Record<string, number> {
  const perCoefficient = moles / coefficientOf(eq, formula);
  const out: Record<string, number> = {};
  for (const t of [...eq.reactants, ...eq.products]) out[t.formula] = perCoefficient * t.coefficient;
  return out;
}

/** Grams of every species that react or form, given the grams of one of them. */
export function massesFrom(eq: Equation, formula: string, massG: number): Record<string, number> {
  const moles = molesFrom(eq, formula, massG / molarMass(formula));
  return Object.fromEntries(Object.entries(moles).map(([f, n]) => [f, n * molarMass(f)]));
}

/**
 * Gas volumes at the same temperature and pressure are proportional to moles
 * (Avogadro's law), so volume ratios are simply the coefficient ratios.
 */
export function gasVolumesFrom(eq: Equation, formula: string, volume: number): Record<string, number> {
  return molesFrom(eq, formula, volume);
}

/** Mass of one element contained in a given mass of a compound (e.g. the hydrogen in 9.0 g of water). */
export function elementMass(formula: string, element: string, compoundMassG: number): number {
  const count = parseFormula(formula).elements[element];
  if (!count) throw new Error(`${formula} contains no ${element}.`);
  return (compoundMassG * ATOMIC_MASS[element] * count) / molarMass(formula);
}

// ── Limiting reagent ──

export interface LimitingResult {
  /** Reactant(s) used up first (more than one only if they run out together). */
  limiting: string[];
  /** Moles of each reactant supplied. */
  molesGiven: Record<string, number>;
  /** Moles supplied ÷ coefficient, for each reactant: the smallest decides. */
  perCoefficient: Record<string, number>;
  /** How many "times" the balanced equation runs (moles of the reaction). */
  extent: number;
  /** Moles of every species used or formed. */
  molesReacting: Record<string, number>;
  /** Grams of every species used or formed. */
  massReacting: Record<string, number>;
  /** Grams of each reactant left unused. */
  leftoverMass: Record<string, number>;
}

/**
 * Given the mass of every reactant, finds the limiting reagent and every
 * amount used, formed and left over. Rule: divide each reactant's moles by its
 * coefficient; the smallest result is how far the reaction can go.
 */
export function limitingReagent(eq: Equation, givenMassG: Record<string, number>): LimitingResult {
  const molesGiven: Record<string, number> = {};
  const perCoefficient: Record<string, number> = {};
  for (const t of eq.reactants) {
    const m = givenMassG[t.formula];
    if (!(m >= 0)) throw new Error(`Give a mass for ${t.formula}.`);
    molesGiven[t.formula] = m / molarMass(t.formula);
    perCoefficient[t.formula] = molesGiven[t.formula] / t.coefficient;
  }
  const extent = Math.min(...Object.values(perCoefficient));
  const limiting = eq.reactants.map((t) => t.formula).filter((f) => Math.abs(perCoefficient[f] - extent) <= 1e-9 * Math.max(1, extent));

  const molesReacting: Record<string, number> = {};
  const massReacting: Record<string, number> = {};
  for (const t of [...eq.reactants, ...eq.products]) {
    molesReacting[t.formula] = t.coefficient * extent;
    massReacting[t.formula] = molesReacting[t.formula] * molarMass(t.formula);
  }
  const leftoverMass: Record<string, number> = {};
  for (const t of eq.reactants) leftoverMass[t.formula] = Math.max(0, givenMassG[t.formula] - massReacting[t.formula]);

  return { limiting, molesGiven, perCoefficient, extent, molesReacting, massReacting, leftoverMass };
}

/** % yield = actual ÷ theoretical × 100. */
export function percentYield(actualG: number, theoreticalG: number): number {
  if (!(theoreticalG > 0)) throw new Error("The theoretical yield must be above zero.");
  return (100 * actualG) / theoreticalG;
}

/**
 * How many molecules of each reactant to draw so a particle view keeps the
 * real proportions as closely as whole molecules allow: the limiting reagent
 * gets coefficient × E molecules, the others round(E × moles ÷ extent), with E
 * as large as fits under `maxMolecules`.
 */
export function moleculesToDraw(eq: Equation, result: LimitingResult, maxMolecules = 30): { counts: Record<string, number>; events: number } {
  const countsFor = (E: number) => Object.fromEntries(eq.reactants.map((t) => [t.formula, result.limiting.includes(t.formula) ? t.coefficient * E : Math.round((E * result.molesGiven[t.formula]) / result.extent)]));
  let E = 1;
  while (E < 50) {
    const next = countsFor(E + 1);
    if (Object.values(next).reduce((a, b) => a + b, 0) > maxMolecules) break;
    E++;
  }
  return { counts: countsFor(E), events: E };
}
