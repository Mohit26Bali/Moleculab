import { COMBUSTION_KJ, SOLUTION_KJ } from "@/chem-data/thermo";
import { dissolve } from "@/chem-engine/thermo/calorimetry";
import { combine, dHFromFormation, parseThermo, solveHess } from "@/chem-engine/thermo/hess";
import { hessProblem } from "@/chem-engine/thermo/hessProblems";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { kJ } from "@/lib/thermoFormat";

export type ObserveId = "anhydrous" | "hydrate" | "water" | "thermite";
export const OBSERVE: { id: ObserveId; label: string }[] = [
  { id: "anhydrous", label: "Dissolve white CuSO₄" },
  { id: "hydrate", label: "Dissolve blue CuSO₄·5H₂O" },
  { id: "water", label: "Drip water on white CuSO₄" },
  { id: "thermite", label: "Light the thermite" },
];

/** 0.050 mol of each in 100 g of water. */
export const ANHYDROUS = dissolve("CuSO4", 7.98, 100);
export const HYDRATE = dissolve("CuSO4·5H2O", 12.48, 100);

export const THERMITE = parseThermo("Fe2O3(s) + 2 Al(s) -> Al2O3(s) + 2 Fe(s)");
export const THERMITE_DH = dHFromFormation(THERMITE);
export const HYDRATION_DH = combine(hessProblem("cuso4").givens, solveHess(hessProblem("cuso4").target, hessProblem("cuso4").givens)!).dH;
export const CO_DH = combine(hessProblem("co").givens, [1, -1]).dH;
export const CH4 = hessProblem("ch4");
export const CH4_KS = solveHess(CH4.target, CH4.givens)!;
export const CH4_DH = combine(CH4.givens, CH4_KS).dH;

export type RoundId = "cuso4" | "co" | "formation" | "solver";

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
    id: "cuso4",
    title: "Two routes to one solution",
    question: `Dissolving white CuSO₄ gives ${kJ(SOLUTION_KJ.CuSO4)} kJ mol⁻¹; dissolving blue CuSO₄·5H₂O gives ${kJ(SOLUTION_KJ["CuSO4·5H2O"])}. Both end as the same solution. What is ΔH for CuSO₄ + 5H₂O → CuSO₄·5H₂O?`,
    options: [
      { id: "diff", label: `${kJ(HYDRATION_DH)} kJ mol⁻¹: the first minus the second` },
      { id: "sum", label: `${kJ(SOLUTION_KJ.CuSO4 + SOLUTION_KJ["CuSO4·5H2O"])} kJ mol⁻¹: add them` },
      { id: "cant", label: "It can't be found without measuring it directly" },
    ],
    correct: "diff",
    actLabel: "Close the cycle",
    watching: "Going round the triangle…",
    runMs: 4500,
    explanation: {
      see: "Route 1: white CuSO₄ straight into solution. Route 2: hydrate it first, then dissolve the blue crystals. Same start, same end.",
      particles: "Enthalpy is a state function (5.1): the change depends only on where you start and finish, not the route.",
      symbols: `ΔH(direct) = ΔH(hydrate) + ΔH(dissolve hydrate), so ΔH(hydrate) = ${kJ(SOLUTION_KJ.CuSO4)} − (${kJ(SOLUTION_KJ["CuSO4·5H2O"])}) = ${kJ(HYDRATION_DH)} kJ mol⁻¹. That's Hess's law.`,
    },
  },
  {
    id: "co",
    title: "A reaction nobody can measure",
    question: `Burning carbon in limited oxygen always makes some CO₂ as well as CO, so ΔH for C → CO can't be measured. You can measure C + O₂ → CO₂ (${kJ(COMBUSTION_KJ["C(graphite)"])}) and CO + ½O₂ → CO₂ (${kJ(COMBUSTION_KJ.CO)}). What is ΔH for C + ½O₂ → CO?`,
    options: [
      { id: "right", label: `${kJ(CO_DH)} kJ mol⁻¹` },
      { id: "sum", label: `${kJ(COMBUSTION_KJ["C(graphite)"] + COMBUSTION_KJ.CO)} kJ mol⁻¹` },
      { id: "half", label: `${kJ(COMBUSTION_KJ["C(graphite)"] / 2)} kJ mol⁻¹: half of carbon's` },
    ],
    correct: "right",
    actLabel: "Draw the staircase",
    watching: "C → CO → CO₂, against C → CO₂…",
    runMs: 4500,
    explanation: {
      see: `The two-step route (C → CO → CO₂) ends at the same level as the one-step route. The missing step is the gap: ${kJ(CO_DH)} kJ mol⁻¹.`,
      particles: "Carbon burning to CO releases less than half the energy of burning all the way: the second C–O bond formation (CO → CO₂) gives the bigger share.",
      symbols: `Equation 1 − equation 2: C + ½O₂ → CO, ΔH = ${kJ(COMBUSTION_KJ["C(graphite)"])} − (${kJ(COMBUSTION_KJ.CO)}) = ${kJ(CO_DH)}. Reversing an equation reverses the sign of ΔH.`,
    },
  },
  {
    id: "formation",
    title: "From enthalpies of formation",
    question: "Thermite: Fe₂O₃ + 2Al → Al₂O₃ + 2Fe. ΔfH°(Fe₂O₃) = −824.2 and ΔfH°(Al₂O₃) = −1675.7 kJ mol⁻¹. What is ΔrH°?",
    options: [
      { id: "right", label: `${kJ(THERMITE_DH)} kJ mol⁻¹: products minus reactants` },
      { id: "wrong", label: "+851.5 kJ mol⁻¹: reactants minus products" },
      { id: "sum", label: "−2499.9 kJ mol⁻¹: add them" },
    ],
    correct: "right",
    actLabel: "Light it",
    watching: "Through the elements…",
    runMs: 5000,
    explanation: {
      see: `${kJ(THERMITE_DH)} kJ for every mole of Fe₂O₃: enough to melt the iron it makes (about 2500 °C). Used to weld railway lines.`,
      particles: "Break the reactants down to their elements (undo the formation of Fe₂O₃: +824.2), then build the products (form Al₂O₃: −1675.7). Fe and Al as elements count zero.",
      symbols: "ΔrH° = Σ ΔfH°(products) − Σ ΔfH°(reactants). An element in its standard state has ΔfH° = 0.",
    },
  },
  {
    id: "solver",
    title: "Three equations, one target",
    question: "Find ΔfH° of methane, C + 2H₂ → CH₄, from three combustions: C (−393.5), H₂ (−285.8) and CH₄ (−890.3 kJ mol⁻¹). How must the equations be combined?",
    options: [
      { id: "right", label: "C's once, H₂'s twice, and CH₄'s reversed" },
      { id: "all", label: "Add all three as written" },
      { id: "rev", label: "Reverse all three" },
    ],
    correct: "right",
    actLabel: "Combine them",
    watching: "Flipping and scaling…",
    runMs: 5200,
    explanation: {
      see: `Everything cancels except C + 2H₂ → CH₄: ΔfH° = −393.5 + 2(−285.8) − (−890.3) = ${kJ(CH4_DH)} kJ mol⁻¹.`,
      particles: "The CO₂, H₂O and O₂ appear on both sides and cancel, like the middle steps of a staircase you climb down and back up.",
      symbols: "Multiply an equation and you multiply its ΔH; reverse it and you change the sign. Add the equations and add the ΔH values.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "ch4comb",
    format: "Numerical",
    prompt: ["Use ΔfH°: CH₄ −74.8, CO₂ −393.5, H₂O(l) −285.8 kJ mol⁻¹. ΔrH° for CH₄ + 2O₂ → CO₂ + 2H₂O(l) is:"],
    options: [
      { id: "a", label: "−890.3 kJ mol⁻¹" },
      { id: "b", label: "−604.5 kJ mol⁻¹" },
      { id: "c", label: "−1039.9 kJ mol⁻¹" },
      { id: "d", label: "+890.3 kJ mol⁻¹" },
    ],
    correct: "a",
    explanation: "(−393.5 + 2 × −285.8) − (−74.8 + 0) = −890.3.",
  },
  {
    id: "flip",
    format: "MCQ",
    prompt: ["2H₂(g) + O₂(g) → 2H₂O(l) has ΔH = −571.6 kJ. What is ΔH for H₂O(l) → H₂(g) + ½O₂(g)?"],
    options: [
      { id: "a", label: "+285.8 kJ" },
      { id: "b", label: "−285.8 kJ" },
      { id: "c", label: "+571.6 kJ" },
      { id: "d", label: "−571.6 kJ" },
    ],
    correct: "a",
    explanation: "Halve it (−285.8) and reverse it (+285.8).",
  },
  {
    id: "zero",
    format: "MCQ",
    prompt: ["Why is ΔfH° of O₂(g) zero?"],
    options: [
      { id: "a", label: "It is an element in its standard state: forming it from itself is no change" },
      { id: "b", label: "Oxygen has no bonds" },
      { id: "c", label: "Gases always have zero enthalpy" },
      { id: "d", label: "It was measured to be zero" },
    ],
    correct: "a",
    explanation: "Elements in their standard states are the reference zero (O₃, not the standard state, has ΔfH° = +142.7).",
  },
  {
    id: "hessAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The enthalpy change of a reaction is the same whether it happens in one step or several.", "Reason (R): Enthalpy is a state function."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: this is Hess's law.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Blue, white and white-hot" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Hess's law" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
