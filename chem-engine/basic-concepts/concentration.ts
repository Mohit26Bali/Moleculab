import { molarMass } from "./formula";

/**
 * Concentration of solutions (NCERT XI Ch. 1, §1.10, and Practical E.2):
 * mass per cent, mole fraction, molarity, molality, and dilution.
 *
 * Volumes are in mL and masses in g at the API; molarity is mol L⁻¹ and
 * molality mol kg⁻¹.
 */

function positive(name: string, x: number) {
  if (!(x > 0) || !Number.isFinite(x)) throw new RangeError(`${name} must be a positive number`);
}

/** Molarity M = moles of solute ÷ litres of solution. */
export function molarity(moles: number, solutionVolumeML: number): number {
  positive("Volume", solutionVolumeML);
  return moles / (solutionVolumeML / 1000);
}

/** Molarity of a solution made by dissolving `massG` of a solute (molar mass M) and making it up to `volumeML`. */
export function molarityFromMass(massG: number, molarMassGPerMol: number, volumeML: number): number {
  positive("Molar mass", molarMassGPerMol);
  return molarity(massG / molarMassGPerMol, volumeML);
}

/** Mass of solute to weigh for `volumeML` of a solution of the given molarity. */
export function massForMolarity(molarityM: number, volumeML: number, molarMassGPerMol: number): number {
  positive("Volume", volumeML);
  return molarityM * (volumeML / 1000) * molarMassGPerMol;
}

/** Molality m = moles of solute ÷ kilograms of solvent. */
export function molality(moles: number, solventMassG: number): number {
  positive("Solvent mass", solventMassG);
  return moles / (solventMassG / 1000);
}

/** Mole fraction of the solute in a two-component solution. */
export function moleFraction(soluteMoles: number, solventMoles: number): number {
  positive("Total moles", soluteMoles + solventMoles);
  return soluteMoles / (soluteMoles + solventMoles);
}

/** Mass per cent = mass of solute ÷ mass of solution × 100. */
export function massPercent(soluteMassG: number, solutionMassG: number): number {
  positive("Solution mass", solutionMassG);
  return (soluteMassG / solutionMassG) * 100;
}

/** Dilution: moles are unchanged, so M₁V₁ = M₂V₂. Returns M₂. */
export function dilutedMolarity(m1: number, v1ML: number, v2ML: number): number {
  positive("Final volume", v2ML);
  if (v2ML < v1ML) throw new RangeError("Diluting can't make the volume smaller");
  return (m1 * v1ML) / v2ML;
}

/** Volume V₁ of the stock (molarity m1) needed to make v2ML of molarity m2. */
export function volumeForDilution(m1: number, m2: number, v2ML: number): number {
  positive("Stock molarity", m1);
  if (m2 > m1) throw new RangeError("Dilution can't make a solution more concentrated");
  return (m2 * v2ML) / m1;
}

/**
 * Splits a hydrate formula into the substance and its water of crystallisation:
 * "(COOH)2·2H2O" → { anhydrous: "(COOH)2", waters: 2 }. In solution the water of
 * crystallisation becomes part of the solvent.
 */
export function hydrateSplit(formula: string): { anhydrous: string; waters: number } {
  const m = formula.match(/^(.+?)[·.*](\d*)H2O$/);
  if (!m) return { anhydrous: formula, waters: 0 };
  return { anhydrous: m[1], waters: m[2] === "" ? 1 : Number(m[2]) };
}

export interface SolutionDescription {
  moles: number;
  /** Mass of the dissolved substance itself (anhydrous), g. */
  soluteMassG: number;
  /** Solvent (water) mass, including any water of crystallisation, g. */
  solventMassG: number;
  molarity: number;
  molality: number;
  moleFraction: number;
  massPercent: number;
}

/**
 * Every concentration measure for one aqueous solution, given what was weighed
 * (`weighedFormula`, possibly a hydrate) and the solution's volume and mass.
 */
export function describeSolution({
  weighedFormula,
  weighedMassG,
  solutionVolumeML,
  solutionMassG,
}: {
  weighedFormula: string;
  weighedMassG: number;
  solutionVolumeML: number;
  solutionMassG: number;
}): SolutionDescription {
  const moles = weighedMassG / molarMass(weighedFormula);
  const soluteMassG = moles * molarMass(hydrateSplit(weighedFormula).anhydrous);
  const solventMassG = solutionMassG - soluteMassG;
  positive("Solvent mass", solventMassG);
  return {
    moles,
    soluteMassG,
    solventMassG,
    molarity: molarity(moles, solutionVolumeML),
    molality: molality(moles, solventMassG),
    moleFraction: moleFraction(moles, solventMassG / molarMass("H2O")),
    massPercent: massPercent(soluteMassG, solutionMassG),
  };
}

/**
 * Density of pure water, g mL⁻¹, used as an approximation for dilute aqueous solutions.
 * FLAG (verify and cite): 0.99705 at 25 °C and 0.98804 at 50 °C (CRC Handbook values as remembered).
 */
export const WATER_DENSITY_G_PER_ML = { 25: 0.99705, 50: 0.98804 } as const;

/**
 * Volume of a dilute aqueous solution after warming, assuming it expands like
 * pure water: the mass is fixed, so V₂ = V₁ × ρ₁ / ρ₂.
 */
export function warmedVolumeML(volumeML: number, fromC: keyof typeof WATER_DENSITY_G_PER_ML, toC: keyof typeof WATER_DENSITY_G_PER_ML): number {
  return (volumeML * WATER_DENSITY_G_PER_ML[fromC]) / WATER_DENSITY_G_PER_ML[toC];
}
