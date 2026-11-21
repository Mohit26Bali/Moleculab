import { SIMPLE_REDOX } from "@/chem-data/redox";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { SIMPLE_REDOX };
export const reaction = (id: string) => SIMPLE_REDOX.find((r) => r.id === id)!;

/** The particles that swap electrons in each reaction, before and after (charges or oxidation numbers). */
export const HOPS: Record<string, { donor: { before: string; after: string }; acceptor: { before: string; after: string }; electrons: number }> = {
  MgO2: { donor: { before: "Mg", after: "Mg²⁺" }, acceptor: { before: "O", after: "O²⁻" }, electrons: 2 },
  NaCl2: { donor: { before: "Na", after: "Na⁺" }, acceptor: { before: "Cl", after: "Cl⁻" }, electrons: 1 },
  CuOH2: { donor: { before: "H₂", after: "2H(+1)" }, acceptor: { before: "Cu²⁺", after: "Cu" }, electrons: 2 },
  ZnCu: { donor: { before: "Zn", after: "Zn²⁺" }, acceptor: { before: "Cu²⁺", after: "Cu" }, electrons: 2 },
  FeCu: { donor: { before: "Fe", after: "Fe²⁺" }, acceptor: { before: "Cu²⁺", after: "Cu" }, electrons: 2 },
  H2SCl2: { donor: { before: "S(−2)", after: "S(0)" }, acceptor: { before: "Cl₂", after: "2Cl(−1)" }, electrons: 2 },
};

export type RoundId = "burn" | "copperOxide" | "zinc" | "electrons";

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
    id: "burn",
    title: "Magnesium burns",
    question: "Magnesium ribbon burns in air to white magnesium oxide: 2Mg + O₂ → 2MgO. Is the magnesium oxidised or reduced?",
    options: [
      { id: "ox", label: "Oxidised: oxygen is added to it" },
      { id: "red", label: "Reduced" },
      { id: "neither", label: "Neither: it just burns" },
    ],
    correct: "ox",
    actLabel: "Light it",
    watching: "Burning…",
    runMs: 4000,
    explanation: {
      see: "A dazzling white flame, then a white powder.",
      particles: "Magnesium atoms combine with oxygen from the air.",
      symbols: "The classical definition: oxidation is addition of oxygen (or removal of hydrogen); reduction is removal of oxygen (or addition of hydrogen).",
    },
  },
  {
    id: "copperOxide",
    title: "Hydrogen and copper oxide",
    question: "Hydrogen passed over hot black copper(II) oxide: CuO + H₂ → Cu + H₂O. What is oxidised, and what reduced?",
    options: [
      { id: "right", label: "H₂ is oxidised (gains oxygen); CuO is reduced (loses it)" },
      { id: "swap", label: "CuO is oxidised; H₂ is reduced" },
      { id: "only", label: "Only CuO changes: it is reduced" },
    ],
    correct: "right",
    actLabel: "Heat it in hydrogen",
    watching: "Heating…",
    runMs: 5000,
    explanation: {
      see: "The black powder turns pink-brown (copper) and droplets of water collect at the cool end.",
      particles: "Oxygen moves from copper to hydrogen. One substance's loss is the other's gain.",
      symbols: "Oxidation and reduction always happen together: redox. CuO, which gives up oxygen, is the oxidising agent; H₂ is the reducing agent.",
    },
  },
  {
    id: "zinc",
    title: "No oxygen at all",
    question: "Zinc in blue copper sulfate: a brown coat forms, the blue fades. Zn + Cu²⁺ → Zn²⁺ + Cu. No oxygen moves. Is it redox?",
    options: [
      { id: "yes", label: "Yes: zinc loses electrons (oxidised) and Cu²⁺ gains them (reduced)" },
      { id: "no", label: "No: no oxygen is added or removed" },
      { id: "half", label: "Only half of one: Cu²⁺ is reduced, nothing is oxidised" },
    ],
    correct: "yes",
    actLabel: "Drop in the zinc",
    watching: "Coating…",
    runMs: 4500,
    explanation: {
      see: "Brown copper coats the zinc; the blue fades; the beaker gets warm.",
      particles: "Each zinc atom hands two electrons to a copper ion. Sulfate ions do nothing (spectators).",
      symbols: "Zn → Zn²⁺ + 2e⁻ (oxidation: loss of electrons). Cu²⁺ + 2e⁻ → Cu (reduction: gain). The electron definition covers reactions the oxygen one misses.",
    },
  },
  {
    id: "electrons",
    title: "Back to magnesium",
    question: "In 2Mg + O₂ → 2MgO, magnesium oxide is ionic (Mg²⁺O²⁻). So what happened to the electrons?",
    options: [
      { id: "mg", label: "Each Mg gave 2 electrons to an O atom" },
      { id: "o", label: "O gave electrons to Mg" },
      { id: "none", label: "None moved: oxygen was simply added" },
    ],
    correct: "mg",
    actLabel: "Show the electrons",
    watching: "Electrons moving…",
    runMs: 4000,
    explanation: {
      see: "The same white powder: Mg²⁺ and O²⁻ ions in a lattice.",
      particles: "Magnesium atoms lose two electrons each; oxygen atoms take two each.",
      symbols: "2Mg → 2Mg²⁺ + 4e⁻; O₂ + 4e⁻ → 2O²⁻. Adding oxygen was electron loss all along: the oxygen definition is a special case. O₂ is the oxidising agent (it takes electrons and is reduced); Mg is the reducing agent.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "agent",
    format: "MCQ",
    prompt: ["In CuO + H₂ → Cu + H₂O, the oxidising agent is:"],
    options: [
      { id: "a", label: "CuO" },
      { id: "b", label: "H₂" },
      { id: "c", label: "Cu" },
      { id: "d", label: "H₂O" },
    ],
    correct: "a",
    explanation: "CuO gives oxygen to hydrogen (oxidising it) and is itself reduced.",
  },
  {
    id: "half",
    format: "MCQ",
    prompt: ["Which half-equation shows an oxidation?"],
    options: [
      { id: "a", label: "Fe²⁺ → Fe³⁺ + e⁻" },
      { id: "b", label: "Cl₂ + 2e⁻ → 2Cl⁻" },
      { id: "c", label: "Cu²⁺ + 2e⁻ → Cu" },
      { id: "d", label: "O + 2e⁻ → O²⁻" },
    ],
    correct: "a",
    explanation: "Electrons appear on the right: Fe²⁺ loses one. The others gain electrons (reduction).",
  },
  {
    id: "reduced",
    format: "MCQ",
    prompt: ["In 2Na + Cl₂ → 2NaCl, which substance is reduced?"],
    options: [
      { id: "a", label: "Cl₂" },
      { id: "b", label: "Na" },
      { id: "c", label: "NaCl" },
      { id: "d", label: "Neither: no oxygen is involved" },
    ],
    correct: "a",
    explanation: "Each Cl atom gains an electron from sodium: Cl₂ + 2e⁻ → 2Cl⁻.",
  },
  {
    id: "oxygen",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Zn + Cu²⁺ → Zn²⁺ + Cu is a redox reaction.", "Reason (R): Oxidation always involves gain of oxygen."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true (electrons move from Zn to Cu²⁺); R is false: oxidation is loss of electrons, whether or not oxygen is involved.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Three reactions" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Oxidation and reduction" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
