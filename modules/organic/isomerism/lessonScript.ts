import { ISOMER_BP } from "@/chem-data/organic";
import { iupacName } from "@/chem-engine/organic/iupac";
import { chiralCentres, classOf, isomerSmiles } from "@/chem-engine/organic/isomers";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import type { IsomerCard } from "./Scenes";

export { ISOMER_BP };

/** A card for one structure: name from the namer, bp from the table, a tag for its class and any stereocentre. */
export function cardFor(smiles: string, showClass = false): IsomerCard {
  const m = parseSmiles(smiles);
  const name = iupacName(m).name;
  const tags: string[] = [];
  if (showClass && classOf(m) !== "alkane") tags.push(classOf(m));
  if (chiralCentres(m).length) tags.push("★ stereocentre");
  return { smiles, name, bp: ISOMER_BP[name], tag: tags.join(" · ") || undefined };
}

/** Sorted: alcohols before ethers, then by boiling point (highest first). */
export function cardsFor(carbons: number, oxygens: 0 | 1, showClass = oxygens === 1): IsomerCard[] {
  const rank = (c: IsomerCard) => (c.tag?.startsWith("ether") ? 1 : 0);
  return isomerSmiles(carbons, oxygens)
    .map((s) => cardFor(s, showClass))
    .sort((a, b) => rank(a) - rank(b) || (b.bp ?? -999) - (a.bp ?? -999));
}

export const PENTANES = cardsFor(5, 0);
export const C4H10O = cardsFor(4, 1);
export const PROPANOLS = ["CCCO", "CC(O)C"].map((s) => cardFor(s));
export const C2H6O = ["CCO", "COC"].map((s) => cardFor(s));
export const BUTANES = ["CCCC", "CC(C)C"].map((s) => cardFor(s));
export const bars = (cards: IsomerCard[]) => cards.filter((c) => c.bp !== undefined).map((c) => ({ name: c.name, bp: c.bp! }));

export const BENCH_FORMULAS: { label: string; carbons: number; oxygens: 0 | 1 }[] = [
  ...[4, 5, 6, 7, 8].map((n) => ({ label: `C${n}H${2 * n + 2}`, carbons: n, oxygens: 0 as const })),
  ...[2, 3, 4, 5].map((n) => ({ label: `C${n}H${2 * n + 2}O`, carbons: n, oxygens: 1 as const })),
];

export type RoundId = "pentanes" | "position" | "functional" | "c4h10o";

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

/** FLAG: the reasons given for the bp differences (branching and London forces; a less exposed OH in propan-2-ol). */
export const ROUNDS: Round[] = [
  {
    id: "pentanes",
    title: "How many C₅H₁₂?",
    question: "Butane and 2-methylpropane are both C₄H₁₀. How many different alkanes have the formula C₅H₁₂?",
    options: [
      { id: "3", label: "Three" },
      { id: "2", label: "Two" },
      { id: "5", label: "Five" },
    ],
    correct: "3",
    actLabel: "Build every skeleton",
    watching: "Five carbons in a row… then branched…",
    runMs: 5000,
    explanation: {
      see: "Pentane boils at 36 °C, 2-methylbutane at 28 °C and 2,2-dimethylpropane at 9.5 °C.",
      particles: "A straight chain can lie alongside its neighbours over its whole length; a branched, more spherical molecule touches less of them, so the London forces between molecules are weaker.",
      symbols: "Chain isomers: same formula, different carbon skeleton. More branching → lower boiling point.",
    },
  },
  {
    id: "position",
    title: "Moving the OH",
    question: "Propan-1-ol and propan-2-ol: the same three-carbon chain, the OH on the end or in the middle. What kind of isomers are they?",
    options: [
      { id: "position", label: "Position isomers: same skeleton, same group, different position" },
      { id: "chain", label: "Chain isomers" },
      { id: "functional", label: "Functional group isomers" },
    ],
    correct: "position",
    actLabel: "Compare them",
    watching: "Lining up the skeletons…",
    runMs: 4000,
    explanation: {
      see: "Propan-1-ol boils at 97 °C, propan-2-ol at 82 °C.",
      particles: "The carbon chains are identical; only where the OH sits differs. An OH in the middle is more crowded by the carbons around it, which weakens hydrogen bonding a little.",
      symbols: "CH₃CH₂CH₂OH and CH₃CH(OH)CH₃: position isomers. The locant in the name (1 or 2) is exactly the difference.",
    },
  },
  {
    id: "functional",
    title: "Different groups, same formula",
    question: "Ethanol (an alcohol) and methoxymethane (an ether) are both C₂H₆O. What kind of isomers are they?",
    options: [
      { id: "functional", label: "Functional group isomers: the same atoms make different functional groups" },
      { id: "position", label: "Position isomers" },
      { id: "chain", label: "Chain isomers" },
    ],
    correct: "functional",
    actLabel: "Show the groups",
    watching: "Finding the functional groups…",
    runMs: 4000,
    explanation: {
      see: "Ethanol is a liquid (78 °C) that fizzes with sodium; methoxymethane is a gas (−24 °C) that doesn't.",
      particles: "C–O–H against C–O–C: only the alcohol has an O–H, so only it hydrogen-bonds and reacts with sodium.",
      symbols: "Functional group isomers: same formula, different functional group. Aldehydes and ketones (propanal and propanone, C₃H₆O) are another pair.",
    },
  },
  {
    id: "c4h10o",
    title: "All of C₄H₁₀O",
    question: "How many alcohols and ethers have the formula C₄H₁₀O?",
    options: [
      { id: "7", label: "Seven: four alcohols and three ethers" },
      { id: "4", label: "Four: the four butanols" },
      { id: "5", label: "Five" },
    ],
    correct: "7",
    actLabel: "Enumerate them",
    watching: "Placing the oxygen at every position…",
    runMs: 6000,
    explanation: {
      see: "Four alcohols (bp 82–118 °C) and three ethers (31–39 °C).",
      particles: "Two carbon skeletons (a chain of four, or branched). The O goes on the end as –OH (an alcohol), or into a C–C bond as –O– (an ether).",
      symbols: "Every kind at once: chain (butan-1-ol, 2-methylpropan-1-ol), position (butan-1-ol, butan-2-ol), functional group (alcohols against ethers), metamerism (ethoxyethane against 1-methoxypropane: different alkyl groups either side of the O). Butan-2-ol has a carbon with four different groups (★): it exists as two mirror-image forms, a stereoisomerism previewed here.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "hexanes",
    format: "Numerical",
    prompt: ["How many structural isomers have the formula C₆H₁₄?"],
    options: [
      { id: "a", label: "5" },
      { id: "b", label: "4" },
      { id: "c", label: "6" },
      { id: "d", label: "3" },
    ],
    correct: "a",
    explanation: "Hexane, 2- and 3-methylpentane, 2,2- and 2,3-dimethylbutane.",
  },
  {
    id: "metamers",
    format: "MCQ",
    prompt: ["CH₃CH₂OCH₂CH₃ and CH₃OCH₂CH₂CH₃ are:"],
    options: [
      { id: "a", label: "Metamers" },
      { id: "b", label: "Position isomers" },
      { id: "c", label: "Functional group isomers" },
      { id: "d", label: "The same compound" },
    ],
    correct: "a",
    explanation: "Both ethers; ethyl + ethyl against methyl + propyl on either side of the O.",
  },
  {
    id: "bp",
    format: "MCQ",
    prompt: ["Which has the highest boiling point?"],
    options: [
      { id: "a", label: "Pentane" },
      { id: "b", label: "2-Methylbutane" },
      { id: "c", label: "2,2-Dimethylpropane" },
      { id: "d", label: "All the same: same molar mass" },
    ],
    correct: "a",
    explanation: "The unbranched chain has the largest surface contact: 36 °C against 28 and 9.5 °C.",
  },
  {
    id: "chain",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Butan-1-ol and 2-methylpropan-1-ol are chain isomers.", "Reason (R): They have the same functional group in the same position but different carbon skeletons."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: a chain of four against a branched chain of three, OH on carbon 1 in both.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Three pairs" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Kinds of isomerism" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
