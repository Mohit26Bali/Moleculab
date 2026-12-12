import { sci } from "@/lib/formatScientific";
import { SOLUTION_KJ } from "@/chem-data/thermo";
import { AIR_N2_BAR, AIR_O2_BAR, KNO3_SOLUBILITY, SCUBA_MIX, henryConstant } from "@/chem-data/solutions";
import { ATM_TO_BAR, henryMoles, henryMolPerL } from "@/chem-engine/solutions/composition";
import type { CheckQuestion, Option } from "@/components/lesson/types";

export const KH = {
  N2_293: henryConstant("N2", 293)!.kbar,
  O2_293: henryConstant("O2", 293)!.kbar,
  O2_303: henryConstant("O2", 303)!.kbar,
  CO2_298: henryConstant("CO2", 298)!.kbar,
};

/** KNO₃ solubility, g per 100 g water, by linear interpolation in the data-book table. */
export function kno3At(T: number): number {
  const t = Math.min(100, Math.max(0, T));
  const i = Math.max(0, KNO3_SOLUBILITY.findIndex((p) => p.T >= t) - 1);
  const a = KNO3_SOLUBILITY[i];
  const b = KNO3_SOLUBILITY[Math.min(i + 1, KNO3_SOLUBILITY.length - 1)];
  return b.T === a.T ? a.g : a.g + ((b.g - a.g) * (t - a.T)) / (b.T - a.T);
}
export const KNO3_DH = SOLUTION_KJ.KNO3;

/** NCERT Example 1.4: N₂ at 0.987 bar and 293 K. */
export const EX14 = henryMoles(0.987, KH.N2_293);
export const EX14_DOUBLE = henryMoles(2 * 0.987, KH.N2_293);

/** Dissolved O₂ from air, mg per litre, at 293 K and 303 K (K_H from Table 1.2). */
export const O2_MG = (kbar: number, p = AIR_O2_BAR) => henryMolPerL(p, kbar) * 32000;
export const O2_20C = O2_MG(KH.O2_293);
export const O2_30C = O2_MG(KH.O2_303);

/** A diver at 30 m breathes air at about 4 bar (1 bar of atmosphere + 3 bar of water). */
export const DEPTH_BAR = 4;
export const N2_SURFACE = henryMolPerL(AIR_N2_BAR, KH.N2_293) * 1000;
export const N2_DEPTH = henryMolPerL(AIR_N2_BAR * DEPTH_BAR, KH.N2_293) * 1000;

/** NCERT intext 1.7: CO₂ in 500 mL of soda packed at 2.5 atm (K_H 1.67 × 10⁸ Pa). */
const q17mol = henryMoles(2.5 * ATM_TO_BAR, KH.CO2_298, 0.5);
export const Q17_G = q17mol.approx * 44.01;

export type RoundId = "like" | "hot" | "pressure" | "pond";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  runMs: number;
  explanation: { see: string; particles: string; symbols: string };
}

const f = (x: number, d = 1) => x.toFixed(d);

export const ROUNDS: Round[] = [
  {
    id: "like",
    title: "Salt and mothballs",
    question: "A pinch of salt and a naphthalene mothball go into water, and the same into benzene. Which dissolves where?",
    options: [
      { id: "like", label: "Salt dissolves in water, naphthalene in benzene" },
      { id: "both", label: "Both dissolve in both, given time" },
      { id: "water", label: "Both dissolve in water; neither in benzene" },
    ],
    correct: "like",
    actLabel: "Shake all four tubes",
    watching: "Shaking…",
    runMs: 4500,
    explanation: {
      see: "Salt vanishes into water but sits at the bottom of the benzene. The mothball does the opposite.",
      particles: "Water's strong dipoles pull Na⁺ and Cl⁻ out of the crystal. Non-polar naphthalene molecules mix easily with non-polar benzene, held only by London forces on both sides.",
      symbols: "Like dissolves like: polar solutes in polar solvents, non-polar in non-polar (NCERT 1.3.1). A solute dissolves when the new solute–solvent attractions are similar to those it replaces.",
    },
  },
  {
    id: "hot",
    title: "Hot water and saltpetre",
    question: `Potassium nitrate dissolves endothermically (ΔsolH = +${KNO3_DH} kJ mol⁻¹: the tube goes cold). Heat a saturated solution from 20 °C to 60 °C. What happens to how much will dissolve?`,
    options: [
      { id: "more", label: "Much more dissolves when hot" },
      { id: "less", label: "Less dissolves when hot" },
      { id: "same", label: "No change: solubility is fixed for each salt" },
    ],
    correct: "more",
    actLabel: "Heat and add more",
    watching: "Heating…",
    runMs: 5000,
    explanation: {
      see: `At 20 °C the extra crystals sit at the bottom. As it heats, they dissolve, and more can be added: about ${f(kno3At(20))} g per 100 g water at 20 °C, ${f(kno3At(60), 0)} g at 60 °C.`,
      particles: "A saturated solution is a dynamic equilibrium: ions leave the crystal and rejoin it at equal rates. Heat favours the direction that absorbs heat, here dissolving.",
      symbols: "KNO₃(s) + aq ⇌ K⁺(aq) + NO₃⁻(aq), ΔsolH > 0. Le Chatelier: warming shifts it right. If ΔsolH < 0, warming lowers the solubility. Pressure hardly matters: solids and liquids barely compress. (Solubility values are data-book figures.)",
    },
  },
  {
    id: "pressure",
    title: "Push the gas in",
    question: "Nitrogen above water at 293 K. The piston doubles its pressure. Once things settle, how much nitrogen is dissolved?",
    options: [
      { id: "double", label: "Twice as much" },
      { id: "same", label: "The same: water can hold only so much gas" },
      { id: "four", label: "Four times as much: the gas is squeezed twice over" },
    ],
    correct: "double",
    actLabel: "Push the piston",
    watching: "Compressing…",
    runMs: 5500,
    explanation: {
      see: "Pushed down, the gas fizzes into the water for a while, then everything settles.",
      particles: "Twice as many gas molecules per cm³ strike the surface each second, so twice as many enter. Dissolved molecules leave at a rate set by how many are dissolved, so the balance needs twice as many in the water.",
      symbols: `Henry's law: p = K_H x. K_H(N₂, 293 K) = ${KH.N2_293} kbar. At 0.987 bar: x = ${sci(EX14.x, 2)}, ${f(EX14.approx * 1000, 3)} mmol per litre (NCERT Example 1.4: 0.716). At ${f(2 * 0.987, 3)} bar: ${f(EX14_DOUBLE.approx * 1000, 3)} mmol.`,
    },
  },
  {
    id: "pond",
    title: "A warm pond",
    question: "A pond warms from 20 °C to 30 °C on a summer afternoon, open to the same air. How does the dissolved oxygen change?",
    options: [
      { id: "falls", label: "It falls, by about a quarter" },
      { id: "rises", label: "It rises: warm water dissolves things faster" },
      { id: "same", label: "No change: the air above is the same" },
    ],
    correct: "falls",
    actLabel: "Warm the pond",
    watching: "Afternoon sun…",
    runMs: 5000,
    explanation: {
      see: "Bubbles of air form on the sides of a glass of cold tap water as it warms. Fish crowd near the surface on hot days.",
      particles: "Dissolving a gas is like condensing it: heat is given out. Warming favours the gas escaping back out of the water.",
      symbols: `K_H(O₂) rises from ${KH.O2_293} kbar (293 K) to ${KH.O2_303} kbar (303 K): a larger K_H means less gas for the same pressure. With p(O₂) = ${f(AIR_O2_BAR, 3)} bar: ${f(O2_20C)} → ${f(O2_30C)} mg L⁻¹ (−${f((1 - O2_30C / O2_20C) * 100, 0)} %).`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "kh",
    format: "MCQ",
    prompt: ["Of two gases at the same temperature, the one with the higher Henry's law constant K_H is:"],
    options: [
      { id: "a", label: "Less soluble" },
      { id: "b", label: "More soluble" },
      { id: "c", label: "Equally soluble; K_H only fixes the temperature" },
      { id: "d", label: "More soluble only at high pressure" },
    ],
    correct: "a",
    explanation: "x = p/K_H: for the same pressure, a larger K_H gives a smaller mole fraction dissolved. CO₂ (1.67 kbar) is far more soluble than helium (144.97 kbar).",
  },
  {
    id: "bends",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): A scuba diver who surfaces too fast can suffer the bends.",
      "Reason (R): At depth the diver breathes air at high pressure, so more nitrogen dissolves in the blood, and it comes out as bubbles when the pressure falls.",
    ],
    options: [
      { id: "a", label: "Both A and R are true, and R is the correct explanation of A." },
      { id: "b", label: "Both A and R are true, but R is not the correct explanation of A." },
      { id: "c", label: "A is true, but R is false." },
      { id: "d", label: "A is false, but R is true." },
    ],
    correct: "a",
    explanation: `At 30 m (about ${DEPTH_BAR} bar) blood holds about ${f(N2_DEPTH / N2_SURFACE, 0)}× the surface nitrogen: ${f(N2_SURFACE, 2)} → ${f(N2_DEPTH, 2)} mmol L⁻¹ (taking blood as water). Tanks use air diluted with helium (${SCUBA_MIX.He} % He, ${SCUBA_MIX.N2} % N₂, ${SCUBA_MIX.O2} % O₂: NCERT), as helium is much less soluble.`,
  },
  {
    id: "altitude",
    format: "MCQ",
    prompt: ["Climbers at high altitude become weak and confused (anoxia) because:"],
    options: [
      { id: "a", label: "The partial pressure of oxygen is lower, so less dissolves in the blood" },
      { id: "b", label: "Oxygen is less soluble in cold blood" },
      { id: "c", label: "The air at altitude contains a smaller percentage of oxygen" },
      { id: "d", label: "Henry's law doesn't apply at low pressure" },
    ],
    correct: "a",
    explanation: "Air is still about 21 % oxygen at altitude, but the total pressure is lower, so p(O₂) is lower and, by Henry's law, so is the oxygen dissolved in the blood.",
  },
  {
    id: "soda",
    format: "Numerical (NCERT intext 1.7)",
    prompt: ["K_H for CO₂ in water is 1.67 × 10⁸ Pa at 298 K. How much CO₂ is in 500 mL of soda water packed under 2.5 atm of CO₂?"],
    options: [
      { id: "a", label: `About ${f(Q17_G, 2)} g` },
      { id: "b", label: "About 0.19 g" },
      { id: "c", label: "About 37 g" },
      { id: "d", label: "About 3.7 g" },
    ],
    correct: "a",
    explanation: `p = 2.5 atm = ${f(2.5 * ATM_TO_BAR * 1e5, 0)} Pa; x = p/K_H = ${sci((2.5 * ATM_TO_BAR * 1e5 / 1.67e8), 2)}. 500 mL of water is 27.75 mol, so n ≈ x × 27.75 = ${(Q17_G / 44.01).toFixed(4)} mol, ${f(Q17_G, 2)} g.`,
  },
  {
    id: "solidpressure",
    format: "MCQ",
    prompt: ["Raising the pressure on a saturated solution of sugar in water:"],
    options: [
      { id: "a", label: "Has no significant effect on how much sugar dissolves" },
      { id: "b", label: "Dissolves more sugar, as for gases" },
      { id: "c", label: "Makes sugar crystallise out" },
      { id: "d", label: "Doubles the solubility when the pressure doubles" },
    ],
    correct: "a",
    explanation: "Solids and liquids are almost incompressible, so pressure barely shifts a solid ⇌ solution equilibrium (NCERT 1.3.1). Henry's law is for gases.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Saltpetre and a fizzy drink" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "What controls solubility" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
