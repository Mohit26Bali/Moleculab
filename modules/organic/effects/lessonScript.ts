import { ACIDS, CARBOCATIONS, acid } from "@/chem-data/organic";
import { acidPH, strengthRatio } from "@/chem-engine/organic/acidity";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { ACIDS, CARBOCATIONS };
export const CHLORO = ["ethanoic", "chloro", "dichloro", "trichloro"].map(acid);
export const DISTANCE = ["butanoic", "4-chlorobutanoic", "3-chlorobutanoic", "2-chlorobutanoic"].map(acid);
export const ph01 = (id: string) => acidPH(acid(id).pKa, 0.1).pH;

/**
 * Bench observations. Standard observations: phenol is only sparingly soluble in water (a
 * cloudy mixture) and dissolves in NaOH; ethanol mixes with water and shows
 * no change with NaOH; ethanolic AgNO₃ precipitates AgCl at once with
 * 2-chloro-2-methylpropane and only slowly with 1-chlorobutane.
 */
export const CLOUDY = "#d6d3d1";

export type RoundId = "inductive" | "distance" | "resonance" | "hyper";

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
    id: "inductive",
    title: "Chlorine strengthens the acid",
    question: "Ethanoic acid, then one, two and three chlorines on the CH₃ carbon: the pH falls each time. Why does chlorine make the acid stronger?",
    options: [
      { id: "minusI", label: "Cl pulls electron density along the bonds (−I), spreading the anion's negative charge and stabilising it" },
      { id: "hcl", label: "The chlorine is released as HCl" },
      { id: "mass", label: "Chlorine makes the molecule heavier" },
    ],
    correct: "minusI",
    actLabel: "Measure all four",
    watching: "Reading the pH meters…",
    runMs: 4500,
    explanation: {
      see: `0.10 M: pH ${ph01("ethanoic").toFixed(2)}, ${ph01("chloro").toFixed(2)}, ${ph01("dichloro").toFixed(2)}, ${ph01("trichloro").toFixed(2)}.`,
      particles: "Chlorine is more electronegative than carbon: it draws the bonding electrons towards itself, and the pull passes along the chain to the COO⁻ group, thinning out its charge.",
      symbols: `Inductive effect (−I) of Cl. pKa 4.76 → 2.86 → 1.29 → 0.65: chloroethanoic acid is about ${Math.round(strengthRatio(acid("chloro").pKa, acid("ethanoic").pKa))} times stronger than ethanoic acid. Groups that push electrons (alkyl groups, +I) do the opposite: propanoic acid (4.87) is a little weaker than ethanoic acid.`,
    },
  },
  {
    id: "distance",
    title: "Move the chlorine away",
    question: "Put the chlorine on carbon 2, 3 or 4 of butanoic acid. How does the acid strength change?",
    options: [
      { id: "fades", label: "Strongest with Cl next to COOH; the effect fades fast with distance" },
      { id: "same", label: "The same wherever it is: one chlorine is one chlorine" },
      { id: "grows", label: "It grows with distance" },
    ],
    correct: "fades",
    actLabel: "Compare the three",
    watching: "2-chloro… 3-chloro… 4-chloro…",
    runMs: 4500,
    explanation: {
      see: "pKa: 2.86 (Cl on C2), 4.05 (C3), 4.52 (C4), against 4.82 with no chlorine.",
      particles: "Each σ bond passes on only part of the pull: after two or three bonds there is little left.",
      symbols: "The inductive effect is permanent but short-range: it weakens rapidly along a chain.",
    },
  },
  {
    id: "resonance",
    title: "Phenol against ethanol",
    question: "Phenol dissolves in sodium hydroxide; ethanol doesn't react. Phenol (pKa 10) is a million times more acidic than ethanol (pKa ≈ 16). Why?",
    options: [
      { id: "res", label: "The phenoxide ion's negative charge is spread over the ring by resonance" },
      { id: "oh", label: "Phenol has more O–H bonds" },
      { id: "size", label: "Phenol is a bigger molecule" },
    ],
    correct: "res",
    actLabel: "Add NaOH",
    watching: "Shaking with NaOH…",
    runMs: 5000,
    explanation: {
      see: "Cloudy phenol in water turns clear in NaOH (sodium phenoxide dissolves). Ethanol shows no change.",
      particles: "In phenoxide the O⁻ lone pair overlaps with the ring's π electrons: the charge spends time on three ring carbons too. In ethoxide it is stuck on oxygen.",
      symbols: "C₆H₅OH + NaOH → C₆H₅O⁻Na⁺ + H₂O. Resonance (the mesomeric effect): the real ion is a hybrid of the structures, not flipping between them.",
    },
  },
  {
    id: "hyper",
    title: "Which carbocation is happiest?",
    question: "Ethanolic AgNO₃ gives an instant precipitate with 2-chloro-2-methylpropane and only a slow one with 1-chlorobutane. Which carbocation is most stable?",
    options: [
      { id: "tert", label: "Tertiary, (CH₃)₃C⁺: three methyl groups feed it electron density" },
      { id: "methyl", label: "CH₃⁺: it is the smallest" },
      { id: "same", label: "All carbocations are equally stable" },
    ],
    correct: "tert",
    actLabel: "Rank them",
    watching: "Counting α-hydrogens…",
    runMs: 4500,
    explanation: {
      see: "The tertiary chloride gives AgCl at once (it forms a carbocation easily); the primary one barely reacts.",
      particles: "C–H bonds next to the positive carbon share some of their electron density with its empty p orbital (hyperconjugation). (CH₃)₃C⁺ has nine such C–H bonds; CH₃⁺ none.",
      symbols: "Stability: 3° > 2° > 1° > CH₃⁺, from hyperconjugation and the +I effect of alkyl groups. The same idea makes more substituted alkenes more stable.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "order",
    format: "MCQ",
    prompt: ["Arrange in decreasing acid strength: FCH₂COOH, ClCH₂COOH, BrCH₂COOH, CH₃COOH."],
    options: [
      { id: "a", label: "FCH₂COOH > ClCH₂COOH > BrCH₂COOH > CH₃COOH" },
      { id: "b", label: "CH₃COOH > BrCH₂COOH > ClCH₂COOH > FCH₂COOH" },
      { id: "c", label: "BrCH₂COOH > ClCH₂COOH > FCH₂COOH > CH₃COOH" },
      { id: "d", label: "All equal: one halogen each" },
    ],
    correct: "a",
    explanation: "The more electronegative the halogen, the stronger its −I effect: F > Cl > Br. (pKa 2.59, 2.86, 2.90, 4.76.)",
  },
  {
    id: "plusI",
    format: "MCQ",
    prompt: ["Which group has a +I (electron-releasing) inductive effect?"],
    options: [
      { id: "a", label: "–CH₃" },
      { id: "b", label: "–Cl" },
      { id: "c", label: "–NO₂" },
      { id: "d", label: "–COOH" },
    ],
    correct: "a",
    explanation: "Alkyl groups push electron density; halogens, –NO₂ and –COOH pull it (−I).",
  },
  {
    id: "phenoxide",
    format: "MCQ",
    prompt: ["In the resonance structures of the phenoxide ion, the negative charge appears on:"],
    options: [
      { id: "a", label: "The oxygen and the two ortho and the para carbons" },
      { id: "b", label: "The oxygen only" },
      { id: "c", label: "Every ring carbon equally" },
      { id: "d", label: "The meta carbons" },
    ],
    correct: "a",
    explanation: "Four structures: O⁻, then the charge on C2, C4 and C6 (ortho, para, ortho).",
  },
  {
    id: "electromeric",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The electromeric effect is a temporary effect.", "Reason (R): It operates only when an attacking reagent approaches a multiple bond, and disappears when the reagent is removed."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the π electrons shift completely to one atom only on demand. Inductive and resonance effects are permanent.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Four acids and two alcohols" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Electronic effects" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
