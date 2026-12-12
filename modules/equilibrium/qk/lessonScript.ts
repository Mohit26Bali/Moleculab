import { HI_KC_731 } from "@/chem-data/equilibrium";
import { integrateRates } from "@/chem-engine/equilibrium/approach";
import { kpFromKc } from "@/chem-engine/equilibrium/massAction";
import { N2O4_DH, N2O4_REACTION, kcN2O4, kpN2O4, squeezed, syringeEquilibrium } from "@/chem-engine/equilibrium/n2o4";
import { R } from "@/chem-engine/thermo/gibbs";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** The syringe holds 0.002 mol (counted as N₂O₄). */
export const N_TOTAL = 0.002;
export const ROOM = 298;
export const KR = 300;
export const T_END = 0.5;
export const DT = 0.002;

export const START = syringeEquilibrium(N_TOTAL, 100, ROOM);
export const JUMP = squeezed(START, 100, 50);
export const AFTER = syringeEquilibrium(N_TOTAL, 50, ROOM);
export const SQUEEZE_RUN = integrateRates(N2O4_REACTION, { N2O4: JUMP.N2O4, NO2: JUMP.NO2 }, START.K * KR, KR, T_END, DT);
export const COLD = syringeEquilibrium(N_TOTAL, 100, 273);
export const HOT = syringeEquilibrium(N_TOTAL, 100, 333);

/** A mixture that isn't at equilibrium, for the direction round: half the equilibrium NO₂. */
export const OFF = { N2O4: START.N2O4 + START.NO2 / 4, NO2: START.NO2 / 2 };
export const OFF_RUN = integrateRates(N2O4_REACTION, OFF, START.K * KR, KR, T_END, DT);

/**
 * Notes where NCERT (2026-27 reprint) disagrees with itself or with the data, shown under the table.
 * NH₃: Exercise 6.21 gives Kc = 0.061 at 500 K; another exercise gives 1.7 × 10², and Table 6.5's
 * Kp = 3.6 × 10⁻² converts to Kc ≈ 62. N₂O₄: Table 6.5 prints Kp = 0.98 at 298 K; ΔfH° and S° give ≈ 0.15.
 */
export const NH3_KC_NOTE = "Kc = 0.061 at 500 K is NCERT Exercise 6.21's value. NCERT isn't consistent here: another exercise gives 1.7 × 10², and Table 6.5's Kp = 3.6 × 10⁻² converts to Kc ≈ 62.";
export const N2O4_KP_NOTE = "Worked out from ΔfH° and S° (NCERT Appendix VI). NCERT Table 6.5 prints Kp = 0.98 at 298 K, but the same data give about 0.15; at 400 K and 500 K they agree closely (NCERT 47.9 and 1700).";

/** Kc ↔ Kp for three Δn values at one temperature. */
export const KPKC_T = 500;
export const KPKC_ROWS = [
  { label: "H₂ + I₂ ⇌ 2HI (Kc at 731 K; (RT)⁰ = 1 at any T)", dn: 0, kc: HI_KC_731 },
  { label: "N₂O₄ ⇌ 2NO₂", dn: 1, kc: kcN2O4(KPKC_T), note: N2O4_KP_NOTE },
  { label: "N₂ + 3H₂ ⇌ 2NH₃", dn: -2, kc: 0.061, note: NH3_KC_NOTE },
].map((r) => ({ ...r, kp: kpFromKc(r.kc, r.dn, KPKC_T) }));

const sig = (x: number, n = 3) => x.toPrecision(n);
const RT298 = (R * 298) / 1000;

export type RoundId = "direction" | "squeeze" | "kpkc" | "temperature";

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

export const ROUNDS: Round[] = [
  {
    id: "direction",
    title: "Which way will it go?",
    question: `A syringe holds [N₂O₄] = ${sig(OFF.N2O4)} and [NO₂] = ${sig(OFF.NO2)} mol L⁻¹ at 298 K, where Kc = ${sig(START.K)}. Which way will it shift?`,
    options: [
      { id: "fwd", label: "Forward, making more NO₂: Q is less than K" },
      { id: "back", label: "Back, making more N₂O₄" },
      { id: "none", label: "Neither: it's already at equilibrium" },
    ],
    correct: "fwd",
    actLabel: "Let it settle",
    watching: "Q climbing towards K…",
    runMs: 4000,
    explanation: {
      see: "The brown deepens until it matches the equilibrium colour.",
      particles: "With too little NO₂ for the balance, N₂O₄ molecules split faster than NO₂ pairs recombine, until the rates match.",
      symbols: `Q = [NO₂]² / [N₂O₄] = ${sig((OFF.NO2 * OFF.NO2) / OFF.N2O4)} < Kc: forward. Q > K: back. Q = K: at equilibrium. (5.7's ΔG = ΔG° + RT ln Q is negative exactly when Q < K.)`,
    },
  },
  {
    id: "squeeze",
    title: "Squeeze the syringe",
    question: "Push the plunger in from 100 mL to 50 mL. The brown darkens at once. Then what?",
    options: [
      { id: "fade", label: "It fades a little: the mixture shifts towards N₂O₄ (fewer molecules)" },
      { id: "darker", label: "It keeps darkening: more NO₂ forms" },
      { id: "nothing", label: "Nothing more: the colour just stays" },
    ],
    correct: "fade",
    actLabel: "Push the plunger",
    watching: "Squeezed, then shifting…",
    runMs: 4500,
    explanation: {
      see: `[NO₂] jumps from ${sig(START.NO2)} to ${sig(JUMP.NO2)} (same molecules, half the space), then falls back to ${sig(AFTER.NO2)} mol L⁻¹: still darker than before, but less than the jump.`,
      particles: "Two NO₂ molecules combine into one N₂O₄: fewer molecules, less pressure. The system partly undoes the squeeze.",
      symbols: "Halving the volume doubles every concentration; Q = [NO₂]²/[N₂O₄] doubles too (Δn = +1), so Q > K and the reaction runs back. K itself is unchanged.",
    },
  },
  {
    id: "kpkc",
    title: "Kc or Kp?",
    question: "For gases we can use partial pressures (Kp) instead of concentrations (Kc). For H₂ + I₂ ⇌ 2HI, how do Kp and Kc compare?",
    options: [
      { id: "same", label: "Equal: the moles of gas don't change (Δn = 0)" },
      { id: "bigger", label: "Kp is always larger" },
      { id: "rt", label: "Kp = Kc × RT, always" },
    ],
    correct: "same",
    actLabel: "Convert three",
    watching: "Kp = Kc (RT)^Δn…",
    runMs: 4000,
    explanation: {
      see: `At ${KPKC_T} K: HI, Kp = Kc; N₂O₄ ⇌ 2NO₂ (Δn = +1), Kp = Kc × RT; ammonia (Δn = −2), Kp = Kc / (RT)².`,
      particles: "p = (n/V)RT = cRT for each gas, so each concentration in K brings a factor of RT, raised to its coefficient.",
      symbols: `Kp = Kc (RT)^Δn, Δn = moles of gaseous products − reactants, R = 0.0831 bar L K⁻¹ mol⁻¹. At 298 K, RT ≈ ${(0.08314 * 298).toFixed(1)} bar L mol⁻¹ (or ${RT298.toFixed(2)} kJ mol⁻¹).`,
    },
  },
  {
    id: "temperature",
    title: "Hot and cold",
    question: "Dip the syringe in hot water: it turns browner. In ice: paler. So is N₂O₄ → 2NO₂ exothermic or endothermic?",
    options: [
      { id: "endo", label: "Endothermic: heating favours the side that absorbs heat, so K rises" },
      { id: "exo", label: "Exothermic" },
      { id: "neither", label: "Neither: hot gases are just darker" },
    ],
    correct: "endo",
    actLabel: "Ice, then hot water",
    watching: "273 K… 333 K…",
    runMs: 5000,
    explanation: {
      see: `Ice: [NO₂] = ${sig(COLD.NO2)} (pale). Room: ${sig(START.NO2)}. Hot: ${sig(HOT.NO2)} mol L⁻¹ (dark brown).`,
      particles: "Splitting N₂O₄ breaks a bond: it absorbs energy. Heat drives it forward.",
      symbols: `ΔH° = +${N2O4_DH.toFixed(1)} kJ mol⁻¹. Kp: ${sig(kpN2O4(273), 2)} (273 K) → ${sig(kpN2O4(298), 2)} (298 K) → ${sig(kpN2O4(333), 2)} bar (333 K). Only temperature changes K; endothermic reactions have K rising with T. (NCERT Table 6.5 prints 0.98 at 298 K; ΔfH° and S° give the value here.)`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "dir",
    format: "MCQ",
    prompt: ["For a reaction Kc = 10. A mixture has Qc = 50. What happens?"],
    options: [
      { id: "a", label: "The reaction runs backward until Q = 10" },
      { id: "b", label: "It runs forward" },
      { id: "c", label: "K rises to 50" },
      { id: "d", label: "Nothing" },
    ],
    correct: "a",
    explanation: "Q > K: too much product; it converts back.",
  },
  {
    id: "kp",
    format: "Numerical",
    prompt: ["For PCl₅(g) ⇌ PCl₃(g) + Cl₂(g), Kc = 0.040 mol L⁻¹ at 500 K. Kp is (R = 0.0831 bar L K⁻¹ mol⁻¹):"],
    options: [
      { id: "a", label: "1.66 bar" },
      { id: "b", label: "0.040 bar" },
      { id: "c", label: "9.6 × 10⁻⁴ bar" },
      { id: "d", label: "20.8 bar" },
    ],
    correct: "a",
    explanation: "Δn = +1: Kp = 0.040 × 0.0831 × 500 = 1.66 bar.",
  },
  {
    id: "pressure",
    format: "MCQ",
    prompt: ["Increasing the pressure on N₂(g) + 3H₂(g) ⇌ 2NH₃(g) by compressing it:"],
    options: [
      { id: "a", label: "Shifts it towards NH₃ (fewer gas molecules); K unchanged" },
      { id: "b", label: "Raises K" },
      { id: "c", label: "Shifts it towards N₂ and H₂" },
      { id: "d", label: "Has no effect" },
    ],
    correct: "a",
    explanation: "4 mol of gas → 2: compression favours the smaller side. Only temperature changes K.",
  },
  {
    id: "kAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Squeezing the NO₂/N₂O₄ syringe changes its colour but not its Kc.", "Reason (R): K depends only on temperature."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A brown syringe" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Q, K and the conditions" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
