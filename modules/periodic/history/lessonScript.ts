import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { DISCOVERED, MENDELEEV_PREDICTIONS } from "@/chem-data/history";
import { inversions, neighbourAverage, triad } from "@/chem-engine/periodic/history";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const HALOGEN_TRIAD = triad("Cl", "Br", "I");
export const CA_TRIAD = triad("Ca", "Sr", "Ba");
export const EKA_SI = { mass: neighbourAverage(["Si", "Sn", "As"], "mass"), density: neighbourAverage(["Si", "Sn", "As"], "density") };
export const EKA_AL = { mass: neighbourAverage(["Al", "In"], "mass"), density: neighbourAverage(["Al", "In"], "density") };
export const PRED_SI = MENDELEEV_PREDICTIONS.find((p) => p.found === "Ge")!;
export const PRED_AL = MENDELEEV_PREDICTIONS.find((p) => p.found === "Ga")!;
export const INVERSIONS = inversions(92);
export const m = (s: string) => ATOMIC_MASS[s];

export type RoundId = "eka" | "tei" | "argon" | "order";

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
    id: "eka",
    title: "A gap below silicon",
    question: "Mendeleev left a gap below silicon, between the known elements Si (above), Sn (below) and As (to its right). Predict 'eka-silicon' from those neighbours.",
    options: [
      { id: "right", label: "About 72 u, density about 5 g cm⁻³, oxide EO₂ like SiO₂" },
      { id: "light", label: "About 45 u, oxide E₂O" },
      { id: "heavy", label: "About 100 u, oxide EO" },
    ],
    correct: "right",
    actLabel: "Average the neighbours",
    watching: "Averaging Si, Sn and As…",
    runMs: 3200,
    explanation: {
      see: `From Si, Sn and As: ${EKA_SI.mass.toFixed(1)} u and ${EKA_SI.density.toFixed(1)} g cm⁻³. Mendeleev (1871): ${PRED_SI.predicted.mass} u, ${PRED_SI.predicted.density} g cm⁻³, oxide EO₂, chloride ECl₄. Germanium, found in ${PRED_SI.foundYear}: ${PRED_SI.actual.mass} u, ${PRED_SI.actual.density} g cm⁻³, GeO₂, GeCl₄.`,
      particles: "Gallium, to its left, can't be used: in 1871 it was itself a gap (eka-aluminium, found 1875). Mendeleev worked only from elements he had.",
      symbols: "A table that predicts the properties, formulas and reactions of elements nobody had seen describes something real, not just a filing system.",
    },
  },
  {
    id: "tei",
    title: "Tellurium and iodine",
    question: `By mass, iodine (${m("I")}) comes before tellurium (${m("Te")}). But in that order iodine would fall in tellurium's family (O, S, Se). What did Mendeleev do?`,
    options: [
      { id: "swap", label: "Put tellurium first, so iodine sits with F, Cl and Br" },
      { id: "mass", label: "Kept mass order: the masses must be right" },
      { id: "out", label: "Left both out of the table" },
    ],
    correct: "swap",
    actLabel: "Test iodine's chemistry",
    watching: "Adding silver nitrate to chloride, bromide and iodide…",
    runMs: 3400,
    explanation: {
      see: "Silver nitrate precipitates chloride (white), bromide (cream) and iodide (yellow) alike. Iodine's chemistry is a halogen's.",
      particles: "Iodide behaves like chloride and bromide: the same reactions, the same formulas (KI like KCl; AgI like AgCl).",
      symbols: "Properties won over mass. Mendeleev suspected the masses were wrong; they weren't. Co/Ni needed the same swap.",
    },
  },
  {
    id: "argon",
    title: "A gas that fits nowhere",
    question: `1894: argon is found in air, mass ${m("Ar")}, a little more than potassium's ${m("K")}. It forms no oxide and no chloride. Where does it go?`,
    options: [
      { id: "new", label: "Into a whole new group, placed before potassium" },
      { id: "k", label: "With potassium, in group 1, by its mass" },
      { id: "none", label: "Nowhere: it isn't a proper element" },
    ],
    correct: "new",
    actLabel: "Find its family",
    watching: "Helium, neon, krypton and xenon turn up…",
    runMs: 3600,
    explanation: {
      see: `Within four years Ramsay found helium (${DISCOVERED.He}), then neon, krypton and xenon (${DISCOVERED.Ne}). They form a whole new column of gases that hardly react.`,
      particles: "Argon has to sit before potassium, against mass order, just as tellurium did before iodine.",
      symbols: "Mendeleev's table had room for a missing group without changing anything else: a second success for the arrangement, and a second mass inversion (Ar/K).",
    },
  },
  {
    id: "order",
    title: "Order by what?",
    question: `Mass order fails at Ar/K, Co/Ni and Te/I. What should order the table instead?`,
    options: [
      { id: "Z", label: "Atomic number: the number of protons" },
      { id: "mass", label: "Atomic mass, with a list of exceptions" },
      { id: "density", label: "Density" },
    ],
    correct: "Z",
    actLabel: "Re-sort by Z",
    watching: "Sorting by atomic number…",
    runMs: 2800,
    explanation: {
      see: "In order of atomic number, every one of the swapped pairs falls into place, with no exceptions needed.",
      particles: "Moseley (1913) measured Z directly from X-ray frequencies: √ν rises in equal steps with Z (lesson 2.2, round 6).",
      symbols: "The modern periodic law: the properties of the elements are a periodic function of their atomic numbers.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "tei",
    format: "MCQ",
    prompt: ["Why did Mendeleev place tellurium before iodine, though iodine is lighter?"],
    options: [
      { id: "a", label: "Iodine's properties match F, Cl and Br" },
      { id: "b", label: "He thought tellurium's mass was measured correctly" },
      { id: "c", label: "Tellurium has more protons" },
      { id: "d", label: "Iodine was discovered later" },
    ],
    correct: "a",
    explanation: "He let properties override mass order. (Atomic numbers weren't known until Moseley, 1913.)",
  },
  {
    id: "ga",
    format: "MCQ",
    prompt: [`Predict eka-aluminium's atomic mass from aluminium (${m("Al")}) above and indium (${m("In")}) below.`],
    options: [
      { id: "a", label: `About ${EKA_AL.mass.toFixed(0)}` },
      { id: "b", label: "About 45" },
      { id: "c", label: "About 100" },
      { id: "d", label: "About 27" },
    ],
    correct: "a",
    explanation: `(${m("Al")} + ${m("In")}) ÷ 2 = ${EKA_AL.mass.toFixed(1)}. Gallium, found in 1875: ${m("Ga")}. Mendeleev predicted ${PRED_AL.predicted.mass}.`,
  },
  {
    id: "triad",
    format: "MCQ",
    prompt: ["In Döbereiner's triad Ca, Sr, Ba, what does the middle element's atomic mass show?"],
    options: [
      { id: "a", label: `It is close to the mean of the other two (${CA_TRIAD.predicted.toFixed(1)} against ${CA_TRIAD.actual})` },
      { id: "b", label: "It equals the sum of the other two" },
      { id: "c", label: "It is the largest of the three" },
      { id: "d", label: "It has no connection with the others" },
    ],
    correct: "a",
    explanation: "That was Döbereiner's law of triads (1829): real, but it worked only for a few groups of three.",
  },
  {
    id: "law",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): In the modern table, argon comes before potassium, though argon is heavier.", "Reason (R): The modern table is arranged by atomic number, not atomic mass."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: Ar is Z = 18, K is Z = 19.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Before Mendeleev" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The periodic law" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
