import { CARBOCATIONS } from "@/chem-data/organic";
import { MECHANISMS, REAGENTS, mechanism } from "@/chem-data/mechanisms";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { CARBOCATIONS, MECHANISMS, REAGENTS, mechanism };

/**
 * Bench colours and rates are qualitative. Bromine water is orange;
 * cyclohexene decolourises it at once; with hexane (in the dark) no reaction,
 * the bromine moving into the hexane layer. Ethanolic AgNO₃: 2-chloro-2-
 * methylpropane clouds within seconds, 1-chlorobutane only after warming
 * or a long wait.
 */
export const BROMINE = "#f97316";
export const PALE_BROMINE = "#fdba74";

/** Rearrangement example. NCERT 9.2.4 shows isomerisation with n-hexane; butane is the same reaction. */
export const REACTION_TYPES: { type: string; example: string; what: string }[] = [
  { type: "substitution", example: "CH₃Br + OH⁻ → CH₃OH + Br⁻", what: "one atom or group replaces another" },
  { type: "addition", example: "CH₂=CH₂ + Br₂ → BrCH₂CH₂Br", what: "two molecules join; a multiple bond opens" },
  { type: "elimination", example: "CH₃CH₂OH → CH₂=CH₂ + H₂O (conc. H₂SO₄, 443 K)", what: "a small molecule leaves; a multiple bond forms" },
  { type: "rearrangement", example: "CH₃CH₂CH₂CH₃ → (CH₃)₃CH (AlCl₃, HCl)", what: "atoms reorganise within one molecule" },
];

export type RoundId = "fission" | "carbocation" | "reagents" | "types";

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
    id: "fission",
    title: "Two ways to break a bond",
    question: "In sunlight, Cl–Cl splits into two chlorine atoms, one electron each. In water, (CH₃)₃C–Cl splits with both bonding electrons going to Cl. What do the two kinds of fission make?",
    options: [
      { id: "radicals-ions", label: "The first makes free radicals; the second makes ions (a carbocation and Cl⁻)" },
      { id: "ions-radicals", label: "The first makes ions; the second free radicals" },
      { id: "same", label: "Both make ions" },
    ],
    correct: "radicals-ions",
    actLabel: "Break both bonds",
    watching: "Light on chlorine… chloride leaving…",
    runMs: 5000,
    explanation: {
      see: "A half-headed arrow for each electron in homolysis; one full arrow for the pair in heterolysis.",
      particles: "Homolysis leaves an unpaired electron on each fragment: very reactive radicals (Cl•, CH₃•). Heterolysis gives the pair to the more electronegative atom: a cation and an anion.",
      symbols: "Cl–Cl → 2Cl• (homolytic). (CH₃)₃C–Cl → (CH₃)₃C⁺ + Cl⁻ (heterolytic). Full arrow: two electrons move; half arrow (fishhook): one.",
    },
  },
  {
    id: "carbocation",
    title: "Why is the tertiary chloride faster?",
    question: "Ethanolic AgNO₃ clouds at once with 2-chloro-2-methylpropane but only slowly with 1-chlorobutane. Why?",
    options: [
      { id: "stable", label: "The tertiary chloride ionises to a far more stable carbocation" },
      { id: "heavier", label: "It has more carbon atoms" },
      { id: "weaker", label: "Its chlorine is a different isotope" },
    ],
    correct: "stable",
    actLabel: "Watch both tubes",
    watching: "Waiting for AgCl…",
    runMs: 5500,
    explanation: {
      see: "AgCl appears within seconds in the tertiary tube; the primary tube stays nearly clear.",
      particles: "The slow step is C–Cl ionising. (CH₃)₃C⁺ is steadied by three methyl groups (nine C–H bonds feeding it by hyperconjugation, plus their +I effect); a primary carbocation has almost no such help, so it barely forms.",
      symbols: "Stability: 3° > 2° > 1° > CH₃⁺. Ag⁺ + Cl⁻ → AgCl↓ shows each Cl⁻ as it is released.",
    },
  },
  {
    id: "reagents",
    title: "Nucleophile or electrophile?",
    question: "Sort OH⁻, NH₃, H₂O, CN⁻, Br⁺, NO₂⁺, AlCl₃ and CH₃⁺. What makes a reagent a nucleophile?",
    options: [
      { id: "pair", label: "It has an electron pair to give to an electron-poor carbon" },
      { id: "positive", label: "It carries a positive charge" },
      { id: "small", label: "It is a small molecule" },
    ],
    correct: "pair",
    actLabel: "Sort them",
    watching: "Looking for lone pairs and empty orbitals…",
    runMs: 5500,
    explanation: {
      see: "Nucleophiles: OH⁻, NH₃, H₂O, CN⁻. Electrophiles: Br⁺, NO₂⁺, AlCl₃, CH₃⁺.",
      particles: "A nucleophile (nucleus-loving) brings a lone pair to a carbon that is short of electrons; an electrophile (electron-loving) accepts a pair. Neutral molecules count too: NH₃ and H₂O have lone pairs; AlCl₃ has an empty orbital.",
      symbols: "Curved arrows run from the nucleophile's lone pair to the electrophile: from electrons, to where they go. In OH⁻ + CH₃Br, OH⁻ is the nucleophile; the carbon (δ+) is the electrophilic centre.",
    },
  },
  {
    id: "types",
    title: "Kinds of reaction",
    question: "Orange bromine adds to cyclohexene's C=C and the colour disappears. What kind of reaction is it?",
    options: [
      { id: "addition", label: "Addition: two Br atoms add across the double bond" },
      { id: "substitution", label: "Substitution: Br replaces H" },
      { id: "elimination", label: "Elimination" },
    ],
    correct: "addition",
    actLabel: "Step through the mechanism",
    watching: "π electrons attack… bromide adds…",
    runMs: 7000,
    explanation: {
      see: "The orange colour vanishes as fast as the bromine is added: a test for C=C.",
      particles: "The π electrons are exposed above and below the C=C: an electron-rich spot for the electrophile Br₂. Hexane has only σ bonds, so nothing happens (in the dark).",
      symbols: "Four types: substitution, addition, elimination, rearrangement. Electrophilic addition here; nucleophilic substitution with AgNO₃ and the chlorobutanes; free-radical substitution with Cl₂ in light.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "electrophile",
    format: "MCQ",
    prompt: ["Which of these is an electrophile?"],
    options: [
      { id: "a", label: "BF₃" },
      { id: "b", label: "NH₃" },
      { id: "c", label: "Cl⁻" },
      { id: "d", label: "H₂O" },
    ],
    correct: "a",
    explanation: "Boron has only six valence electrons in BF₃: it accepts a pair. The others have lone pairs to give.",
  },
  {
    id: "stability",
    format: "MCQ",
    prompt: ["The order of carbocation stability is:"],
    options: [
      { id: "a", label: "(CH₃)₃C⁺ > (CH₃)₂CH⁺ > CH₃CH₂⁺ > CH₃⁺" },
      { id: "b", label: "CH₃⁺ > CH₃CH₂⁺ > (CH₃)₂CH⁺ > (CH₃)₃C⁺" },
      { id: "c", label: "All equal" },
      { id: "d", label: "(CH₃)₂CH⁺ > (CH₃)₃C⁺ > CH₃CH₂⁺ > CH₃⁺" },
    ],
    correct: "a",
    explanation: "More alkyl groups, more hyperconjugation and +I: tertiary > secondary > primary > methyl.",
  },
  {
    id: "type",
    format: "MCQ",
    prompt: ["CH₃CH₂Br heated with alcoholic KOH gives CH₂=CH₂ + HBr (removed as KBr + H₂O). The reaction is:"],
    options: [
      { id: "a", label: "Elimination" },
      { id: "b", label: "Addition" },
      { id: "c", label: "Substitution" },
      { id: "d", label: "Rearrangement" },
    ],
    correct: "a",
    explanation: "H and Br leave from neighbouring carbons and a double bond forms.",
  },
  {
    id: "arrow",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A half-headed (fishhook) arrow is used for homolytic fission.", "Reason (R): In homolysis each fragment takes one electron of the bond."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: a full arrow moves a pair; a fishhook moves one electron.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Bromine water and silver nitrate" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Mechanisms" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
