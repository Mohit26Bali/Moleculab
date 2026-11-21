import { locateFromConfig } from "@/chem-engine/periodic/locate";
import { systematicName, systematicSymbol } from "@/chem-engine/periodic/nomenclature";
import { groundState } from "@/chem-engine/periodic/table";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const BR = locateFromConfig(groundState(35));

export type RoundId = "period" | "group" | "blocks" | "locate" | "metals" | "names";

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
    id: "period",
    title: "Periods",
    question: "Sodium is 1s² 2s² 2p⁶ 3s¹. Which period of the table is it in?",
    options: [
      { id: "3", label: "Period 3: its outermost shell is n = 3" },
      { id: "1", label: "Period 1: it has one outer electron" },
      { id: "11", label: "Period 11: its atomic number is 11" },
    ],
    correct: "3",
    actLabel: "Light up the periods",
    watching: "Filling the table, one period at a time…",
    runMs: 5600,
    explanation: {
      see: "Period 3. The table fills in rows of 2, 8, 8, 18, 18, 32 and 32.",
      particles: "Each period begins when a new shell starts filling (a new ns electron) and ends when that shell's p subshell is full.",
      symbols: "Each period's length is the capacity of the subshells filled across it: period 4 fills 4s, 3d and 4p, so 2 + 10 + 6 = 18. One exception to \"period = highest n\": palladium is [Kr] 4d¹⁰, with no 5s electron at all, yet it sits in period 5, because the table follows the filling order.",
    },
  },
  {
    id: "group",
    title: "Groups",
    question: "Lithium, sodium and potassium are all in group 1. What do their configurations have in common?",
    options: [
      { id: "ns1", label: "Each ends with one electron in an s subshell (ns¹)" },
      { id: "shells", label: "They have the same number of shells" },
      { id: "electrons", label: "They have the same number of electrons" },
    ],
    correct: "ns1",
    actLabel: "Drop them in water",
    watching: "Same group, same reaction…",
    runMs: 4600,
    explanation: {
      see: "All three fizz, float and turn phenolphthalein pink. The same reaction, the same products.",
      particles: "Li 2s¹, Na 3s¹, K 4s¹: one outer electron each, given up the same way.",
      symbols: "2M + 2H₂O → 2MOH + H₂ for every group-1 metal. A group shares its outer (valence) configuration, so its members share their chemistry, and their formulas follow the same pattern.",
    },
  },
  {
    id: "blocks",
    title: "Blocks",
    question: "Between calcium (Z = 20) and gallium (Z = 31) come ten elements, Sc to Zn. Which subshell is filling across them?",
    options: [
      { id: "3d", label: "3d" },
      { id: "4p", label: "4p" },
      { id: "4d", label: "4d" },
    ],
    correct: "3d",
    actLabel: "Colour the blocks",
    watching: "Colouring by the subshell being filled…",
    runMs: 3200,
    explanation: {
      see: "The table splits into four blocks, named for the subshell being filled: s (groups 1–2 and He), p (13–18), d (3–12), f (the two rows below).",
      particles: "Ten d electrons, ten d-block columns; six p electrons, six p columns; two s; fourteen f.",
      symbols: "This app follows NCERT: La and Ac sit in group 3, and Ce–Lu and Th–Lr form the f rows. (IUPAC has suggested Lu and Lr for group 3 instead.) Helium is s-block (1s²) but sits over the noble gases, because its shell is full, like theirs.",
    },
  },
  {
    id: "locate",
    title: "Find it from its configuration",
    question: "An element is [Ar] 3d¹⁰ 4s² 4p⁵. Without looking at the table: period, group and block?",
    options: [
      { id: "right", label: "Period 4, group 17, p-block" },
      { id: "p3", label: "Period 3, group 7, p-block" },
      { id: "d", label: "Period 4, group 5, d-block" },
    ],
    correct: "right",
    actLabel: "Locate it",
    watching: "Reading the configuration…",
    runMs: 2400,
    explanation: {
      see: `Period ${BR.period}, group ${BR.group}, ${BR.block}-block: bromine.`,
      particles: "The outer shell is n = 4, and the last electron went into 4p.",
      symbols: "For the p-block, group = 10 + (ns electrons) + (np electrons) = 10 + 2 + 5 = 17. For the d-block, group = ns + (n−1)d electrons; for the s-block, the number of ns electrons.",
    },
  },
  {
    id: "metals",
    title: "Metals and non-metals",
    question: "About four-fifths of the elements are metals. Where does the border with the non-metals run?",
    options: [
      { id: "stair", label: "A staircase down the p-block, from B to At" },
      { id: "line", label: "A straight line between groups 13 and 14" },
      { id: "sp", label: "Between the s-block and the p-block" },
    ],
    correct: "stair",
    actLabel: "Colour by character",
    watching: "Sorting metals, metalloids and non-metals…",
    runMs: 3200,
    explanation: {
      see: "Metals fill the left and the middle. Non-metals sit at the top right. Along the staircase lie the metalloids: B, Si, Ge, As, Sb, Te (Po and At are borderline).",
      particles: "Metallic character means giving up electrons easily. Across a period Z_eff rises, so it falls; down a group the outer electrons are further out, so it rises (lessons 3.3 and 3.4).",
      symbols: "That is why the border runs diagonally: going right lowers metallic character, going down raises it, and the two cancel along a diagonal.",
    },
  },
  {
    id: "names",
    title: "Naming new elements",
    question: "Element 120 hasn't been made yet. What will it be called until it is discovered and named?",
    options: [
      { id: "ubn", label: `${systematicName(120)}, ${systematicSymbol(120)}` },
      { id: "uub", label: "Ununbium, Uub" },
      { id: "none", label: "It can't have a name until it exists" },
    ],
    correct: "ubn",
    actLabel: "Build the name",
    watching: "One root per digit…",
    runMs: 2600,
    explanation: {
      see: "1 → un, 2 → bi, 0 → nil, then -ium: un-bi-nil-ium. The symbol is the roots' first letters: Ubn.",
      particles: "Spelling rules: bi or tri before -ium drops its i (bium, trium); enn before nil drops an n (ennil).",
      symbols: "Every element up to 118 now has a permanent name (113 nihonium Nh, 114 flerovium Fl, 115 moscovium Mc, 116 livermorium Lv, 117 tennessine Ts, 118 oganesson Og). Systematic names are still in use only for Z ≥ 119.",
    },
  },
];

const pd = locateFromConfig(groundState(46));

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "fe",
    format: "MCQ",
    prompt: ["Where is [Ar] 3d⁶ 4s²?"],
    options: [
      { id: "a", label: "Period 4, group 8, d-block" },
      { id: "b", label: "Period 3, group 6, d-block" },
      { id: "c", label: "Period 4, group 2, s-block" },
      { id: "d", label: "Period 4, group 6, p-block" },
    ],
    correct: "a",
    explanation: "n = 4 → period 4; last electron in 3d → d-block; group = 2 + 6 = 8. It is iron.",
  },
  {
    id: "pd",
    format: "MCQ",
    prompt: ["Palladium is [Kr] 4d¹⁰. Which period is it in?"],
    options: [
      { id: "a", label: "Period 4: its highest shell is n = 4" },
      { id: "b", label: "Period 5" },
      { id: "c", label: "Period 10" },
      { id: "d", label: "It has no period" },
    ],
    correct: "b",
    explanation: `Period 5. "Highest n in use" would say ${pd.period}, but the table follows the filling order (5s is expected before 4d completes), and palladium's real configuration is an exception. It is the only element where that rule fails.`,
  },
  {
    id: "names",
    format: "MCQ",
    prompt: ["What is the systematic name and symbol of element 119?"],
    options: [
      { id: "a", label: `${systematicName(119)} (${systematicSymbol(119)})` },
      { id: "b", label: "Ununnonium (Uun)" },
      { id: "c", label: "Unnilennium (Une)" },
      { id: "d", label: "Ununeinium (Uue)" },
    ],
    correct: "a",
    explanation: "1-1-9: un-un-enn + ium = ununennium; symbol Uue. (The root for 9 is enn, not non.)",
  },
  {
    id: "metalloid",
    format: "MCQ",
    prompt: ["Which of these is a metalloid?"],
    options: [
      { id: "a", label: "Germanium" },
      { id: "b", label: "Gallium" },
      { id: "c", label: "Selenium" },
      { id: "d", label: "Tin" },
    ],
    correct: "a",
    explanation: "Germanium sits on the staircase between gallium (a metal) and arsenic (a metalloid). Tin is a metal; selenium a non-metal.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The fourth period has 18 elements.", "Reason (R): In the fourth period, the 4s, 3d and 4p subshells are filled, holding 2 + 10 + 6 electrons."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: one element per electron added.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A table of patterns" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The modern periodic law" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
