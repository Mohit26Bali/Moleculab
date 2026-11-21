import { OZONE_PM } from "@/chem-data/bonds";
import { electronsAround, formalCharges, lewis, lewisSteps } from "@/chem-engine/bonding/lewis";
import { ringFraction } from "@/chem-engine/bonding/smokeRing";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const RING = ringFraction("NH3", "HCl");
export const CO2_STEPS = lewisSteps("CO2");
const hno3 = lewis("HNO3");
const nIndex = hno3.atoms.findIndex((a) => a.el === "N");
export const HNO3_N_CHARGE = formalCharges(hno3)[nIndex];
export const around = (f: string) => {
  const s = lewis(f);
  return electronsAround(s, s.centre);
};

export type RoundId = "draw" | "dative" | "formal" | "resonance" | "exceptions";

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
    id: "draw",
    title: "Drawing CO₂",
    question: "CO₂ has 16 valence electrons. Join C to each O with a single bond and give each O a full octet: that uses all 16, and carbon has only 4 electrons around it. What fixes it?",
    options: [
      { id: "double", label: "Turn a lone pair on each O into a second bond: O=C=O" },
      { id: "lone", label: "Give carbon two lone pairs from somewhere" },
      { id: "keep", label: "Nothing: carbon can keep 4 electrons" },
    ],
    correct: "double",
    actLabel: "Draw it step by step",
    watching: "Counting, bonding, filling, promoting…",
    runMs: 5200,
    explanation: {
      see: "O=C=O: two double bonds, two lone pairs on each oxygen, none on carbon. Every atom has an octet.",
      particles: "A lone pair on an outer atom can be shared instead, becoming a second (or third) bond, without changing the total number of electrons.",
      symbols: "The procedure: count valence electrons; single bonds from the central atom; complete the outer octets; leftovers on the centre; turn lone pairs into multiple bonds until the centre has an octet.",
    },
  },
  {
    id: "dative",
    title: "The smoke ring",
    question: "NH₃ has a full octet, with one lone pair on N. In the tube, HCl gives up H⁺. How does H⁺, with no electrons at all, bond to NH₃?",
    options: [
      { id: "lone", label: "N's lone pair becomes the bond; all four N–H bonds end up identical" },
      { id: "brings", label: "H⁺ brings its own pair of electrons" },
      { id: "weak", label: "It bonds, but the new N–H bond is weaker and longer than the others" },
    ],
    correct: "lone",
    actLabel: "Watch the ring form",
    watching: "The gases diffuse along the tube…",
    runMs: 5000,
    explanation: {
      see: `A white ring of ammonium chloride forms ${Math.round(RING * 100)} % of the way from the ammonia end: nearer the HCl, because lighter NH₃ diffuses faster (Graham's law, Class XII).`,
      particles: "Both electrons of the new bond came from nitrogen: a coordinate (dative) bond, sometimes drawn N→H. Once it has formed it is identical to the other three; NH₄⁺ is a perfect tetrahedron.",
      symbols: "NH₃ + HCl → NH₄⁺Cl⁻. In NH₄⁺, N has four bonds and no lone pair: formal charge +1. The same happens in H₂O + H⁺ → H₃O⁺.",
    },
  },
  {
    id: "formal",
    title: "Which structure?",
    question: "Two Lewis structures give every atom in CO₂ an octet: O=C=O, and O≡C–O. Which is better, and why?",
    options: [
      { id: "double", label: "O=C=O: every formal charge is zero" },
      { id: "triple", label: "O≡C–O: a triple bond is stronger" },
      { id: "same", label: "They are equally good" },
    ],
    correct: "double",
    actLabel: "Work out the formal charges",
    watching: "Formal charge = valence − lone-pair electrons − ½ bonding electrons…",
    runMs: 2800,
    explanation: {
      see: "O=C=O: 0, 0, 0. O≡C–O: +1 on the triple-bonded O, −1 on the single-bonded O.",
      particles: "Formal charge is bookkeeping, not real charge: each atom is credited with its lone pairs and half of each bond. The best structure keeps them nearest zero.",
      symbols: `Formal charge = V − L − ½B. In NCERT's example, HNO₃, nitrogen comes out at ${HNO3_N_CHARGE > 0 ? "+" : ""}${HNO3_N_CHARGE} and the single-bonded O at −1.`,
    },
  },
  {
    id: "resonance",
    title: "Ozone's two bonds",
    question: "The Lewis structure of ozone has one O=O double bond and one O–O single bond. Should its two bonds have different lengths?",
    options: [
      { id: "equal", label: `No: both are ${OZONE_PM.ozone} pm, between a single and a double bond` },
      { id: "different", label: `Yes: ${OZONE_PM.double} pm and ${OZONE_PM.single} pm` },
      { id: "single", label: `Both ${OZONE_PM.single} pm: they are really single bonds` },
    ],
    correct: "equal",
    actLabel: "Measure the bonds",
    watching: "Comparing O₃ with O–O and O=O…",
    runMs: 2800,
    explanation: {
      see: `Both bonds are ${OZONE_PM.ozone} pm: shorter than an O–O single bond (${OZONE_PM.single}) and longer than O=O (${OZONE_PM.double}).`,
      particles: "No single Lewis structure describes ozone. The real molecule is one structure, a blend (resonance hybrid) of the two forms. It doesn't flip between them.",
      symbols: "Resonance: draw the forms with ↔. Carbonate (CO₃²⁻) and nitrate (NO₃⁻) have three forms each, and three equal bonds.",
    },
  },
  {
    id: "exceptions",
    title: "When the octet rule fails",
    question: "Count the electrons around the central atom in BF₃, PCl₅ and NO. What do you find?",
    options: [
      { id: "all", label: "BF₃ has 6, PCl₅ has 10, NO an odd number: all three break the octet rule" },
      { id: "eight", label: "All have 8: the octet rule always holds" },
      { id: "pcl5", label: "Only PCl₅ breaks it" },
    ],
    correct: "all",
    actLabel: "Count them",
    watching: "Counting electrons around B, P and N…",
    runMs: 3000,
    explanation: {
      see: `B in BF₃: ${around("BF3")}. P in PCl₅: ${around("PCl5")}. N in NO: ${around("NO")} (11 valence electrons in all, an odd number).`,
      particles: "Incomplete octet (BF₃, BeCl₂): too few electrons. Expanded octet (PCl₅, SF₆, H₂SO₄): only from period 3 on. Odd electron (NO, NO₂): one electron must be unpaired.",
      symbols: "NCERT explains expanded octets with the central atom's empty 3d orbitals. (Modern calculations find d orbitals matter little; the label is what the syllabus uses, and 4.5 returns to it.)",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "hno3",
    format: "MCQ",
    prompt: ["In the Lewis structure of HNO₃, what is the formal charge on nitrogen?"],
    options: [
      { id: "a", label: "+1" },
      { id: "b", label: "0" },
      { id: "c", label: "−1" },
      { id: "d", label: "+5" },
    ],
    correct: "a",
    explanation: "N: 5 valence electrons, no lone pairs, 4 bonds (one double, two single): 5 − 0 − 4 = +1. (+5 is its oxidation state, a different bookkeeping.)",
  },
  {
    id: "dative",
    format: "MCQ",
    prompt: ["Which species contains a coordinate bond?"],
    options: [
      { id: "a", label: "NH₄⁺" },
      { id: "b", label: "CH₄" },
      { id: "c", label: "NH₃" },
      { id: "d", label: "H₂O" },
    ],
    correct: "a",
    explanation: "NH₄⁺ forms when NH₃'s lone pair bonds to H⁺: both electrons come from N.",
  },
  {
    id: "ozone",
    format: "MCQ",
    prompt: ["Why are both O–O bonds in ozone the same length?"],
    options: [
      { id: "a", label: "Ozone is a resonance hybrid of two Lewis structures" },
      { id: "b", label: "Ozone flips rapidly between two structures" },
      { id: "c", label: "Both bonds are double bonds" },
      { id: "d", label: "Both bonds are single bonds" },
    ],
    correct: "a",
    explanation: "The hybrid is one structure with two equal bonds, each between single and double. It is not a rapid flip.",
  },
  {
    id: "octet",
    format: "MCQ",
    prompt: ["Which molecule has an expanded octet?"],
    options: [
      { id: "a", label: "PCl₅" },
      { id: "b", label: "BF₃" },
      { id: "c", label: "NH₃" },
      { id: "d", label: "CH₄" },
    ],
    correct: "a",
    explanation: "P has 10 electrons around it in PCl₅. BF₃ has an incomplete octet (6); NH₃ and CH₄ have exactly 8.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): All four N–H bonds in NH₄⁺ are identical.", "Reason (R): Once formed, a coordinate bond is no different from any other covalent bond."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A. The arrow notation records where the electrons came from, not a different kind of bond.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Two gases meet" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The Lewis rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
