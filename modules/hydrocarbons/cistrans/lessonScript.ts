import { cisTransNames, geometricIsomers } from "@/chem-engine/hydrocarbons/geometric";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { cisTransNames, geometricIsomers };
export const stereo = (smiles: string) => geometricIsomers(parseSmiles(smiles));

/**
 * Data-book values (Checked Dec 2026): maleic acid (cis) mp ≈ 135 °C, about 79 g per 100 g water; fumaric
 * acid (trans) mp ≈ 287 °C (sublimes), about 0.6 g per 100 g water. Maleic
 * acid loses water on heating (≈ 140 °C) to maleic anhydride. cis/trans-
 * but-2-ene bp 3.7 / 0.9 °C, mp −139 / −106 °C; 1,2-dichloroethene bp
 * 60.3 / 47.5 °C, mp −80 / −50 °C, dipole moments 1.9 D / 0 D.
 */
export const MALEIC = { mpC: 135, solubility: 79 };
export const FUMARIC = { mpC: 287, solubility: 0.6 };
export const PAIRS: { name: string; cis: { bp: number; mp: number; mu?: number }; trans: { bp: number; mp: number; mu?: number } }[] = [
  { name: "but-2-ene", cis: { bp: 3.7, mp: -139 }, trans: { bp: 0.9, mp: -106 } },
  { name: "1,2-dichloroethene", cis: { bp: 60.3, mp: -80, mu: 1.9 }, trans: { bp: 47.5, mp: -50, mu: 0 } },
];

export const BENCH_PRESETS: { smiles: string; name: string }[] = [
  { smiles: "CC=CC", name: "but-2-ene" },
  { smiles: "C=CCC", name: "but-1-ene" },
  { smiles: "C=C(C)C", name: "2-methylpropene" },
  { smiles: "CC=CCC", name: "pent-2-ene" },
  { smiles: "CC=C(C)C", name: "2-methylbut-2-ene" },
  { smiles: "ClC=CCl", name: "1,2-dichloroethene" },
  { smiles: "ClC(Cl)=C", name: "1,1-dichloroethene" },
  { smiles: "OC(=O)C=CC(=O)O", name: "but-2-enedioic acid" },
  { smiles: "OCC=CC", name: "but-2-en-1-ol" },
];

export type RoundId = "locked" | "anhydride" | "which" | "dipole";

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
    id: "locked",
    title: "Same bonds, two compounds",
    question: "Maleic and fumaric acid are both HOOC–CH=CH–COOH: same atoms, same bonds. Ethane's ends rotate freely (9.1). Why can't these two turn into each other?",
    options: [
      { id: "pi", label: "The C=C can't rotate: turning it would break the π bond, so the groups are locked on one side or opposite sides" },
      { id: "formula", label: "They have different molecular formulas" },
      { id: "heavy", label: "The COOH groups are too heavy to rotate" },
    ],
    correct: "pi",
    actLabel: "Try to twist the C=C",
    watching: "Twisting… the p orbitals lose their overlap…",
    runMs: 6000,
    explanation: {
      see: "Two different compounds that can be bottled separately: different melting points, solubilities and reactions.",
      particles: "The π bond is a sideways overlap of two p orbitals, above and below the plane. Turn one carbon by 90° and the p orbitals no longer overlap: about 250 kJ mol⁻¹ would be needed (compare 12.5 for ethane).",
      symbols: "cis: the like groups on the same side (maleic acid). trans: on opposite sides (fumaric acid). These are geometrical isomers, a kind of stereoisomer: same connections, different arrangement in space.",
    },
  },
  {
    id: "anhydride",
    title: "Only one makes an anhydride",
    question: "Heated to about 140 °C, maleic acid loses a molecule of water and forms a ring (maleic anhydride). Fumaric acid doesn't. Why?",
    options: [
      { id: "near", label: "In the cis acid the two –COOH groups are on the same side, close enough to lose water between them" },
      { id: "weaker", label: "Fumaric acid is a weaker acid" },
      { id: "hot", label: "Fumaric acid needs a higher temperature, which it can't reach" },
    ],
    correct: "near",
    actLabel: "Heat both",
    watching: "Heating…",
    runMs: 5000,
    explanation: {
      see: "Maleic acid melts at about 135 °C and gives off water; fumaric acid stays solid until about 287 °C and gives no anhydride.",
      particles: "In trans the two –COOH groups point away from each other across the double bond: they can never meet without breaking the π bond.",
      symbols: "cis-HOOC–CH=CH–COOH → maleic anhydride + H₂O. The trans isomer packs neatly in a crystal (higher mp, less soluble).",
    },
  },
  {
    id: "which",
    title: "Which alkenes can do it?",
    question: "But-2-ene has cis and trans forms. Which of these also has two geometrical isomers?",
    options: [
      { id: "pent", label: "Pent-2-ene, CH₃CH=CHCH₂CH₃" },
      { id: "but1", label: "But-1-ene, CH₂=CHCH₂CH₃" },
      { id: "methyl", label: "2-Methylpropene, (CH₃)₂C=CH₂" },
    ],
    correct: "pent",
    actLabel: "Check each carbon",
    watching: "Groups on each end of the C=C…",
    runMs: 6000,
    explanation: {
      see: "But-2-ene and pent-2-ene: yes. But-1-ene, 2-methylpropene, 2-methylbut-2-ene: no.",
      particles: "If one carbon carries two identical groups (two H, or two CH₃), flipping them gives the same molecule.",
      symbols: "Condition: each carbon of the C=C has two different groups (abC=Cab or abC=Cxy).",
    },
  },
  {
    id: "dipole",
    title: "cis and trans properties",
    question: "cis- and trans-1,2-dichloroethene: which has the higher boiling point?",
    options: [
      { id: "cis", label: "cis: its two C–Cl dipoles add up to a polar molecule" },
      { id: "trans", label: "trans: the molecules are straighter" },
      { id: "same", label: "Neither: same formula, same boiling point" },
    ],
    correct: "cis",
    actLabel: "Add the bond dipoles",
    watching: "Adding the C–Cl dipoles…",
    runMs: 5000,
    explanation: {
      see: "cis boils at 60 °C, trans at 48 °C. cis-but-2-ene boils at 3.7 °C, trans at 0.9 °C.",
      particles: "In trans the two C–Cl dipoles point in opposite directions and cancel (μ = 0); in cis they add (μ ≈ 1.9 D), adding dipole–dipole attraction. The more symmetrical trans isomers usually pack better and melt higher.",
      symbols: "cis: higher bp, polar. trans: higher mp, μ = 0 for symmetrical ones.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "which",
    format: "MCQ",
    prompt: ["Which compound shows geometrical (cis/trans) isomerism?"],
    options: [
      { id: "a", label: "CH₃CH=CHCl" },
      { id: "b", label: "CH₂=CHCl" },
      { id: "c", label: "(CH₃)₂C=CHCH₃" },
      { id: "d", label: "CH₂=CCl₂" },
    ],
    correct: "a",
    explanation: "Each carbon of the C=C carries two different groups: (CH₃, H) and (Cl, H). The others have two identical groups on one carbon.",
  },
  {
    id: "dipole",
    format: "MCQ",
    prompt: ["The dipole moment of trans-1,2-dichloroethene is:"],
    options: [
      { id: "a", label: "Zero" },
      { id: "b", label: "Larger than the cis isomer's" },
      { id: "c", label: "The same as the cis isomer's" },
      { id: "d", label: "Twice a single C–Cl bond's" },
    ],
    correct: "a",
    explanation: "The two C–Cl bond dipoles point in opposite directions and cancel.",
  },
  {
    id: "rotation",
    format: "MCQ",
    prompt: ["cis/trans isomers of but-2-ene don't interconvert at room temperature because:"],
    options: [
      { id: "a", label: "Rotation about C=C would break the π bond" },
      { id: "b", label: "The methyl groups are too big to pass each other" },
      { id: "c", label: "They have different molecular formulas" },
      { id: "d", label: "The σ bond is too strong" },
    ],
    correct: "a",
    explanation: "The π bond needs the two p orbitals parallel; twisting destroys the overlap.",
  },
  {
    id: "conformers",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): cis- and trans-but-2-ene can be separated, but the conformations of ethane cannot.", "Reason (R): Interconverting the but-2-enes needs a bond broken; ethane's conformations interconvert by rotation about a σ bond."],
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
  { kind: "observe", title: "Two white acids" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Geometrical isomerism" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
