import { SOLUTION_KJ } from "@/chem-data/thermo";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { dHFromFormation, parseThermo } from "@/chem-engine/thermo/hess";
import { simulate, twoRoutes, type BenchReaction, type SystemKind, type Trace } from "@/chem-engine/thermo/systems";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

const mol = (f: string, g: number) => g / molarMass(f);

/** Four reactions for the three containers, each in 50 g of solution. */
export const BENCH: (BenchReaction & { gas: string | null; what: string })[] = (() => {
  const nMg = mol("Mg", 0.24);
  const nCa = mol("CaCO3", 1.0);
  const nNaOH = mol("NaOH", 2.0);
  const nNit = mol("NH4NO3", 4.0);
  return [
    { id: "mg", label: "Magnesium + acid", what: "0.24 g Mg ribbon in 50 g dilute HCl", heatJ: -dHFromFormation(parseThermo("Mg(s) + 2 H^+(aq) -> Mg^2+(aq) + H2(g)")) * nMg * 1000, gasG: nMg * molarMass("H2"), solutionG: 50, gas: "H₂" },
    { id: "marble", label: "Marble chips + acid", what: "1.0 g CaCO₃ in 50 g dilute HCl", heatJ: -dHFromFormation(parseThermo("CaCO3(s) + 2 H^+(aq) -> Ca^2+(aq) + CO2(g) + H2O(l)")) * nCa * 1000, gasG: nCa * molarMass("CO2"), solutionG: 50, gas: "CO₂" },
    { id: "naoh", label: "Dissolving NaOH", what: "2.0 g NaOH in 50 g water", heatJ: -SOLUTION_KJ.NaOH * nNaOH * 1000, gasG: 0, solutionG: 52, gas: null },
    { id: "nh4no3", label: "Dissolving NH₄NO₃", what: "4.0 g NH₄NO₃ in 50 g water", heatJ: -SOLUTION_KJ.NH4NO3 * nNit * 1000, gasG: 0, solutionG: 54, gas: null },
  ];
})();

export const SECONDS = 600;
export const traceSet = (r: BenchReaction): Record<SystemKind, Trace> => ({ open: simulate("open", r, SECONDS), closed: simulate("closed", r, SECONDS), isolated: simulate("isolated", r, SECONDS) });
export const MG = BENCH[0];
export const MG_TRACES = traceSet(MG);
export const JOULE = twoRoutes(100, 10);

export type RoundId = "kinds" | "split" | "routes";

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
    id: "kinds",
    title: "What crosses the boundary?",
    question: "Take the reacting mixture as the system. Which container lets matter and energy out, which only energy, and which (nearly) neither?",
    options: [
      { id: "right", label: "Open beaker: both · stoppered flask: energy only · vacuum flask: neither" },
      { id: "wrong1", label: "Open beaker: energy only · stoppered flask: both · vacuum flask: neither" },
      { id: "wrong2", label: "All three: energy only; only gas is matter" },
    ],
    correct: "right",
    actLabel: "Watch ten minutes",
    watching: "Balances and thermometers…",
    runMs: 6000,
    explanation: {
      see: `The open beaker loses ${(MG.gasG * 1000).toFixed(0)} mg of hydrogen and cools back to the room. The stoppered flask keeps its mass but cools. The vacuum flask keeps both its mass and almost all its heat.`,
      particles: "Gas molecules escape only where there's an opening; heat leaks wherever warm glass touches cool air. A vacuum flask's evacuated double wall and silvering almost stop that leak.",
      symbols: "Open system: matter and energy exchange. Closed: energy only. Isolated: neither. (A real vacuum flask is nearly isolated; the cooling rates here are a stated model.)",
    },
  },
  {
    id: "split",
    title: "Half the sample",
    question: "Pour 100 mL of 0.10 M copper sulfate solution at 25 °C into two equal beakers. In each half, which properties have halved?",
    options: [
      { id: "ext", label: "Mass, volume, heat capacity and amount of CuSO₄; not temperature, density or concentration" },
      { id: "all", label: "All of them, including temperature and concentration" },
      { id: "none", label: "None: it's the same solution" },
    ],
    correct: "ext",
    actLabel: "Pour it",
    watching: "Splitting the sample…",
    runMs: 3600,
    explanation: {
      see: "Each half holds 50 mL and 0.005 mol of CuSO₄, but it's still 0.10 M, still 25 °C, still the same blue.",
      particles: "Half the particles, but each has the same surroundings and the same average energy as before.",
      symbols: "Extensive properties depend on how much there is (mass, volume, heat capacity, H, U). Intensive ones don't (T, p, density, concentration, molar quantities). An extensive ÷ an extensive gives an intensive (density = m/V).",
    },
  },
  {
    id: "routes",
    title: "Two ways to warm water",
    question: "Warm 100 g of water from 25 °C to 35 °C: once with a burner, once by a falling weight turning a paddle in an insulated can. Same final state. Is the heat supplied the same?",
    options: [
      { id: "no", label: "No: the burner supplies heat, the paddle supplies work; but ΔU is the same" },
      { id: "yes", label: "Yes: same temperature rise, same heat" },
      { id: "dU", label: "No, and ΔU differs too" },
    ],
    correct: "no",
    actLabel: "Warm both",
    watching: "Burner and paddle…",
    runMs: 4500,
    explanation: {
      see: `Both cans end at 35 °C. Burner: q = ${JOULE.burner.q.toFixed(0)} J, w = 0. Paddle: q = 0, w = ${JOULE.paddle.w.toFixed(0)} J.`,
      particles: "The water's molecules end up moving just as fast either way: they can't tell how the energy arrived.",
      symbols: "ΔU (and T, p, V, H) depend only on the state: state functions. q and w depend on the path. Joule's paddle experiment showed work and heat are two ways of moving the same energy.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "classify",
    format: "MCQ",
    prompt: ["Which is an isolated system (to a good approximation)?"],
    options: [
      { id: "a", label: "Hot coffee in a sealed vacuum flask" },
      { id: "b", label: "A cup of tea on a table" },
      { id: "c", label: "A sealed can of drink in the sun" },
      { id: "d", label: "A burning candle" },
    ],
    correct: "a",
    explanation: "Neither matter nor (much) heat crosses its walls. The sealed can is closed: heat still gets in.",
  },
  {
    id: "intensive",
    format: "MCQ",
    prompt: ["Which property is intensive?"],
    options: [
      { id: "a", label: "Temperature" },
      { id: "b", label: "Mass" },
      { id: "c", label: "Volume" },
      { id: "d", label: "Enthalpy" },
    ],
    correct: "a",
    explanation: "Temperature doesn't depend on how much there is.",
  },
  {
    id: "q",
    format: "MCQ",
    prompt: ["Why is heat q not a state function?"],
    options: [
      { id: "a", label: "The same change of state can be reached with different amounts of heat (and work)" },
      { id: "b", label: "Heat can't be measured" },
      { id: "c", label: "Heat is always zero in an isolated system" },
      { id: "d", label: "Heat is intensive" },
    ],
    correct: "a",
    explanation: "Burner or paddle: same states, different q.",
  },
  {
    id: "stateAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): ΔU for warming water from 25 °C to 35 °C is the same with a burner or a paddle.", "Reason (R): Internal energy is a state function."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Three containers" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Systems and state functions" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
