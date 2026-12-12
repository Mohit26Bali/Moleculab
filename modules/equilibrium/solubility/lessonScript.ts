import { BACL2_SOLUBILITY, BRINE_SAT, DROP_AG, NACL_TUBES, salt, type SparinglySoluble } from "@/chem-data/solubility";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { afterMixing, molarSolubility, solubilityWithCommonIon } from "@/chem-engine/equilibrium/solubility";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const AGCL = salt("AgCl");
export const AG2CRO4 = salt("Ag2CrO4");
export const BASO4 = salt("BaSO4");

/** The three NaCl tubes after one drop of AgNO₃. */
export const TUBES = NACL_TUBES.map((cl) => ({ cl, ...afterMixing(AGCL, DROP_AG, cl) }));

export const S_AGCL = molarSolubility(AGCL);
export const S_AG2CRO4 = molarSolubility(AG2CRO4);
export const S_AGCL_NACL = solubilityWithCommonIon(AGCL, { ion: "anion", C: 0.1 });

/**
 * Brine as a saturation marker: [Na⁺][Cl⁻] = 6.1² at saturation.
 * Illustrative: HCl gas raising [Cl⁻] by 2.0 mol L⁻¹ is an illustrative amount; the
 * crystal yield follows from it, ideal-solution style (qualitative only).
 */
export const BRINE: SparinglySoluble = { formula: "NaCl", name: "sodium chloride", cation: "Na^+", anion: "Cl^-", p: 1, q: 1, Ksp: BRINE_SAT ** 2, colour: "#fafaf9" };
export const HCL_ADDED = 2.0;
export const BRINE_AFTER = afterMixing(BRINE, BRINE_SAT, BRINE_SAT + HCL_ADDED);

export const S_BASO4 = molarSolubility(BASO4);
export const BASO4_G_PER_L = S_BASO4 * molarMass("BaSO4");
export const BA_MG_PER_L = S_BASO4 * molarMass("Ba") * 1000;
export const BACL2_G_PER_L = BACL2_SOLUBILITY * molarMass("BaCl2");
/** Ba²⁺ in saturated BaCl₂, g per litre (to compare like with like with BaSO₄'s Ba²⁺). */
export const BACL2_BA_G_PER_L = BACL2_SOLUBILITY * molarMass("Ba");

export type RoundId = "threshold" | "solubility" | "brine" | "barium";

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
    id: "threshold",
    title: "Will it precipitate?",
    question: `One drop of AgNO₃ gives [Ag⁺] = ${sci(DROP_AG, 0)} M in each tube. The NaCl is 10⁻⁶, 10⁻⁵ and 10⁻² M. AgCl's Ksp is 1.8 × 10⁻¹⁰. Where does a precipitate form?`,
    options: [
      { id: "two", label: "In the 10⁻⁵ and 10⁻² M tubes, where [Ag⁺][Cl⁻] exceeds Ksp" },
      { id: "one", label: "Only in the 10⁻² M tube" },
      { id: "all", label: "In all three: AgCl is insoluble" },
    ],
    correct: "two",
    actLabel: "Add one drop to each",
    watching: "Drop… drop… drop…",
    runMs: 4000,
    explanation: {
      see: "10⁻⁶ M stays clear; 10⁻⁵ M turns faintly cloudy; 10⁻² M gives a thick white precipitate.",
      particles: `In the 10⁻⁵ M tube only about ${Math.round((TUBES[1].solid / DROP_AG) * 100)} % of the silver comes out: enough to bring [Ag⁺][Cl⁻] down to Ksp, no further.`,
      symbols: `Ionic product Q = [Ag⁺][Cl⁻]: ${TUBES.map((t) => sci(t.Q, 1)).join(", ")}. Q > Ksp: precipitate until Q = Ksp. Q < Ksp: it all stays dissolved.`,
    },
  },
  {
    id: "solubility",
    title: "Smaller Ksp, less soluble?",
    question: "Ag₂CrO₄ has Ksp = 1.1 × 10⁻¹², smaller than AgCl's 1.8 × 10⁻¹⁰. Which dissolves more, in mol per litre?",
    options: [
      { id: "cro4", label: "Ag₂CrO₄, despite its smaller Ksp" },
      { id: "agcl", label: "AgCl: its Ksp is larger" },
      { id: "same", label: "The same: both are silver salts" },
    ],
    correct: "cro4",
    actLabel: "Saturate both",
    watching: "Dissolving until saturated…",
    runMs: 3500,
    explanation: {
      see: `About ${sci(S_AG2CRO4, 1)} mol of Ag₂CrO₄ dissolves per litre, against ${sci(S_AGCL, 1)} mol of AgCl: almost five times more.`,
      particles: "Each Ag₂CrO₄ that dissolves gives three ions, and two of them are Ag⁺, so the concentrations enter Ksp squared and cubed.",
      symbols: "AgCl: Ksp = s², s = √Ksp. Ag₂CrO₄: Ksp = (2s)²(s) = 4s³, s = (Ksp/4)^⅓. Compare Ksp values directly only for salts of the same type.",
    },
  },
  {
    id: "brine",
    title: "Salt out of brine",
    question: "Hydrogen chloride gas is bubbled into saturated brine, and pure NaCl crystallises out. Why?",
    options: [
      { id: "common", label: "The extra Cl⁻ pushes [Na⁺][Cl⁻] above its saturation value, so NaCl comes out" },
      { id: "react", label: "HCl reacts with NaCl to make a new salt" },
      { id: "cool", label: "The gas cools the solution" },
    ],
    correct: "common",
    actLabel: "Bubble in HCl",
    watching: "Bubbling…",
    runMs: 5000,
    explanation: {
      see: "White cubes of salt settle to the bottom. The impurities stay dissolved (NCERT's purification of common salt).",
      particles: "Cl⁻ is common to both HCl and NaCl. More Cl⁻ in the same water means Na⁺ and Cl⁻ meet and lock into the lattice more often than they leave it.",
      symbols: `NaCl(s) ⇌ Na⁺ + Cl⁻ is pushed back (Le Chatelier). The same effect, measured: AgCl dissolves ${sci(S_AGCL, 1)} M in water but only ${sci(S_AGCL_NACL, 1)} M in 0.10 M NaCl (s ≈ Ksp/[Cl⁻]).`,
    },
  },
  {
    id: "barium",
    title: "The barium meal",
    question: "Ba²⁺ ions are poisonous, yet patients swallow a thick suspension of BaSO₄ before an X-ray of the gut. Why is that safe?",
    options: [
      { id: "tiny", label: "So little BaSO₄ dissolves (Ksp ≈ 10⁻¹⁰) that hardly any Ba²⁺ is free" },
      { id: "harmless", label: "Ba²⁺ isn't really poisonous" },
      { id: "acid", label: "Stomach acid turns Ba²⁺ into something harmless" },
    ],
    correct: "tiny",
    actLabel: "Stir it in water",
    watching: "Stirring…",
    runMs: 3500,
    explanation: {
      see: "It stays a white suspension: almost none of it dissolves.",
      particles: `Saturated BaSO₄ holds only ${sci(S_BASO4, 1)} mol L⁻¹ of Ba²⁺, about ${BA_MG_PER_L.toFixed(1)} mg per litre. Soluble BaCl₂ dissolves to about ${Math.round(BACL2_G_PER_L)} g per litre, which is about ${Math.round(BACL2_BA_G_PER_L)} g of Ba²⁺.`,
      symbols: `BaSO₄(s) ⇌ Ba²⁺ + SO₄²⁻, Ksp = 1.1 × 10⁻¹⁰ = s², s = ${sci(S_BASO4, 2)} M (${(BASO4_G_PER_L * 1000).toFixed(1)} mg of BaSO₄ per litre). Barium's heavy nuclei block X-rays, so the gut shows up.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "pbi2",
    format: "Numerical",
    prompt: ["Ksp of PbI₂ is 7.1 × 10⁻⁹ at 298 K. Its molar solubility is about:"],
    options: [
      { id: "a", label: "1.2 × 10⁻³ M" },
      { id: "b", label: "8.4 × 10⁻⁵ M" },
      { id: "c", label: "1.9 × 10⁻³ M" },
      { id: "d", label: "4.2 × 10⁻⁵ M" },
    ],
    correct: "a",
    explanation: "Ksp = s(2s)² = 4s³, so s = (7.1 × 10⁻⁹ / 4)^⅓ = 1.2 × 10⁻³ M. (√Ksp = 8.4 × 10⁻⁵ treats it as a 1:1 salt.)",
  },
  {
    id: "caf2",
    format: "Numerical",
    prompt: ["A saturated CaF₂ solution contains 2.0 × 10⁻⁴ mol L⁻¹ of dissolved CaF₂. Its Ksp is:"],
    options: [
      { id: "a", label: "3.2 × 10⁻¹¹" },
      { id: "b", label: "4.0 × 10⁻⁸" },
      { id: "c", label: "8.0 × 10⁻¹²" },
      { id: "d", label: "1.6 × 10⁻¹¹" },
    ],
    correct: "a",
    explanation: "[Ca²⁺] = 2.0 × 10⁻⁴, [F⁻] = 4.0 × 10⁻⁴: Ksp = (2.0 × 10⁻⁴)(4.0 × 10⁻⁴)² = 3.2 × 10⁻¹¹.",
  },
  {
    id: "mix",
    format: "MCQ",
    prompt: ["Equal volumes of 2.0 × 10⁻⁴ M BaCl₂ and 2.0 × 10⁻⁴ M Na₂SO₄ are mixed. Ksp(BaSO₄) = 1.1 × 10⁻¹⁰. Does BaSO₄ precipitate?"],
    options: [
      { id: "a", label: "Yes: after mixing, Q = (1.0 × 10⁻⁴)² = 1.0 × 10⁻⁸ > Ksp" },
      { id: "b", label: "No: Q = 4.0 × 10⁻⁸ but that's below Ksp" },
      { id: "c", label: "No: the solutions are too dilute" },
      { id: "d", label: "Only if heated" },
    ],
    correct: "a",
    explanation: "Mixing equal volumes halves each concentration. Q = 1.0 × 10⁻⁸, about 100 times Ksp.",
  },
  {
    id: "common",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): AgCl is less soluble in 0.010 M NaCl than in pure water.", "Reason (R): The Cl⁻ already present shifts AgCl(s) ⇌ Ag⁺ + Cl⁻ to the left."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: s ≈ Ksp/[Cl⁻] = 1.8 × 10⁻⁸ M, against 1.3 × 10⁻⁵ M in water.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Cloudy or clear" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Ksp and Q" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
