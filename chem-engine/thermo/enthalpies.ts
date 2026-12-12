import { BOND_DATA } from "@/chem-data/bonds";
import { BOND_OVERRIDES, C_WATER, COMBUSTION_KJ, WATER_PHASE } from "@/chem-data/thermo";
import { NACL_CYCLE } from "@/chem-data/lattice";
import { molarMass } from "../basic-concepts/formula";
import { lewis } from "../bonding/lewis";
import { NACL_STEPS, type CycleStep } from "../bonding/ionic";
import { gaussian, seededRng } from "../structure/noise";

/**
 * The family of enthalpies (NCERT XI §5.5): combustion and calorific value,
 * bond enthalpies, phase changes, lattice enthalpy by Born–Haber.
 */

/** Calorific value, kJ g⁻¹, from ΔcH (kJ mol⁻¹). */
export const calorificValue = (dcH: number, formula: string) => -dcH / molarMass(formula);

export const FUELS = ["H2", "CH4", "C2H5OH"] as const;
export type Fuel = (typeof FUELS)[number];

/**
 * Burning `grams` of fuel under a can of `waterG` water: a fraction `efficiency`
 * of the heat reaches the water (the rest heats the air and the can), with a
 * seeded reading error. Returns the temperature rise, °C.
 * Illustrative: an efficiency of about a third is typical of a school spirit-burner
 * experiment (a model value).
 */
export function burnUnderCan(fuel: Fuel, grams: number, waterG: number, seed = 1, efficiency = 0.35): number {
  const q = (-COMBUSTION_KJ[fuel] * grams * 1000) / molarMass(fuel);
  const rng = seededRng(seed);
  return Math.round(((q * efficiency) / (waterG * C_WATER) + 0.15 * gaussian(rng)) * 10) / 10;
}

const SEP = ["", "–", "=", "≡"];

/** The bond enthalpy for atoms a, b and order n, with the molecule's own value if it has one. */
export function bondEnthalpy(a: string, b: string, order: number, molecule?: string): number {
  const keys = [`${a}${SEP[order]}${b}`, `${b}${SEP[order]}${a}`];
  for (const k of keys) {
    const o = molecule ? BOND_OVERRIDES[molecule]?.[k] : undefined;
    if (o !== undefined) return o;
  }
  for (const k of keys) {
    const d = BOND_DATA.find((x) => x.bond === k);
    if (d) return d.kJ;
  }
  throw new Error(`No bond enthalpy for ${keys[0]}`);
}

/** Every bond in a molecule, with its enthalpy. */
export function bondsIn(formula: string): { bond: string; kJ: number }[] {
  const s = lewis(formula);
  return s.bonds.map((b) => {
    const a = s.atoms[b.a].el;
    const c = s.atoms[b.b].el;
    const kJ = bondEnthalpy(a, c, b.order, formula);
    const key = BOND_DATA.some((x) => x.bond === `${a}${SEP[b.order]}${c}`) ? `${a}${SEP[b.order]}${c}` : `${c}${SEP[b.order]}${a}`;
    return { bond: key, kJ };
  });
}

export interface GasTerm {
  formula: string;
  n: number;
}

/**
 * ΔrH ≈ Σ (bonds broken) − Σ (bonds made), for a reaction with everything in
 * the gas phase. Mean bond enthalpies are averages, so this is an estimate.
 */
export function bondEstimate(reactants: GasTerm[], products: GasTerm[]): { broken: number; made: number; dH: number; brokenList: { bond: string; kJ: number; n: number }[]; madeList: { bond: string; kJ: number; n: number }[] } {
  const tally = (ts: GasTerm[]) => {
    const m = new Map<string, { bond: string; kJ: number; n: number }>();
    for (const t of ts)
      for (const b of bondsIn(t.formula)) {
        const key = `${b.bond}@${b.kJ}`;
        const cur = m.get(key) ?? { bond: b.bond, kJ: b.kJ, n: 0 };
        cur.n += t.n;
        m.set(key, cur);
      }
    return [...m.values()];
  };
  const brokenList = tally(reactants);
  const madeList = tally(products);
  const broken = brokenList.reduce((s, b) => s + b.n * b.kJ, 0);
  const made = madeList.reduce((s, b) => s + b.n * b.kJ, 0);
  return { broken, made, dH: Math.round((broken - made) * 10) / 10, brokenList, madeList };
}

/** Sublimation = fusion + vaporisation (at the same temperature): Hess again. */
export const sublimation = (fus = WATER_PHASE.fusH, vap = WATER_PHASE.vapH273) => Math.round((fus + vap) * 100) / 100;

/**
 * NaCl's Born–Haber cycle solved for one unknown step: the formation enthalpy
 * equals the sum of the steps, so the unknown is ΔfH − Σ(the others).
 */
export function solveBornHaber(unknown: CycleStep["id"], steps: CycleStep[] = NACL_STEPS, formation: number = NACL_CYCLE.formation): number {
  const others = steps.filter((s) => s.id !== unknown).reduce((t, s) => t + s.kJ, 0);
  return Math.round((formation - others) * 10) / 10;
}
