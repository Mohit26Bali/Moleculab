import { C_WATER, NEUTRALISATION_KJ, SOLUTION_KJ } from "@/chem-data/thermo";
import { dissolve, neutralise } from "@/chem-engine/thermo/calorimetry";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const ROOM_C = 25.0;

export type TrialId = "neut" | "naoh" | "nh4no3" | "cacl2";

/** The four opening trials, with the amounts used. */
export const TRIALS: { id: TrialId; label: string; result: () => { deltaT: number; massG: number; mol: number; dH: number }; what: string }[] = [
  { id: "neut", label: "Mix HCl and NaOH", result: () => neutralise("HCl", 50, 1, 50, 1), what: "50 mL 1.0 M HCl + 50 mL 1.0 M NaOH" },
  { id: "naoh", label: "Dissolve NaOH", result: () => dissolve("NaOH", 4.0, 100), what: "4.0 g NaOH in 100 g water" },
  { id: "nh4no3", label: "Dissolve NH₄NO₃", result: () => dissolve("NH4NO3", 8.0, 100), what: "8.0 g NH₄NO₃ in 100 g water" },
  { id: "cacl2", label: "Dissolve CaCl₂", result: () => dissolve("CaCl2", 5.55, 100), what: "5.55 g CaCl₂ in 100 g water" },
];

export const NEUT = neutralise("HCl", 50, 1, 50, 1);
export const NEUT_2V = neutralise("HCl", 100, 1, 100, 1);
export const NEUT_2C = neutralise("HCl", 50, 2, 50, 2);
export const NEUT_WEAK = neutralise("CH3COOH", 50, 1, 50, 1);
export const COLD = dissolve("NH4NO3", 8.0, 100);

const f1 = (x: number) => x.toFixed(1);
/** The rise as read off the thermometer (one decimal), and the heat worked from it. */
const DT = Math.round(NEUT.deltaT * 10) / 10;
const Q_KJ = (100 * C_WATER * DT) / 1000;
const f2 = (x: number) => x.toFixed(2);
const signed = (x: number, d = 1) => (x < 0 ? `−${(-x).toFixed(d)}` : `+${x.toFixed(d)}`);

export type RoundId = "q" | "double" | "weak" | "cold";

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
    id: "q",
    title: "How much heat?",
    question: `Mixing 50 mL of 1.0 M HCl with 50 mL of 1.0 M NaOH warmed the solution by ${f1(NEUT.deltaT)} °C. Treating the 100 g of solution as water (c = ${C_WATER} J g⁻¹ K⁻¹), how much heat was released?`,
    options: [
      { id: "q", label: `About ${f1(Q_KJ)} kJ (q = m c ΔT)` },
      { id: "temp", label: `${f1(NEUT.deltaT)} kJ: one kJ per degree` },
      { id: "c", label: `${f1(C_WATER * NEUT.deltaT)} J: c × ΔT` },
    ],
    correct: "q",
    actLabel: "Work it out",
    watching: "q = m × c × ΔT…",
    runMs: 3600,
    explanation: {
      see: `q = 100 g × ${C_WATER} J g⁻¹ K⁻¹ × ${f1(DT)} K = ${f2(Q_KJ)} kJ, taken in by the water.`,
      particles: `That heat came out of the reaction, H⁺(aq) + OH⁻(aq) → H₂O(l), which made 0.050 mol of water. Per mole: ${f2(Q_KJ)} / 0.050 = ${f1(Q_KJ / 0.05)} kJ.`,
      symbols: `The reaction lost what the water gained, so ΔH ≈ −${f1(Q_KJ / 0.05)} kJ mol⁻¹ (the data value is ${signed(NEUT.dH)}; negative: exothermic). At constant pressure the heat is the enthalpy change: q_p = ΔH.`,
    },
  },
  {
    id: "double",
    title: "Twice as much",
    question: "Repeat with 100 mL of each solution instead of 50 mL (same 1.0 M). What happens to the temperature rise?",
    options: [
      { id: "same", label: "It stays the same: twice the heat, but twice the water to warm" },
      { id: "double", label: "It doubles: twice as much reaction" },
      { id: "half", label: "It halves: more water to warm" },
    ],
    correct: "same",
    actLabel: "Run all three",
    watching: "50 + 50 mL, 100 + 100 mL, and 2.0 M…",
    runMs: 4000,
    explanation: {
      see: `50 + 50 mL of 1.0 M: ${f1(NEUT.deltaT)} °C. 100 + 100 mL of 1.0 M: ${f1(NEUT_2V.deltaT)} °C. 50 + 50 mL of 2.0 M: ${f1(NEUT_2C.deltaT)} °C.`,
      particles: "Doubling the volumes doubles the reacting ions and the water they heat: same rise. Doubling the concentration doubles the ions in the same water: twice the rise.",
      symbols: "ΔT depends on the heat per gram of solution. ΔH per mole doesn't change at all: it's a property of the reaction.",
    },
  },
  {
    id: "weak",
    title: "A weak acid",
    question: "Swap HCl for ethanoic acid (CH₃COOH, a weak acid), same amounts. More heat, less, or the same?",
    options: [
      { id: "less", label: "A little less: some energy goes into ionising the weak acid first" },
      { id: "same", label: "The same: it's still acid + alkali" },
      { id: "more", label: "More: ethanoic acid is a bigger molecule" },
    ],
    correct: "less",
    actLabel: "Compare the acids",
    watching: "HCl and CH₃COOH side by side…",
    runMs: 3600,
    explanation: {
      see: `HCl: ${f1(NEUT.deltaT)} °C (${signed(NEUTRALISATION_KJ.HCl.dH)} kJ mol⁻¹). CH₃COOH: ${f1(NEUT_WEAK.deltaT)} °C (${signed(NEUTRALISATION_KJ.CH3COOH.dH)} kJ mol⁻¹).`,
      particles: "HCl is already fully ionised; every strong acid with every strong base is the same reaction, H⁺ + OH⁻ → H₂O. Ethanoic acid is mostly molecules: pulling its H⁺ off costs a little energy.",
      symbols: "Strong acid + strong base: always about −57 kJ mol⁻¹. Weak acid or weak base: less negative.",
    },
  },
  {
    id: "cold",
    title: "A cold pack",
    question: `Dissolving ammonium nitrate absorbs ${SOLUTION_KJ.NH4NO3} kJ mol⁻¹. Predict the temperature change when 8.0 g (0.10 mol) dissolves in 100 g of water.`,
    options: [
      { id: "minus", label: `It falls by about ${f1(-COLD.deltaT)} °C` },
      { id: "plus", label: `It rises by about ${f1(-COLD.deltaT)} °C` },
      { id: "none", label: "No change: dissolving isn't a reaction" },
    ],
    correct: "minus",
    actLabel: "Dissolve it",
    watching: "Stirring in the crystals…",
    runMs: 4000,
    explanation: {
      see: `The thermometer drops ${f1(-COLD.deltaT)} °C: an instant cold pack (they hold NH₄NO₃ and a pouch of water).`,
      particles: "Pulling the ions out of the crystal takes more energy than water gives back by surrounding them. The energy comes from the water's own motion: it cools.",
      symbols: `ΔT = −(0.10 mol × ${SOLUTION_KJ.NH4NO3} × 1000 J) / (108 g × ${C_WATER}) = ${signed(COLD.deltaT)} °C. ΔH > 0: endothermic. Yet it happens by itself: lesson 5.6 explains why.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "q",
    format: "Numerical",
    prompt: ["200 g of water warms from 22.0 °C to 27.5 °C. How much heat did it take in? (c = 4.18 J g⁻¹ K⁻¹)"],
    options: [
      { id: "a", label: "4.60 kJ" },
      { id: "b", label: "1.10 kJ" },
      { id: "c", label: "23.0 kJ" },
      { id: "d", label: "0.46 kJ" },
    ],
    correct: "a",
    explanation: "q = 200 × 4.18 × 5.5 = 4598 J ≈ 4.60 kJ.",
  },
  {
    id: "conc",
    format: "MCQ",
    prompt: ["Which change doubles the temperature rise when HCl is neutralised by NaOH in a coffee cup?"],
    options: [
      { id: "a", label: "Using 2.0 M solutions instead of 1.0 M, same volumes" },
      { id: "b", label: "Using twice the volume of each 1.0 M solution" },
      { id: "c", label: "Using HNO₃ instead of HCl" },
      { id: "d", label: "Stirring faster" },
    ],
    correct: "a",
    explanation: "Twice the moles of reaction in the same mass of water.",
  },
  {
    id: "sign",
    format: "MCQ",
    prompt: ["A cold pack gets cold when squeezed. For the change inside it:"],
    options: [
      { id: "a", label: "ΔH > 0: heat flows from the surroundings into the system" },
      { id: "b", label: "ΔH < 0: heat flows out of the system" },
      { id: "c", label: "ΔH = 0: dissolving isn't a reaction" },
      { id: "d", label: "ΔH < 0, because the pack feels cold" },
    ],
    correct: "a",
    explanation: "The pack (the surroundings to the dissolving salt) loses heat to the salt: endothermic.",
  },
  {
    id: "weakAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The enthalpy of neutralisation of ethanoic acid by NaOH is less negative than that of HCl by NaOH.", "Reason (R): Part of the energy released is used to ionise the weak acid."],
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
  { kind: "observe", title: "Hot and cold" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Calorimetry" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
