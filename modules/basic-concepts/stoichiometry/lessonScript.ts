import { balanceEquation, type Equation } from "@/chem-engine/basic-concepts/balance";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { limitingReagent } from "@/chem-engine/basic-concepts/stoichiometry";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import type { Scenario } from "./Scenes";

function balanced(text: string): Equation {
  const r = balanceEquation(text);
  if (!r.ok) throw new Error(r.message);
  return r.equation;
}

/** The unbalanced skeleton the learner starts from. */
export const SKELETON: Equation = {
  reactants: [
    { formula: "H2", coefficient: 1 },
    { formula: "O2", coefficient: 1 },
  ],
  products: [{ formula: "H2O", coefficient: 1 }],
};

function scenario(text: string, given: Record<string, number>, unit: "g" | "kg"): Scenario {
  const eq = balanced(text);
  return { eq, given, result: limitingReagent(eq, given), unit };
}

export const WATER = scenario("H2 + O2 -> H2O", { H2: 10, O2: 32 }, "g");
export const AMMONIA = scenario("N2 + H2 -> NH3", { N2: 50000, H2: 10000 }, "kg");

const g2 = (x: number) => x.toFixed(2);
const nh3IfN2Limiting = (AMMONIA.result.molesGiven.N2 * 2 * molarMass("NH3")) / 1000;

export type RoundId = "subscripts" | "limiting" | "total" | "ammonia";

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
    id: "subscripts",
    title: "Change the formula?",
    question: "A student \"balances\" H₂ + O₂ → H₂O by rewriting it as H₂ + O₂ → H₂O₂. Now the atoms match. Is that a correct way to balance it?",
    options: [
      { id: "yes", label: "Yes: the atom counts match" },
      { id: "no", label: "No: H₂O₂ is a different substance" },
      { id: "ok1", label: "Yes, as long as every coefficient is 1" },
    ],
    correct: "no",
    actLabel: "Compare the two substances",
    watching: "Comparing…",
    explanation: {
      see: "Water and hydrogen peroxide are different liquids with different properties: one you drink, the other is a bleach.",
      particles: "H₂O has one O for every two H; H₂O₂ has two. Changing a subscript changes the molecule itself.",
      symbols: "Both equations balance, but they describe different reactions. Balance only by changing coefficients: 2H₂ + O₂ → 2H₂O.",
    },
  },
  {
    id: "limiting",
    title: "Which runs out first?",
    question: "10 g of hydrogen and 32 g of oxygen react in a sealed vessel: 2H₂ + O₂ → 2H₂O. Which one runs out first?",
    options: [
      { id: "H2", label: "Hydrogen: there's much less of it by mass" },
      { id: "O2", label: "Oxygen" },
      { id: "both", label: "Both run out together" },
    ],
    correct: "O2",
    actLabel: "Spark the mixture",
    watching: "Reacting, one molecule pairing at a time…",
    explanation: {
      see: `The oxygen bar drops to zero; ${g2(WATER.result.leftoverMass.H2)} g of hydrogen is still there.`,
      particles: "Each reaction takes 2 H₂ and 1 O₂. Hydrogen molecules are so light that 10 g is about 5 mol, far more than the 2 mol needed for 1 mol of O₂, so the oxygen is used up first and H₂ molecules are left over (ringed).",
      symbols: `moles ÷ coefficient: H₂ ${WATER.result.molesGiven.H2.toFixed(2)} ÷ 2 = ${WATER.result.perCoefficient.H2.toFixed(2)}; O₂ ${WATER.result.molesGiven.O2.toFixed(2)} ÷ 1 = ${WATER.result.perCoefficient.O2.toFixed(2)}. The smallest decides: O₂ is the limiting reagent, H₂ is in excess.`,
    },
  },
  {
    id: "total",
    title: "Where did the mass go?",
    question: "There were 10 g + 32 g = 42 g of reactants. How much water formed?",
    options: [
      { id: "42", label: "42 g: mass is conserved" },
      { id: "36", label: "About 36 g, with about 6 g of hydrogen left over" },
      { id: "less", label: "Less than 36 g: some mass is lost as heat" },
    ],
    correct: "36",
    actLabel: "Weigh everything in the vessel",
    watching: "Weighing…",
    explanation: {
      see: `${g2(WATER.result.massReacting.H2O)} g of water and ${g2(WATER.result.leftoverMass.H2)} g of unused hydrogen: 42.00 g in total.`,
      particles: "Every atom is still in the vessel: the excess H₂ molecules (ringed) simply never reacted.",
      symbols: `Mass is conserved for the whole vessel, not for the product alone. The water's mass equals the reactants used (${g2(WATER.result.massReacting.H2)} g H₂ + ${g2(WATER.result.massReacting.O2)} g O₂), not the reactants supplied.`,
    },
  },
  {
    id: "ammonia",
    title: "NCERT's ammonia problem",
    question: "NCERT's problem: 50.0 kg of N₂ and 10.0 kg of H₂ are mixed to make ammonia (N₂ + 3H₂ → 2NH₃). Which is the limiting reagent, and how much NH₃ forms?",
    options: [
      { id: "n2", label: `N₂ is limiting; ${nh3IfN2Limiting.toFixed(1)} kg of NH₃` },
      { id: "h2", label: `H₂ is limiting; ${(AMMONIA.result.massReacting.NH3 / 1000).toFixed(1)} kg of NH₃` },
      { id: "all", label: "H₂ is limiting; 60.0 kg of NH₃ (all the mass)" },
    ],
    correct: "h2",
    actLabel: "Run the reaction",
    watching: "Reacting…",
    explanation: {
      see: `All 10.0 kg of hydrogen is used up; ${(AMMONIA.result.leftoverMass.N2 / 1000).toFixed(2)} kg of nitrogen is left over.`,
      particles: `Each N₂ needs three H₂. There are only about ${(AMMONIA.result.molesGiven.H2 / AMMONIA.result.molesGiven.N2).toFixed(1)} H₂ for every N₂, so the hydrogen runs out first.`,
      symbols: `÷ coefficient: N₂ ${AMMONIA.result.molesGiven.N2.toFixed(0)} ÷ 1 = ${AMMONIA.result.perCoefficient.N2.toFixed(0)}; H₂ ${AMMONIA.result.molesGiven.H2.toFixed(0)} ÷ 3 = ${AMMONIA.result.perCoefficient.H2.toFixed(0)} → H₂ is limiting. NH₃ = 2 × ${AMMONIA.result.perCoefficient.H2.toFixed(0)} = ${AMMONIA.result.molesReacting.NH3.toFixed(0)} mol × 17.031 g mol⁻¹ = ${(AMMONIA.result.massReacting.NH3 / 1000).toFixed(1)} kg. If your book's answer differs slightly, it rounded intermediate values (lesson 1.3).`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "propane",
    format: "MCQ",
    prompt: ["Balance C₃H₈ + O₂ → CO₂ + H₂O with the smallest whole numbers. The coefficient of O₂ is:"],
    options: [
      { id: "3", label: "3" },
      { id: "5", label: "5" },
      { id: "7", label: "7" },
      { id: "10", label: "10" },
    ],
    correct: "5",
    explanation: "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O: 3 C and 8 H fix 3 CO₂ and 4 H₂O, which need 6 + 4 = 10 O atoms, so 5 O₂.",
  },
  {
    id: "water",
    format: "Numerical",
    prompt: ["4.0 g of H₂ reacts with 16.0 g of O₂ (2H₂ + O₂ → 2H₂O). What mass of water forms?"],
    options: [
      { id: "a", label: "18.0 g" },
      { id: "b", label: "20.0 g" },
      { id: "c", label: "36.0 g" },
      { id: "d", label: "4.5 g" },
    ],
    correct: "a",
    explanation: "H₂: 1.98 mol ÷ 2 = 0.99; O₂: 0.500 mol ÷ 1 = 0.500 → O₂ is limiting. Water = 2 × 0.500 = 1.00 mol = 18.0 g. 20.0 g adds the masses and ignores the 2.0 g of H₂ left over.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The reactant present in the smaller mass is always the limiting reagent.", "Reason (R): The limiting reagent is the reactant that is used up first."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation: "R is the definition, so it's true. A is false: 10 g of H₂ was the smaller mass but O₂ ran out first. What matters is moles ÷ coefficient, not mass.",
  },
  {
    id: "excess",
    format: "Numerical",
    prompt: ["3 mol of H₂ and 2 mol of O₂ are mixed (2H₂ + O₂ → 2H₂O). What is left over when the reaction stops?"],
    options: [
      { id: "a", label: "0.5 mol of O₂" },
      { id: "b", label: "1 mol of H₂" },
      { id: "c", label: "1.5 mol of O₂" },
      { id: "d", label: "Nothing" },
    ],
    correct: "a",
    explanation: "H₂: 3 ÷ 2 = 1.5; O₂: 2 ÷ 1 = 2 → H₂ is limiting. It uses 1.5 mol of O₂, leaving 0.5 mol.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Balance it" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the method" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export const BENCH_EQUATIONS = ["H2 + O2 -> H2O", "N2 + H2 -> NH3", "CH4 + O2 -> CO2 + H2O", "C3H8 + O2 -> CO2 + H2O", "Mg + O2 -> MgO", "Fe + O2 -> Fe2O3", "H2 + Cl2 -> HCl"];
