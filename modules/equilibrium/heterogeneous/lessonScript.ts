import { LIME_CROSSOVER, LIME_DH, LIME_DS, kpLime, relax, vesselEquilibrium } from "@/chem-engine/equilibrium/limestone";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const T0 = 1073;
export const V0 = 1;
export const KP0 = kpLime(T0);
export const N = 100;

/** 2 g and 10 g of limestone (0.020 and 0.100 mol). */
export const LITTLE = vesselEquilibrium({ CaCO3: 0.02, V: V0, T: T0 });
export const LOT = vesselEquilibrium({ CaCO3: 0.1, V: V0, T: T0 });
export const HEAT_UP = relax(0, KP0, N);

/** Squeeze from 1 L to 0.5 L: the gauge doubles, then CO₂ recombines with CaO. */
export const BEFORE_SQUEEZE = vesselEquilibrium({ CaCO3: 0.05, V: V0, T: T0 });
export const SQUEEZED_P = (BEFORE_SQUEEZE.CO2 * 0.08314 * T0) / 0.5;
export const AFTER_SQUEEZE = vesselEquilibrium({ CaCO3: BEFORE_SQUEEZE.CaCO3, CaO: BEFORE_SQUEEZE.CaO, CO2: BEFORE_SQUEEZE.CO2, V: 0.5, T: T0 });
const JUMP = 15;
export const SQUEEZE_TRACE = [...Array.from({ length: JUMP }, (_, i) => KP0 + (SQUEEZED_P - KP0) * (i / (JUMP - 1))), ...relax(SQUEEZED_P, AFTER_SQUEEZE.p, N - JUMP)];

export const TEMPS = [1073, 1123, 1173];

export const K_ROWS = [
  { eq: "CaCO₃(s) ⇌ CaO(s) + CO₂(g)", K: "Kp = p(CO₂)", note: "CaCO₃, CaO" },
  { eq: "H₂O(l) ⇌ H₂O(g)", K: "Kp = p(H₂O)", note: "liquid water" },
  { eq: "AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)", K: "Ksp = [Ag⁺][Cl⁻]", note: "AgCl" },
  { eq: "CO₂(g) + C(s) ⇌ 2CO(g)", K: "Kp = p(CO)² / p(CO₂)", note: "carbon" },
  { eq: "Ni(s) + 4CO(g) ⇌ Ni(CO)₄(g)", K: "Kc = [Ni(CO)₄] / [CO]⁴", note: "nickel" },
];

export type RoundId = "amount" | "squeeze" | "temperature" | "writeK";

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
    id: "amount",
    title: "More limestone",
    question: "One vessel holds 5 g of limestone, the other 10 g; same volume, same temperature. What does the gauge read at equilibrium?",
    options: [
      { id: "same", label: "The same in both" },
      { id: "double", label: "Twice as much with 10 g" },
      { id: "half", label: "Less with 10 g: more solid takes up space" },
    ],
    correct: "same",
    actLabel: "Heat both",
    watching: "Heating to 1073 K…",
    runMs: 4500,
    explanation: {
      see: `Both gauges settle at ${KP0.toFixed(2)} bar.`,
      particles: "CO₂ leaves the limestone surface and recombines at the lime surface. Both happen at the solid surfaces, so more solid speeds up both equally; only the gas pressure decides the balance.",
      symbols: "A pure solid's concentration is fixed (its density), so it is left out of K: Kp = p(CO₂). Adding or removing solid changes nothing, as long as some of each is present.",
    },
  },
  {
    id: "squeeze",
    title: "Squeeze the vessel",
    question: "Halve the vessel's volume at 1073 K. What happens to the gauge?",
    options: [
      { id: "back", label: "It doubles at once, then falls back to the same reading as CO₂ recombines with CaO" },
      { id: "stays", label: "It doubles and stays doubled" },
      { id: "none", label: "It doesn't change at all" },
    ],
    correct: "back",
    actLabel: "Halve the volume",
    watching: "Squeezing…",
    runMs: 5000,
    explanation: {
      see: `${KP0.toFixed(2)} → ${SQUEEZED_P.toFixed(2)} bar → back to ${AFTER_SQUEEZE.p.toFixed(2)} bar. A little more limestone, a little less lime.`,
      particles: "Squeezed, the CO₂ molecules hit the lime twice as often; recombination outpaces decomposition until the pressure is back to Kp.",
      symbols: `Q = p(CO₂) = ${SQUEEZED_P.toFixed(2)} > Kp, so the reaction runs back: CaO(s) + CO₂(g) → CaCO₃(s). Le Chatelier: towards fewer gas molecules.`,
    },
  },
  {
    id: "temperature",
    title: "Hotter",
    question: "Raise the furnace from 1073 K to 1173 K. What happens to the equilibrium pressure?",
    options: [
      { id: "up", label: "It rises: the decomposition is endothermic, so K rises with T" },
      { id: "down", label: "It falls" },
      { id: "same", label: "It stays the same: Kp only depends on the solids" },
    ],
    correct: "up",
    actLabel: "Turn up the furnace",
    watching: "1073 K… 1123 K… 1173 K…",
    runMs: 5000,
    explanation: {
      see: `${kpLime(1073).toFixed(2)} → ${kpLime(1123).toFixed(2)} → ${kpLime(1173).toFixed(2)} bar.`,
      particles: "Breaking up CaCO₃ absorbs heat; heating feeds the forward reaction.",
      symbols: `ΔH° = +${LIME_DH.toFixed(1)} kJ mol⁻¹, ΔS° = +${LIME_DS.toFixed(1)} J K⁻¹ mol⁻¹: ΔG° = −RT ln Kp. Above ${Math.round(LIME_CROSSOVER)} K, Kp > 1 bar, so limestone decomposes even under 1 atm of CO₂: 5.7's lime kiln, from the other side. (Constant ΔH° and ΔS° overestimate p at these temperatures; measured values are lower, but the trend is right.)`,
    },
  },
  {
    id: "writeK",
    title: "Writing K",
    question: "Water in a sealed flask: H₂O(l) ⇌ H₂O(g). What is its equilibrium constant?",
    options: [
      { id: "p", label: "Kp = p(H₂O): the liquid is left out" },
      { id: "ratio", label: "Kc = [H₂O(g)] / [H₂O(l)]" },
      { id: "one", label: "K = 1: it's the same substance on both sides" },
    ],
    correct: "p",
    actLabel: "Write five",
    watching: "Leaving out pure solids and liquids…",
    runMs: 4000,
    explanation: {
      see: "In every heterogeneous equilibrium, the pure solids and liquids are missing from K.",
      particles: "A pure solid or liquid has the same 'concentration' however much of it there is, so it can't shift the balance.",
      symbols: "Kp = p(H₂O) is 6.1's vapour pressure. Ksp = [Ag⁺][Cl⁻] is 6.10's solubility product. Both are K with the pure phase left out.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "writeK",
    format: "MCQ",
    prompt: ["For CO₂(g) + C(s) ⇌ 2CO(g), Kp is:"],
    options: [
      { id: "a", label: "p(CO)² / p(CO₂)" },
      { id: "b", label: "p(CO)² / (p(CO₂) × [C])" },
      { id: "c", label: "2p(CO) / p(CO₂)" },
      { id: "d", label: "p(CO₂) / p(CO)²" },
    ],
    correct: "a",
    explanation: "Carbon is a pure solid and drops out; the coefficient 2 becomes a power.",
  },
  {
    id: "addSolid",
    format: "MCQ",
    prompt: ["More CaCO₃ is put into the sealed vessel at equilibrium (same T and V). p(CO₂):"],
    options: [
      { id: "a", label: "Stays the same" },
      { id: "b", label: "Rises" },
      { id: "c", label: "Falls" },
      { id: "d", label: "Rises, then falls back" },
    ],
    correct: "a",
    explanation: "Kp = p(CO₂); the amount of solid doesn't appear in it.",
  },
  {
    id: "fromDG",
    format: "Numerical",
    prompt: ["At 1073 K, ΔG° for CaCO₃(s) ⇌ CaO(s) + CO₂(g) is +6.0 kJ mol⁻¹. Kp is about (R = 8.314 J K⁻¹ mol⁻¹):"],
    options: [
      { id: "a", label: "0.51 bar" },
      { id: "b", label: "1.96 bar" },
      { id: "c", label: "0.0067 bar" },
      { id: "d", label: "1.0 bar" },
    ],
    correct: "a",
    explanation: "Kp = e^(−ΔG°/RT) = e^(−6000 / (8.314 × 1073)) = e^(−0.67) = 0.51.",
  },
  {
    id: "kiln",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): In an open lime kiln, all the limestone can be decomposed.", "Reason (R): The CO₂ is carried away, so Q = p(CO₂) stays below Kp and the reaction keeps going forward."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: an open system never reaches equilibrium.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Limestone in a sealed vessel" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Solids and liquids in K" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
