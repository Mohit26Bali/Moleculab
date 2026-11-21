import { molecularFormula, parseSmiles } from "@/chem-engine/organic/molecule";
import { condensedFormula } from "@/chem-engine/organic/representations";
import { formatFormula } from "@/lib/formatFormula";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/**
 * FLAG: ethanol bp 78 °C, methoxymethane bp −24 °C; sodium with ethanol
 * (a small piece, school-lab scale) gives hydrogen and sodium ethoxide.
 */
export const ETHANOL = "CCO";
export const ETHER = "COC";
export const BUTANOL = "CCCCO";
/** Round 3's skeleton: 2-methylbutan-2-ol, C₅H₁₂O. */
export const COUNT_SMILES = "CCC(C)(C)O";
export const COUNT_MOL = parseSmiles(COUNT_SMILES);
export const COUNT_FORMULA = molecularFormula(COUNT_MOL);
export const condensedOf = (s: string) => condensedFormula(parseSmiles(s))!;

export const BENCH_PRESETS: { smiles: string; name: string }[] = [
  { smiles: "CCO", name: "ethanol" },
  { smiles: "COC", name: "methoxymethane" },
  { smiles: "CCCCO", name: "butan-1-ol" },
  { smiles: "CC(O)C", name: "propan-2-ol" },
  { smiles: "CC(C)C", name: "2-methylpropane" },
  { smiles: "CC(=O)C", name: "propanone" },
  { smiles: "CC(=O)O", name: "ethanoic acid" },
  { smiles: "C=CC", name: "propene" },
  { smiles: "CC#N", name: "ethanenitrile" },
  { smiles: "CCC(C)(C)O", name: "2-methylbutan-2-ol" },
  { smiles: "C1CCCCC1", name: "cyclohexane" },
];

export type RoundId = "isomers" | "three" | "count" | "wedge";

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
    id: "isomers",
    title: "One formula, two compounds",
    question: "Both bottles are C₂H₆O: same atoms, same numbers. Yet one is a liquid that fizzes with sodium and the other a gas that doesn't. How?",
    options: [
      { id: "joined", label: "The atoms are joined up differently: only one of them has an O–H bond" },
      { id: "impure", label: "One of the bottles is impure" },
      { id: "state", label: "They're the same compound, in two different states" },
    ],
    correct: "joined",
    actLabel: "Draw every bond",
    watching: "Writing out the bonds…",
    runMs: 4500,
    explanation: {
      see: "A (ethanol) is a liquid and fizzes; B (methoxymethane) is a gas and doesn't.",
      particles: "In ethanol the oxygen sits at the end, bonded to a carbon and a hydrogen; the O–H hydrogen is the one sodium replaces. In methoxymethane the oxygen sits between two carbons and every H is on carbon. The O–H also lets ethanol molecules hydrogen-bond to each other, which keeps it a liquid.",
      symbols: "CH₃CH₂OH against CH₃OCH₃. 2CH₃CH₂OH + 2Na → 2CH₃CH₂ONa + H₂. A molecular formula counts atoms; a structural formula shows how they're joined.",
    },
  },
  {
    id: "three",
    title: "Three ways to write it",
    question: "Butan-1-ol written three ways. In the bond-line (zigzag) drawing, what is at each corner and line end?",
    options: [
      { id: "carbon", label: "A carbon atom, with enough hydrogens (not drawn) to make four bonds" },
      { id: "nothing", label: "Nothing: the corners are just where the line bends" },
      { id: "hydrogen", label: "A hydrogen atom" },
    ],
    correct: "carbon",
    actLabel: "Simplify step by step",
    watching: "Complete… condensed… bond-line…",
    runMs: 6000,
    explanation: {
      see: "Fifteen atoms and fourteen bonds written out, then CH₃CH₂CH₂CH₂OH, then a zigzag of four lines with OH on the end.",
      particles: "Same molecule each time. The zigzag even looks like the real chain, whose C–C–C angles are close to the tetrahedral 109.5°.",
      symbols: "Complete: every bond. Condensed: CH₃CH₂CH₂CH₂OH, or CH₃(CH₂)₃OH. Bond-line: carbons and their hydrogens left out; every other atom (O, N, Cl…) and any H on it is written.",
    },
  },
  {
    id: "count",
    title: "Read a skeleton back",
    question: "Read the bond-line drawing in the picture: a zigzag with a branch and an OH on the same corner. What is its molecular formula?",
    options: [
      { id: "right", label: formatFormula(COUNT_FORMULA) },
      { id: "c4", label: "C₄H₁₀O" },
      { id: "h11", label: "C₅H₁₁O" },
    ],
    correct: "right",
    actLabel: "Count the carbons, then the hydrogens",
    watching: "Numbering the carbons… filling in hydrogens…",
    runMs: 6000,
    explanation: {
      see: "Five carbons: four in the chain, one on the branch. Then each carbon gets 4 − (its bonds) hydrogens.",
      particles: "Three CH₃ groups (3 × 3), one CH₂ (2), one C with no hydrogens, and the H on oxygen: 9 + 2 + 0 + 1 = 12.",
      symbols: `${formatFormula(COUNT_FORMULA)}: 2-methylbutan-2-ol, condensed ${formatFormula(condensedOf(COUNT_SMILES))}. Rule for a carbon: H = 4 − (number of bonds drawn to it, a double bond counting 2).`,
    },
  },
  {
    id: "wedge",
    title: "Wedges and dashes",
    question: "Methane is a tetrahedron (4.5), but paper is flat. In the wedge-and-dash drawing, what does the solid wedge mean?",
    options: [
      { id: "towards", label: "That bond points out of the paper, towards you" },
      { id: "away", label: "That bond points away from you" },
      { id: "double", label: "It's a stronger bond" },
    ],
    correct: "towards",
    actLabel: "Turn the model",
    watching: "Rotating the 3D model…",
    runMs: 4500,
    explanation: {
      see: "Two H in the plane of the paper (plain lines), one sticking out (solid wedge), one behind (hashed wedge).",
      particles: "Every H–C–H angle is 109.5°: no flat drawing can show that, so the wedges carry the third dimension.",
      symbols: "Plain line: in the plane. Solid wedge: towards the viewer. Hashed (dashed) wedge: away from the viewer. Needed for stereoisomers (8.3).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "oh",
    format: "MCQ",
    prompt: ["Which formula shows that the compound contains an O–H bond?"],
    options: [
      { id: "a", label: "CH₃CH₂OH" },
      { id: "b", label: "C₂H₆O" },
      { id: "c", label: "CH₃OCH₃" },
      { id: "d", label: "All three" },
    ],
    correct: "a",
    explanation: "The molecular formula C₂H₆O fits both; only the condensed formula CH₃CH₂OH shows the OH group.",
  },
  {
    id: "hexane",
    format: "Numerical",
    prompt: ["A bond-line drawing is a plain zigzag of five lines (six carbons, nothing else). How many hydrogens does the molecule have?"],
    options: [
      { id: "a", label: "14" },
      { id: "b", label: "12" },
      { id: "c", label: "6" },
      { id: "d", label: "10" },
    ],
    correct: "a",
    explanation: "Two CH₃ ends (6) and four CH₂ (8): C₆H₁₄, hexane. Alkanes are CₙH₂ₙ₊₂.",
  },
  {
    id: "condensed",
    format: "MCQ",
    prompt: ["The bond-line drawing of propan-2-ol is a V with OH on the middle corner. Its condensed formula is:"],
    options: [
      { id: "a", label: "CH₃CH(OH)CH₃" },
      { id: "b", label: "CH₃CH₂CH₂OH" },
      { id: "c", label: "CH₃OCH₂CH₃" },
      { id: "d", label: "CH₃C(OH)₂CH₃" },
    ],
    correct: "a",
    explanation: "Three carbons; the middle one carries the OH and so has only one H.",
  },
  {
    id: "same",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Ethanol and methoxymethane have the same molecular formula.", "Reason (R): They have the same structural formula."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true (both C₂H₆O); R is false: their atoms are joined differently. They are isomers (8.3).",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Two bottles of C₂H₆O" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Ways of writing a molecule" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
