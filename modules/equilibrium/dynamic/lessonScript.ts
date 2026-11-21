import { HI_KC_731, HI_REACTION, HI_STARTS, HI_T } from "@/chem-data/equilibrium";
import { integrateRates } from "@/chem-engine/equilibrium/approach";
import { solveEquilibrium } from "@/chem-engine/equilibrium/solveEquilibrium";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** Animation rate constants with k_f / k_r = Kc (the real reaction's speed isn't the point). */
export const KR = 5;
export const KF = HI_KC_731 * KR;
export const T_END = 8;
export const DT = 0.02;

export const TUBE1_START = { H2: 0.01, I2: 0.01, HI: 0 };
export const TUBE2_START = { H2: 0, I2: 0, HI: 0.02 };
export const RUN1 = integrateRates(HI_REACTION, TUBE1_START, KF, KR, T_END, DT);
export const RUN2 = integrateRates(HI_REACTION, TUBE2_START, KF, KR, T_END, DT);
export const EQ = solveEquilibrium(HI_REACTION, TUBE1_START, HI_KC_731).conc;
export const TABLE_ROWS = HI_STARTS.map((s) => solveEquilibrium(HI_REACTION, s, HI_KC_731).conc as { H2: number; I2: number; HI: number });

export const series = (run: typeof RUN1) => [
  { id: "H2", label: "H₂", values: run.c.H2 },
  { id: "I2", label: "I₂", values: run.c.I2 },
  { id: "HI", label: "HI", values: run.c.HI },
];

const f4 = (x: number) => x.toFixed(4);

export type RoundId = "stop" | "sides" | "constant" | "dynamic";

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
    id: "stop",
    title: "Does the violet vanish?",
    question: `Tube 1 starts with 0.010 mol L⁻¹ each of H₂ and violet I₂ at ${HI_T} K. Given enough time, will the violet disappear completely?`,
    options: [
      { id: "no", label: "No: it fades to a fixed colour and stays there" },
      { id: "yes", label: "Yes: all the iodine eventually reacts" },
      { id: "half", label: "It fades to exactly half" },
    ],
    correct: "no",
    actLabel: "Heat tube 1",
    watching: "H₂ + I₂ → 2HI, and back…",
    runMs: 5000,
    explanation: {
      see: `The violet fades fast, then stops changing. At the end: [H₂] = [I₂] = ${f4(EQ.H2)}, [HI] = ${f4(EQ.HI)} mol L⁻¹.`,
      particles: "As HI builds up, some HI molecules collide and split back into H₂ and I₂. The forward rate falls, the reverse rate rises, until they are equal: equal, not zero.",
      symbols: "H₂(g) + I₂(g) ⇌ 2HI(g). At equilibrium the composition stays constant because forward and reverse rates are equal.",
    },
  },
  {
    id: "sides",
    title: "Starting from the other side",
    question: "Tube 2 starts with HI only (0.020 mol L⁻¹, the same atoms as tube 1). Where does it end up?",
    options: [
      { id: "same", label: "At the same mixture as tube 1" },
      { id: "hi", label: "It stays as pure HI" },
      { id: "all", label: "All the HI breaks down into H₂ and I₂" },
    ],
    correct: "same",
    actLabel: "Heat tube 2",
    watching: "2HI → H₂ + I₂, and back…",
    runMs: 5000,
    explanation: {
      see: "Violet appears in the colourless tube and grows to exactly the colour tube 1 settled at. The curves meet the dashed ones from tube 1.",
      particles: "The same molecules, the same collisions, the same balance point: the mixture doesn't remember where it started.",
      symbols: "Equilibrium can be reached from either direction; the equilibrium mixture depends only on the total amounts and the temperature.",
    },
  },
  {
    id: "constant",
    title: "What stays constant?",
    question: "Four tubes start from different mixtures and reach different equilibrium mixtures. Which ratio of equilibrium concentrations is the same in every tube?",
    options: [
      { id: "sq", label: "[HI]² / ([H₂][I₂])" },
      { id: "lin", label: "[HI] / ([H₂][I₂])" },
      { id: "two", label: "2[HI] / ([H₂][I₂])" },
    ],
    correct: "sq",
    actLabel: "Try each ratio",
    watching: "Working down the table…",
    runMs: 5000,
    explanation: {
      see: `Only [HI]² / ([H₂][I₂]) comes out the same for all four: ${HI_KC_731} at ${HI_T} K.`,
      particles: "Two HI molecules form in each forward step; the concentration of each species is raised to its coefficient in the equation.",
      symbols: "Law of mass action: Kc = [HI]² / ([H₂][I₂]). Products over reactants, each to the power of its coefficient. Kc depends only on temperature.",
    },
  },
  {
    id: "dynamic",
    title: "Is it really still reacting?",
    question: "To an equilibrium mixture add a little deuterium (D₂, heavy hydrogen) in place of some H₂. The amounts of H₂, I₂ and HI don't change. Does DI appear?",
    options: [
      { id: "yes", label: "Yes: molecules keep reacting both ways, so D ends up in HI too" },
      { id: "no", label: "No: at equilibrium nothing reacts" },
      { id: "only", label: "Only if the mixture is heated more" },
    ],
    correct: "yes",
    actLabel: "Add the D₂",
    watching: "Watching the yellow D atoms…",
    runMs: 5000,
    explanation: {
      see: "Yellow D atoms spread from D₂ into DI molecules, though the colour and the totals never change.",
      particles: "Behind the steady colour, bonds break and form all the time. An isotope label makes the traffic visible.",
      symbols: "Equilibrium is dynamic: rate(forward) = rate(reverse) ≠ 0. (Isotope labelling is how this was shown experimentally.)",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "expr",
    format: "MCQ",
    prompt: ["The Kc expression for N₂(g) + 3H₂(g) ⇌ 2NH₃(g) is:"],
    options: [
      { id: "a", label: "[NH₃]² / ([N₂][H₂]³)" },
      { id: "b", label: "2[NH₃] / ([N₂] · 3[H₂])" },
      { id: "c", label: "[N₂][H₂]³ / [NH₃]²" },
      { id: "d", label: "[NH₃] / ([N₂][H₂])" },
    ],
    correct: "a",
    explanation: "Products over reactants, each raised to its coefficient.",
  },
  {
    id: "reverse",
    format: "Numerical",
    prompt: [`Kc for H₂ + I₂ ⇌ 2HI is ${HI_KC_731} at ${HI_T} K. Kc for 2HI ⇌ H₂ + I₂ at the same temperature is:`],
    options: [
      { id: "a", label: (1 / HI_KC_731).toFixed(4) },
      { id: "b", label: String(HI_KC_731) },
      { id: "c", label: String(-HI_KC_731) },
      { id: "d", label: (HI_KC_731 ** 2).toFixed(0) },
    ],
    correct: "a",
    explanation: "Reversing the equation inverts K.",
  },
  {
    id: "false",
    format: "MCQ",
    prompt: ["Which statement about a system at equilibrium is false?"],
    options: [
      { id: "a", label: "The concentrations of reactants and products are equal" },
      { id: "b", label: "The forward and reverse rates are equal" },
      { id: "c", label: "The composition no longer changes with time" },
      { id: "d", label: "It can be reached from either direction" },
    ],
    correct: "a",
    explanation: "Equal rates, not equal amounts: here [HI] is much larger than [H₂].",
  },
  {
    id: "stopAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): At equilibrium, the colour of the H₂/I₂/HI mixture stops changing.", "Reason (R): At equilibrium the forward and reverse reactions stop."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true; R is false: both reactions continue at equal rates.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Two tubes" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The law of mass action" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
