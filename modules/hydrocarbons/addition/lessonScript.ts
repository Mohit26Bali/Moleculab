import { addReagent, type Reagent } from "@/chem-engine/hydrocarbons/addition";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const mol = parseSmiles;
export const react = (smiles: string, r: Reagent) => addReagent(parseSmiles(smiles), r);

/**
 * FLAG: ethene from ethanol with excess conc. H₂SO₄ at 443 K (the usual textbook
 * temperature; NCERT's text says only "heating"); bromine water
 * orange → colourless; Baeyer's reagent (cold, dilute, alkaline KMnO₄) purple
 * → brown MnO₂. The peroxide effect works for HBr only.
 */
export const BROMINE = "#f97316";
export const PERMANGANATE = "#7e22ce";
export const MNO2 = "#78350f";

export const REAGENTS: { id: Reagent; label: string; long: string }[] = [
  { id: "H2", label: "H₂ / Ni", long: "H₂, Ni (or Pt), heat" },
  { id: "H2-lindlar", label: "H₂ / Lindlar", long: "H₂, Pd on BaSO₄ (Lindlar)" },
  { id: "Br2", label: "Br₂", long: "Br₂ (bromine water or in CCl₄)" },
  { id: "Cl2", label: "Cl₂", long: "Cl₂" },
  { id: "HBr", label: "HBr", long: "HBr" },
  { id: "HBr-peroxide", label: "HBr + peroxide", long: "HBr, (C₆H₅CO)₂O₂" },
  { id: "HCl", label: "HCl", long: "HCl" },
  { id: "HI", label: "HI", long: "HI" },
  { id: "H2O", label: "H₂O / H⁺", long: "H₂O, dil. H₂SO₄ (Hg²⁺ for alkynes)" },
  { id: "baeyer", label: "cold KMnO₄", long: "cold, dilute, alkaline KMnO₄" },
  { id: "ozonolysis", label: "O₃, then Zn/H₂O", long: "O₃, then Zn/H₂O" },
];

export const PRESETS: { smiles: string; name: string }[] = [
  { smiles: "C=C", name: "ethene" },
  { smiles: "C=CC", name: "propene" },
  { smiles: "C=CCC", name: "but-1-ene" },
  { smiles: "CC=CC", name: "but-2-ene" },
  { smiles: "C=C(C)C", name: "2-methylpropene" },
  { smiles: "CC=C(C)C", name: "2-methylbut-2-ene" },
  { smiles: "CC=CCC", name: "pent-2-ene" },
  { smiles: "C#C", name: "ethyne" },
  { smiles: "C#CC", name: "propyne" },
];

export type RoundId = "bromine" | "markovnikov" | "peroxide" | "ozonolysis";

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
    id: "bromine",
    title: "Where does the bromine go?",
    question: "Ethene bubbled through bromine water: the orange disappears in seconds. What has happened to the Br₂?",
    options: [
      { id: "added", label: "It has added across the double bond: one Br on each carbon" },
      { id: "replaced", label: "Br has replaced H atoms, giving off HBr" },
      { id: "evaporated", label: "The gas stream has carried the bromine away" },
    ],
    correct: "added",
    actLabel: "Follow the electrons",
    watching: "π electrons attack… bromide adds…",
    runMs: 6000,
    explanation: {
      see: "Colourless 1,2-dibromoethane forms (an oily liquid). No HBr: nothing is replaced.",
      particles: "The π electrons sit above and below the C=C, exposed. They attack Br₂ (the electrophile), the Br–Br bond breaks, and Br⁻ adds to the carbocation: the π bond becomes two new σ bonds.",
      symbols: "CH₂=CH₂ + Br₂ → BrCH₂–CH₂Br. Electrophilic addition. The same pattern with H₂ (Ni), H₂O (acid), HX: the test for C=C.",
    },
  },
  {
    id: "markovnikov",
    title: "Propene and HBr",
    question: "HBr adds to propene, CH₃CH=CH₂. Two products are possible: 1-bromopropane or 2-bromopropane. Which forms (almost only)?",
    options: [
      { id: "two", label: "2-Bromopropane: H⁺ goes to the CH₂ end, leaving the more stable secondary carbocation" },
      { id: "one", label: "1-Bromopropane: Br goes to the end carbon, which is less crowded" },
      { id: "both", label: "A 50 : 50 mixture: both carbons are in the double bond" },
    ],
    correct: "two",
    actLabel: "Add HBr",
    watching: "H⁺ first… which carbocation?…",
    runMs: 6000,
    explanation: {
      see: "2-Bromopropane, nearly pure.",
      particles: "H⁺ adds first. Onto the CH₂ end, it leaves a secondary carbocation (two methyl groups feed it by hyperconjugation and +I, 8.4); onto the middle carbon, a primary one. The faster path wins, and Br⁻ adds where the + is.",
      symbols: "Markovnikov's rule: the negative part of the reagent goes to the carbon with fewer hydrogens. The real reason: the more stable carbocation.",
    },
  },
  {
    id: "peroxide",
    title: "Add a peroxide",
    question: "The same reaction with a little benzoyl peroxide added gives mostly 1-bromopropane. Why the switch?",
    options: [
      { id: "radical", label: "The peroxide starts a radical chain: Br• adds first, to the end carbon, leaving the more stable secondary radical" },
      { id: "catalyst", label: "The peroxide makes H⁺ add to the middle carbon instead" },
      { id: "oxidise", label: "The peroxide oxidises the 2-bromopropane" },
    ],
    correct: "radical",
    actLabel: "Add the peroxide",
    watching: "Peroxide → radicals → Br•…",
    runMs: 5000,
    explanation: {
      see: "Mostly 1-bromopropane: anti-Markovnikov addition (the Kharasch, or peroxide, effect).",
      particles: "Peroxide radicals take H from HBr, freeing Br•. Br• adds to the CH₂ end so that the radical left behind is secondary (more stable); that radical takes H from the next HBr.",
      symbols: "CH₃CH=CH₂ + HBr → CH₃CH₂CH₂Br (peroxide). Only HBr: the H–Cl bond is too strong, and I• adds too slowly, for the chain to run.",
    },
  },
  {
    id: "ozonolysis",
    title: "Finding the double bond",
    question: "An alkene C₄H₈ is treated with ozone, then zinc and water. The products are propanal and methanal. Which alkene was it?",
    options: [
      { id: "but1", label: "But-1-ene, CH₂=CHCH₂CH₃" },
      { id: "but2", label: "But-2-ene, CH₃CH=CHCH₃" },
      { id: "methylpropene", label: "2-Methylpropene, (CH₃)₂C=CH₂" },
    ],
    correct: "but1",
    actLabel: "Cut all three",
    watching: "Ozone cuts each C=C…",
    runMs: 6000,
    explanation: {
      see: "Only but-1-ene gives propanal + methanal; but-2-ene gives two ethanal; 2-methylpropene gives propanone + methanal.",
      particles: "Ozonolysis breaks the C=C completely and puts a C=O on each of its carbons. Join the two carbonyl carbons back with a double bond and you have the alkene.",
      symbols: "CH₂=CHCH₂CH₃ → HCHO + CH₃CH₂CHO. Hot acidic KMnO₄ cuts too, but oxidises further: to acids, ketones or CO₂.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "markovnikov",
    format: "MCQ",
    prompt: ["The major product of HCl with 2-methylpropene, (CH₃)₂C=CH₂, is:"],
    options: [
      { id: "a", label: "2-Chloro-2-methylpropane" },
      { id: "b", label: "1-Chloro-2-methylpropane" },
      { id: "c", label: "2-Chlorobutane" },
      { id: "d", label: "1,2-Dichloro-2-methylpropane" },
    ],
    correct: "a",
    explanation: "H⁺ to the CH₂ end gives the tertiary carbocation (CH₃)₃C⁺; Cl⁻ adds there.",
  },
  {
    id: "peroxide",
    format: "MCQ",
    prompt: ["The peroxide effect (anti-Markovnikov addition) is seen with:"],
    options: [
      { id: "a", label: "HBr only" },
      { id: "b", label: "HCl, HBr and HI" },
      { id: "c", label: "HCl only" },
      { id: "d", label: "HI only" },
    ],
    correct: "a",
    explanation: "With HCl the H–Cl bond is too strong to break by radicals; with HI the I• radical adds to alkenes too slowly.",
  },
  {
    id: "ozonolysis",
    format: "MCQ",
    prompt: ["Ozonolysis of an alkene gives only propanone, (CH₃)₂C=O. The alkene is:"],
    options: [
      { id: "a", label: "2,3-Dimethylbut-2-ene" },
      { id: "b", label: "2-Methylpropene" },
      { id: "c", label: "But-2-ene" },
      { id: "d", label: "Propene" },
    ],
    correct: "a",
    explanation: "Two propanone pieces joined by C=C: (CH₃)₂C=C(CH₃)₂.",
  },
  {
    id: "baeyer",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Cold, dilute alkaline KMnO₄ is decolourised by ethene but not by ethane.", "Reason (R): Ethene's π bond is oxidised to a diol, with MnO₄⁻ reduced to brown MnO₂."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: Baeyer's test for unsaturation.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Ethene meets bromine and KMnO₄" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Addition to C=C" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
