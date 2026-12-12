import { TYPED_REACTIONS } from "@/chem-data/redox";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { TYPED_REACTIONS };
export const typed = (id: string) => TYPED_REACTIONS.find((r) => r.id === id)!;

/**
 * Bench colours. Standard observations: bromine in hexane orange-red (as in 3.5); chlorine
 * water very pale yellow-green; bleach decolourises a drop of blue ink.
 */
export const HEXANE_BR2 = "#c2410c";
export const CL2_WATER = "#ecfccb";
export const INK = "#2563eb";

export type RoundId = "peroxide" | "chlorate" | "halogen" | "bleach";

export interface Round {
  id: RoundId;
  reaction: string;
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
    id: "peroxide",
    reaction: "H2O2",
    title: "Peroxide breaks down",
    question: "2H₂O₂ → 2H₂O + O₂ (MnO₂ speeds it up). Oxygen is −1 in H₂O₂. What happens to it?",
    options: [
      { id: "both", label: "Some goes down to −2 (water), some up to 0 (O₂): it is both reduced and oxidised" },
      { id: "ox", label: "All of it is oxidised to O₂" },
      { id: "none", label: "Nothing: it just splits up" },
    ],
    correct: "both",
    actLabel: "Add the MnO₂",
    watching: "Fizzing…",
    runMs: 4500,
    explanation: {
      see: "Vigorous fizzing; a glowing splint bursts into flame: oxygen.",
      particles: "Of every two O atoms in H₂O₂, one takes an electron (to −2, in water) and one gives one up (to 0, in O₂).",
      symbols: "One element, in one compound, both oxidised and reduced: disproportionation. MnO₂ is a catalyst: not in the equation, unchanged at the end.",
    },
  },
  {
    id: "chlorate",
    reaction: "KClO3",
    title: "Potassium chlorate",
    question: "Heated, potassium chlorate gives off oxygen: 2KClO₃ → 2KCl + 3O₂. What type of redox reaction?",
    options: [
      { id: "decomp", label: "Decomposition: one compound breaks into simpler substances (Cl +5 → −1, O −2 → 0)" },
      { id: "comb", label: "Combination" },
      { id: "notredox", label: "Not redox: nothing gains or loses electrons" },
    ],
    correct: "decomp",
    actLabel: "Read the data card",
    watching: "Heating (as data)…",
    runMs: 3500,
    explanation: {
      see: "Oxygen given off (it relights a glowing splint); white potassium chloride left.",
      particles: "Within each KClO₃, chlorine takes electrons from oxygen: the compound reduces and oxidises itself.",
      symbols: "Decomposition redox: one reactant, two or more products, oxidation numbers change. Not every decomposition is redox: CaCO₃ → CaO + CO₂ changes none.",
    },
  },
  {
    id: "halogen",
    reaction: "Cl2KBr",
    title: "Chlorine and bromide",
    question: "Chlorine water is shaken with potassium bromide and hexane: the hexane turns orange-red. What type of reaction is Cl₂ + 2KBr → 2KCl + Br₂?",
    options: [
      { id: "disp", label: "Displacement: chlorine takes bromide's electron and pushes bromine out" },
      { id: "dispro", label: "Disproportionation" },
      { id: "comb", label: "Combination" },
    ],
    correct: "disp",
    actLabel: "Shake with hexane",
    watching: "Shaking…",
    runMs: 4000,
    explanation: {
      see: "The hexane layer on top turns orange-red: bromine (3.5).",
      particles: "Chlorine atoms hold electrons more strongly than bromine: they take them from bromide ions.",
      symbols: "Cl 0 → −1 (reduced), Br −1 → 0 (oxidised). An element displaces another from its compound: displacement. 7.2's metal displacements are the same type.",
    },
  },
  {
    id: "bleach",
    reaction: "bleach",
    title: "Making bleach",
    question: "Chlorine bubbled into cold dilute NaOH gives NaCl and NaOCl (bleach). What happens to chlorine's oxidation number?",
    options: [
      { id: "both", label: "0 → −1 in NaCl and 0 → +1 in NaOCl: disproportionation" },
      { id: "down", label: "It falls to −1 in both" },
      { id: "up", label: "It rises in both" },
    ],
    correct: "both",
    actLabel: "Bubble in chlorine",
    watching: "Bubbling…",
    runMs: 4500,
    explanation: {
      see: "The solution stays colourless, but a drop of blue ink added afterwards is bleached.",
      particles: "Of each Cl₂, one atom takes an electron (Cl⁻) and the other gives one to oxygen (OCl⁻).",
      symbols: "Cl₂ + 2NaOH → NaCl + NaOCl + H₂O. Cl 0 → −1 and +1: disproportionation, the reaction behind household bleach.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "classify",
    format: "MCQ",
    prompt: ["2Na + 2H₂O → 2NaOH + H₂ is:"],
    options: [
      { id: "a", label: "A displacement reaction (hydrogen displaced from water)" },
      { id: "b", label: "A combination reaction" },
      { id: "c", label: "A disproportionation" },
      { id: "d", label: "Not redox" },
    ],
    correct: "a",
    explanation: "Na 0 → +1; H +1 → 0. Sodium displaces hydrogen from water.",
  },
  {
    id: "dispro",
    format: "MCQ",
    prompt: ["Which is a disproportionation?"],
    options: [
      { id: "a", label: "3NO₂ + H₂O → 2HNO₃ + NO" },
      { id: "b", label: "2Mg + O₂ → 2MgO" },
      { id: "c", label: "Zn + Cu²⁺ → Zn²⁺ + Cu" },
      { id: "d", label: "2KClO₃ → 2KCl + 3O₂" },
    ],
    correct: "a",
    explanation: "N +4 in NO₂ goes to +5 (HNO₃) and +2 (NO): the same element both oxidised and reduced.",
  },
  {
    id: "limestone",
    format: "MCQ",
    prompt: ["CaCO₃ → CaO + CO₂ is a decomposition. Is it a redox reaction?"],
    options: [
      { id: "a", label: "No: Ca stays +2, C +4 and O −2" },
      { id: "b", label: "Yes: every decomposition is redox" },
      { id: "c", label: "Yes: carbon is oxidised" },
      { id: "d", label: "Yes: oxygen is released" },
    ],
    correct: "a",
    explanation: "No oxidation number changes, so it is not redox. (O₂ isn't released: the oxygen stays in CO₂ and CaO.)",
  },
  {
    id: "two",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The decomposition of H₂O₂ is a disproportionation.", "Reason (R): In a disproportionation, two different reactants exchange electrons."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true; R is false: in a disproportionation one element in a single reactant is both oxidised and reduced.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Gas, colour and a data card" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Four types" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
