import { ELECTRON_MASS, ELEMENTARY_CHARGE } from "@/chem-engine/structure/constants";
import { seededRng } from "@/chem-engine/structure/noise";
import {
  ELECTRON,
  ELECTRON_E_OVER_M,
  NEUTRON_MASS,
  PROTON,
  PROTON_MASS,
  ATOMIC_MASS_UNIT,
  beamPath,
  chargeToMass,
  fitUnitCharge,
  makeDrops,
  measureChargeToMass,
  measuredCharge,
  naiveGcd,
  positiveIon,
} from "@/chem-engine/structure/particles";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

/** Discharge: below about 10 mm Hg the gas glows; below about 0.01 mm Hg cathode rays light the far screen. Indicative values; NCERT says only "very low pressures". */
export const GLOW_BELOW = 10;
export const RAYS_BELOW = 0.01;
export const tubeState = (mmHg: number) => (mmHg < RAYS_BELOW ? "rays" : mmHg < GLOW_BELOW ? "glow" : "dark");

// ── Round 1: six runs, every metal and gas, each with measurement error ──
export const RUNS = (() => {
  const rng = seededRng(1897);
  return [
    ["copper", "air"],
    ["copper", "hydrogen"],
    ["iron", "neon"],
    ["iron", "air"],
    ["aluminium", "hydrogen"],
    ["aluminium", "neon"],
  ].map(([metal, gas]) => ({ metal, gas, eOverM: measureChargeToMass(ELECTRON, rng) }));
})();
export const RUN_MEAN = RUNS.reduce((a, r) => a + r.eOverM, 0) / RUNS.length;
export const RUN_SPREAD = (Math.max(...RUNS.map((r) => r.eOverM)) - Math.min(...RUNS.map((r) => r.eOverM))) / RUN_MEAN;

// ── Round 2/3 beams ──
export const VOLTS = 1000;
export const E_FIELD = 5000;
/** With the positive plate on top the field points down (Ey < 0). */
export const PLATES_ON = beamPath(ELECTRON, { volts: VOLTS, Ey: -E_FIELD, Bz: 0 });
export const STRAIGHT = beamPath(ELECTRON, { volts: VOLTS, Ey: 0, Bz: 0 });
/** H⁺ at the same speed as the electron: accelerated through 1836 × the voltage (per its mass ratio). */
const H = positiveIon("H");
export const H_SAME_SPEED_VOLTS = (VOLTS * H.massKg) / ELECTRON_MASS;
export const H_BEAM = beamPath(H, { volts: H_SAME_SPEED_VOLTS, Ey: -E_FIELD, Bz: 0 });
export const RATIO = Math.abs(chargeToMass(ELECTRON) / chargeToMass(PROTON));

// ── Round 4: Millikan ──
export const MILLIKAN = (() => {
  const rng = seededRng(1909);
  const drops = makeDrops(9, rng);
  return drops.map((d) => measuredCharge(d, rng));
})();
export const MILLIKAN_UNIT = fitUnitCharge(MILLIKAN);
export const MILLIKAN_GCD = naiveGcd(MILLIKAN);

// ── Round 5: canal rays ──
export const CANAL = (() => {
  const rng = seededRng(1886);
  return ["H", "He", "Ne"].map((g) => ({ gas: g, eOverM: measureChargeToMass(positiveIon(g), rng) }));
})();

export const PARTICLE_TABLE = [
  { name: "Electron", symbol: "e⁻", charge: -ELEMENTARY_CHARGE, rel: "−1", massKg: ELECTRON_MASS },
  { name: "Proton", symbol: "p", charge: ELEMENTARY_CHARGE, rel: "+1", massKg: PROTON_MASS },
  { name: "Neutron", symbol: "n", charge: 0, rel: "0", massKg: NEUTRON_MASS },
].map((p) => ({ ...p, massU: p.massKg / ATOMIC_MASS_UNIT }));

export type RoundId = "same" | "plates" | "compare" | "millikan" | "canal";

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
    id: "same",
    title: "Different metal, different gas",
    question: "Change the cathode metal (Cu, Fe, Al) and the gas (air, H₂, Ne). Do the cathode-ray particles change?",
    options: [
      { id: "each", label: "Yes: each element gives off its own kind of particle" },
      { id: "same", label: "No: the same particle every time" },
      { id: "metal", label: "They change with the metal, but not with the gas" },
    ],
    correct: "same",
    actLabel: "Measure e/m in all six tubes",
    watching: "Measuring…",
    runMs: 3000,
    explanation: {
      see: `All six results agree within their scatter (about ${(RUN_SPREAD * 100).toFixed(0)} % from highest to lowest), around ${sci(RUN_MEAN, 2)} C kg⁻¹.`,
      particles: "The same particle comes out of every metal and every gas, so it must be part of every atom: the electron.",
      symbols: `Mean e/m = ${sci(RUN_MEAN, 3)} C kg⁻¹ (accepted ${sci(ELECTRON_E_OVER_M, 6)}). Differences smaller than the measurement error are not real differences.`,
    },
  },
  {
    id: "plates",
    title: "Charged plates",
    question: "Switch on two charged plates, positive above and negative below the beam. Which way does the beam bend?",
    options: [
      { id: "up", label: "Up, towards the positive plate" },
      { id: "down", label: "Down, towards the negative plate" },
      { id: "none", label: "It doesn't bend: rays are light" },
    ],
    correct: "up",
    actLabel: "Switch on the plates",
    watching: "Charging the plates…",
    runMs: 1500,
    explanation: {
      see: "The spot on the screen jumps upwards, towards the positive plate.",
      particles: "Opposite charges attract: the particles are negative. Light would not bend at all.",
      symbols: "F = qE, and q is negative, so the force is opposite to the field. In a magnetic field F = qv × B; with q negative it is opposite to what the left-hand rule gives for a conventional current.",
    },
  },
  {
    id: "compare",
    title: "Electron or H⁺?",
    question: "An electron and a hydrogen ion (H⁺) pass through the same plates at the same speed. Which is bent more?",
    options: [
      { id: "e", label: "The electron, by far" },
      { id: "h", label: "The hydrogen ion: it is bigger" },
      { id: "same", label: "Equally, but in opposite directions: their charges are the same size" },
    ],
    correct: "e",
    actLabel: "Send both through",
    watching: "Firing…",
    runMs: 1800,
    explanation: {
      see: "The electron swings far up; the hydrogen ion's bend is too small to see.",
      particles: "Same size of charge, so the same force; but the electron has about 1/1836 of the ion's mass, so the same force bends it 1836 times more.",
      symbols: `e/m: electron ${sci(ELECTRON_E_OVER_M, 3)} C kg⁻¹, H⁺ ${sci(chargeToMass(H), 3)} C kg⁻¹: a ratio of ${RATIO.toFixed(0)}. Thomson measured e/m by balancing the electric pull against a magnetic one (v = E/B).`,
    },
  },
  {
    id: "millikan",
    title: "Millikan's drops",
    question: "Millikan held charged oil drops still between plates and worked out each drop's charge. What do the charges have in common?",
    options: [
      { id: "random", label: "Nothing: charge can take any value" },
      { id: "steps", label: "They are all close to whole-number multiples of one small charge" },
      { id: "equal", label: "They are all equal" },
    ],
    correct: "steps",
    actLabel: "Measure nine drops",
    watching: "Balancing drops…",
    runMs: 3600,
    explanation: {
      see: "The charges cluster near 1.6, 3.2, 4.8, 6.4 … × 10⁻¹⁹ C, with some scatter from measurement error.",
      particles: "Every drop carries a whole number of electrons. Charge comes in steps: it is quantised.",
      symbols: `The largest unit that fits every drop: ${MILLIKAN_UNIT ? sci(MILLIKAN_UNIT, 3) : "?"} C (accepted ${sci(ELEMENTARY_CHARGE, 4)}). A naive greatest common divisor of the noisy numbers gives ${sci(MILLIKAN_GCD, 2)} C, which is meaningless. With e/m: m = e ÷ (e/m) = ${sci(ELEMENTARY_CHARGE / ELECTRON_E_OVER_M, 3)} kg.`,
    },
  },
  {
    id: "canal",
    title: "Canal rays",
    question: "Positive rays stream backwards through holes in the cathode (canal rays). Does their e/m depend on the gas in the tube?",
    options: [
      { id: "no", label: "No: like cathode rays, they are the same particle every time" },
      { id: "yes", label: "Yes: and the lightest, from hydrogen, has the largest e/m" },
    ],
    correct: "yes",
    actLabel: "Try hydrogen, helium and neon",
    watching: "Measuring…",
    runMs: 2400,
    explanation: {
      see: "Hydrogen gives the largest e/m; helium about a quarter of it; neon about a twentieth.",
      particles: "Canal rays are the gas atoms that lost electrons: positive ions, different for each gas. The lightest, H⁺, is a bare proton.",
      symbols: "H⁺ e/m ≈ 9.58 × 10⁷ C kg⁻¹, about 1/1836 of the electron's. The neutron, with no charge, isn't bent by any field, which is why it was found last (Chadwick, 1932).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "dir",
    format: "MCQ",
    prompt: ["A beam of electrons passes between two plates: the upper one positive, the lower one negative. The beam:"],
    options: [
      { id: "a", label: "bends towards the upper plate" },
      { id: "b", label: "bends towards the lower plate" },
      { id: "c", label: "goes straight" },
      { id: "d", label: "slows down but doesn't bend" },
    ],
    correct: "a",
    explanation: "Electrons are negative, so they are pulled towards the positive plate.",
  },
  {
    id: "mass",
    format: "Numerical",
    prompt: ["Using NCERT's values e = 1.602176 × 10⁻¹⁹ C and e/m = 1.758820 × 10¹¹ C kg⁻¹, the mass of the electron is:"],
    options: [
      { id: "a", label: `${sci(ELEMENTARY_CHARGE / ELECTRON_E_OVER_M, 3)} kg` },
      { id: "b", label: `${sci(ELEMENTARY_CHARGE * ELECTRON_E_OVER_M, 3)} kg` },
      { id: "c", label: `${sci(ELECTRON_E_OVER_M / ELEMENTARY_CHARGE, 3)} kg` },
      { id: "d", label: `${sci(PROTON_MASS, 3)} kg` },
    ],
    correct: "a",
    explanation: `m = e ÷ (e/m) = 1.602176 × 10⁻¹⁹ ÷ 1.758820 × 10¹¹ = ${sci(ELEMENTARY_CHARGE / ELECTRON_E_OVER_M, 3)} kg.`,
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Cathode rays have the same e/m whatever gas is in the tube.", "Reason (R): Electrons are present in the atoms of every element."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the cathode rays are electrons, the same in every atom.",
  },
  {
    id: "largest",
    format: "MCQ",
    prompt: ["Which has the largest charge-to-mass ratio?"],
    options: [
      { id: "a", label: "Proton" },
      { id: "b", label: "Electron" },
      { id: "c", label: "α particle" },
      { id: "d", label: "Neutron" },
    ],
    correct: "b",
    explanation: "Same size of charge as the proton but 1836 times lighter. The α particle has twice the charge but about four times the proton's mass; the neutron has no charge at all.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The discharge tube" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Three particles" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
