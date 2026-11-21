import { C_WATER, NEUTRALISATION_KJ, SOLUTION_KJ } from "@/chem-data/thermo";
import { molarMass } from "../basic-concepts/formula";
import { gaussian, seededRng } from "../structure/noise";

/**
 * Coffee-cup calorimetry (NCERT XI §5.3): q = mcΔT, at constant pressure, so
 * q_p = ΔH. Dilute solutions are treated as water: c = 4.18 J g⁻¹ K⁻¹, density
 * 1 g mL⁻¹, and the cup's own heat capacity is ignored (both stated on the page).
 */

/** Heat taken in by the solution, J: q = m c ΔT. */
export const heat = (massG: number, deltaT: number, c = C_WATER) => massG * c * deltaT;

/** The temperature change when a reaction releasing −ΔH × n warms m grams of solution. */
export function deltaTFor(dHkJ: number, mol: number, massG: number, c = C_WATER): number {
  return (-dHkJ * mol * 1000) / (massG * c);
}

/** ΔH per mole from a measured ΔT: ΔH = −m c ΔT / n, kJ mol⁻¹. */
export function dHFromReading(deltaT: number, massG: number, mol: number, c = C_WATER): number {
  if (mol <= 0) throw new RangeError("Need some reaction to happen");
  return (-heat(massG, deltaT, c) / mol) / 1000;
}

export interface Neutralisation {
  acid: string;
  /** Moles of water formed (the limiting reagent). */
  mol: number;
  massG: number;
  dH: number;
  deltaT: number;
  weak: boolean;
}

/** A monoprotic acid and a monobasic base, volumes in mL and concentrations in mol L⁻¹. */
export function neutralise(acid: string, acidMl: number, acidM: number, baseMl: number, baseM: number): Neutralisation {
  const d = NEUTRALISATION_KJ[acid];
  if (!d) throw new Error(`No neutralisation data for '${acid}'`);
  const mol = Math.min((acidMl * acidM) / 1000, (baseMl * baseM) / 1000);
  const massG = acidMl + baseMl;
  return { acid, mol, massG, dH: d.dH, deltaT: deltaTFor(d.dH, mol, massG), weak: d.weak };
}

export interface Dissolution {
  salt: string;
  mol: number;
  massG: number;
  dH: number;
  deltaT: number;
}

/** A solid dissolved in water: the solution's mass is water + solid. */
export function dissolve(salt: string, solidG: number, waterG: number): Dissolution {
  const dH = SOLUTION_KJ[salt];
  if (dH === undefined) throw new Error(`No enthalpy of solution for '${salt}'`);
  const mol = solidG / molarMass(salt);
  const massG = waterG + solidG;
  return { salt, mol, massG, dH, deltaT: deltaTFor(dH, mol, massG) };
}

/**
 * What the thermometer shows: a cup isn't perfect, so a few per cent of the heat
 * is lost (or gained, for a cold reaction) to the room, plus reading error
 * (±0.1 °C, seeded so a run is repeatable).
 */
export function reading(trueDeltaT: number, seed: number, lossFraction = 0.04, sdC = 0.1): number {
  const rng = seededRng(seed);
  return Math.round((trueDeltaT * (1 - lossFraction) + sdC * gaussian(rng)) * 10) / 10;
}
