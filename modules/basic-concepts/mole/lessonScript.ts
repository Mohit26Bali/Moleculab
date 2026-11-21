import { substance } from "@/chem-data/substances";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import type { Sample } from "./useMoleBench";

/** Mass that holds `moles` of a substance, from the engine — never typed in. */
function molesOf(id: string, moles: number): Sample {
  return { substanceId: id, massG: moles * molarMass(substance(id).formula) };
}

export interface MoleRound {
  id: string;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  setup: Sample[];
  /** After weighing, the lens re-counts in atoms (molecules visibly split). */
  countAtoms?: boolean;
  watching: string;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: MoleRound[] = [
  {
    id: "c-fe",
    title: "1 mol of C vs Fe",
    question: "You weigh out 1 mol of carbon and 1 mol of iron. Which is true?",
    options: [
      { id: "same-same", label: "Same mass, same number of atoms" },
      { id: "diff-same", label: "Different mass, same number of atoms" },
      { id: "same-diff", label: "Same mass, different number of atoms" },
      { id: "diff-diff", label: "Different mass, different number of atoms" },
    ],
    correct: "diff-same",
    actLabel: "Weigh out 1 mol of each",
    setup: [molesOf("C", 1), molesOf("Fe", 1)],
    watching: "Weighing… watch both counting grids.",
    explanation: {
      see: "The iron weighs 55.845 g and the carbon 12.011 g: the iron is about 4.6 times heavier.",
      particles: "Yet both grids end up with exactly the same number of dots: 6.022 × 10²³ atoms each. An iron atom is simply heavier than a carbon atom.",
      symbols: "n = m/M: 12.011 g ÷ 12.011 g mol⁻¹ = 1 mol, and 55.845 g ÷ 55.845 g mol⁻¹ = 1 mol. The same n means the same number of particles, N = n × Nₐ.",
    },
  },
  {
    id: "o-o2",
    title: "O vs O₂",
    question: "1 mol of oxygen atoms (O) and 1 mol of oxygen molecules (O₂): compare their masses, and how many oxygen atoms each holds.",
    options: [
      { id: "16-same", label: "Both 16 g, with the same number of atoms" },
      { id: "16-32-same", label: "16 g vs 32 g, with the same number of atoms" },
      { id: "16-32-double", label: "16 g vs 32 g, and the O₂ holds twice as many atoms" },
      { id: "32-double", label: "Both 32 g, and the O₂ holds twice as many atoms" },
    ],
    correct: "16-32-double",
    actLabel: "Weigh out 1 mol of each",
    setup: [molesOf("O", 1), molesOf("O2", 1)],
    countAtoms: true,
    watching: "Weighing, then the lens re-counts in atoms…",
    explanation: {
      see: "The O₂ sample weighs 31.998 g, twice the 15.999 g of free O atoms.",
      particles: "Counting particles, both grids match: 6.022 × 10²³ each. Counting atoms, every O₂ molecule splits into two, so the O₂ grid doubles to 1.204 × 10²⁴ atoms.",
      symbols: "1 mol of O₂ = Nₐ molecules = 2Nₐ atoms. Whenever you see \"1 mol of oxygen\", ask: a mole of what, O or O₂?",
    },
  },
  {
    id: "c-water",
    title: "Carbon vs water",
    question: "12 g of carbon and 18 g of water: which contains more atoms?",
    options: [
      { id: "carbon", label: "The carbon" },
      { id: "water", label: "The water" },
      { id: "same", label: "About the same" },
    ],
    correct: "water",
    actLabel: "Weigh them out",
    setup: [
      { substanceId: "C", massG: 12 },
      { substanceId: "H2O", massG: 18 },
    ],
    countAtoms: true,
    watching: "Weighing, then counting atoms…",
    explanation: {
      see: "Two small samples: a pile of black powder and a little puddle of water.",
      particles: "Counting particles, they're almost equal: about 6.0 × 10²³ each, because both are about 1 mol. Counting atoms, each H₂O splits into 3, so the water holds about 1.8 × 10²⁴ atoms, three times as many.",
      symbols: "n(C) = 12 ÷ 12.011 ≈ 1.00 mol; n(H₂O) = 18 ÷ 18.015 ≈ 1.00 mol. Atoms = n × Nₐ × (atoms per particle): 1 for carbon, 3 for water.",
    },
  },
  {
    id: "gas-volume",
    title: "Gas volumes",
    question: "1 mol of hydrogen (H₂) and 1 mol of carbon dioxide (CO₂), both at STP (0 °C, 1 bar). Which takes up more space?",
    options: [
      { id: "co2", label: "The CO₂: its molecules are bigger and heavier" },
      { id: "h2", label: "The H₂: light molecules spread out more" },
      { id: "same", label: "They take up the same space" },
    ],
    correct: "same",
    actLabel: "Fill both syringes with 1 mol",
    setup: [molesOf("H2", 1), molesOf("CO2", 1)],
    watching: "Filling the syringes…",
    explanation: {
      see: "Both syringes stop at 22.7 L, even though one holds 2.016 g of gas and the other 44.009 g.",
      particles: "In a gas the molecules are tiny compared with the empty space between them, so their size hardly matters. The volume depends on how many there are (and on temperature and pressure), not on what they are.",
      symbols: "V = n × Vₘ, with Vₘ = 22.7 L mol⁻¹ for any ideal gas at STP. This is Avogadro's law from lesson 1.4: equal volumes hold equal numbers of molecules. So for gases, volume ratios are mole ratios.",
    },
  },
  {
    id: "drop",
    title: "One drop",
    question: "One drop of water weighs about 0.05 g. Roughly how many water molecules is that?",
    options: [
      { id: "1e3", label: "About a thousand (10³)" },
      { id: "1e12", label: "About a trillion (10¹²)" },
      { id: "1e21", label: "About 10²¹" },
      { id: "1e30", label: "About 10³⁰" },
    ],
    correct: "1e21",
    actLabel: "Put one drop on the balance",
    setup: [{ substanceId: "H2O", massG: 0.05 }],
    watching: "Weighing a single drop…",
    explanation: {
      see: "The balance barely registers it: 0.050 g.",
      particles: "The lens still has to zoom out twenty powers of ten (each dot ends up as 10²⁰ molecules): about 1.7 × 10²¹ molecules. Counting one per second, you'd need about 5 × 10¹³ years, thousands of times the age of the universe (about 1.4 × 10¹⁰ years).",
      symbols: "n = 0.050 g ÷ 18.015 g mol⁻¹ = 2.78 × 10⁻³ mol, so N = n × Nₐ = 1.67 × 10²¹ molecules.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "moles-co2",
    format: "Numerical",
    prompt: ["How many moles of CO₂ are there in 4.4 g of carbon dioxide?"],
    options: [
      { id: "a", label: "0.010 mol" },
      { id: "b", label: "0.10 mol" },
      { id: "c", label: "1.0 mol" },
      { id: "d", label: "10 mol" },
    ],
    correct: "b",
    explanation: "n = m/M = 4.4 g ÷ 44.0 g mol⁻¹ = 0.10 mol (M = 12.0 + 2 × 16.0).",
  },
  {
    id: "atoms-co2",
    format: "Numerical",
    prompt: ["How many atoms are there in those 4.4 g of CO₂?"],
    options: [
      { id: "a", label: "6.0 × 10²²" },
      { id: "b", label: "1.8 × 10²³" },
      { id: "c", label: "6.0 × 10²³" },
      { id: "d", label: "2.6 × 10²⁴" },
    ],
    correct: "b",
    explanation:
      "0.10 mol × 6.022 × 10²³ = 6.0 × 10²² molecules, and each CO₂ has 3 atoms, so 1.8 × 10²³ atoms. 6.0 × 10²² is the number of molecules: a mole of what?",
  },
  {
    id: "volume-o2",
    format: "Numerical",
    prompt: ["What volume does 8.0 g of oxygen gas occupy at STP (Vₘ = 22.7 L mol⁻¹)?"],
    options: [
      { id: "a", label: "2.84 L" },
      { id: "b", label: "5.68 L" },
      { id: "c", label: "11.4 L" },
      { id: "d", label: "22.7 L" },
    ],
    correct: "b",
    explanation:
      "Oxygen gas is O₂, M = 32.0 g mol⁻¹: n = 8.0 ÷ 32.0 = 0.25 mol, and V = 0.25 × 22.7 = 5.68 L. Using 16 g mol⁻¹ (O instead of O₂) gives the wrong 11.4 L.",
  },
  {
    id: "ar-o2",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): One mole of oxygen gas contains 6.022 × 10²³ oxygen atoms.",
      "Reason (R): One mole of any substance contains 6.022 × 10²³ of its specified particles.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation:
      "R is true, but oxygen gas's particles are O₂ molecules: 1 mol holds 6.022 × 10²³ molecules = 1.204 × 10²⁴ atoms. So A is false.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: MoleRound }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Weigh out some carbon" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export const OBSERVE_TARGET_G = 12;
export const SCOOP_G = 3;
export const DROP_G = 0.05;
