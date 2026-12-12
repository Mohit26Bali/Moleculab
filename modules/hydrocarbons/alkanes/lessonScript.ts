import { COMBUSTION_KJ, combustionEquation, crackings, monohalogenation } from "@/chem-engine/hydrocarbons/radical";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { COMBUSTION_KJ, combustionEquation, crackings, monohalogenation };
export const halogenate = (smiles: string, x: "Cl" | "Br") => monohalogenation(parseSmiles(smiles), x);

/**
 * Standard observations: methane + chlorine shows no change in the dark; in diffuse sunlight
 * the colour fades and HCl turns damp blue litmus red (direct sunlight can be
 * explosive). Cracking: hexane vapour over hot porcelain (or Al₂O₃) at
 * 773–973 K gives smaller alkanes and alkenes.
 */
export const BENCH_ALKANES: { smiles: string; name: string }[] = [
  { smiles: "C", name: "methane" },
  { smiles: "CC", name: "ethane" },
  { smiles: "CCC", name: "propane" },
  { smiles: "CCCC", name: "butane" },
  { smiles: "CC(C)C", name: "2-methylpropane" },
  { smiles: "CCCCC", name: "pentane" },
  { smiles: "CC(C)CC", name: "2-methylbutane" },
  { smiles: "CC(C)(C)C", name: "2,2-dimethylpropane" },
  { smiles: "CCC(C)CC", name: "3-methylpentane" },
];

const MULT = (k: number) => (k === 1 ? "" : String(k));
export function combustionText(n: number) {
  const e = combustionEquation(n);
  const alkane = `C${n > 1 ? n : ""}H${2 * n + 2}`.replace(/(\d+)/g, (d) => d.replace(/\d/g, (x) => "₀₁₂₃₄₅₆₇₈₉"[Number(x)]));
  return `${MULT(e.alkane)}${alkane} + ${e.o2}O₂ → ${MULT(e.co2)}CO₂ + ${e.h2o}H₂O`;
}

const ALKANE = ["", "methane", "ethane", "propane", "butane", "pentane", "hexane", "heptane", "octane"];
const ALKENE = ["", "", "ethene", "propene", "butene", "pentene", "hexene"];
export const crackText = (n: number) => crackings(n).map((c) => `${ALKANE[n]} → ${ALKANE[c.alkane]} + ${ALKENE[c.alkene]}`);

export type RoundId = "light" | "propane" | "combustion" | "cracking";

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
    id: "light",
    title: "Why does it need light?",
    question: "Methane and chlorine don't react in the dark, but do in sunlight, and once started the reaction keeps going. What does the light do?",
    options: [
      { id: "radicals", label: "It splits a few Cl₂ molecules into Cl• radicals, which start a chain reaction" },
      { id: "heat", label: "It just warms the gases" },
      { id: "methane", label: "It breaks every methane molecule into ions" },
    ],
    correct: "radicals",
    actLabel: "Follow the chain",
    watching: "Initiation… propagation… propagation…",
    runMs: 7500,
    explanation: {
      see: "The colour fades; oily drops (CH₂Cl₂, CHCl₃, CCl₄) form on the glass; HCl reddens the litmus.",
      particles: "One photon makes two Cl•. Each Cl• takes H from CH₄ (making HCl and CH₃•), and CH₃• takes Cl from Cl₂ (making CH₃Cl and a new Cl•): thousands of cycles per photon until two radicals meet.",
      symbols: "Initiation: Cl₂ → 2Cl•. Propagation: CH₄ + Cl• → CH₃• + HCl; CH₃• + Cl₂ → CH₃Cl + Cl•. Termination: Cl• + Cl• → Cl₂; CH₃• + CH₃• → C₂H₆; CH₃• + Cl• → CH₃Cl.",
    },
  },
  {
    id: "propane",
    title: "Chlorinating propane",
    question: "Propane has six H on its end carbons (1°) and two on the middle one (2°). Monochlorination gives 1-chloropropane and 2-chloropropane in what ratio?",
    options: [
      { id: "real", label: "About 44 : 56: a 2° H reacts about 3.8 times faster than a 1° H" },
      { id: "count", label: "75 : 25, just by counting the hydrogens" },
      { id: "half", label: "50 : 50" },
    ],
    correct: "real",
    actLabel: "Count and weigh",
    watching: "6 × 1 … 2 × 3.8 …",
    runMs: 5000,
    explanation: {
      see: "More 2-chloropropane than 1-chloropropane, even though there are three times as many end hydrogens.",
      particles: "Taking a 2° H leaves a secondary radical, more stable (hyperconjugation, 8.4) than a primary one, so that step is faster. Bromine is far choosier: 96 % 2-bromopropane.",
      symbols: "1°: 6 × 1 = 6;  2°: 2 × 3.8 = 7.6;  6 : 7.6 = 44 : 56. Reactivity per H: 3° > 2° > 1°.",
    },
  },
  {
    id: "combustion",
    title: "Burning alkanes",
    question: "Balance the complete combustion of propane, C₃H₈. How many O₂ for each C₃H₈?",
    options: [
      { id: "5", label: "5: C₃H₈ + 5O₂ → 3CO₂ + 4H₂O" },
      { id: "3.5", label: "3.5" },
      { id: "8", label: "8" },
    ],
    correct: "5",
    actLabel: "Burn the series",
    watching: "Methane… ethane… propane…",
    runMs: 5000,
    explanation: {
      see: "Clean blue flames; each extra CH₂ adds about 650 kJ mol⁻¹ to the heat given out (LPG, petrol, candle wax).",
      particles: "Every C ends up in CO₂ and every H in H₂O; the energy comes from forming the strong C=O and O–H bonds (Unit 5).",
      symbols: "CₙH₂ₙ₊₂ + (3n + 1)/2 O₂ → nCO₂ + (n + 1)H₂O. With too little air: CO and soot. Controlled oxidation gives other products: CH₄ + O₂ → HCHO (Mo₂O₃) or CH₃OH (Cu, high pressure).",
    },
  },
  {
    id: "cracking",
    title: "Cracking",
    question: "Hexane vapour passed over hot porcelain gives a gas that decolourises bromine water. What is in the gas?",
    options: [
      { id: "alkene", label: "Smaller alkanes and alkenes; the alkenes decolourise the bromine" },
      { id: "hexane", label: "Hexane vapour itself" },
      { id: "hydrogen", label: "Only hydrogen" },
    ],
    correct: "alkene",
    actLabel: "Crack hexane",
    watching: "C–C bonds breaking…",
    runMs: 5000,
    explanation: {
      see: "The collected gas decolourises bromine water: it contains a C=C (9.4).",
      particles: "At 773–973 K, C–C bonds break (pyrolysis). The pieces can't all be saturated: one alkane plus one alkene, e.g. C₆H₁₄ → C₄H₁₀ + C₂H₄.",
      symbols: "Cracking turns heavy oil fractions into petrol and gives ethene and propene for plastics. Every route: CₙH₂ₙ₊₂ → CₘH₂ₘ₊₂ + Cₙ₋ₘH₂₍ₙ₋ₘ₎.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "propagation",
    format: "MCQ",
    prompt: ["Which is a propagation step in the chlorination of methane?"],
    options: [
      { id: "a", label: "CH₃• + Cl₂ → CH₃Cl + Cl•" },
      { id: "b", label: "Cl₂ → 2Cl•" },
      { id: "c", label: "CH₃• + Cl• → CH₃Cl" },
      { id: "d", label: "Cl• + Cl• → Cl₂" },
    ],
    correct: "a",
    explanation: "A propagation step uses one radical and makes another. (b) is initiation; (c) and (d) are termination.",
  },
  {
    id: "isobutane",
    format: "Numerical",
    prompt: ["2-Methylpropane has nine 1° H and one 3° H; per H, 3° reacts 5 times faster with Cl•. The percentage of 2-chloro-2-methylpropane is about:"],
    options: [
      { id: "a", label: "36 %" },
      { id: "b", label: "10 %" },
      { id: "c", label: "64 %" },
      { id: "d", label: "50 %" },
    ],
    correct: "a",
    explanation: "9 × 1 = 9 against 1 × 5 = 5: 5 / 14 = 36 %.",
  },
  {
    id: "butane",
    format: "MCQ",
    prompt: ["In the balanced equation 2C₄H₁₀ + x O₂ → 8CO₂ + 10H₂O, x is:"],
    options: [
      { id: "a", label: "13" },
      { id: "b", label: "6.5" },
      { id: "c", label: "9" },
      { id: "d", label: "18" },
    ],
    correct: "a",
    explanation: "Oxygen atoms on the right: 16 + 10 = 26, so 13 O₂.",
  },
  {
    id: "bromine",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Bromination of propane gives almost only 2-bromopropane.", "Reason (R): Br• is less reactive than Cl•, so it is much more selective for the H that gives the more stable radical."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: 82 : 1 per H (2° : 1°) for Br against 3.8 : 1 for Cl.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Light, chlorine and a hot tube" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "How alkanes react" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
