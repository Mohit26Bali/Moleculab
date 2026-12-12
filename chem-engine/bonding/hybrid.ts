import { isBalanced, parseEquation } from "../basic-concepts/balance";
import { AVOGADRO } from "../structure/constants";
import type { LewisStructure } from "./lewis";

/**
 * Valence bond theory and hybridisation (NCERT XI §4.5–4.6).
 */

export type Hybrid = "s" | "sp" | "sp2" | "sp3" | "sp3d" | "sp3d2";

export const HYBRID_LABEL: Record<Hybrid, string> = { s: "s (unhybridised)", sp: "sp", sp2: "sp²", sp3: "sp³", sp3d: "sp³d", sp3d2: "sp³d²" };
const BY_STERIC: Record<number, Hybrid> = { 2: "sp", 3: "sp2", 4: "sp3", 5: "sp3d", 6: "sp3d2" };

/** Electron domains on an atom: bonded neighbours plus lone pairs (an odd electron counts as a domain). */
export function stericNumber(s: LewisStructure, i: number): number {
  const neighbours = s.bonds.filter((b) => b.a === i || b.b === i).length;
  return neighbours + Math.ceil(s.atoms[i].lone / 2);
}

/** The hybridisation of an atom from its steric number. H (and an atom with one domain) uses an s or plain orbital. */
export function hybridOf(s: LewisStructure, i: number): Hybrid {
  if (s.atoms[i].el === "H") return "s";
  const n = stericNumber(s, i);
  const h = BY_STERIC[n];
  if (!h) throw new RangeError(`${s.formula}: atom ${i} has ${n} domains; no hybrid for that`);
  return h;
}

/** σ and π bonds: every bond has one σ; a double adds one π, a triple two. */
export function sigmaPi(s: LewisStructure): { sigma: number; pi: number } {
  return { sigma: s.bonds.length, pi: s.bonds.reduce((t, b) => t + (b.order - 1), 0) };
}

/** Unhybridised p orbitals left on an atom: 3 − (hybrid's p count), for sp, sp² and sp³. */
export function leftoverP(h: Hybrid): number {
  return h === "sp" ? 2 : h === "sp2" ? 1 : 0;
}

/**
 * The potential energy of two H atoms against their separation: a Morse curve
 * V(r) = Dₑ(1 − e^(−a(r − rₑ)))² − Dₑ, fixed by three measured numbers (a model
 * for the shape; the minimum and depth are the data):
 *  rₑ = 74 pm (bond length), Dₑ = 435.8 kJ mol⁻¹ (bond enthalpy, NCERT),
 *  ωₑ = 4401 cm⁻¹ (vibration wavenumber), which sets the width a = 2πcωₑ √(μ/2Dₑ).
 * Note: Dₑ here is NCERT's bond enthalpy; strictly the Morse depth is a little larger (zero-point energy).
 */
export const H2 = { rePm: 74, deKJ: 435.8, omegaCm: 4401 } as const;

const MU_H2_KG = (1.00794 / 2) * 1.66053906660e-27;
const C = 2.99792458e8;
const DE_J = (H2.deKJ * 1000) / AVOGADRO;
/** Morse width parameter, per pm. */
export const MORSE_A_PER_PM = (2 * Math.PI * C * H2.omegaCm * 100 * Math.sqrt(MU_H2_KG / (2 * DE_J))) / 1e12;

export function h2Energy(rPm: number): number {
  const x = 1 - Math.exp(-MORSE_A_PER_PM * (rPm - H2.rePm));
  return H2.deKJ * x * x - H2.deKJ;
}

/** Bromine water with hydrocarbons (standard observations; NCERT 9.3.5). */
export interface BromineTest {
  name: string;
  formula: string;
  decolourises: boolean;
  equation: string | null;
  note: string;
}

export const BROMINE_TESTS: BromineTest[] = [
  { name: "ethane", formula: "C2H6", decolourises: false, equation: null, note: "No change in the dark: only σ bonds, nothing for Br₂ to attack." },
  { name: "ethene", formula: "C2H4", decolourises: true, equation: "C2H4 + Br2 -> C2H4Br2", note: "Decolourised at once: Br₂ adds across the C=C π bond." },
  { name: "ethyne", formula: "C2H2", decolourises: true, equation: "C2H2 + 2Br2 -> C2H2Br4", note: "Decolourised: Br₂ adds across both π bonds of C≡C." },
  { name: "cyclohexane", formula: "C6H12", decolourises: false, equation: null, note: "No change in the dark: a ring, but only σ bonds." },
];

export const bromineEquationsBalance = () => BROMINE_TESTS.every((t) => !t.equation || isBalanced(parseEquation(t.equation)));
