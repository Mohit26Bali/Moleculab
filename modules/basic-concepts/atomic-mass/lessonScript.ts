import { isotopesOf } from "@/chem-data/isotopes";
import { averageAtomicMass, massOfParts, withLighterAbundance } from "@/chem-engine/basic-concepts/isotopes";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

const CL = isotopesOf("Cl").isotopes;
export const CL_AVERAGE = averageAtomicMass(CL);
export const CL_HALF = averageAtomicMass(withLighterAbundance(CL, 50));
export const C12_PARTS = massOfParts(6, 6, 6);
export const H1_MASS = massOfParts(1, 0, 1);
export const H_AVERAGE = averageAtomicMass(isotopesOf("H").isotopes);
export const DEUTERIUM_ONE_IN = Math.round(100 / isotopesOf("H").isotopes[1].abundance);

export type RoundId = "average" | "half" | "hydrogen" | "salt";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  explanation: { see: string; particles: string; symbols: string };
}

const u = (x: number, d = 3) => `${x.toFixed(d)} u`;

export const ROUNDS: Round[] = [
  {
    id: "average",
    title: "Is any atom 35.45 u?",
    question: `The periodic table gives chlorine's atomic mass as ${CL_AVERAGE.toFixed(2)} u. Is there any chlorine atom with a mass of ${CL_AVERAGE.toFixed(2)} u?`,
    options: [
      { id: "most", label: "Yes, most of them" },
      { id: "few", label: "Yes, a few of them" },
      { id: "none", label: "No, not a single one" },
    ],
    correct: "none",
    actLabel: "Look closely at the peaks",
    watching: "Looking at where the atoms landed…",
    explanation: {
      see: `Every atom landed at ${u(CL[0].mass)} or ${u(CL[1].mass)}. Nothing landed at ${CL_AVERAGE.toFixed(2)} u.`,
      particles: `Chlorine atoms come in two kinds: 17 protons + 18 neutrons (³⁵Cl) or 17 protons + 20 neutrons (³⁷Cl). These are isotopes: same element, different mass. In any sample, about ${Math.round(CL[0].abundance)} in every 100 atoms are ³⁵Cl.`,
      symbols: `${CL_AVERAGE.toFixed(2)} u is an average, weighted by how common each isotope is: (${CL[0].abundance} × ${CL[0].mass.toFixed(3)} + ${CL[1].abundance} × ${CL[1].mass.toFixed(3)}) / 100 = ${CL_AVERAGE.toFixed(2)} u.`,
    },
  },
  {
    id: "half",
    title: "A 50 : 50 mix",
    question: "Imagine a chlorine sample that is 50 % ³⁵Cl and 50 % ³⁷Cl. What would its average atomic mass be?",
    options: [
      { id: "35.45", label: `${CL_AVERAGE.toFixed(2)} u` },
      { id: "35.97", label: `${CL_HALF.toFixed(2)} u` },
      { id: "36.00", label: "36.00 u" },
      { id: "71.94", label: `${(CL[0].mass + CL[1].mass).toFixed(2)} u` },
    ],
    correct: "35.97",
    actLabel: "Drag the abundance slider to 50 % ³⁵Cl",
    watching: "Re-running the spectrometer with the new sample…",
    explanation: {
      see: "The two peaks are now the same height.",
      particles: "Half the atoms in the sample are each kind.",
      symbols: `(50 × ${CL[0].mass.toFixed(3)} + 50 × ${CL[1].mass.toFixed(3)}) / 100 = ${CL_HALF.toFixed(2)} u: exactly halfway between the two isotopic masses (not 36.00, because ³⁵Cl weighs 34.969 u, not exactly 35). Real chlorine is about 76 % ³⁵Cl, so its average sits closer to 35: ${CL_AVERAGE.toFixed(2)} u.`,
    },
  },
  {
    id: "hydrogen",
    title: "Weighing hydrogen",
    question: "The atomic mass unit is defined so that one ¹²C atom is exactly 12 u. A ¹H atom is one proton and one electron. Is it exactly 1 u?",
    options: [
      { id: "exact", label: "Yes, exactly 1 u" },
      { id: "more", label: "No, a little more than 1 u" },
      { id: "less", label: "No, a little less than 1 u" },
    ],
    correct: "more",
    actLabel: "Weigh the parts",
    watching: "Building the atoms from their parts…",
    explanation: {
      see: `A high-precision mass spectrometer puts ¹H at ${H1_MASS.toFixed(5)} u, just above the 1 u mark.`,
      particles: `Weighed separately, 6 protons, 6 neutrons and 6 electrons come to ${C12_PARTS.toFixed(4)} u, but a ¹²C atom is exactly 12 u. The missing ${(C12_PARTS - 12).toFixed(4)} u was released as energy when the nucleus formed (the mass defect, E = mc², from Physics Module 27). So one-twelfth of a ¹²C atom is a little less than a free proton plus an electron.`,
      symbols: `1 u = 12 u ÷ 12, but ¹H = proton 1.00728 u + electron 0.00055 u = ${H1_MASS.toFixed(5)} u. The table's ${H_AVERAGE.toFixed(3)} u is higher still, because about 1 hydrogen atom in ${DEUTERIUM_ONE_IN.toLocaleString("en-IN")} is deuterium (²H).`,
    },
  },
  {
    id: "salt",
    title: "Salt",
    question: `A data book lists water's molecular mass as ${molarMass("H2O").toFixed(3)} u and sodium chloride's as ${molarMass("NaCl").toFixed(2)} u. Is ${molarMass("NaCl").toFixed(2)} u the mass of one NaCl molecule?`,
    options: [
      { id: "yes", label: "Yes, one NaCl molecule weighs 58.44 u" },
      { id: "formula", label: "No: there are no NaCl molecules; 58.44 u is the mass of one formula unit, Na⁺Cl⁻" },
      { id: "crystal", label: "No: 58.44 u is the mass of a whole crystal" },
    ],
    correct: "formula",
    actLabel: "Zoom into a salt crystal",
    watching: "Zooming in…",
    explanation: {
      see: "A salt crystal is one continuous solid; water is made of separate, identical molecules.",
      particles: "In the crystal, Na⁺ and Cl⁻ ions alternate in every direction. No Na⁺ is paired with one particular Cl⁻; each is surrounded by six of the other. A formula unit, Na⁺Cl⁻, only records the 1 : 1 ratio.",
      symbols: `Formula mass of NaCl = 22.990 + 35.45 = ${molarMass("NaCl").toFixed(2)} u. "Molecular mass" is for substances made of molecules: H₂O = 2 × 1.008 + 15.999 = ${molarMass("H2O").toFixed(3)} u.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "boron",
    format: "Numerical",
    prompt: ["Boron is 19.9 % ¹⁰B (10.013 u) and 80.1 % ¹¹B (11.009 u). Its average atomic mass is:"],
    options: [
      { id: "a", label: "10.51 u" },
      { id: "b", label: "10.81 u" },
      { id: "c", label: "11.00 u" },
      { id: "d", label: "10.20 u" },
    ],
    correct: "b",
    explanation: `(19.9 × 10.013 + 80.1 × 11.009) / 100 = ${averageAtomicMass(isotopesOf("B").isotopes).toFixed(2)} u. 10.51 is the plain average of the two masses, ignoring how common each is.`,
  },
  {
    id: "glucose",
    format: "Numerical",
    prompt: ["The molecular mass of glucose, C₆H₁₂O₆ (C = 12.011, H = 1.008, O = 15.999), is:"],
    options: [
      { id: "a", label: "29.02 u" },
      { id: "b", label: "180.16 u" },
      { id: "c", label: "168.16 u" },
      { id: "d", label: "186.20 u" },
    ],
    correct: "b",
    explanation: `6 × 12.011 + 12 × 1.008 + 6 × 15.999 = ${molarMass("C6H12O6").toFixed(2)} u. 29.02 u adds one atom of each element and forgets the subscripts.`,
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): The atomic mass of chlorine is 35.45 u, yet no chlorine atom has this mass.",
      "Reason (R): 35.45 u is the average of chlorine's isotopic masses, weighted by their natural abundances.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R is exactly why A is true: atoms are either 34.969 u or 36.966 u, and 35.45 u is their abundance-weighted average.",
  },
  {
    id: "formula-mass",
    format: "MCQ",
    prompt: ["For which of these is it correct to speak of a formula mass rather than a molecular mass?"],
    options: [
      { id: "a", label: "H₂O" },
      { id: "b", label: "CO₂" },
      { id: "c", label: "NaCl" },
      { id: "d", label: "C₆H₁₂O₆" },
    ],
    correct: "c",
    explanation: "NaCl is ionic: a lattice of Na⁺ and Cl⁻ ions with no separate molecules, so its 58.44 u is a formula mass. The others are made of molecules.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Weigh chlorine atoms" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** Colours that tell isotopes apart (lightest first), used the same way in every pane. */
export const ISOTOPE_COLOURS = ["#38bdf8", "#f472b6", "#a3e635"];
export const OBSERVE_TARGET_COUNT = 120;
