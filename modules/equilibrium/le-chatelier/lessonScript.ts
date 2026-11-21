import type { StressKind } from "./useThiocyanateEquilibrium";

export interface Option {
  id: string;
  label: string;
}

export interface Stress {
  kind: StressKind;
  /** What's on the bottle label. */
  reagent: string;
  formula: string;
  /** Short name for the results table. */
  change: string;
  /** Instruction once the prediction is locked in. */
  action: string;
  question: string;
  options: Option[];
  correct: string;
  /** One line per level of representation, shown after the system settles. */
  explain: {
    lab: string;
    particle: string;
    symbolic: (qAfter: string, K: string) => string;
  };
}

const COLOUR_OPTIONS: Option[] = [
  { id: "redder", label: "Deeper red" },
  { id: "paler", label: "Paler" },
  { id: "same", label: "No change" },
];

export const STRESSES: Record<StressKind, Stress> = {
  "add-scn": {
    kind: "add-scn",
    reagent: "KSCN",
    formula: "SCN⁻",
    change: "Add SCN⁻",
    action: "Drag the KSCN dropper onto the flask (or tap it).",
    question: "You add a few drops of potassium thiocyanate — more SCN⁻ ions. What happens to the colour?",
    options: COLOUR_OPTIONS,
    correct: "redder",
    explain: {
      lab: "The red deepened.",
      particle:
        "The new SCN⁻ ions ran into free Fe³⁺ more often, so complexes formed faster than they broke apart — until the two rates matched again.",
      symbolic: (q, K) =>
        `Extra SCN⁻ made the bottom of Q bigger, so Q dropped to ${q} — below K = ${K}. The forward reaction ran until Q climbed back up to K.`,
    },
  },
  "add-fe": {
    kind: "add-fe",
    reagent: "FeCl₃",
    formula: "Fe³⁺",
    change: "Add Fe³⁺",
    action: "Drag the FeCl₃ dropper onto the flask (or tap it).",
    question: "Now you add drops of iron(III) chloride — more Fe³⁺ ions. What happens to the colour?",
    options: COLOUR_OPTIONS,
    correct: "redder",
    explain: {
      lab: "The red deepened again.",
      particle: "More Fe³⁺ means more Fe³⁺–SCN⁻ collisions, so formation outran breaking apart until the rates were equal again.",
      symbolic: (q, K) =>
        `Same logic from the other reactant: Q fell to ${q}, below K = ${K}, so the equilibrium shifted forward.`,
    },
  },
  "add-oxalate": {
    kind: "add-oxalate",
    reagent: "Oxalic acid",
    formula: "C₂O₄²⁻",
    change: "Remove Fe³⁺",
    action: "Drag the oxalic acid dropper onto the flask (or tap it).",
    question:
      "Oxalate ions grab free Fe³⁺ and lock it away as a nearly colourless complex — they remove Fe³⁺ from the equilibrium. What happens to the red colour?",
    options: COLOUR_OPTIONS,
    correct: "paler",
    explain: {
      lab: "The colour faded.",
      particle:
        "Oxalate took free Fe³⁺ out of play. With fewer Fe³⁺ ions around, complexes formed more slowly while they still broke apart at the old rate — so the complex count fell.",
      symbolic: (q, K) =>
        `Removing Fe³⁺ made the bottom of Q smaller, so Q rose to ${q} — above K = ${K}. The backward reaction ran until Q fell back to K.`,
    },
  },
  "add-water": {
    kind: "add-water",
    reagent: "Water",
    formula: "H₂O",
    change: "Dilute",
    action: "Drag the wash bottle onto the flask (or tap it).",
    question: "The tricky one. You add water to the flask. Diluting obviously makes it paler — but does the equilibrium itself shift?",
    options: [
      { id: "paler-only", label: "Paler, only because it's diluted" },
      { id: "paler-shift", label: "Paler, and the equilibrium shifts backward too" },
      { id: "redder", label: "Paler, but the equilibrium shifts forward" },
      { id: "same", label: "No change" },
    ],
    correct: "paler-shift",
    explain: {
      lab: "Compare the two swatches: the real flask ended up paler than dilution alone would make it.",
      particle:
        "The zoom lens always shows the same small volume, so after diluting it holds fewer ions of every kind. Fe³⁺ and SCN⁻ meet less often, formation slows more than breaking apart, and some complexes come apart.",
      symbolic: (q, K) =>
        `Every concentration fell by the same factor, but Q has two concentrations multiplied on the bottom and only one on top — so Q rose to ${q}, above K = ${K}. The backward reaction ran until Q = K.`,
    },
  },
};

export const STRESS_ORDER: StressKind[] = ["add-scn", "add-fe", "add-oxalate", "add-water"];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; stress: StressKind }
  | { kind: "principle"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Make the equilibrium" },
  { kind: "predict", title: "Add more SCN⁻", stress: "add-scn" },
  { kind: "predict", title: "Add more Fe³⁺", stress: "add-fe" },
  { kind: "predict", title: "Remove Fe³⁺", stress: "add-oxalate" },
  { kind: "predict", title: "Dilute it", stress: "add-water" },
  { kind: "principle", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** NCERT Class XI, Unit 6 wording of the principle. */
export const LE_CHATELIER_STATEMENT =
  "A change in any of the factors that determine the equilibrium conditions of a system will cause the system to change in such a manner so as to reduce or to counteract the effect of the change.";

export interface CheckQuestion {
  id: string;
  format: string;
  prompt: string[];
  options: Option[];
  correct: string;
  explanation: string;
}

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): Adding oxalic acid to the red solution of [Fe(SCN)]²⁺ makes its colour fade.",
      "Reason (R): Oxalate ions remove Fe³⁺ ions, so Q becomes greater than K and the equilibrium shifts backward.",
    ],
    options: [
      { id: "a", label: "Both A and R are true, and R is the correct explanation of A." },
      { id: "b", label: "Both A and R are true, but R is not the correct explanation of A." },
      { id: "c", label: "A is true, but R is false." },
      { id: "d", label: "A is false, but R is true." },
    ],
    correct: "a",
    explanation: "This is exactly what you saw in step 4: removing Fe³⁺ pushed Q above K, and the backward shift used up red [Fe(SCN)]²⁺.",
  },
  {
    id: "k",
    format: "MCQ",
    prompt: ["Which of these changes the value of K for Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺?"],
    options: [
      { id: "scn", label: "Adding KSCN" },
      { id: "ox", label: "Adding oxalic acid" },
      { id: "water", label: "Adding water" },
      { id: "heat", label: "Heating the solution" },
    ],
    correct: "heat",
    explanation:
      "K depends only on temperature. Every change you made in this lesson moved Q, and the system shifted until Q equalled the same K — look at the K marker: it never moved.",
  },
  {
    id: "num",
    format: "Numerical (case-based)",
    prompt: [
      "A student mixes solutions so that, at one instant, [Fe³⁺] = 1.0×10⁻³ M, [SCN⁻] = 2.0×10⁻³ M and [Fe(SCN)²⁺] = 5.0×10⁻⁴ M. Take K = 140.",
      "In which direction will the reaction proceed?",
    ],
    options: [
      { id: "f", label: "Forward — the solution gets redder" },
      { id: "b", label: "Backward — the solution gets paler" },
      { id: "n", label: "Neither — it is already at equilibrium" },
    ],
    correct: "b",
    explanation: "Q = (5.0×10⁻⁴) / ((1.0×10⁻³)(2.0×10⁻³)) = 250. Since Q > K (250 > 140), the reaction proceeds backward until Q falls to 140.",
  },
];
