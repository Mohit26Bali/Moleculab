import { addReagent, type Reagent } from "@/chem-engine/hydrocarbons/addition";
import { BASES, CC_BONDS, CH_ACIDS, carbide, deprotonates, terminalAlkyneH } from "@/chem-engine/hydrocarbons/alkyne";
import { parseSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { BASES, CC_BONDS, CH_ACIDS, carbide, deprotonates, terminalAlkyneH };

/** Apply a reagent once or twice (the second mole adds to the alkene first formed). */
export function addTimes(m: Molecule, r: Reagent, times: 1 | 2) {
  const first = addReagent(m, r);
  if (times === 1) return { steps: [first] };
  return { steps: [first, addReagent(first.products[0], r)] };
}

/**
 * Standard observations: CaC₂ + water fizzes, the gas (ethyne) burns with a bright, very
 * sooty flame (high C : H ratio); terminal alkynes give a white precipitate
 * of silver ethynide with ammoniacal AgNO₃ (in the syllabus? verify).
 */
export const SILVER_ETHYNIDE = "#e7e5e4";

export const PRESETS: { smiles: string; name: string }[] = [
  { smiles: "C#C", name: "ethyne" },
  { smiles: "C#CC", name: "propyne" },
  { smiles: "C#CCC", name: "but-1-yne" },
  { smiles: "CC#CC", name: "but-2-yne" },
];

export const ALKYNE_REAGENTS: { id: Reagent; label: string }[] = [
  { id: "H2-lindlar", label: "H₂ / Lindlar" },
  { id: "H2", label: "H₂ / Ni" },
  { id: "Br2", label: "Br₂" },
  { id: "HBr", label: "HBr" },
  { id: "HCl", label: "HCl" },
  { id: "H2O", label: "H₂O / Hg²⁺, H₂SO₄" },
];

export const mol = parseSmiles;

export type RoundId = "triple" | "acid" | "twice" | "hydration";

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
    id: "triple",
    title: "The triple bond",
    question: "Each carbon in ethyne, H–C≡C–H, is bonded to only two atoms. What shape is the molecule?",
    options: [
      { id: "linear", label: "Linear: H–C≡C–H in a straight line (180°)" },
      { id: "bent", label: "Bent, at 120°" },
      { id: "tetra", label: "Tetrahedral, at 109.5°" },
    ],
    correct: "linear",
    actLabel: "Compare the three bonds",
    watching: "C–C… C=C… C≡C…",
    runMs: 5000,
    explanation: {
      see: "A straight molecule; the C≡C bond is the shortest and strongest of the three C–C bonds.",
      particles: "Each carbon is sp hybridised (4.5): two sp orbitals at 180° make the σ bonds, and two unhybridised p orbitals on each carbon overlap sideways to make two π bonds, a cylinder of electron density round the axis.",
      symbols: "C≡C: one σ + two π, 120 pm, 837 kJ mol⁻¹; C=C 133 pm, 611; C–C 154 pm, 347 (NCERT Tables 4.2 and 5.3).",
    },
  },
  {
    id: "acid",
    title: "An acidic hydrocarbon",
    question: "Sodamide (NaNH₂) pulls H⁺ off ethyne to give sodium ethynide, but not off ethene or ethane. Why is ethyne's H the acidic one?",
    options: [
      { id: "s", label: "Its carbon is sp: 50 % s character holds the C–H electrons closer, so the H leaves more easily" },
      { id: "weak", label: "The triple bond is weaker than a single bond" },
      { id: "more", label: "Ethyne has more hydrogens" },
    ],
    correct: "s",
    actLabel: "Compare the C–H acids",
    watching: "sp³… sp²… sp…",
    runMs: 5000,
    explanation: {
      see: "HC≡CH + NaNH₂ → HC≡C⁻Na⁺ + NH₃. Ethene and ethane don't react; nor does but-2-yne (no ≡C–H).",
      particles: "An s orbital is closer to the nucleus than a p. The more s character, the more tightly the carbon holds the electron pair left behind when H⁺ goes, so the anion is more stable.",
      symbols: "pKa: ethyne 25, ethene 44, ethane 50. Still far weaker than water (15.7): NaOH can't do it, NaNH₂ (NH₃, 38) can.",
    },
  },
  {
    id: "twice",
    title: "Adding twice",
    question: "Ethyne reacts with excess HBr. The first mole gives bromoethene, CH₂=CHBr. Where does the second Br go?",
    options: [
      { id: "11", label: "On the same carbon: 1,1-dibromoethane, CH₃CHBr₂" },
      { id: "12", label: "On the other carbon: 1,2-dibromoethane" },
      { id: "none", label: "Nowhere: bromoethene doesn't react further" },
    ],
    correct: "11",
    actLabel: "Add HBr twice",
    watching: "First mole… second mole…",
    runMs: 6000,
    explanation: {
      see: "1,1-dibromoethane: both Br on one carbon. With Br₂, two moles give 1,1,2,2-tetrabromoethane.",
      particles: "In the second addition, H⁺ goes to the CH₂ end; the + then sits on the carbon already carrying Br, whose lone pairs help to share it (Markovnikov again).",
      symbols: "HC≡CH + HBr → CH₂=CHBr;  CH₂=CHBr + HBr → CH₃CHBr₂. Alkynes take up two moles of H₂, X₂ or HX.",
    },
  },
  {
    id: "hydration",
    title: "Water and mercury",
    question: "Propyne is bubbled into dilute H₂SO₄ with HgSO₄ at 333 K. Water adds across the triple bond. What is the product?",
    options: [
      { id: "propanone", label: "Propanone, CH₃COCH₃" },
      { id: "propanal", label: "Propanal, CH₃CH₂CHO" },
      { id: "propanol", label: "Propan-2-ol, CH₃CH(OH)CH₃" },
    ],
    correct: "propanone",
    actLabel: "Add water",
    watching: "Markovnikov… an enol… it rearranges…",
    runMs: 6000,
    explanation: {
      see: "A ketone, propanone. Ethyne gives ethanal (the only aldehyde made this way).",
      particles: "OH adds to the more substituted carbon (Markovnikov), giving an enol: an OH on a C=C. Enols are unstable; the H moves from O to C and the C–O becomes C=O (tautomerism).",
      symbols: "CH₃C≡CH + H₂O → [CH₃C(OH)=CH₂] → CH₃COCH₃ (Hg²⁺, H₂SO₄, 333 K).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "hybrid",
    format: "MCQ",
    prompt: ["In ethyne, each carbon is:"],
    options: [
      { id: "a", label: "sp hybridised; the molecule is linear" },
      { id: "b", label: "sp² hybridised; bond angle 120°" },
      { id: "c", label: "sp³ hybridised; bond angle 109.5°" },
      { id: "d", label: "Not hybridised" },
    ],
    correct: "a",
    explanation: "Two σ bonds per carbon (to H and to C), at 180°; two p orbitals left for the two π bonds.",
  },
  {
    id: "sodamide",
    format: "MCQ",
    prompt: ["Which compound reacts with sodamide (NaNH₂) to give a sodium salt?"],
    options: [
      { id: "a", label: "Propyne, CH₃C≡CH" },
      { id: "b", label: "But-2-yne, CH₃C≡CCH₃" },
      { id: "c", label: "Propene, CH₃CH=CH₂" },
      { id: "d", label: "Propane" },
    ],
    correct: "a",
    explanation: "Only a terminal alkyne has an acidic ≡C–H.",
  },
  {
    id: "hydration",
    format: "MCQ",
    prompt: ["Ethyne with dilute H₂SO₄ and HgSO₄ gives:"],
    options: [
      { id: "a", label: "Ethanal" },
      { id: "b", label: "Ethanol" },
      { id: "c", label: "Ethanoic acid" },
      { id: "d", label: "Ethane-1,2-diol" },
    ],
    correct: "a",
    explanation: "Via the enol CH₂=CHOH, which rearranges to CH₃CHO.",
  },
  {
    id: "moles",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): One mole of propyne can take up two moles of bromine.", "Reason (R): A triple bond contains two π bonds, each of which can undergo addition."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: CH₃C≡CH + 2Br₂ → CH₃CBr₂CHBr₂.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Carbide and water" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "What alkynes do" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
