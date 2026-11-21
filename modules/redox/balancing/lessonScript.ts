import { balanceHalf, combine } from "@/chem-engine/redox/halfReactions";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { prettyEq } from "./Scenes";

export const PERM_FE = combine({ from: "MnO4^-", to: "Mn^2+" }, { from: "Fe^2+", to: "Fe^3+" }, "acid");
export const DICHROM_FE = combine({ from: "Cr2O7^2-", to: "Cr^3+" }, { from: "Fe^2+", to: "Fe^3+" }, "acid");
export const PERM_I_BASE = combine({ from: "MnO4^-", to: "MnO2" }, { from: "I^-", to: "I2" }, "base");
export const MN_ACID = balanceHalf("MnO4^-", "Mn^2+", "acid");
export const MN_BASE = balanceHalf("MnO4^-", "MnO2", "base");

/**
 * Bench colours (FLAG: cited observations): acidified iron(II) sulfate is
 * pale green; permanganate drops decolourise as they land, leaving the
 * pale yellow of Fe³⁺; dichromate turns iron(II) solution green (Cr³⁺).
 */
export const COLOURS = { fe2: "#d9f99d", fe3: "#fde68a", purple: "#7e22ce", orange: "#ea580c", cr3: "#16a34a" };

export type RoundId = "onMethod" | "halfMethod" | "dichromate" | "base";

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
    id: "onMethod",
    title: "Electrons lost = electrons gained",
    question: "In acid, Mn goes from +7 (MnO₄⁻) to +2 (Mn²⁺), and Fe from +2 to +3. How many Fe²⁺ ions does one MnO₄⁻ oxidise?",
    options: [
      { id: "5", label: "Five" },
      { id: "1", label: "One" },
      { id: "7", label: "Seven" },
    ],
    correct: "5",
    actLabel: "Count the electrons",
    watching: "Mn gains… Fe loses…",
    runMs: 3500,
    explanation: {
      see: "Each drop of purple vanishes as it lands, until the iron(II) runs out.",
      particles: "One manganese takes five electrons; each iron gives just one. So five irons are needed for every manganese.",
      symbols: `The oxidation-number method: Mn −5 (gains 5), Fe +1 (loses 1, × 5). Then balance O and H: ${prettyEq(PERM_FE.equation)}.`,
    },
  },
  {
    id: "halfMethod",
    title: "The half-reaction method",
    question: "Balance MnO₄⁻ → Mn²⁺ in acid. After balancing Mn, the left has 4 O and the right none. What do you add?",
    options: [
      { id: "water", label: "4H₂O on the right, then 8H⁺ on the left, then 5e⁻ on the left" },
      { id: "o2", label: "2O₂ on the right" },
      { id: "oh", label: "4OH⁻ on the right" },
    ],
    correct: "water",
    actLabel: "Step through",
    watching: "Mn… O… H… charge…",
    runMs: 5000,
    explanation: {
      see: "The same reaction, written as two halves.",
      particles: "The oxygen ends up in water molecules; the acid supplies the hydrogen for them. Electrons appear only in half-equations.",
      symbols: "NCERT's order: atoms other than O and H; O with H₂O; H with H⁺; charge with e⁻. Multiply so the electrons match (× 1 and × 5), add, and cancel.",
    },
  },
  {
    id: "dichromate",
    title: "Dichromate and iron(II)",
    question: "Orange dichromate (Cr₂O₇²⁻) turns iron(II) solution green (Cr³⁺). How many Fe²⁺ react with each Cr₂O₇²⁻?",
    options: [
      { id: "6", label: "Six: two Cr atoms each gain three electrons" },
      { id: "3", label: "Three" },
      { id: "1", label: "One" },
    ],
    correct: "6",
    actLabel: "Balance it",
    watching: "Combining the halves…",
    runMs: 4000,
    explanation: {
      see: "Orange drops turn green on mixing.",
      particles: "Each Cr₂O₇²⁻ holds two chromium atoms, each going from +6 to +3: six electrons in all.",
      symbols: `${prettyEq(DICHROM_FE.equation)}. Check every element and the charge: ${DICHROM_FE.balanced ? "all balance" : "not balanced"}.`,
    },
  },
  {
    id: "base",
    title: "In basic solution",
    question: "In basic solution, permanganate oxidises iodide to iodine and stops at MnO₂. What appears in the balanced equation?",
    options: [
      { id: "oh", label: "OH⁻ on the right, with H₂O on the left" },
      { id: "h", label: "H⁺ on the left, as in acid" },
      { id: "neither", label: "Neither: no H or O to balance" },
    ],
    correct: "oh",
    actLabel: "Balance in base",
    watching: "Balance as in acid, then add OH⁻…",
    runMs: 5000,
    explanation: {
      see: "A brown solid (MnO₂) and the yellow-brown of iodine.",
      particles: "There are almost no H⁺ ions in a basic solution: the equation must use what is there, OH⁻ and water.",
      symbols: `Balance as in acid, then add as many OH⁻ to both sides as there are H⁺; each H⁺ + OH⁻ becomes H₂O. ${prettyEq(PERM_I_BASE.equation)}. Mn gains only 3 electrons here (+7 → +4).`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "h",
    format: "MCQ",
    prompt: ["When 2MnO₄⁻ + 5C₂O₄²⁻ + xH⁺ → 2Mn²⁺ + 10CO₂ + yH₂O is balanced, x is:"],
    options: [
      { id: "a", label: "16" },
      { id: "b", label: "8" },
      { id: "c", label: "5" },
      { id: "d", label: "2" },
    ],
    correct: "a",
    explanation: "8 O on the left go to water (y = 8), needing 16 H⁺. Charge: −2 − 10 + 16 = +4 = 2(+2).",
  },
  {
    id: "nfactor",
    format: "MCQ",
    prompt: ["In neutral or basic solution, MnO₄⁻ is reduced to MnO₂. How many electrons does each MnO₄⁻ gain?"],
    options: [
      { id: "a", label: "3" },
      { id: "b", label: "5" },
      { id: "c", label: "1" },
      { id: "d", label: "7" },
    ],
    correct: "a",
    explanation: "+7 → +4: three electrons. (In acid, to Mn²⁺, it is five.)",
  },
  {
    id: "copper",
    format: "MCQ",
    prompt: ["Copper dissolves in dilute nitric acid: Cu + NO₃⁻ → Cu²⁺ + NO (acid). In the balanced equation, the ratio Cu : NO₃⁻ is:"],
    options: [
      { id: "a", label: "3 : 2" },
      { id: "b", label: "1 : 1" },
      { id: "c", label: "1 : 2" },
      { id: "d", label: "2 : 3" },
    ],
    correct: "a",
    explanation: "Cu loses 2e⁻; N (+5 → +2) gains 3e⁻. LCM 6: 3Cu + 2NO₃⁻ + 8H⁺ → 3Cu²⁺ + 2NO + 4H₂O.",
  },
  {
    id: "charge",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Fe³⁺ + Cu → Fe²⁺ + Cu²⁺ is a balanced equation.", "Reason (R): Each side has one iron and one copper."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation: "A is false: the charges are +3 and +4. Balanced: 2Fe³⁺ + Cu → 2Fe²⁺ + Cu²⁺. R is true, but atoms aren't enough.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Purple and orange into iron(II)" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Two methods" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
