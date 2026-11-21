import { empiricalFromPercent, molecularFromEmpirical, percentComposition, type PercentRow } from "@/chem-engine/basic-concepts/composition";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export interface Compound {
  id: string;
  name: string;
  rows: PercentRow[];
  /** Measured molar mass, if known (g mol⁻¹). */
  molarMass?: number;
  appearance: string;
}

/** NCERT's worked example (it is 1,2-dichloroethane). */
export const NCERT_COMPOUND: Compound = {
  id: "ncert",
  name: "an unknown colourless liquid",
  rows: [
    { element: "H", percent: 4.07 },
    { element: "C", percent: 24.27 },
    { element: "Cl", percent: 71.65 },
  ],
  molarMass: 98.95,
  appearance: "#e0f2fe",
};

export const MAGNETITE: Compound = {
  id: "magnetite",
  name: "a black, magnetic iron oxide",
  rows: [
    { element: "Fe", percent: 72.36 },
    { element: "O", percent: 27.64 },
  ],
  appearance: "#27272a",
};

function solved(c: Compound) {
  const r = empiricalFromPercent(c.rows);
  if (!r.ok) throw new Error(r.message);
  return r;
}
export const NCERT = solved(NCERT_COMPOUND);
export const NCERT_MOLECULAR = molecularFromEmpirical(NCERT.formula, NCERT_COMPOUND.molarMass!);
export const MAG = solved(MAGNETITE);

const mol = (el: string) => NCERT.rows.find((r) => r.element === el)!.moles.toFixed(2);
const smallest = Math.min(...NCERT.rows.map((r) => r.moles)).toFixed(2);

export type RoundId = "moles" | "ratio" | "molecular" | "messy";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: Round[] = [
  {
    id: "moles",
    title: "Most atoms?",
    question: "In the 100 g sample, which element has the most atoms?",
    options: [
      { id: "Cl", label: "Chlorine: it has by far the biggest percentage" },
      { id: "C", label: "Carbon" },
      { id: "H", label: "Hydrogen" },
      { id: "same", label: "They all have the same number" },
    ],
    correct: "H",
    actLabel: "Convert grams to moles",
    watching: "Converting…",
    explanation: {
      see: "By mass, chlorine dominates: 71.65 g of the 100 g. Counted in atoms, the picture flips.",
      particles: "Hydrogen atoms are so light that its 4.07 g holds about twice as many atoms as carbon's 24.27 g or chlorine's 71.65 g.",
      symbols: `moles = grams ÷ atomic mass: H 4.07 ÷ 1.008 = ${mol("H")}; C 24.27 ÷ 12.011 = ${mol("C")}; Cl 71.65 ÷ 35.45 = ${mol("Cl")}.`,
    },
  },
  {
    id: "ratio",
    title: "Simplest ratio",
    question: "So what is the simplest whole-number ratio of atoms, C : H : Cl?",
    options: [
      { id: "pct", label: "24 : 4 : 72 (from the percentages)" },
      { id: "121", label: "1 : 2 : 1" },
      { id: "242", label: "2 : 4 : 2" },
      { id: "143", label: "1 : 4 : 3" },
    ],
    correct: "121",
    actLabel: "Divide by the smallest",
    watching: "Grouping the atoms…",
    explanation: {
      see: "Nothing new at the bench: the formula comes from arithmetic on the masses you already have.",
      particles: "The atoms sort into identical units, each one C, two H and one Cl: CH₂Cl.",
      symbols: `Divide every mole value by the smallest (${smallest}): C ${NCERT.rows.find((r) => r.element === "C")!.ratio.toFixed(2)} : H ${NCERT.rows.find((r) => r.element === "H")!.ratio.toFixed(2)} : Cl ${NCERT.rows.find((r) => r.element === "Cl")!.ratio.toFixed(2)}. The simplest whole-number ratio is the empirical formula, ${NCERT.formula}. (2 : 4 : 2 is the same ratio, just not the simplest.)`,
    },
  },
  {
    id: "molecular",
    title: "Is that the molecule?",
    question: `A separate experiment measures the compound's molar mass: ${NCERT_COMPOUND.molarMass} g mol⁻¹. Is its molecular formula CH₂Cl?`,
    options: [
      { id: "yes", label: "Yes, CH₂Cl" },
      { id: "x2", label: "No, C₂H₄Cl₂" },
      { id: "x3", label: "No, C₃H₆Cl₃" },
    ],
    correct: "x2",
    actLabel: "Use the molar mass",
    watching: "Joining units into molecules…",
    explanation: {
      see: "The molar mass has to be measured separately. Unit XII-1 shows one way, using colligative properties.",
      particles: "Each real molecule is two CH₂Cl units joined: C₂H₄Cl₂ (1,2-dichloroethane). The 1 : 2 : 1 ratio inside doesn't change.",
      symbols: `M(CH₂Cl) = ${NCERT_MOLECULAR.empiricalMass.toFixed(2)} g mol⁻¹; n = ${NCERT_COMPOUND.molarMass} ÷ ${NCERT_MOLECULAR.empiricalMass.toFixed(2)} = ${NCERT_MOLECULAR.n}; molecular formula = (CH₂Cl)₂ = C₂H₄Cl₂. Benzene (C₆H₆) and ethyne (C₂H₂) share the empirical formula CH: only the molar mass tells them apart.`,
    },
  },
  {
    id: "messy",
    title: "Messy data",
    question: "A black iron oxide is 72.36 % Fe and 27.64 % O. Dividing by the smallest gives Fe : O = 1 : 1.33. What is its formula?",
    options: [
      { id: "FeO", label: "FeO: round 1.33 down to 1" },
      { id: "Fe2O3", label: "Fe₂O₃: multiply by 2" },
      { id: "Fe3O4", label: "Fe₃O₄: multiply by 3" },
    ],
    correct: "Fe3O4",
    actLabel: "Try multipliers",
    watching: "Trying ×1, ×2, ×3…",
    explanation: {
      see: "This is magnetite, the magnetic iron ore (lodestone).",
      particles: "The atoms group into units of three Fe and four O.",
      symbols: `×1 → 1 : 1.33 ✗; ×2 → 2 : 2.67 ✗; ×3 → 3 : ${(MAG.rows[1].ratio * 3).toFixed(2)} ✓. A ratio ending in .5 needs ×2; .33 or .67 needs ×3; .25 or .75 needs ×4. Rounding 1.33 down to 1 would describe a different compound.`,
    },
  },
];

const ethanolC = percentComposition("C2H5OH").find((r) => r.element === "C")!.percent;

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "ethanol",
    format: "Numerical",
    prompt: ["What is the mass percent of carbon in ethanol, C₂H₅OH (C = 12.011, H = 1.008, O = 15.999)?"],
    options: [
      { id: "a", label: `${ethanolC.toFixed(2)} %` },
      { id: "b", label: `${(ethanolC / 2).toFixed(2)} %` },
      { id: "c", label: "34.73 %" },
      { id: "d", label: "13.13 %" },
    ],
    correct: "a",
    explanation: `Mass of C in one mole = 2 × 12.011 = 24.022 g; M = 46.069 g mol⁻¹; 24.022 ÷ 46.069 × 100 = ${ethanolC.toFixed(2)} %. Halving it forgets that there are two carbons.`,
  },
  {
    id: "glucose",
    format: "Numerical",
    prompt: ["A compound is 40.0 % C, 6.71 % H and 53.3 % O by mass. Its empirical formula is:"],
    options: [
      { id: "a", label: "C₆H₁₂O₆" },
      { id: "b", label: "CH₂O" },
      { id: "c", label: "CHO" },
      { id: "d", label: "C₂H₄O" },
    ],
    correct: "b",
    explanation: "Moles: C 3.33, H 6.66, O 3.33 → 1 : 2 : 1 → CH₂O. (This is glucose's composition, but C₆H₁₂O₆ is the molecular formula; you'd need the molar mass to get it.)",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Benzene (C₆H₆) and ethyne (C₂H₂) have the same empirical formula.", "Reason (R): An empirical formula gives the simplest whole-number ratio of atoms, not their actual number in a molecule."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both reduce to 1 : 1, so both are CH. R is exactly why: the empirical formula keeps only the ratio.",
  },
  {
    id: "nitrogen",
    format: "Numerical",
    prompt: ["Analysis of an oxide of nitrogen gives the mole ratio N : O = 1 : 2.49. Its empirical formula is:"],
    options: [
      { id: "a", label: "NO₂" },
      { id: "b", label: "N₂O₅" },
      { id: "c", label: "NO₃" },
      { id: "d", label: "N₂O₃" },
    ],
    correct: "b",
    explanation: "2.49 is (within experimental error) 2.5, so multiply by 2: N : O = 2 : 4.98 ≈ 2 : 5 → N₂O₅. Rounding 2.49 down to 2 (NO₂) is the classic mistake.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The analysis" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
