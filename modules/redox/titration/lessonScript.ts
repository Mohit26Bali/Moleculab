import { combine } from "@/chem-engine/redox/halfReactions";
import { titrate } from "@/chem-engine/redox/titration";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const PERM = { from: "MnO4^-", to: "Mn^2+" };
export const FE = { from: "Fe^2+", to: "Fe^3+" };
export const OX = { from: "C2O4^2-", to: "CO2" };

export const FE_TITRATION = titrate({ oxidant: PERM, reductant: FE, medium: "acid", titrantM: 0.02, analyteM: 0.1, analyteMl: 25 });
export const OX_TITRATION = titrate({ oxidant: PERM, reductant: OX, medium: "acid", titrantM: 0.02, analyteM: 0.05, analyteMl: 25 });
/** Permanganate oxidising chloride: why HCl is never used to acidify. */
export const CHLORIDE = combine(PERM, { from: "Cl^-", to: "Cl2" }, "acid");

/**
 * Bench colours. Standard observations (NCERT 7.3.3 for the pink end point): Fe²⁺ pale green turning pale yellow (Fe³⁺); the first
 * excess drop of KMnO₄ (≈ 2 × 10⁻⁵ M) is a faint pink; oxalic acid needs
 * warming to about 60 °C and the first drops decolourise slowly until Mn²⁺
 * builds up (autocatalysis).
 */
export const COLOURS = { purple: "#7e22ce", pink: "#f472b6", fe2: "#d9f99d", fe3: "#fde68a", orange: "#ea580c", green: "#16a34a", violet: "#6d28d9" };

export type RoundId = "indicator" | "volume" | "oxalic" | "acid";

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
    id: "indicator",
    title: "No indicator?",
    question: "Nothing is added to the iron(II) flask to show the end point. How do you know when to stop?",
    options: [
      { id: "self", label: "The first drop of KMnO₄ that isn't used up turns the flask pink: it is its own indicator" },
      { id: "iron", label: "Iron(III) suddenly changes colour at the end point" },
      { id: "guess", label: "You can't: you must calculate the volume beforehand" },
    ],
    correct: "self",
    actLabel: "Titrate",
    watching: "Drop… drop… swirl…",
    runMs: 6000,
    explanation: {
      see: "Purple drops vanish while there is iron(II) to react with. Then one drop leaves a faint pink that stays.",
      particles: "MnO₄⁻ is intensely purple; Mn²⁺ is almost colourless. Once the Fe²⁺ is gone, every new MnO₄⁻ ion survives.",
      symbols: `${"MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O"}. One drop past the end point leaves about 2 × 10⁻⁵ M MnO₄⁻: enough to see, since NCERT notes the pink shows from about 10⁻⁶ M.`,
    },
  },
  {
    id: "volume",
    title: "How much permanganate?",
    question: "25.0 mL of 0.100 M Fe²⁺ is titrated with 0.0200 M KMnO₄. What volume reaches the end point?",
    options: [
      { id: "25", label: "25.0 mL" },
      { id: "5", label: "5.0 mL" },
      { id: "125", label: "125 mL" },
    ],
    correct: "25",
    actLabel: "Run the burette",
    watching: "Approaching the end point…",
    runMs: 6000,
    explanation: {
      see: "The burette reads 25.00 mL as the pink first stays.",
      particles: "Each MnO₄⁻ takes five electrons, one from each of five Fe²⁺ ions.",
      symbols: "n(Fe²⁺) = 0.0250 L × 0.100 = 2.50 × 10⁻³ mol; n(MnO₄⁻) = ⅕ of that = 5.00 × 10⁻⁴ mol; V = 5.00 × 10⁻⁴ / 0.0200 = 0.0250 L = 25.0 mL.",
    },
  },
  {
    id: "oxalic",
    title: "Oxalic acid",
    question: "Titrating oxalic acid instead, the flask is warmed to about 60 °C, and the first few drops still take a while to decolourise. Why?",
    options: [
      { id: "auto", label: "The reaction is slow at first; Mn²⁺ formed catalyses it, so it speeds up (autocatalysis)" },
      { id: "dissolve", label: "The permanganate dissolves slowly" },
      { id: "ratio", label: "Warming changes the mole ratio" },
    ],
    correct: "auto",
    actLabel: "Titrate the warm acid",
    watching: "The first drop… slow… then faster…",
    runMs: 6000,
    explanation: {
      see: "The first drops linger pink for a few seconds; later drops vanish at once. The end point is the same lasting pink.",
      particles: "Oxalate gives electrons slowly to permanganate until some Mn²⁺ is present to help pass them on.",
      symbols: "2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O (2 : 5). Warming and autocatalysis change the rate, never the ratio.",
    },
  },
  {
    id: "acid",
    title: "Which acid?",
    question: "The flask is acidified with dilute H₂SO₄, never HCl. Why not HCl?",
    options: [
      { id: "cl", label: "Permanganate also oxidises chloride to chlorine, so the titre comes out too high" },
      { id: "weak", label: "HCl is too weak an acid" },
      { id: "ppt", label: "HCl gives a precipitate with Fe³⁺" },
    ],
    correct: "cl",
    actLabel: "Compare",
    watching: "Comparing…",
    runMs: 4000,
    explanation: {
      see: "With HCl a whiff of chlorine, and a larger titre than the iron alone needs.",
      particles: "Chloride ions also give electrons to permanganate, competing with the iron(II).",
      symbols: "2MnO₄⁻ + 10Cl⁻ + 16H⁺ → 2Mn²⁺ + 5Cl₂ + 8H₂O. Sulfate can't be oxidised further (S is already +6). Nitric acid is avoided too: it is an oxidising agent itself.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "vol",
    format: "Numerical",
    prompt: ["20.0 mL of 0.050 M Fe²⁺ is titrated with 0.010 M KMnO₄ in acid. The titre is:"],
    options: [
      { id: "a", label: "20.0 mL" },
      { id: "b", label: "100 mL" },
      { id: "c", label: "4.0 mL" },
      { id: "d", label: "10.0 mL" },
    ],
    correct: "a",
    explanation: "n(Fe²⁺) = 1.0 × 10⁻³ mol; n(MnO₄⁻) = 2.0 × 10⁻⁴ mol; V = 2.0 × 10⁻⁴ / 0.010 = 20.0 mL.",
  },
  {
    id: "mass",
    format: "Numerical",
    prompt: ["An iron tablet, dissolved in dilute H₂SO₄, needs 15.0 mL of 0.0200 M KMnO₄. The mass of iron(II) is (Fe = 55.85):"],
    options: [
      { id: "a", label: "83.8 mg" },
      { id: "b", label: "16.8 mg" },
      { id: "c", label: "419 mg" },
      { id: "d", label: "8.4 mg" },
    ],
    correct: "a",
    explanation: "n(MnO₄⁻) = 3.00 × 10⁻⁴; n(Fe²⁺) = 5 × that = 1.50 × 10⁻³ mol; × 55.85 = 0.0838 g.",
  },
  {
    id: "acid",
    format: "MCQ",
    prompt: ["Which acid is used to acidify a permanganate titration?"],
    options: [
      { id: "a", label: "Dilute sulfuric acid" },
      { id: "b", label: "Dilute hydrochloric acid" },
      { id: "c", label: "Dilute nitric acid" },
      { id: "d", label: "Ethanoic acid" },
    ],
    correct: "a",
    explanation: "HCl is oxidised by MnO₄⁻; HNO₃ is itself an oxidising agent; ethanoic acid is too weak. H₂SO₄ does none of these.",
  },
  {
    id: "self",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Titrations with KMnO₄ need no added indicator.", "Reason (R): MnO₄⁻ is intensely coloured while Mn²⁺ is almost colourless."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A. (Dichromate titrations do need an indicator: Cr₂O₇²⁻ orange and Cr³⁺ green are too alike to show the end point.)",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The first lasting pink" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Redox titrations" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
