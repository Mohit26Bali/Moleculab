import { ELECTRON_MASS, PLANCK } from "@/chem-engine/structure/constants";
import { seededRng } from "@/chem-engine/structure/noise";
import { NICKEL_ROW_SPACING_A, davissonGermerCounts, deBroglie, deBroglieFromKE, diffractionPeakDeg, electronWavelength, findPeakAngle, minPositionSpread, minSpeedSpread } from "@/chem-engine/structure/waves";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const DG_VOLTS = 54;
export const FAST_VOLTS = 100;
export const ANGLES = Array.from({ length: 90 }, (_, i) => i + 1);

/** One noisy scan of the detector at a given voltage (seeded, so it is the same every time). */
export function dgScan(volts: number, seed: number): [number, number][] {
  const rng = seededRng(seed);
  return ANGLES.map((a) => [a, davissonGermerCounts(a, volts, rng)]);
}

export const SCAN_54 = dgScan(DG_VOLTS, 1927);
export const SCAN_100 = dgScan(FAST_VOLTS, 1928);
export const PEAK_54 = findPeakAngle(SCAN_54);
export const PEAK_100 = findPeakAngle(SCAN_100);
export const LAMBDA_54_A = electronWavelength(DG_VOLTS) * 1e10;
export const LAMBDA_100_A = electronWavelength(FAST_VOLTS) * 1e10;
export const PREDICT_54 = diffractionPeakDeg(LAMBDA_54_A);
export const PREDICT_100 = diffractionPeakDeg(LAMBDA_100_A);
export const MEASURED_LAMBDA_A = NICKEL_ROW_SPACING_A * Math.sin((PEAK_54 * Math.PI) / 180);
/** What tiny balls would give: the smooth background alone. */
export const ballCounts = (deg: number) => 400 * Math.cos((deg * Math.PI) / 180) ** 1.5 + 60;

export const BALL_LAMBDA = deBroglie(0.1, 10);
export const ORBIT_SPEED = 2.19e6;
export const ELECTRON_LAMBDA = deBroglie(ELECTRON_MASS, ORBIT_SPEED);
export const DV_PINNED = minSpeedSpread(ELECTRON_MASS, 1e-11);
export const GOLF_DX = minPositionSpread(0.04, 45 * 0.02);

export type RoundId = "ball" | "faster" | "packet" | "pin" | "golf";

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
    id: "ball",
    title: "Ball or electron?",
    question: "A cricket ball (0.1 kg at 10 m s⁻¹) and an electron moving at 2.19 × 10⁶ m s⁻¹ (its speed in Bohr's first orbit). Which has a wavelength large enough to matter?",
    options: [
      { id: "ball", label: "The ball: it's far bigger" },
      { id: "electron", label: "The electron" },
      { id: "both", label: "Both, equally" },
      { id: "neither", label: "Neither: only light has a wavelength" },
    ],
    correct: "electron",
    actLabel: "Work out both wavelengths",
    watching: "Calculating…",
    runMs: 1600,
    explanation: {
      see: `The ball's wavelength, ${sci(BALL_LAMBDA, 2)} m, is smaller than anything that exists: no slit or crystal could ever diffract it. The electron's, ${(ELECTRON_LAMBDA * 1e12).toFixed(0)} pm, is about the size of an atom.`,
      particles: `${(ELECTRON_LAMBDA * 1e12).toFixed(0)} pm is exactly the circumference of Bohr's first orbit (2π × 52.9 pm): the electron wave fits round it once. That is de Broglie's reason for Bohr's rule.`,
      symbols: `λ = h/mv: ball ${sci(PLANCK, 3)} ÷ (0.1 × 10) = ${sci(BALL_LAMBDA, 3)} m; electron ${sci(PLANCK, 3)} ÷ (9.11 × 10⁻³¹ × 2.19 × 10⁶) = ${sci(ELECTRON_LAMBDA, 2)} m.`,
    },
  },
  {
    id: "faster",
    title: "Faster electrons",
    question: `Raise the accelerating voltage from ${DG_VOLTS} V to ${FAST_VOLTS} V. Where does the diffraction peak go?`,
    options: [
      { id: "larger", label: "To a larger angle" },
      { id: "smaller", label: "To a smaller angle" },
      { id: "same", label: "Nowhere: it's set by the crystal" },
    ],
    correct: "smaller",
    actLabel: `Scan again at ${FAST_VOLTS} V`,
    watching: "Scanning…",
    runMs: 3500,
    explanation: {
      see: `The peak moves from about ${PEAK_54}° to about ${PEAK_100}°.`,
      particles: "Faster electrons have more momentum and so a shorter wavelength; the same rows of atoms then need a smaller angle for the waves to add.",
      symbols: `λ = h/√(2meV): ${LAMBDA_54_A.toFixed(2)} Å at ${DG_VOLTS} V, ${LAMBDA_100_A.toFixed(2)} Å at ${FAST_VOLTS} V. sin θ = λ/d: ${PREDICT_54!.toFixed(0)}° → ${PREDICT_100!.toFixed(0)}°.`,
    },
  },
  {
    id: "packet",
    title: "Build a particle",
    question: "A single wave goes on forever, with no position. To build a narrow packet (a particle with a well-defined position), what spread of wavelengths do you need to add together?",
    options: [
      { id: "wide", label: "A wide spread of wavelengths" },
      { id: "narrow", label: "A narrow spread, close to one wavelength" },
      { id: "none", label: "It doesn't matter: just add more waves" },
    ],
    correct: "wide",
    actLabel: "Widen the spread of wavelengths",
    watching: "Adding waves…",
    runMs: 3200,
    explanation: {
      see: "As the spread of wavelengths widens, the waves reinforce in a smaller region and cancel everywhere else: the packet shrinks.",
      particles: "Each wavelength is a momentum (p = h/λ). A sharp position needs many momenta mixed in; a sharp momentum needs a wave that is spread out. You can't have both.",
      symbols: "Δx · Δp ≥ h/4π. This is a property of waves themselves, not of clumsy instruments: it holds even when nothing disturbs the electron.",
    },
  },
  {
    id: "pin",
    title: "Pin it down",
    question: "Locate an electron to within 10⁻¹¹ m (a tenth of an atom's size). How uncertain must its speed then be?",
    options: [
      { id: "tiny", label: "About 1 m s⁻¹: negligible" },
      { id: "big", label: "At least about 6 × 10⁶ m s⁻¹, more than its whole orbital speed" },
      { id: "zero", label: "Zero: knowing where it is tells you nothing about speed" },
    ],
    correct: "big",
    actLabel: "Pin the electron down",
    watching: "Calculating…",
    runMs: 1500,
    explanation: {
      see: "The speed uncertainty dwarfs the speed itself.",
      particles: "So an electron in an atom cannot follow a definite path at a definite speed: Bohr's sharp orbits can't exist. All we can give is where it is likely to be.",
      symbols: `Δv ≥ h/(4π m Δx) = ${sci(PLANCK, 3)} ÷ (4π × 9.11 × 10⁻³¹ × 10⁻¹¹) = ${sci(DV_PINNED, 2)} m s⁻¹, against an orbital speed of ${sci(ORBIT_SPEED, 2)} m s⁻¹.`,
    },
  },
  {
    id: "golf",
    title: "A golf ball",
    question: "A 40 g golf ball moves at 45 m s⁻¹, its speed known to within 2 %. How precisely can its position be known? (NCERT problem)",
    options: [
      { id: "mm", label: "To about a millimetre" },
      { id: "atom", label: "To about the size of an atom" },
      { id: "nothing", label: "To about 10⁻³³ m: no limit worth worrying about" },
    ],
    correct: "nothing",
    actLabel: "Work it out",
    watching: "Calculating…",
    runMs: 1400,
    explanation: {
      see: "For anything you can hold, the limit is far below what any instrument could detect.",
      particles: "The ball's large mass makes its wavelength, and its uncertainties, absurdly small. That's why the everyday world looks perfectly definite.",
      symbols: `Δv = 2 % of 45 = 0.9 m s⁻¹; Δx ≥ h/(4π m Δv) = ${sci(GOLF_DX, 2)} m.`,
    },
  },
];

const KE_LAMBDA = deBroglieFromKE(ELECTRON_MASS, 3e-25);
const KE_LAMBDA_NCERT = deBroglieFromKE(9.1e-31, 3e-25);
const DV_01NM = minSpeedSpread(ELECTRON_MASS, 1e-10);

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "ke",
    format: "Numerical",
    prompt: ["An electron has a kinetic energy of 3.0 × 10⁻²⁵ J. What is its de Broglie wavelength? (NCERT problem)"],
    options: [
      { id: "a", label: `${sci(KE_LAMBDA, 2)} m` },
      { id: "b", label: `${sci(KE_LAMBDA / 1000, 2)} m` },
      { id: "c", label: `${sci(PLANCK / (ELECTRON_MASS * 3e-25), 2)} m` },
      { id: "d", label: `${sci(KE_LAMBDA * Math.SQRT2, 2)} m` },
    ],
    correct: "a",
    explanation: `v = √(2KE/m) = ${Math.sqrt((2 * 3e-25) / ELECTRON_MASS).toFixed(0)} m s⁻¹; λ = h/mv = ${sci(KE_LAMBDA, 3)} m (about 896 nm). NCERT prints 8967 Å (${sci(KE_LAMBDA_NCERT, 3)} m) because it uses m = 9.1 × 10⁻³¹ kg.`,
  },
  {
    id: "dv",
    format: "Numerical",
    prompt: ["An electron is located to within 0.1 nm. What is the least uncertainty in its speed?"],
    options: [
      { id: "a", label: `${sci(DV_01NM, 2)} m s⁻¹` },
      { id: "b", label: `${sci(DV_01NM * 4 * Math.PI, 2)} m s⁻¹` },
      { id: "c", label: `${sci(DV_01NM / 1000, 2)} m s⁻¹` },
      { id: "d", label: "0 m s⁻¹" },
    ],
    correct: "a",
    explanation: `Δv ≥ h/(4π m Δx) = 6.626 × 10⁻³⁴ ÷ (4π × 9.11 × 10⁻³¹ × 1 × 10⁻¹⁰) = ${sci(DV_01NM, 2)} m s⁻¹. Forgetting the 4π gives ${sci(DV_01NM * 4 * Math.PI, 2)}.`,
  },
  {
    id: "bohr",
    format: "MCQ",
    prompt: ["Why can't an electron move in a fixed circular orbit, as Bohr proposed?"],
    options: [
      { id: "a", label: "Its position and momentum can't both be known exactly, so it can't have a definite path" },
      { id: "b", label: "It would be too heavy to stay in orbit" },
      { id: "c", label: "Orbits only exist for planets" },
      { id: "d", label: "The nucleus repels it" },
    ],
    correct: "a",
    explanation: "A definite orbit means a known position and speed at every moment. The uncertainty principle rules that out for anything as light as an electron, so the quantum model talks about probabilities (orbitals) instead.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): The uncertainty principle has no noticeable effect on a moving cricket ball.",
      "Reason (R): The ball's mass is so large that the minimum uncertainties in its position and speed are far too small to detect.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: Δx · Δv ≥ h/(4πm), and with m ≈ 0.16 kg the right-hand side is about 10⁻³⁴, utterly negligible.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Davisson and Germer" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Matter waves" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** Bench presets: mass (kg), speed (m s⁻¹), and a size to compare with (m). */
export const PRESETS = [
  { id: "electron", label: "Electron at 2.19 × 10⁶ m s⁻¹", mass: ELECTRON_MASS, speed: 2.19e6, size: 1e-10, sizeLabel: "an atom" },
  { id: "proton", label: "Proton at 1 × 10⁵ m s⁻¹", mass: 1.67262192e-27, speed: 1e5, size: 1e-10, sizeLabel: "an atom" },
  { id: "alpha", label: "α particle at 1.5 × 10⁷ m s⁻¹", mass: 6.644657e-27, speed: 1.5e7, size: 1e-14, sizeLabel: "a nucleus" },
  { id: "golf", label: "Golf ball, 40 g at 45 m s⁻¹", mass: 0.04, speed: 45, size: 0.043, sizeLabel: "the ball itself" },
  { id: "you", label: "You, 60 kg walking at 1.4 m s⁻¹", mass: 60, speed: 1.4, size: 0.9, sizeLabel: "a doorway" },
];
