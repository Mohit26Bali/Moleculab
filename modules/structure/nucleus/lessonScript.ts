import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { gaussian, seededRng } from "@/chem-engine/structure/noise";
import { FOIL_ATOMS_PER_M2, closestApproach, collapseTime, countParticles, fractionBeyond, histogram, kAlphaFrequency, simulateNuclear, simulateThomson } from "@/chem-engine/structure/rutherford";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const ALPHAS = 200000;
export const KE = 5;

/** One simulated run on gold and its Thomson-model prediction (seeded, so identical every time). */
export const GOLD = simulateNuclear(ALPHAS, KE, 79, seededRng(1909));
export const THOMSON = simulateThomson(ALPHAS, seededRng(1904));
export const ALUMINIUM = simulateNuclear(ALPHAS, KE, 13, seededRng(1911));
export const GOLD_HIST = histogram(GOLD);
export const THOMSON_HIST = histogram(THOMSON);
export const ALUMINIUM_HIST = histogram(ALUMINIUM);
export const beyond = (angles: number[], deg: number) => angles.filter((a) => a > deg).length;
export const GOLD_BACK = beyond(GOLD, 90);
export const AL_BACK = beyond(ALUMINIUM, 90);
export const GOLD_UNDER5 = GOLD.filter((a) => a < 5).length / ALPHAS;
export const D_GOLD_FM = closestApproach(KE, 79) * 1e15;
export const COLLAPSE_S = collapseTime();
export const FOIL_UM = (FOIL_ATOMS_PER_M2 / 5.9e28) * 1e6; // gold has about 5.9 × 10²⁸ atoms m⁻³ (from its density)
export const AU_AL_RATIO = fractionBeyond(Math.PI / 2, KE, 79, FOIL_ATOMS_PER_M2) / fractionBeyond(Math.PI / 2, KE, 13, FOIL_ATOMS_PER_M2);

/** Moseley: measured √ν for Ca–Zn (simulated readings with 0.5 % noise), and atomic masses for comparison. */
export const MOSELEY = (() => {
  const rng = seededRng(1913);
  const symbols = ["Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn"];
  return symbols.map((s, i) => {
    const Z = 20 + i;
    const nu = kAlphaFrequency(Z) * (1 + 0.005 * gaussian(rng));
    return { symbol: s, Z, sqrtNu: Math.sqrt(nu), mass: ATOMIC_MASS[s as keyof typeof ATOMIC_MASS] };
  });
})();

export type RoundId = "thomson" | "empty" | "size" | "aluminium" | "collapse" | "moseley";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  runMs: number;
  beyond?: boolean;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: Round[] = [
  {
    id: "thomson",
    title: "Gold foil",
    question: "Fast α particles (positive, about 7400 times an electron's mass) are fired at a very thin gold foil. If Thomson's model is right, what should happen?",
    options: [
      { id: "straight", label: "Nearly all go through, bent by at most a degree or so" },
      { id: "back", label: "Many bounce straight back" },
      { id: "stopped", label: "They are all stopped by the foil" },
    ],
    correct: "straight",
    actLabel: "Run the experiment",
    watching: "Counting flashes…",
    runMs: 4000,
    explanation: {
      see: `That is what Thomson's model predicts, and most do go straight through. But some swing through large angles, and ${GOLD_BACK} of ${ALPHAS.toLocaleString("en-IN")} (about 1 in ${Math.round(ALPHAS / GOLD_BACK).toLocaleString("en-IN")}) come back. Rutherford: "as if you fired a 15-inch shell at a piece of tissue paper and it came back and hit you."`,
      particles: "Spread-out positive charge can't push hard on anything. Throwing an α particle back needs a tiny, concentrated, very massive positive charge.",
      symbols: `Thomson's model: no deflection above about 3°. Measured (simulated): ${(GOLD_UNDER5 * 100).toFixed(1)} % within 5°, but ${beyond(GOLD, 10)} beyond 10° and ${GOLD_BACK} beyond 90°.`,
    },
  },
  {
    id: "empty",
    title: "Straight through",
    question: "Most α particles went straight through a foil about 2000 atoms thick. What does that say about the atom?",
    options: [
      { id: "empty", label: "It is mostly empty space" },
      { id: "soft", label: "Atoms are soft, so α particles squeeze through" },
      { id: "holes", label: "The foil had holes in it" },
    ],
    correct: "empty",
    actLabel: "Zoom into the foil",
    watching: "Zooming…",
    runMs: 1800,
    explanation: {
      see: "Paths far from any nucleus are barely bent; only the rare near-miss is thrown wide or back.",
      particles: "Nearly all the mass and all the positive charge sit in a tiny nucleus. The electrons, around it, are far too light to deflect an α particle.",
      symbols: `For a head-on hit, a 5 MeV α particle gets within d = kZze²/KE ≈ ${D_GOLD_FM.toFixed(1)} fm of a gold nucleus before turning back, so the nucleus is no bigger than that.`,
    },
  },
  {
    id: "size",
    title: "How small?",
    question: "Roughly how much smaller is the nucleus than the whole atom?",
    options: [
      { id: "10", label: "About 10 times" },
      { id: "1000", label: "About 1000 times" },
      { id: "1e5", label: "About 100 000 times" },
    ],
    correct: "1e5",
    actLabel: "Compare the sizes",
    watching: "Comparing…",
    runMs: 1500,
    explanation: {
      see: "NCERT's picture: if the nucleus were a cricket ball, the atom would be about 5 km across.",
      particles: "Almost all of the atom's volume is the space where its electrons are found.",
      symbols: "Atom ~10⁻¹⁰ m across; nucleus ~10⁻¹⁵ m: a ratio of about 10⁵.",
    },
  },
  {
    id: "aluminium",
    title: "Gold or aluminium?",
    question: "Swap the gold foil (Z = 79) for aluminium (Z = 13), with the same number of atoms in the beam's path. Large-angle deflections become…",
    options: [
      { id: "more", label: "More common: aluminium atoms are lighter" },
      { id: "same", label: "About the same" },
      { id: "fewer", label: "Far rarer" },
    ],
    correct: "fewer",
    actLabel: "Fire at aluminium",
    watching: "Counting…",
    runMs: 3000,
    explanation: {
      see: `Out of ${ALPHAS.toLocaleString("en-IN")} each: beyond 30°, ${beyond(GOLD, 30)} for gold and ${beyond(ALUMINIUM, 30)} for aluminium; beyond 90°, ${GOLD_BACK} and ${AL_BACK}. These are counts, so they carry statistical scatter.`,
      particles: "A smaller nuclear charge pushes less hard, so an α must pass much closer to be thrown wide, and fewer do.",
      symbols: `Rutherford's formula: the number scattered through a given angle is proportional to Z². (79/13)² = ${AU_AL_RATIO.toFixed(0)}. This set the nuclear charge as each element's defining number.`,
    },
  },
  {
    id: "collapse",
    title: "Electrons in orbit?",
    question: "Rutherford put the electrons in orbit around the nucleus. Classical physics says an accelerating charge gives out radiation and loses energy. What should happen?",
    options: [
      { id: "fine", label: "Nothing: the orbit is stable, like a planet's" },
      { id: "spiral", label: "The electron spirals into the nucleus in a tiny fraction of a second" },
      { id: "away", label: "The electron flies away" },
    ],
    correct: "spiral",
    actLabel: "Let it radiate",
    watching: "Radiating…",
    runMs: 3000,
    explanation: {
      see: "The orbit shrinks faster and faster, giving out a smear of radiation, and the atom collapses.",
      particles: "A circling electron is always accelerating. By classical rules it would lose energy continuously and spiral in.",
      symbols: `Classical estimate for hydrogen: t ≈ ${sci(COLLAPSE_S, 1)} s. Atoms obviously don't collapse, so the model is incomplete: lessons 2.3 and 2.4 bring in the quantum.`,
    },
  },
  {
    id: "moseley",
    title: "Moseley's X-rays",
    beyond: true,
    question: "Moseley fired electrons at different metals and measured the frequency ν of the X-rays they gave out. What does √ν line up with?",
    options: [
      { id: "mass", label: "The atomic mass" },
      { id: "z", label: "The element's position in the periodic table: one equal step per element" },
      { id: "nothing", label: "Nothing regular" },
    ],
    correct: "z",
    actLabel: "Measure eleven metals",
    watching: "Measuring…",
    runMs: 3000,
    explanation: {
      see: "A straight line, one equal step per element, with no gaps and no reversals.",
      particles: "The step count is the nuclear charge Z, measured. Cobalt (58.93 u) comes before nickel (58.69 u) though it is heavier, exactly as Z says.",
      symbols: "√ν ∝ (Z − 1). Moseley's law made atomic number, not mass, the basis of the periodic table (Unit 3), and showed where elements were still missing.",
    },
  },
];

const br = countParticles(35, 81, -1);
const fe = countParticles(26, 56, 3);

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "br",
    format: "MCQ",
    prompt: ["How many protons, neutrons and electrons are in ⁸¹₃₅Br⁻?"],
    options: [
      { id: "a", label: `${br.protons} p, ${br.neutrons} n, ${br.electrons} e` },
      { id: "b", label: "35 p, 46 n, 35 e" },
      { id: "c", label: "35 p, 81 n, 36 e" },
      { id: "d", label: "46 p, 35 n, 36 e" },
    ],
    correct: "a",
    explanation: `Z = 35 protons; n = A − Z = 81 − 35 = ${br.neutrons}; the 1− charge means one extra electron: ${br.electrons}.`,
  },
  {
    id: "fe",
    format: "MCQ",
    prompt: ["How many electrons does ⁵⁶₂₆Fe³⁺ have?"],
    options: [
      { id: "a", label: "26" },
      { id: "b", label: `${fe.electrons}` },
      { id: "c", label: "29" },
      { id: "d", label: "30" },
    ],
    correct: "b",
    explanation: `26 protons; a 3+ ion has lost 3 electrons: 26 − 3 = ${fe.electrons}. (30 is the number of neutrons.)`,
  },
  {
    id: "iso",
    format: "MCQ",
    prompt: ["Which pair are isobars?"],
    options: [
      { id: "a", label: "¹²₆C and ¹⁴₆C" },
      { id: "b", label: "¹⁴₆C and ¹⁴₇N" },
      { id: "c", label: "³⁵₁₇Cl and ³⁷₁₇Cl" },
      { id: "d", label: "¹H and ²H" },
    ],
    correct: "b",
    explanation: "Isobars have the same mass number A but different Z (different elements). The other pairs are isotopes: same Z, different A.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Most α particles pass through a gold foil undeflected.", "Reason (R): Most of the space in an atom is empty."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: an α particle is only deflected much if it passes very close to the tiny nucleus.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Thomson's atom" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Z, A and isotopes" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export const FOILS = [
  { symbol: "Au", name: "Gold", Z: 79 },
  { symbol: "Ag", name: "Silver", Z: 47 },
  { symbol: "Cu", name: "Copper", Z: 29 },
  { symbol: "Al", name: "Aluminium", Z: 13 },
];
