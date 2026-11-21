import { METALS, metal } from "@/chem-data/workFunctions";
import { ionisationEnergy } from "@/chem-engine/structure/bohr";
import { AVOGADRO, EV, LIGHT_SPEED, PLANCK } from "@/chem-engine/structure/constants";
import { frequencyFromNm, molarPhotonEnergyKJ, nmFromPhotonEnergy, photonEnergyJ } from "@/chem-engine/structure/light";
import { seededRng } from "@/chem-engine/structure/noise";
import { fitPlanckConstant, measureStoppingPotential, stoppingPotential, thresholdNm, wienPeakNm } from "@/chem-engine/structure/photo";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const ev = (nm: number) => photonEnergyJ(nm) / EV;

export const RED_NM = 700;
export const VIOLET_NM = 400;
export const UV_NM = 300;
export const POTASSIUM = metal("K");
export const ROD_T = 1000;

/** Photon-energy landmarks for the energy scale (eV). */
export const ENERGY_MARKERS = [
  { ev: ev(1e7), label: "microwave oven" },
  { ev: ev(10000), label: "body warmth (IR)" },
  { ev: ev(RED_NM), label: "red light" },
  { ev: ionisationEnergy().eV, label: "ionise H (13.6 eV)" },
  { ev: ev(0.1), label: "medical X-ray" },
];

// ── The V₀–ν experiment: three metals, five wavelengths each, measured with noise ──

export const LAB_METALS = ["K", "Mg", "Cu"];
export const LAB_COLOURS: Record<string, string> = { K: "#38bdf8", Mg: "#a78bfa", Cu: "#f97316" };
export const LAB_NM = [140, 160, 180, 200, 230];
export const LAB_POINTS = (() => {
  const rng = seededRng(1916); // Millikan's photoelectric measurements, 1916
  return LAB_METALS.flatMap((m) =>
    LAB_NM.map((nm) => ({ series: m, hz: frequencyFromNm(nm), volts: measureStoppingPotential(nm, metal(m).workFunctionEv, rng) })).filter((p): p is { series: string; hz: number; volts: number } => p.volts !== null),
  );
})();
export const LAB_FITS = LAB_METALS.map((m) => {
  const f = fitPlanckConstant(LAB_POINTS.filter((p) => p.series === m));
  return { series: m, h: f.h, workEv: f.workEv, slopeVperHz: f.h / EV, interceptV: -f.workEv };
});
export const H_MEAN = LAB_FITS.reduce((a, f) => a + f.h, 0) / LAB_FITS.length;

export type RoundId = "race" | "glow" | "redUv" | "brighter" | "v0";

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
    id: "race",
    title: "Red vs violet",
    question: "Red light (700 nm) and violet light (400 nm) travel through a vacuum. Which is faster, and which has the higher frequency?",
    options: [
      { id: "vf", label: "Violet is faster and has the higher frequency" },
      { id: "same-v", label: "Same speed; violet has the higher frequency" },
      { id: "same-r", label: "Same speed; red has the higher frequency" },
      { id: "rf", label: "Red is faster: longer waves travel further" },
    ],
    correct: "same-v",
    actLabel: "Race them",
    watching: "Racing…",
    runMs: 2400,
    explanation: {
      see: "They arrive together. Every electromagnetic wave in a vacuum travels at c, about 3.00 × 10⁸ m s⁻¹.",
      particles: "Violet's crests are closer together, so more of them pass each second: a higher frequency.",
      symbols: `c = νλ, so ν = c/λ: red ${sci(frequencyFromNm(RED_NM), 2)} Hz, violet ${sci(frequencyFromNm(VIOLET_NM), 2)} Hz. Shorter wavelength, higher frequency.`,
    },
  },
  {
    id: "glow",
    title: "A glowing rod",
    question: `An iron rod is heated to ${ROD_T} K and glows dull red. Where is the peak (brightest part) of its glow?`,
    options: [
      { id: "red", label: "In the red: that's the colour we see" },
      { id: "ir", label: "In the infrared; we only see the edge that reaches the visible" },
      { id: "uv", label: "In the ultraviolet" },
    ],
    correct: "ir",
    actLabel: `Heat it to ${ROD_T} K`,
    watching: "Heating…",
    runMs: 3200,
    explanation: {
      see: "The rod glows only faintly red, though it radiates a lot of heat you can feel: most of its light is invisible infrared.",
      particles: `The curve peaks at about ${(wienPeakNm(ROD_T) / 1000).toFixed(1)} µm. Hotter, the peak moves to shorter wavelengths and more of the curve reaches the visible: red, then orange, then yellow-white. The Sun (about 5800 K) peaks near 500 nm.`,
      symbols: `Wien: λ_max = 2.898 × 10⁻³ m K / T = ${(wienPeakNm(ROD_T) / 1000).toFixed(2)} µm at ${ROD_T} K. The classical wave theory predicted brightness rising without limit at short wavelengths (the "ultraviolet catastrophe"). Planck fixed it by letting energy come only in packets, E = hν.`,
    },
  },
  {
    id: "redUv",
    title: "Bright red or dim UV?",
    question: "A potassium plate is lit first by very bright red light, then by dim ultraviolet. Which knocks electrons out?",
    options: [
      { id: "red", label: "The bright red light: it carries more energy" },
      { id: "uv", label: "Only the dim ultraviolet" },
      { id: "both", label: "Both, but the red gives more electrons" },
    ],
    correct: "uv",
    actLabel: "Shine both",
    watching: "Shining…",
    runMs: 2200,
    explanation: {
      see: "However bright the red light is made, no electrons come out. The dim UV ejects electrons at once.",
      particles: "Light arrives as photons, and one photon gives its energy to one electron. A red photon doesn't carry enough to free an electron; making the light brighter only sends more of these too-weak photons.",
      symbols: `Red photon: ${ev(RED_NM).toFixed(2)} eV; UV photon (${UV_NM} nm): ${ev(UV_NM).toFixed(2)} eV; potassium's work function: ${POTASSIUM.workFunctionEv} eV. Threshold: λ < ${thresholdNm(POTASSIUM.workFunctionEv).toFixed(0)} nm.`,
    },
  },
  {
    id: "brighter",
    title: "Twice as bright",
    question: "Now double the brightness of the UV light. What changes?",
    options: [
      { id: "faster", label: "The electrons come out faster" },
      { id: "more", label: "More electrons come out, with the same maximum energy" },
      { id: "both", label: "More electrons, and faster ones" },
    ],
    correct: "more",
    actLabel: "Double the brightness",
    watching: "Measuring…",
    runMs: 2000,
    explanation: {
      see: "The current doubles. The reverse voltage needed to stop it (the stopping potential) stays the same.",
      particles: "Twice as many photons, so twice as many electrons; but each photon still has the same energy, so the fastest electron is no faster.",
      symbols: `Current ∝ number of photons. KE_max = hν − W depends only on the frequency: V₀ = ${stoppingPotential(UV_NM, POTASSIUM.workFunctionEv)!.toFixed(2)} V either way.`,
    },
  },
  {
    id: "v0",
    title: "Frequency and V₀",
    question: "Measure the stopping potential (which gives KE_max = eV₀) at several frequencies, for three metals. What shape is each graph?",
    options: [
      { id: "prop", label: "Straight lines through the origin" },
      { id: "lines", label: "Parallel straight lines, each starting at its own threshold" },
      { id: "flat", label: "Flat: V₀ doesn't depend on frequency" },
      { id: "curve", label: "Curves that level off" },
    ],
    correct: "lines",
    actLabel: "Measure V₀ for K, Mg and Cu",
    watching: "Measuring…",
    runMs: 4200,
    explanation: {
      see: "Three straight lines with the same slope, starting at different frequencies (each metal's threshold).",
      particles: "Each photon pays the metal's work function W to free an electron; whatever is left over is the electron's kinetic energy.",
      symbols: `hν = W + KE_max, so eV₀ = hν − W: slope h/e for every metal. From these noisy readings, h ≈ ${sci(H_MEAN, 2)} J s (true value ${sci(PLANCK, 3)}).`,
    },
  },
];

const NA_PER_MOL = molarPhotonEnergyKJ(300) * 1000;
const NA_W = NA_PER_MOL - 1.68e5;
const NA_LMAX = nmFromPhotonEnergy(NA_W / AVOGADRO);

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "yellow",
    format: "Numerical",
    prompt: ["Yellow light has a wavelength of 580 nm. Its frequency is:"],
    options: [
      { id: "a", label: `${sci(frequencyFromNm(580), 2)} Hz` },
      { id: "b", label: `${sci(frequencyFromNm(580) / 1e9, 2)} Hz` },
      { id: "c", label: `${sci(580e-9 / LIGHT_SPEED, 2)} Hz` },
      { id: "d", label: `${sci(1 / 580e-9, 2)} Hz` },
    ],
    correct: "a",
    explanation: `ν = c/λ = 3.00 × 10⁸ ÷ 580 × 10⁻⁹ = ${sci(frequencyFromNm(580), 2)} Hz. (1/λ alone is the wavenumber, ${sci(1 / 580e-9, 2)} m⁻¹, not a frequency.)`,
  },
  {
    id: "mole",
    format: "Numerical",
    prompt: ["What is the energy of one mole of photons of frequency 5.0 × 10¹⁴ Hz? (NCERT problem)"],
    options: [
      { id: "a", label: `${((PLANCK * 5e14 * AVOGADRO) / 1000).toFixed(1)} kJ` },
      { id: "b", label: `${sci(PLANCK * 5e14, 2)} kJ` },
      { id: "c", label: `${((PLANCK * 5e14 * AVOGADRO) / 1e6).toFixed(3)} kJ` },
      { id: "d", label: `${((PLANCK * AVOGADRO) / 5e14).toExponential(2)} kJ` },
    ],
    correct: "a",
    explanation: `E = hν = 6.626 × 10⁻³⁴ × 5.0 × 10¹⁴ = ${sci(PLANCK * 5e14, 3)} J per photon; × Nₐ = ${((PLANCK * 5e14 * AVOGADRO) / 1000).toFixed(1)} kJ mol⁻¹.`,
  },
  {
    id: "sodium",
    format: "Numerical",
    prompt: [
      "300 nm light falling on sodium ejects electrons with kinetic energy 1.68 × 10⁵ J mol⁻¹. What is the minimum energy needed to remove an electron, and the longest wavelength that will still eject one? (NCERT problem)",
    ],
    options: [
      { id: "a", label: `${sci(NA_W, 2)} J mol⁻¹; ${NA_LMAX.toFixed(0)} nm` },
      { id: "b", label: `${sci(NA_PER_MOL + 1.68e5, 2)} J mol⁻¹; ${nmFromPhotonEnergy((NA_PER_MOL + 1.68e5) / AVOGADRO).toFixed(0)} nm` },
      { id: "c", label: `${sci(NA_PER_MOL, 2)} J mol⁻¹; 300 nm` },
      { id: "d", label: `${sci(1.68e5, 2)} J mol⁻¹; ${nmFromPhotonEnergy(1.68e5 / AVOGADRO).toFixed(0)} nm` },
    ],
    correct: "a",
    explanation: `Photons: ${sci(NA_PER_MOL, 3)} J mol⁻¹. W = photon − KE = ${sci(NA_W, 2)} J mol⁻¹ (${(NA_W / AVOGADRO / EV).toFixed(2)} eV per atom). λ_max = hc/W = ${NA_LMAX.toFixed(0)} nm. NCERT prints 517 nm; even with W rounded to 2.31 × 10⁵ first the result is 517.9 nm, so the book's last digit comes from rounding along the way.`,
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Brighter light ejects faster photoelectrons.", "Reason (R): The energy of each photon depends on the light's frequency, not on its brightness."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation: "R is true and is exactly why A is false: brighter light means more photons of the same energy, so more electrons, but no faster ones.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The spectrum" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Waves and packets" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export { METALS };
