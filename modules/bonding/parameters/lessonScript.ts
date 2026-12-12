import { DIPOLE_D } from "@/chem-data/bonds";
import { bondDatum, fullyIonicD, percentIonic } from "@/chem-engine/bonding/parameters";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export type ExperimentId = "ethanol" | "heat" | "silver";
export const EXPERIMENTS: { id: ExperimentId; label: string }[] = [
  { id: "ethanol", label: "Shake in ethanol" },
  { id: "heat", label: "Heat gently" },
  { id: "silver", label: "Silver halides" },
];

export const HCL = { mu: DIPOLE_D.HCl, pm: bondDatum("H–Cl").pm };
export const HCL_FULL = fullyIonicD(HCL.pm);
export const HCL_PERCENT = percentIonic(HCL.mu, HCL.pm);

/** The pairs the Fajans round steps through, least covalent first. */
export const FAJANS_PAIRS: [string, string][] = [
  ["Na+", "Cl-"],
  ["Li+", "Cl-"],
  ["Al3+", "Cl-"],
  ["Ag+", "I-"],
];

export type RoundId = "order" | "halides" | "fajans" | "percent";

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

const cc = (b: string) => bondDatum(b);

export const ROUNDS: Round[] = [
  {
    id: "order",
    title: "Single, double, triple",
    question: "C–C, C=C and C≡C: predict how bond length and bond strength change as the bond order rises.",
    options: [
      { id: "short", label: "Higher order: shorter and stronger" },
      { id: "long", label: "Higher order: longer and stronger" },
      { id: "same", label: "Same length; only the strength changes" },
    ],
    correct: "short",
    actLabel: "Measure the bonds",
    watching: "Lengths and enthalpies…",
    runMs: 3600,
    explanation: {
      see: `C–C ${cc("C–C").pm} pm, ${cc("C–C").kJ} kJ mol⁻¹; C=C ${cc("C=C").pm} pm, ${cc("C=C").kJ}; C≡C ${cc("C≡C").pm} pm, ${cc("C≡C").kJ}.`,
      particles: "More shared pairs between the same two nuclei pull them closer and hold them harder. (Each extra π adds less than the σ did, as 4.5 showed.)",
      symbols: `The same for nitrogen: N≡N ${cc("N≡N").pm} pm, ${cc("N≡N").kJ} kJ mol⁻¹. That is why N₂ is so unreactive: lesson 3.6's magnesium nitride needed burning magnesium.`,
    },
  },
  {
    id: "halides",
    title: "H–Cl against H–I",
    question: "Which bond takes more energy to break: H–Cl or H–I?",
    options: [
      { id: "hcl", label: "H–Cl: a shorter bond to a smaller atom" },
      { id: "hi", label: "H–I: iodine is bigger, so the bond is bigger and stronger" },
      { id: "same", label: "The same: both are single bonds to hydrogen" },
    ],
    correct: "hcl",
    actLabel: "Compare H–F to H–I",
    watching: "Down the group…",
    runMs: 3600,
    explanation: {
      see: `H–F ${cc("H–F").kJ}, H–Cl ${cc("H–Cl").kJ}, H–Br ${cc("H–Br").kJ}, H–I ${cc("H–I").kJ} kJ mol⁻¹; lengths ${cc("H–F").pm}, ${cc("H–Cl").pm}, ${cc("H–Br").pm}, ${cc("H–I").pm} pm.`,
      particles: "A bigger halogen holds the shared pair further from its nucleus, with more shielding: weaker overlap with the small H 1s.",
      symbols: "Bond enthalpy: the energy to break one mole of bonds in the gas. Unit 5 adds bond enthalpies up to estimate reaction enthalpies. (HI also gives up H⁺ most easily: the strongest acid of the four.)",
    },
  },
  {
    id: "fajans",
    title: "How ionic is ionic?",
    question: "NaCl, LiCl, AlCl₃ and AgI are all called ionic. The bench showed LiCl dissolving in ethanol, AlCl₃ subliming and AgI coloured and insoluble. What do the oddities have in common?",
    options: [
      { id: "fajans", label: "A small or highly charged cation, or a large anion: the cation distorts the anion's cloud, giving covalent character" },
      { id: "mass", label: "They are heavier than NaCl" },
      { id: "en", label: "Their anions are more electronegative" },
    ],
    correct: "fajans",
    actLabel: "Bring the ions together",
    watching: "Pulling on the anion's cloud…",
    runMs: 6000,
    explanation: {
      see: "Na⁺ barely dents Cl⁻. Li⁺, much smaller, pulls harder. Al³⁺, small and 3+, drags the cloud into the space between: nearly a shared pair. Large, soft I⁻ is easy to distort, and Ag⁺ (d¹⁰) pulls more than its size suggests.",
      particles: "A cation that polarises the anion pulls electron density back between the nuclei: part of the way to sharing. No real bond is 100 % ionic.",
      symbols: "Fajans' rules: covalent character rises with a smaller cation, a higher cation charge, a larger anion (and a d¹⁰ cation). So LiCl > NaCl > KCl in covalent character, and AlCl₃ ≫ NaCl.",
    },
  },
  {
    id: "percent",
    title: "Percentage ionic",
    question: `HCl's measured dipole moment is ${HCL.mu} D. If H⁺ and Cl⁻ were full charges ${HCL.pm} pm apart, it would be ${HCL_FULL.toFixed(1)} D. Roughly how ionic is the H–Cl bond?`,
    options: [
      { id: "17", label: "About 17 %" },
      { id: "50", label: "About 50 %" },
      { id: "100", label: "100 %: H⁺ and Cl⁻" },
    ],
    correct: "17",
    actLabel: "Compare the dipoles",
    watching: "μ measured ÷ μ fully ionic…",
    runMs: 3200,
    explanation: {
      see: `${HCL.mu} D against ${HCL_FULL.toFixed(2)} D: about ${HCL_PERCENT.toFixed(0)} %.`,
      particles: "The shared pair spends more time near Cl, but nowhere near all of it: δ+ and δ− are fractions of a charge.",
      symbols: `% ionic = μ_observed / (e × d) × 100 = ${HCL.mu} / (4.803 × ${(HCL.pm / 100).toFixed(2)}) × 100 = ${HCL_PERCENT.toFixed(1)} %. (With μ = 1.03 D, another commonly quoted value, it's 16.9 %.)`,
    },
  },
];

export const HF = { mu: DIPOLE_D.HF, pm: bondDatum("H–F").pm };

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "lengths",
    format: "MCQ",
    prompt: ["Arrange C–C, C=C and C≡C in increasing order of bond length."],
    options: [
      { id: "a", label: "C≡C < C=C < C–C" },
      { id: "b", label: "C–C < C=C < C≡C" },
      { id: "c", label: "C=C < C≡C < C–C" },
      { id: "d", label: "All equal" },
    ],
    correct: "a",
    explanation: "120 < 133 < 154 pm (NCERT Table 4.2): higher bond order, shorter bond.",
  },
  {
    id: "fajans",
    format: "MCQ",
    prompt: ["Which shows the more covalent character in each pair: LiCl or KCl; AlCl₃ or NaCl?"],
    options: [
      { id: "a", label: "LiCl; AlCl₃" },
      { id: "b", label: "KCl; NaCl" },
      { id: "c", label: "LiCl; NaCl" },
      { id: "d", label: "KCl; AlCl₃" },
    ],
    correct: "a",
    explanation: "Li⁺ is smaller than K⁺; Al³⁺ is smaller and more highly charged than Na⁺. Both polarise Cl⁻ more.",
  },
  {
    id: "hf",
    format: "Numerical",
    prompt: [`HF has μ = ${HF.mu} D and a bond length of ${HF.pm} pm. Its percentage ionic character is closest to:`],
    options: [
      { id: "a", label: `${Math.round(percentIonic(HF.mu, HF.pm))} %` },
      { id: "b", label: "17 %" },
      { id: "c", label: "75 %" },
      { id: "d", label: "100 %" },
    ],
    correct: "a",
    explanation: `${HF.mu} / (4.803 × ${(HF.pm / 100).toFixed(2)}) × 100 = ${percentIonic(HF.mu, HF.pm).toFixed(1)} %. More ionic than HCl: F is more electronegative.`,
  },
  {
    id: "agi",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): AgI is less soluble in water than AgF.", "Reason (R): The large I⁻ ion is easily polarised by Ag⁺, so the Ag–I bond has considerable covalent character."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: more covalent, less like a salt that separates into ions in water.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Odd ionic compounds" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Bonds by numbers" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
