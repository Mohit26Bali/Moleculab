import { KA_ETHANOIC, KW_310 } from "@/chem-data/acidBase";
import { additionCurve, afterAdding, hendersonPH, type Beaker } from "@/chem-engine/equilibrium/buffer";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const PKA = -Math.log10(KA_ETHANOIC);
export const WATER: Beaker = { volumeMl: 25, Ka: KA_ETHANOIC, acid: 0, salt: 0 };
export const BUFFER: Beaker = { volumeMl: 25, Ka: KA_ETHANOIC, acid: 0.1, salt: 0.1 };
export const BUFFER_2: Beaker = { volumeMl: 25, Ka: KA_ETHANOIC, acid: 0.1, salt: 0.2 };
/** One drop from a dropper, mL; the reagents are 0.10 M. */
export const DROP_ML = 0.05;
export const REAGENT_M = 0.1;
export const TEN_DROPS = 10 * DROP_ML;

export const CAPACITY_MAX_ML = 40;
export const CAPACITY = {
  water: additionCurve(WATER, "HCl", REAGENT_M, CAPACITY_MAX_ML),
  buffer: additionCurve(BUFFER, "HCl", REAGENT_M, CAPACITY_MAX_ML),
};

/**
 * Blood plasma at 37 °C. [HCO₃⁻] ≈ 24 mmol L⁻¹, dissolved CO₂ (counted
 * as H₂CO₃) ≈ 1.2 mmol L⁻¹, pKa ≈ 6.1 at 37 °C, normal pH 7.35–7.45 (standard
 * physiology values; Checked Dec 2026). Modelled as a closed beaker: in the body,
 * breathing out CO₂ keeps the ratio near 20:1.
 */
export const BLOOD_PKA = 6.1;
export const BLOOD: Beaker = { volumeMl: 1000, Ka: 10 ** -BLOOD_PKA, acid: 0.0012, salt: 0.024, Kw: KW_310 };
export const BLOOD_MAX_MMOL = 5;
export const BLOOD_CURVES = {
  blood: additionCurve(BLOOD, "HCl", 1, BLOOD_MAX_MMOL),
  saline: additionCurve({ ...BLOOD, acid: 0, salt: 0 }, "HCl", 1, BLOOD_MAX_MMOL),
};

export const drops = (b: Beaker, reagent: "HCl" | "NaOH", ml: number) => afterAdding(b, reagent, REAGENT_M, ml);

export type RoundId = "resist" | "henderson" | "capacity" | "blood";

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

const W10 = drops(WATER, "HCl", TEN_DROPS).pH;
const B10 = drops(BUFFER, "HCl", TEN_DROPS).pH;

export const ROUNDS: Round[] = [
  {
    id: "resist",
    title: "Why does it resist?",
    question: "The buffer is 0.10 M ethanoic acid and 0.10 M sodium ethanoate. Ten drops of HCl barely move its pH. Where did the H⁺ go?",
    options: [
      { id: "base", label: "Ethanoate ions took it up, making more ethanoic acid" },
      { id: "water", label: "Water absorbed it" },
      { id: "gone", label: "It escaped as hydrogen gas" },
    ],
    correct: "base",
    actLabel: "Add ten drops of HCl",
    watching: "Drop… drop… drop…",
    runMs: 4000,
    explanation: {
      see: `Water: pH 7.00 → ${W10.toFixed(2)}. Buffer: ${drops(BUFFER, "HCl", 0).pH.toFixed(2)} → ${B10.toFixed(2)}.`,
      particles: "Each H⁺ added meets one of the many ethanoate ions and becomes a whole CH₃COOH molecule. Added OH⁻ would meet a CH₃COOH and become ethanoate and water.",
      symbols: "CH₃COO⁻ + H⁺ → CH₃COOH; CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O. The ratio [CH₃COO⁻]/[CH₃COOH] hardly changes (2.50 : 2.50 → 2.45 : 2.55 mmol), so neither does the pH.",
    },
  },
  {
    id: "henderson",
    title: "The Henderson equation",
    question: "pH = pKa + log([A⁻]/[HA]), with pKa = 4.74 for ethanoic acid. What is the pH with equal amounts, and then with twice as much salt as acid?",
    options: [
      { id: "right", label: "4.74, then 5.05" },
      { id: "seven", label: "7.00, then 7.00" },
      { id: "double", label: "4.74, then 9.48" },
    ],
    correct: "right",
    actLabel: "Make both buffers",
    watching: "Mixing…",
    runMs: 3500,
    explanation: {
      see: "Both buffers are orange-yellow with universal indicator: pH 4.74 and 5.05.",
      particles: "The pH is set by the ratio of base to acid, not by how much of each there is.",
      symbols: `Equal: log 1 = 0, so pH = pKa = ${PKA.toFixed(2)}. Doubled salt: ${PKA.toFixed(2)} + log 2 = ${hendersonPH(PKA, 0.2, 0.1).toFixed(2)}. The exact solver agrees to 0.01: Henderson works when both amounts are much larger than [H⁺].`,
    },
  },
  {
    id: "capacity",
    title: "Can it give way?",
    question: "Keep adding 0.10 M HCl to 25 mL of the buffer. What happens to the pH?",
    options: [
      { id: "crash", label: "It falls slowly, then crashes once the ethanoate is used up (at about 25 mL)" },
      { id: "never", label: "It never changes: that's what a buffer does" },
      { id: "steady", label: "It falls at the same rate as water" },
    ],
    correct: "crash",
    actLabel: "Run the burette",
    watching: "Adding HCl from the burette…",
    runMs: 6000,
    explanation: {
      see: `Water drops below pH 2 within a few mL. The buffer drifts from 4.74 to about ${drops(BUFFER, "HCl", 20).pH.toFixed(1)} over 20 mL, then plunges: at 30 mL it is ${drops(BUFFER, "HCl", 30).pH.toFixed(2)}.`,
      particles: "2.5 mmol of ethanoate can take up 2.5 mmol of H⁺ (25 mL of 0.10 M). After that there is nothing left to catch the H⁺.",
      symbols: "Buffer capacity depends on the amounts of HA and A⁻; the pH depends on their ratio. A buffer works best within about 1 unit of its pKa (ratio between 1:10 and 10:1).",
    },
  },
  {
    id: "blood",
    title: "Blood",
    question: "Blood is held at pH 7.4, mainly by H₂CO₃/HCO₃⁻ with pKa ≈ 6.1 at 37 °C. What is the ratio [HCO₃⁻]/[H₂CO₃]?",
    options: [
      { id: "twenty", label: "About 20 : 1" },
      { id: "one", label: "1 : 1" },
      { id: "inverse", label: "About 1 : 20" },
    ],
    correct: "twenty",
    actLabel: "Add acid to blood",
    watching: "Adding acid, mmol by mmol…",
    runMs: 5000,
    explanation: {
      see: `1 mmol of acid per litre takes saline to pH ${afterAdding({ ...BLOOD, acid: 0, salt: 0 }, "HCl", 1, 1).pH.toFixed(1)} but blood only to ${afterAdding(BLOOD, "HCl", 1, 1).pH.toFixed(2)}. Even so, a closed beaker of blood leaves the healthy band (7.35–7.45) after only about 0.15 mmol per litre.`,
      particles: "Hydrogencarbonate ions mop up acid (lactic acid from exercise, for example) as H₂CO₃, which leaves as CO₂ through the lungs.",
      symbols: `7.4 = 6.1 + log(ratio), so ratio = 10^1.3 ≈ 20. HCO₃⁻ + H⁺ → H₂CO₃ ⇌ CO₂ + H₂O. Modelled here as a closed beaker; in the body, breathing out CO₂ keeps the ratio near 20 : 1, so real blood holds much better.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "ratio",
    format: "Numerical",
    prompt: ["You want an ethanoate buffer of pH 5.00 (pKa = 4.74). The ratio [CH₃COO⁻]/[CH₃COOH] must be about:"],
    options: [
      { id: "a", label: "1.8" },
      { id: "b", label: "0.55" },
      { id: "c", label: "0.26" },
      { id: "d", label: "2.6" },
    ],
    correct: "a",
    explanation: "log(ratio) = 5.00 − 4.74 = 0.26, so ratio = 10^0.26 = 1.8.",
  },
  {
    id: "what",
    format: "MCQ",
    prompt: ["Which pair makes a buffer?"],
    options: [
      { id: "a", label: "NH₃ and NH₄Cl" },
      { id: "b", label: "HCl and NaCl" },
      { id: "c", label: "NaOH and NaCl" },
      { id: "d", label: "HCl and CH₃COOH" },
    ],
    correct: "a",
    explanation: "A buffer needs a weak acid and its conjugate base (or a weak base and its conjugate acid), so it can take up both H⁺ and OH⁻. Cl⁻ is too weak a base to take up H⁺.",
  },
  {
    id: "half",
    format: "MCQ",
    prompt: ["Which mixture is a buffer?"],
    options: [
      { id: "a", label: "50 mL of 0.10 M CH₃COOH + 25 mL of 0.10 M NaOH" },
      { id: "b", label: "25 mL of 0.10 M CH₃COOH + 25 mL of 0.10 M NaOH" },
      { id: "c", label: "25 mL of 0.10 M HCl + 25 mL of 0.10 M NaOH" },
      { id: "d", label: "25 mL of 0.10 M CH₃COOH + 50 mL of 0.10 M NaOH" },
    ],
    correct: "a",
    explanation: "Half the acid is turned into ethanoate, leaving equal amounts of CH₃COOH and CH₃COO⁻ (pH = pKa). In (b) all the acid is used up; in (d) NaOH is left over.",
  },
  {
    id: "capacity",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A buffer 1.0 M in both CH₃COOH and CH₃COONa resists added acid far better than one 0.010 M in both, though both have pH 4.74.", "Reason (R): A buffer's pH depends on the ratio of its components, its capacity on their amounts."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the concentrated buffer has 100 times as much ethanoate to take up H⁺.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Water against a buffer" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "How buffers work" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
