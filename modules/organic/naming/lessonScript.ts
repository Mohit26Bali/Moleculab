import { iupacName } from "@/chem-engine/organic/iupac";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const named = (smiles: string) => iupacName(parseSmiles(smiles));

export type RoundId = "group" | "branched" | "two" | "alcohol";

export interface Round {
  id: RoundId;
  smiles: string;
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
    id: "group",
    smiles: "CC(=O)O",
    title: "What makes it fizz?",
    question: "Of the five bottles, only ethanoic acid fizzes with sodium hydrogencarbonate. Why?",
    options: [
      { id: "cooh", label: "Its –COOH group can give up H⁺: the functional group decides the reaction" },
      { id: "carbons", label: "It has the most carbon atoms" },
      { id: "liquid", label: "It's the only one that dissolves in water" },
    ],
    correct: "cooh",
    actLabel: "Compare the groups",
    watching: "Looking at each molecule…",
    runMs: 4000,
    explanation: {
      see: "Fizzing (CO₂) only in the ethanoic acid tube.",
      particles: "Every molecule has a carbon skeleton; what differs is the group of atoms attached: –OH, –COOH, C=O, –CHO, –COO–. Those groups do the reacting.",
      symbols: "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂. Compounds with the same functional group form a homologous series (methanoic, ethanoic, propanoic acid…), each member one CH₂ longer, with similar chemistry.",
    },
  },
  {
    id: "branched",
    smiles: "CCC(C)CC",
    title: "Name a branched alkane",
    question: "What is the IUPAC name of CH₃CH₂CH(CH₃)CH₂CH₃?",
    options: [
      { id: "right", label: "3-methylpentane" },
      { id: "ethyl", label: "2-ethylbutane" },
      { id: "hexane", label: "hexane" },
    ],
    correct: "right",
    actLabel: "Find the chain",
    watching: "Longest chain… numbering…",
    runMs: 4500,
    explanation: {
      see: "Six carbons, but not in one straight line.",
      particles: "The longest continuous chain has five carbons; the sixth hangs off the middle carbon as a methyl group.",
      symbols: "Longest chain: pent-. Number so the substituent gets the lowest locant: 3 from either end. 3-methylpentane. (2-ethylbutane uses a shorter chain, which is wrong.)",
    },
  },
  {
    id: "two",
    smiles: "CCC(CC)CC(C)C",
    title: "Two substituents",
    question: "This hexane has an ethyl and a methyl group. What is its name?",
    options: [
      { id: "right", label: "4-ethyl-2-methylhexane" },
      { id: "high", label: "3-ethyl-5-methylhexane" },
      { id: "order", label: "2-methyl-4-ethylhexane" },
    ],
    correct: "right",
    actLabel: "Number the chain",
    watching: "Trying both ends…",
    runMs: 4500,
    explanation: {
      see: "A six-carbon chain with branches on two carbons.",
      particles: "Numbering from one end puts the branches at 2 and 4; from the other, at 3 and 5.",
      symbols: "Lowest locant set: {2, 4} beats {3, 5}. Prefixes in alphabetical order: ethyl before methyl (the di/tri prefixes don't count). 4-ethyl-2-methylhexane.",
    },
  },
  {
    id: "alcohol",
    smiles: "CC(O)CC",
    title: "A functional group in the name",
    question: "Name CH₃CH(OH)CH₂CH₃.",
    options: [
      { id: "right", label: "butan-2-ol" },
      { id: "three", label: "butan-3-ol" },
      { id: "hydroxy", label: "2-hydroxybutane" },
    ],
    correct: "right",
    actLabel: "Name it",
    watching: "Principal group… chain… locant…",
    runMs: 4500,
    explanation: {
      see: "A four-carbon alcohol.",
      particles: "The –OH is the principal group: it becomes the suffix, and numbering starts from the end nearer to it.",
      symbols: "Parent butane → butan-; suffix -ol; locant 2 (not 3). Butan-2-ol. The same logic gives propanal (–CHO, -al), butan-2-one (C=O, -one) and butanoic acid (–COOH, -oic acid). In order of priority: acid > ester > aldehyde > ketone > alcohol.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "isooctane",
    format: "MCQ",
    prompt: ["(CH₃)₃CCH₂CH(CH₃)₂ (isooctane, in petrol) is named:"],
    options: [
      { id: "a", label: "2,2,4-trimethylpentane" },
      { id: "b", label: "2,4,4-trimethylpentane" },
      { id: "c", label: "octane" },
      { id: "d", label: "1,1,1,3-tetramethylpropane" },
    ],
    correct: "a",
    explanation: "Longest chain: five carbons; lowest locants {2, 2, 4} beat {2, 4, 4}.",
  },
  {
    id: "ketone",
    format: "MCQ",
    prompt: ["CH₃CH₂COCH₂CH₃ is:"],
    options: [
      { id: "a", label: "pentan-3-one" },
      { id: "b", label: "pentan-2-one" },
      { id: "c", label: "pentanal" },
      { id: "d", label: "3-oxopentane" },
    ],
    correct: "a",
    explanation: "Five carbons, C=O on carbon 3 (from either end): pentan-3-one.",
  },
  {
    id: "wrong",
    format: "MCQ",
    prompt: ["Which name breaks the IUPAC rules?"],
    options: [
      { id: "a", label: "2-ethylpropane" },
      { id: "b", label: "2-methylbutane" },
      { id: "c", label: "propan-2-ol" },
      { id: "d", label: "but-1-ene" },
    ],
    correct: "a",
    explanation: "An ethyl group on carbon 2 of propane makes a four-carbon chain: the compound is 2-methylbutane.",
  },
  {
    id: "tollens",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Propanal gives a silver mirror with Tollens' reagent but propanone doesn't.", "Reason (R): Both have a C=O group."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "b",
    explanation: "Both true, but R doesn't explain A: the difference is the H on the aldehyde's C=O carbon, which lets it be oxidised.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Five bottles" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The naming rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
