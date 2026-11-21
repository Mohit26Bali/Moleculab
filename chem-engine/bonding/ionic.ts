import { NACL_CYCLE } from "@/chem-data/lattice";
import { PAULING } from "@/chem-data/electronegativity";
import { typicalFormula, typicalValence } from "../periodic/valence";
import { ELEMENTS } from "../periodic/table";

/**
 * Ionic and covalent bonding (NCERT XI §4.1–4.3): ions from typical valence,
 * NaCl's Born–Haber cycle, conductivity, and a ΔEN sorter.
 */

const el = (s: string) => {
  const e = ELEMENTS.find((x) => x.symbol === s);
  if (!e) throw new Error(`Unknown element '${s}'`);
  return e;
};

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const chargeLabel = (n: number) => `${Math.abs(n) > 1 ? SUP[Math.abs(n)] : ""}${n > 0 ? "⁺" : "⁻"}`;

/** The ions a metal and a non-metal form, and the neutral formula (via 3.6's typical valence). */
export function ionsOf(metal: string, nonmetal: string): { cation: string; anion: string; formula: string } {
  const vm = typicalValence(metal);
  const vn = typicalValence(nonmetal);
  return { cation: `${metal}${chargeLabel(vm)}`, anion: `${nonmetal}${chargeLabel(-vn)}`, formula: typicalFormula(metal, nonmetal).formula };
}

/** Shell occupancy (K, L, M, N) for Z ≤ 20, after losing (charge > 0) or gaining (charge < 0) electrons. */
export function shells(symbol: string, charge = 0): number[] {
  const Z = el(symbol).Z;
  if (Z > 20) throw new RangeError(`${symbol}: shells only for Z ≤ 20`);
  let n = Z - charge;
  const out: number[] = [];
  for (const c of [2, 8, 8, 2]) {
    if (n <= 0) break;
    out.push(Math.min(c, n));
    n -= c;
  }
  return out;
}

export interface CycleStep {
  id: keyof typeof NACL_CYCLE;
  label: string;
  equation: string;
  kJ: number;
}

/** NaCl's Born–Haber cycle, in order from the elements. */
export const NACL_STEPS: CycleStep[] = [
  { id: "sublimation", label: "atomise Na", equation: "Na(s) → Na(g)", kJ: NACL_CYCLE.sublimation },
  { id: "halfBond", label: "atomise ½Cl₂", equation: "½Cl₂(g) → Cl(g)", kJ: NACL_CYCLE.halfBond },
  { id: "ionisation", label: "ionise Na", equation: "Na(g) → Na⁺(g) + e⁻", kJ: NACL_CYCLE.ionisation },
  { id: "electronGain", label: "Cl gains e⁻", equation: "Cl(g) + e⁻ → Cl⁻(g)", kJ: NACL_CYCLE.electronGain },
  { id: "lattice", label: "ions pack", equation: "Na⁺(g) + Cl⁻(g) → NaCl(s)", kJ: NACL_CYCLE.lattice },
];

export const cycleSum = (steps: CycleStep[] = NACL_STEPS) => steps.reduce((t, s) => t + s.kJ, 0);

/** The cost of the transfer alone, in the gas: Δ_iH(Na) + Δ_egH(Cl). */
export const transferCost = () => NACL_CYCLE.ionisation + NACL_CYCLE.electronGain;

export type BondKind = "ionic" | "polar covalent" | "non-polar covalent";

/**
 * Rough sorter by Pauling ΔEN. FLAG: the cut-offs (1.7 and 0.4) are a rule of
 * thumb; bonding is a continuum (lesson 4.4), and HF (ΔEN 1.78) is covalent.
 */
export function bondKind(a: string, b: string): { dEN: number; kind: BondKind } {
  const ea = PAULING[a];
  const eb = PAULING[b];
  if (ea === undefined || eb === undefined) throw new RangeError(`No Pauling value for ${ea === undefined ? a : b}`);
  const dEN = Math.round(Math.abs(ea - eb) * 100) / 100;
  return { dEN, kind: dEN > 1.7 ? "ionic" : dEN >= 0.4 ? "polar covalent" : "non-polar covalent" };
}

export type SampleState = "solid" | "molten" | "solution" | "liquid";

export interface Sample {
  id: string;
  name: string;
  formula: string;
  state: SampleState;
  conducts: boolean;
  /** What carries the charge, or why nothing does. */
  why: string;
  /** Ions fixed in a lattice, free ions, or neutral molecules. */
  particles: "lattice" | "free" | "molecules";
}

/** Conductivity with a bulb (cited observations; FLAG: VERIFY ethanol and molten wax as "no detectable current"). */
export const SAMPLES: Sample[] = [
  { id: "nacl-s", name: "solid NaCl", formula: "NaCl(s)", state: "solid", conducts: false, why: "Ions are present but locked in the lattice: they can't move.", particles: "lattice" },
  { id: "nacl-aq", name: "NaCl solution", formula: "NaCl(aq)", state: "solution", conducts: true, why: "Dissolved Na⁺ and Cl⁻ ions move to the electrodes and carry the current.", particles: "free" },
  { id: "nacl-l", name: "molten NaCl", formula: "NaCl(l)", state: "molten", conducts: true, why: "Above 801 °C the lattice breaks up; the ions move.", particles: "free" },
  { id: "sugar-s", name: "solid sugar", formula: "C₁₂H₂₂O₁₁(s)", state: "solid", conducts: false, why: "Neutral molecules: nothing to carry charge.", particles: "molecules" },
  { id: "sugar-aq", name: "sugar solution", formula: "C₁₂H₂₂O₁₁(aq)", state: "solution", conducts: false, why: "Sugar dissolves as whole molecules, not ions.", particles: "molecules" },
  { id: "glucose-aq", name: "glucose solution", formula: "C₆H₁₂O₆(aq)", state: "solution", conducts: false, why: "Whole molecules again: no ions.", particles: "molecules" },
  { id: "hcl-aq", name: "HCl gas in water", formula: "HCl(aq)", state: "solution", conducts: true, why: "A covalent molecule, but it reacts with water: HCl + H₂O → H₃O⁺ + Cl⁻. Ions form.", particles: "free" },
  { id: "ccl4", name: "tetrachloromethane", formula: "CCl₄(l)", state: "liquid", conducts: false, why: "Covalent molecules, no ions.", particles: "molecules" },
  { id: "ethanol", name: "ethanol", formula: "C₂H₅OH(l)", state: "liquid", conducts: false, why: "Covalent molecules; far too few ions to light a bulb.", particles: "molecules" },
  { id: "wax-l", name: "molten wax", formula: "wax(l)", state: "molten", conducts: false, why: "Melted, but still neutral molecules (long hydrocarbons).", particles: "molecules" },
];

export const sample = (id: string) => {
  const s = SAMPLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown sample '${id}'`);
  return s;
};
