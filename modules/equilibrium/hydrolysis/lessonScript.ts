import { KA_CARBONIC, KA_ETHANOIC, KB_AMMONIA, KW_298 } from "@/chem-data/acidBase";
import { saltPH } from "@/chem-engine/equilibrium/acidBase";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const C = 0.1;
export const FOUR = ["NaCl", "CH3COONa", "NH4Cl", "Na2CO3"].map((id) => saltPH(id, C));
export const [NACL, ETHANOATE, AMMONIUM, CARBONATE] = FOUR;
export const AMM_ETH = saltPH("CH3COONH4", C);

export const KB_ETHANOATE = KW_298 / KA_ETHANOIC;
export const KA_AMMONIUM = KW_298 / KB_AMMONIA;
export const KB_CARBONATE = KW_298 / KA_CARBONIC[1];

export type RoundId = "ethanoate" | "ammonium" | "both" | "carbonate";

export interface Round {
  id: RoundId;
  salt: string;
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
    id: "ethanoate",
    salt: "CH3COONa",
    title: "Sodium ethanoate",
    question: "Sodium ethanoate is made from ethanoic acid and sodium hydroxide, exactly neutralised. Yet its solution is alkaline. Why?",
    options: [
      { id: "anion", label: "The ethanoate ion is a base: it takes H⁺ from water, leaving OH⁻" },
      { id: "excess", label: "There's always some NaOH left over" },
      { id: "sodium", label: "Na⁺ ions make the solution alkaline" },
    ],
    correct: "anion",
    actLabel: "Dissolve and test",
    watching: "Dissolving…",
    runMs: 3500,
    explanation: {
      see: `Universal indicator turns blue: pH ${ETHANOATE.pH.toFixed(2)} at 0.10 M.`,
      particles: "Na⁺ comes from a strong base and just stays as Na⁺. CH₃COO⁻ comes from a weak acid, so it holds on to H⁺ well: it pulls H⁺ off some water molecules.",
      symbols: `CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻, Kb = Kw/Ka = ${sci(KB_ETHANOATE, 1)}. pH = 7 + ½(pKa + log C) = 7 + ½(4.74 − 1) = ${ETHANOATE.shortcut.toFixed(2)}; exact ${ETHANOATE.pH.toFixed(2)}.`,
    },
  },
  {
    id: "ammonium",
    salt: "NH4Cl",
    title: "Ammonium chloride",
    question: "Ammonium chloride comes from a weak base (NH₃) and a strong acid (HCl). Is its solution acidic, basic or neutral?",
    options: [
      { id: "acidic", label: "Acidic: NH₄⁺ gives H⁺ to water" },
      { id: "basic", label: "Basic: it contains ammonia" },
      { id: "neutral", label: "Neutral: it's a salt" },
    ],
    correct: "acidic",
    actLabel: "Dissolve and test",
    watching: "Dissolving…",
    runMs: 3500,
    explanation: {
      see: `Universal indicator turns yellow: pH ${AMMONIUM.pH.toFixed(2)}.`,
      particles: "Cl⁻ comes from a strong acid and doesn't take H⁺ back. NH₄⁺ is the conjugate acid of a weak base, so it passes H⁺ to water.",
      symbols: `NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺, Ka = Kw/Kb = ${sci(KA_AMMONIUM, 1)}. pH = 7 − ½(pKb + log C) = 7 − ½(4.74 − 1) = ${AMMONIUM.shortcut.toFixed(2)}; exact ${AMMONIUM.pH.toFixed(2)}.`,
    },
  },
  {
    id: "both",
    salt: "CH3COONH4",
    title: "Ammonium ethanoate",
    question: "Ammonium ethanoate (from a weak acid and a weak base) reads pH 7.0. Does that mean neither of its ions reacts with water?",
    options: [
      { id: "equal", label: "No: both react, and to the same extent, because Ka(CH₃COOH) = Kb(NH₃)" },
      { id: "none", label: "Yes: a pH of 7 means no hydrolysis" },
      { id: "cancel", label: "Yes: the two ions react with each other instead" },
    ],
    correct: "equal",
    actLabel: "Dissolve and test",
    watching: "Dissolving…",
    runMs: 3500,
    explanation: {
      see: `Green: pH ${AMM_ETH.pH.toFixed(2)}.`,
      particles: "CH₃COO⁻ takes H⁺ from water, NH₄⁺ gives H⁺ to water; the two effects balance because both parents are equally weak.",
      symbols: "pH = 7 + ½(pKa − pKb) = 7 + ½(4.74 − 4.74) = 7.00, at any concentration. For NH₄CN (Ka of HCN 4.9 × 10⁻¹⁰ ≪ Kb of NH₃) the cyanide wins: pH ≈ 9.3.",
    },
  },
  {
    id: "carbonate",
    salt: "Na2CO3",
    title: "Washing soda",
    question: "0.10 M washing soda (Na₂CO₃) reads about pH 11.6, far more alkaline than sodium ethanoate (8.9). Why?",
    options: [
      { id: "strong", label: "CO₃²⁻ is a much stronger base, because HCO₃⁻ is a very weak acid (Ka2 = 4.7 × 10⁻¹¹)" },
      { id: "two", label: "It has two sodium ions" },
      { id: "oh", label: "Washing soda contains NaOH" },
    ],
    correct: "strong",
    actLabel: "Dissolve and test",
    watching: "Dissolving…",
    runMs: 3500,
    explanation: {
      see: `Violet: pH ${CARBONATE.pH.toFixed(2)}. Its alkalinity is why washing soda cuts grease (and is hard on skin).`,
      particles: "CO₃²⁻ takes an H⁺ to become HCO₃⁻, which hardly wants to give it back. Each CO₃²⁻ that does so leaves an OH⁻.",
      symbols: `CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻, Kb = Kw/Ka2 = ${sci(KB_CARBONATE, 1)}: nearly 400 000 times ethanoate's ${sci(KB_ETHANOATE, 1)}. The weaker the parent acid, the stronger the base its anion makes. (Baking soda, NaHCO₃, is only mildly alkaline: pH ≈ ½(pKa1 + pKa2) = 8.3.)`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "which",
    format: "MCQ",
    prompt: ["Which 0.10 M solution is acidic?"],
    options: [
      { id: "a", label: "NH₄NO₃" },
      { id: "b", label: "KCl" },
      { id: "c", label: "Na₂CO₃" },
      { id: "d", label: "CH₃COONa" },
    ],
    correct: "a",
    explanation: "NH₄⁺ (from the weak base NH₃) gives H⁺ to water; NO₃⁻ (from the strong acid HNO₃) does nothing. KCl is neutral; the other two are basic.",
  },
  {
    id: "formate",
    format: "Numerical",
    prompt: ["The pH of 0.10 M sodium methanoate, HCOONa (Ka of HCOOH = 1.8 × 10⁻⁴, pKa = 3.74), is about:"],
    options: [
      { id: "a", label: "8.37" },
      { id: "b", label: "5.63" },
      { id: "c", label: "11.13" },
      { id: "d", label: "7.00" },
    ],
    correct: "a",
    explanation: "pH = 7 + ½(pKa + log C) = 7 + ½(3.74 − 1) = 8.37.",
  },
  {
    id: "stronger",
    format: "MCQ",
    prompt: ["0.10 M solutions of NaF, CH₃COONa and NaCN. Arrange them by increasing pH (Ka: HF 3.5 × 10⁻⁴, CH₃COOH 1.8 × 10⁻⁵, HCN 4.9 × 10⁻¹⁰)."],
    options: [
      { id: "a", label: "NaF < CH₃COONa < NaCN" },
      { id: "b", label: "NaCN < CH₃COONa < NaF" },
      { id: "c", label: "All the same: all are sodium salts" },
      { id: "d", label: "CH₃COONa < NaF < NaCN" },
    ],
    correct: "a",
    explanation: "The weaker the parent acid, the stronger the conjugate base and the higher the pH: HF is the strongest of the three acids, HCN the weakest.",
  },
  {
    id: "ammeth",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): An aqueous solution of ammonium ethanoate is almost neutral.", "Reason (R): Neither NH₄⁺ nor CH₃COO⁻ reacts with water."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true, R is false: both ions hydrolyse, but to the same extent because Ka(CH₃COOH) ≈ Kb(NH₃).",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Four salts, four colours" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Which salts aren't neutral" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
