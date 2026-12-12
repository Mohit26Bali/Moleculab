import { COMPOUNDS, PreparationError, decarboxylate, eliminate, kolbe, route, wurtz } from "@/chem-engine/hydrocarbons/preparation";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { COMPOUNDS, PreparationError, decarboxylate, eliminate, kolbe, route, wurtz };
export const mol = parseSmiles;

/**
 * Soda lime is NaOH + CaO (NCERT 9.2.2); sodium ethanoate + soda lime gives methane,
 * collected over water. Carcinogens: benzene (leukaemia), and polynuclear
 * aromatic hydrocarbons such as benzo[a]pyrene in soot, coal tar and
 * tobacco smoke (NCERT 9.6).
 */
export const CARCINOGENS: { name: string; where: string }[] = [
  { name: "benzene", where: "petrol vapour, industrial solvents; linked to leukaemia" },
  { name: "benzo[a]pyrene (5 fused rings)", where: "soot, coal tar, tobacco smoke, charred food" },
  { name: "1,2-benzanthracene (4 rings)", where: "coal tar" },
  { name: "3-methylcholanthrene", where: "made in the lab; strongly carcinogenic in tests" },
];

export type BenchMode = "route" | "decarboxylate" | "kolbe" | "wurtz" | "eliminate";
export const BENCH_MODES: { id: BenchMode; label: string; placeholder: string; example: string }[] = [
  { id: "route", label: "Route finder", placeholder: "", example: "" },
  { id: "decarboxylate", label: "Decarboxylation", placeholder: "acid, e.g. CCC(=O)O", example: "CCC(=O)O" },
  { id: "kolbe", label: "Kolbe", placeholder: "acid, e.g. CC(=O)O", example: "CC(=O)O" },
  { id: "wurtz", label: "Wurtz", placeholder: "haloalkane, e.g. CCBr", example: "CC(Br)C" },
  { id: "eliminate", label: "Elimination", placeholder: "alcohol or haloalkane, e.g. CC(Br)CC", example: "CC(Br)CC" },
];

export type RoundId = "decarboxylation" | "wurtz" | "elimination" | "toxicity";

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
    id: "decarboxylation",
    title: "One carbon fewer",
    question: "Sodium ethanoate heated with soda lime gives methane. What does sodium propanoate, CH₃CH₂COONa, give?",
    options: [
      { id: "ethane", label: "Ethane: the –COONa carbon leaves as Na₂CO₃" },
      { id: "propane", label: "Propane: same number of carbons" },
      { id: "butane", label: "Butane" },
    ],
    correct: "ethane",
    actLabel: "Heat with soda lime",
    watching: "Heating…",
    runMs: 5000,
    explanation: {
      see: "A gas that burns with a clean blue flame.",
      particles: "The C–COO⁻ bond breaks; the alkyl group takes an H; the carboxylate carbon leaves as carbonate.",
      symbols: "RCOONa + NaOH → R–H + Na₂CO₃ (CaO, heat): decarboxylation, one carbon fewer. Kolbe electrolysis of the same salt joins two R groups instead: CH₃COONa → CH₃–CH₃.",
    },
  },
  {
    id: "wurtz",
    title: "Joining two halves",
    question: "Bromoethane is warmed with sodium in dry ether. What forms?",
    options: [
      { id: "butane", label: "Butane: two ethyl groups join" },
      { id: "ethane", label: "Ethane" },
      { id: "ethene", label: "Ethene" },
    ],
    correct: "butane",
    actLabel: "Add sodium",
    watching: "Two ethyl groups meet…",
    runMs: 5000,
    explanation: {
      see: "Butane, and white NaBr.",
      particles: "Sodium pulls both Br atoms off as Br⁻; the two carbons left join with a new C–C bond.",
      symbols: "2CH₃CH₂Br + 2Na → CH₃CH₂CH₂CH₃ + 2NaBr (Wurtz). Even-numbered, symmetrical alkanes: with two different halides you get three products (R–R, R–R′, R′–R′).",
    },
  },
  {
    id: "elimination",
    title: "Making C=C and C≡C",
    question: "1,2-Dibromoethane must be turned into ethyne. What does it?",
    options: [
      { id: "koh", label: "Alcoholic KOH (and then NaNH₂): HBr is eliminated twice" },
      { id: "zn", label: "Zinc: it gives ethyne directly" },
      { id: "water", label: "Water" },
    ],
    correct: "koh",
    actLabel: "Eliminate twice",
    watching: "First HBr… second HBr…",
    runMs: 5500,
    explanation: {
      see: "1,2-dibromoethane → bromoethene → ethyne. (Zinc removes both Br atoms at once and stops at ethene.)",
      particles: "A base pulls off an H from one carbon while Br⁻ leaves from the next (β-elimination); a π bond forms between them. Done twice, two π bonds: C≡C.",
      symbols: "BrCH₂CH₂Br + KOH(alc) → CH₂=CHBr + KBr + H₂O; CH₂=CHBr + NaNH₂ → HC≡CH. Alcohols do the same with conc. H₂SO₄ (CH₃CH₂OH → CH₂=CH₂ + H₂O). Where there is a choice, the more substituted alkene forms (Saytzeff).",
    },
  },
  {
    id: "toxicity",
    title: "Handle with care",
    question: "School labs now use methylbenzene in place of benzene for experiments like 9.6 and 9.7. Why?",
    options: [
      { id: "cancer", label: "Benzene is carcinogenic (it can cause leukaemia); methylbenzene is much less harmful" },
      { id: "fire", label: "Benzene doesn't burn" },
      { id: "react", label: "Benzene doesn't react with anything" },
    ],
    correct: "cancer",
    actLabel: "Look at the hazards",
    watching: "Benzene… soot… tobacco smoke…",
    runMs: 4500,
    explanation: {
      see: "Benzene and many polynuclear (fused-ring) aromatic hydrocarbons are carcinogens.",
      particles: "In the body, such hydrocarbons are oxidised to reactive products that can bind to DNA and damage it.",
      symbols: "Benzo[a]pyrene (five fused benzene rings) forms when coal, wood or tobacco burns incompletely. Benzene is replaced by methylbenzene, which the body oxidises safely at its CH₃ group.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "decarb",
    format: "MCQ",
    prompt: ["Sodium butanoate, CH₃CH₂CH₂COONa, heated with soda lime gives:"],
    options: [
      { id: "a", label: "Propane" },
      { id: "b", label: "Butane" },
      { id: "c", label: "Hexane" },
      { id: "d", label: "Propene" },
    ],
    correct: "a",
    explanation: "Decarboxylation removes one carbon: C₃H₇COONa → C₃H₈.",
  },
  {
    id: "mixture",
    format: "MCQ",
    prompt: ["A mixture of bromomethane and bromoethane is treated with sodium in dry ether. The products are:"],
    options: [
      { id: "a", label: "Ethane, propane and butane" },
      { id: "b", label: "Propane only" },
      { id: "c", label: "Ethane and butane only" },
      { id: "d", label: "Methane and ethane" },
    ],
    correct: "a",
    explanation: "CH₃–CH₃, CH₃–C₂H₅ and C₂H₅–C₂H₅ all form, which is why the Wurtz reaction is used for symmetrical alkanes.",
  },
  {
    id: "carbide",
    format: "MCQ",
    prompt: ["Ethyne is prepared in the laboratory from:"],
    options: [
      { id: "a", label: "Calcium carbide and water" },
      { id: "b", label: "Ethanol and conc. H₂SO₄" },
      { id: "c", label: "Sodium ethanoate and soda lime" },
      { id: "d", label: "Ethene and hydrogen" },
    ],
    correct: "a",
    explanation: "CaC₂ + 2H₂O → C₂H₂ + Ca(OH)₂. (b) gives ethene; (c) gives methane.",
  },
  {
    id: "saytzeff",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Dehydrohalogenation of 2-bromobutane gives mainly but-2-ene.", "Reason (R): The more substituted alkene is the more stable, and is formed faster."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A (Saytzeff's rule).",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Methane from a salt" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Routes to hydrocarbons" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
