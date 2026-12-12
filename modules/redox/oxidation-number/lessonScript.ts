import { STATE_COLOURS } from "@/chem-data/redox";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const MN = STATE_COLOURS.Mn;
export const mnState = (species: string) => MN.find((s) => s.species === species)!;

/**
 * The chemical chameleon: alkaline KMnO₄ with sugar, purple → green → brown
 * (MnO₂ settles). In acid with iron(II): purple → almost colourless (Mn²⁺).
 * The colour sequence is standard; the timing is illustrative.
 */
export const CHAMELEON = ["MnO4^-", "MnO4^2-", "MnO2"];
export const ACID_RUN = ["MnO4^-", "Mn^2+"];

/** Which stage of a colour sequence at time t (0–1), and how far into it. */
export function stageAt(seq: string[], t: number) {
  const x = Math.min(seq.length - 1, t * seq.length);
  const i = Math.min(seq.length - 1, Math.floor(x));
  return { i, species: seq[i], f: x - i };
}

export const EXCEPTIONS = ["H2O2", "OF2", "NaH"];
export const FRACTIONS = ["Fe3O4", "S4O6^2-"];

export type RoundId = "permanganate" | "chameleon" | "exceptions" | "fractions";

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
    id: "permanganate",
    title: "Manganese in permanganate",
    question: "Potassium permanganate is KMnO₄; the purple ion is MnO₄⁻. What is the oxidation number of Mn in it?",
    options: [
      { id: "7", label: "+7" },
      { id: "4", label: "+4" },
      { id: "m1", label: "−1" },
    ],
    correct: "7",
    actLabel: "Apply the rules",
    watching: "O is −2… the ion is −1…",
    runMs: 3500,
    explanation: {
      see: "The deep purple of permanganate belongs to manganese in its highest state.",
      particles: "Oxidation numbers are bookkeeping: give each bond's electrons to the more electronegative atom and count. Oxygen takes them from manganese.",
      symbols: "Rules in order: O is −2; the oxidation numbers add up to the charge. x + 4(−2) = −1 ⇒ x = +7. In KMnO₄: +1 + x + 4(−2) = 0, the same.",
    },
  },
  {
    id: "chameleon",
    title: "The chameleon",
    question: "Alkaline permanganate with a little sugar turns green (MnO₄²⁻), then a brown solid forms (MnO₂). What happens to manganese's oxidation number?",
    options: [
      { id: "falls", label: "It falls, +7 → +6 → +4: each step is a reduction" },
      { id: "rises", label: "It rises: the colour gets darker" },
      { id: "same", label: "It stays +7: only the colour changes" },
    ],
    correct: "falls",
    actLabel: "Add the sugar",
    watching: "Purple… green… brown…",
    runMs: 6000,
    explanation: {
      see: "Purple, then green, then a brown-black solid settling out of a pale yellow-brown liquid.",
      particles: "Sugar gives up electrons (it is oxidised); manganese takes them, one step at a time.",
      symbols: "MnO₄⁻ (+7) → MnO₄²⁻ (+6) → MnO₂ (+4). In acid, with iron(II), it goes all the way to Mn²⁺ (+2), almost colourless. Reduction is a fall in oxidation number; oxidation a rise.",
    },
  },
  {
    id: "exceptions",
    title: "When the usual values break",
    question: "Oxygen is usually −2. What is it in hydrogen peroxide, H₂O₂?",
    options: [
      { id: "m1", label: "−1: H is +1, so the two O share −2" },
      { id: "m2", label: "−2, as always" },
      { id: "0", label: "0" },
    ],
    correct: "m1",
    actLabel: "Check three",
    watching: "H₂O₂… OF₂… NaH…",
    runMs: 4500,
    explanation: {
      see: "Three compounds that break the usual values.",
      particles: "In H₂O₂ the two O atoms are bonded to each other: that bond's electrons are shared equally. In OF₂, F is more electronegative than O. In NaH, H is more electronegative than Na.",
      symbols: "The rules have an order: F −1 always; group 1 +1, group 2 +2; H +1 (−1 with metals); O −2 (−1 in peroxides, −½ in superoxides, +2 with F). H₂O₂: O −1. OF₂: O +2. NaH: H −1.",
    },
  },
  {
    id: "fractions",
    title: "A fraction?",
    question: "Magnetite is Fe₃O₄. The rules give 3x + 4(−2) = 0. What does that mean for iron?",
    options: [
      { id: "avg", label: "x = +8/3: an average over one Fe²⁺ and two Fe³⁺" },
      { id: "wrong", label: "Impossible: oxidation numbers must be whole numbers" },
      { id: "three", label: "Round it: all three Fe are +3" },
    ],
    correct: "avg",
    actLabel: "Solve it",
    watching: "3x = 8…",
    runMs: 4000,
    explanation: {
      see: "Magnetite is black and magnetic: FeO·Fe₂O₃ in one crystal.",
      particles: "No atom carries 8/3 of a charge. One iron is +2 and two are +3; the rules only see the total.",
      symbols: "Fe₃O₄: 3x = +8, x = +8/3. S₄O₆²⁻ (tetrathionate): 4x − 12 = −2, x = +5/2 (two S at +5, two at 0). An oxidation number is bookkeeping, not a real charge.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "chromate",
    format: "MCQ",
    prompt: ["What is the oxidation number of Cr in K₂CrO₄?"],
    options: [
      { id: "a", label: "+6" },
      { id: "b", label: "+7" },
      { id: "c", label: "+3" },
      { id: "d", label: "+4" },
    ],
    correct: "a",
    explanation: "2(+1) + x + 4(−2) = 0 ⇒ x = +6.",
  },
  {
    id: "highest",
    format: "MCQ",
    prompt: ["In which compound is nitrogen in its highest oxidation state?"],
    options: [
      { id: "a", label: "N₂O₅" },
      { id: "b", label: "NO₂" },
      { id: "c", label: "NH₃" },
      { id: "d", label: "N₂" },
    ],
    correct: "a",
    explanation: "N₂O₅: 2x − 10 = 0, +5. NO₂ +4, N₂ 0, NH₃ −3.",
  },
  {
    id: "oxidised",
    format: "MCQ",
    prompt: ["In 2Cu²⁺ + 4I⁻ → 2CuI + I₂, which species is oxidised?"],
    options: [
      { id: "a", label: "I⁻ (−1 → 0)" },
      { id: "b", label: "Cu²⁺ (+2 → +1)" },
      { id: "c", label: "Both" },
      { id: "d", label: "Neither: no oxidation numbers change" },
    ],
    correct: "a",
    explanation: "Some iodide rises from −1 to 0 (oxidised); copper falls from +2 to +1 (reduced). The I⁻ that ends in CuI stays at −1.",
  },
  {
    id: "fraction",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The oxidation number of Fe in Fe₃O₄ is +8/3.", "Reason (R): An oxidation number is the actual charge on an atom."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true (as an average); R is false: oxidation numbers are bookkeeping, and no atom carries a charge of 8/3.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The chemical chameleon" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
