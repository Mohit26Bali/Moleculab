import { MERCURY_EXCITATION_EV, absorptionLines, ionisationEnergy, levelEnergyJ, nmFromEv, orbitRadiusPm, seriesLimitNm, seriesLines, transition, type Transition } from "@/chem-engine/structure/bohr";
import { BOHR_ENERGY_J, EV, PLANCK } from "@/chem-engine/structure/constants";
import { visibleColour } from "@/chem-engine/structure/light";
import type { LadderArrow, LadderLevel } from "@/components/chem/EnergyLadder";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

// ── Ladders ──

export function hydrogenLevels(Z = 1, maxN = 6): LadderLevel[] {
  return [...Array.from({ length: maxN }, (_, i) => ({ id: String(i + 1), energy: levelEnergyJ(i + 1, Z), label: `n = ${i + 1}` })), { id: "inf", energy: 0, label: "n = ∞" }];
}

export const arrowFor = (t: Transition, label?: string): LadderArrow => ({
  key: `${t.Z}-${t.from}-${t.to}`,
  from: String(t.from),
  to: String(t.to),
  colour: visibleColour(t.wavelengthNm),
  label: label ?? `${t.wavelengthNm.toFixed(1)} nm`,
});

/** Mercury, for Franck–Hertz: ground state and first excited state. Ionisation energy 10.44 eV (NIST). */
export const MERCURY_IONISATION_EV = 10.44;
export const MERCURY_LEVELS: LadderLevel[] = [
  { id: "g", energy: -MERCURY_IONISATION_EV * EV, label: "ground" },
  { id: "x", energy: -(MERCURY_IONISATION_EV - MERCURY_EXCITATION_EV) * EV, label: "excited" },
  { id: "inf", energy: 0, label: "ionised" },
];
export const MERCURY_UV_NM = nmFromEv(MERCURY_EXCITATION_EV);

// ── Numbers used in the rounds ──

export const BALMER = seriesLines(2, 6);
export const LYMAN = seriesLines(1, 6);
export const PASCHEN = seriesLines(3, 7);
export const H_ALPHA = transition(3, 2);
export const H_BETA = transition(4, 2);
export const LYMAN_ALPHA = transition(2, 1);
export const COLD_ABSORPTION = absorptionLines(1, 6);
export const ION_1 = ionisationEnergy(1);
export const ION_2 = ionisationEnergy(2);
export const HE_32 = transition(3, 2, 2);
export const HE_R1 = orbitRadiusPm(1, 2);
export const LYMAN_LIMIT = seriesLimitNm(1);
export const BALMER_LIMIT = seriesLimitNm(2);

const nm1 = (t: Transition) => `${t.wavelengthNm.toFixed(1)} nm`;

export type RoundId = "lines" | "red" | "lyman" | "cold" | "fh" | "ionise" | "he";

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
    id: "lines",
    title: "Why lines?",
    question: "Hydrogen gives four sharp lines, not a rainbow. Why only those colours?",
    options: [
      { id: "prism", label: "The prism only lets some colours through" },
      { id: "levels", label: "The electron can only have certain energies, so only certain energy jumps happen" },
      { id: "gas", label: "Hydrogen gas is coloured" },
      { id: "any", label: "The electron can have any energy, but some colours are brighter" },
    ],
    correct: "levels",
    actLabel: "Show the energy levels",
    watching: "Drawing the levels…",
    runMs: 1600,
    explanation: {
      see: "The same prism spread white light into a full rainbow, so the prism isn't choosing the colours. The gas is.",
      particles: "The electron can only sit on certain rungs of an energy ladder. Dropping from a higher rung to a lower one gives out a photon carrying exactly the difference.",
      symbols: "E(photon) = E(upper) − E(lower) = hν. Only a few differences are possible, so only a few frequencies appear: lines.",
    },
  },
  {
    id: "red",
    title: "Which line?",
    question: "The electron drops from n = 3 to n = 2. Which line does it make?",
    options: [
      { id: "red", label: "The red line" },
      { id: "cyan", label: "The blue-green line" },
      { id: "violet", label: "The deepest violet line" },
      { id: "none", label: "An invisible one" },
    ],
    correct: "red",
    actLabel: "Drop the electron from 3 to 2",
    watching: "Dropping…",
    runMs: 1800,
    explanation: {
      see: `The red line at ${nm1(H_ALPHA)} lights up. The drop from 4 to 2 gives the blue-green line at ${nm1(H_BETA)}.`,
      particles: "3 → 2 is the smallest drop that ends on n = 2, so it gives the least energy: the longest wavelength, red. A bigger drop gives more energy and a shorter wavelength.",
      symbols: `ΔE = E₃ − E₂ = ${sci(H_ALPHA.energyJ, 2)} J; λ = hc/ΔE = ${nm1(H_ALPHA)}. Rydberg: ṽ = 109 677 (1/2² − 1/3²) = ${H_ALPHA.wavenumberCm.toFixed(0)} cm⁻¹.`,
    },
  },
  {
    id: "lyman",
    title: "Down to n = 1",
    question: "Now the electron drops all the way to n = 1 (the Lyman series). Will you see these lines?",
    options: [
      { id: "violet", label: "Yes, as more violet lines" },
      { id: "uv", label: "No: they are ultraviolet" },
      { id: "ir", label: "No: they are infrared" },
    ],
    correct: "uv",
    actLabel: "Drop the electron from 2 to 1",
    watching: "Dropping…",
    runMs: 1800,
    explanation: {
      see: `Nothing new appears on the visible screen. A UV detector finds a line at ${nm1(LYMAN_ALPHA)}.`,
      particles: "The gap from n = 2 down to n = 1 is far bigger than any gap ending on n = 2, so these photons carry more energy: ultraviolet. Drops ending on n = 3 (Paschen) are smaller: infrared.",
      symbols: `2 → 1: ṽ = 109 677 (1 − 1/4) = ${LYMAN_ALPHA.wavenumberCm.toFixed(0)} cm⁻¹, λ = ${nm1(LYMAN_ALPHA)}. Each series is named by the level it ends on.`,
    },
  },
  {
    id: "cold",
    title: "Cold hydrogen",
    question: "White light shines through a tube of cold hydrogen gas in the lab. Do dark lines appear at the four visible positions, as in sunlight?",
    options: [
      { id: "yes", label: "Yes: the gas absorbs the colours it gives out" },
      { id: "uv", label: "No: cold atoms all start in n = 1, so they absorb only ultraviolet (Lyman) light" },
      { id: "all", label: "No: it absorbs every colour equally" },
    ],
    correct: "uv",
    actLabel: "Shine light through cold hydrogen",
    watching: "Shining…",
    runMs: 1800,
    explanation: {
      see: "The visible rainbow comes through untouched. The dark lines appear only in the ultraviolet.",
      particles: "Absorbing light lifts an electron up from where it already is. In cold gas that is n = 1 for practically every atom, so only jumps starting at n = 1 can happen. The Sun's outer layers are hot enough for some atoms to sit in n = 2, so they absorb the visible Balmer lines.",
      symbols: `Absorption from n = 1: ${COLD_ABSORPTION.slice(0, 3).map(nm1).join(", ")}, … all ultraviolet. Dark lines tell you which level the atoms start in.`,
    },
  },
  {
    id: "fh",
    title: "Franck and Hertz",
    beyond: true,
    question: "Electrons are pushed through mercury vapour by a rising voltage, and the current reaching the far end is measured. How does the current change as the voltage rises?",
    options: [
      { id: "smooth", label: "It rises smoothly: a bigger push, more current" },
      { id: "steps", label: "It rises, drops sharply, rises again, at regular steps" },
      { id: "flat", label: "It stays at zero until a threshold, then is constant" },
    ],
    correct: "steps",
    actLabel: "Raise the voltage",
    watching: "Raising the voltage…",
    runMs: 4500,
    explanation: {
      see: `The current drops every ${MERCURY_EXCITATION_EV.toFixed(1)} V or so, and the tube gives out ultraviolet light at ${MERCURY_UV_NM.toFixed(1)} nm.`,
      particles: "A mercury atom can only take energy from an electron in one lump, the gap to its first excited level. Once an electron has that much, it gives it all to an atom and has too little left to reach the collector. The atom then drops back and emits the energy as one photon.",
      symbols: `ΔE = ${MERCURY_EXCITATION_EV} eV; λ = hc/ΔE = ${MERCURY_UV_NM.toFixed(1)} nm, the line mercury lamps are known for. Discrete levels, shown with electrons rather than light.`,
    },
  },
  {
    id: "ionise",
    title: "Pull it out",
    question: "How much energy does it take to remove the electron completely from n = 2, compared with removing it from n = 1?",
    options: [
      { id: "same", label: "The same: it's the same electron" },
      { id: "half", label: "Half as much" },
      { id: "quarter", label: "A quarter as much" },
      { id: "more", label: "More: it is further from the nucleus" },
    ],
    correct: "quarter",
    actLabel: "Ionise from n = 1, then from n = 2",
    watching: "Ionising…",
    runMs: 2000,
    explanation: {
      see: `The Lyman lines crowd together towards ${LYMAN_LIMIT.toFixed(1)} nm and stop: the series limit. A photon with more energy than that removes the electron entirely.`,
      particles: "n = ∞ is the top of the ladder (E = 0): a free electron. From n = 2 the electron is already a quarter of the way up in energy terms, so it needs only a quarter of the push.",
      symbols: `From n = 1: ${sci(ION_1.joules, 2)} J per atom = ${ION_1.kJPerMol.toFixed(0)} kJ mol⁻¹, the ionisation energy of hydrogen. From n = 2: ${sci(ION_2.joules, 2)} J, since Eₙ ∝ 1/n².`,
    },
  },
  {
    id: "he",
    title: "He⁺",
    question: "He⁺ also has just one electron, but two protons in its nucleus. Its 3 → 2 line compared with hydrogen's 656.5 nm:",
    options: [
      { id: "longer", label: "Longer (redder): the electron is held more loosely" },
      { id: "same", label: "The same: it's the same jump" },
      { id: "shorter", label: "Much shorter: in the ultraviolet" },
    ],
    correct: "shorter",
    actLabel: "Switch to He⁺",
    watching: "Switching…",
    runMs: 1800,
    explanation: {
      see: `He⁺'s 3 → 2 line is at about ${HE_32.wavelengthNm.toPrecision(3)} nm, in the UV. Its orbits are half the size of hydrogen's.`,
      particles: "Twice the nuclear charge pulls the electron in closer and holds it four times more tightly, so every energy gap is four times bigger.",
      symbols: `Eₙ = −2.18 × 10⁻¹⁸ Z²/n² J and rₙ = 52.9 n²/Z pm. With Z = 2: gaps ×4, so λ ÷ 4 = ${HE_32.wavelengthNm.toPrecision(3)} nm; r₁ = ${HE_R1.toFixed(2)} pm.`,
    },
  },
];

const T52 = transition(5, 2);
const HE_E1 = levelEnergyJ(1, 2);

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "52",
    format: "Numerical",
    prompt: ["What are the frequency and wavelength of the photon given out when hydrogen's electron drops from n = 5 to n = 2? (NCERT problem)"],
    options: [
      { id: "a", label: `${sci(T52.frequencyHz, 2)} Hz; ${T52.wavelengthNm.toFixed(0)} nm` },
      { id: "b", label: `${sci(T52.frequencyHz / 4, 2)} Hz; ${(T52.wavelengthNm * 4).toFixed(0)} nm` },
      { id: "c", label: `${sci(transition(5, 1).frequencyHz, 2)} Hz; ${transition(5, 1).wavelengthNm.toFixed(0)} nm` },
      { id: "d", label: `${sci(T52.frequencyHz, 2)} Hz; ${(T52.wavelengthNm / 2).toFixed(0)} nm` },
    ],
    correct: "a",
    explanation: `ΔE = 2.18 × 10⁻¹⁸ (1/4 − 1/25) J; ν = ΔE/h = ${sci(T52.frequencyHz, 2)} Hz; λ = c/ν = ${T52.wavelengthNm.toFixed(0)} nm (the violet Balmer line). NCERT prints 6.91 × 10¹⁴ Hz because it rounds the constant to 2.18 × 10⁻¹⁸ J first; this app uses the unrounded hcR_H = ${sci(BOHR_ENERGY_J, 4)} J.`,
  },
  {
    id: "he",
    format: "Numerical",
    prompt: ["What are the energy and radius of the first orbit of He⁺?"],
    options: [
      { id: "a", label: `${sci(HE_E1, 2)} J; ${HE_R1.toFixed(2)} pm` },
      { id: "b", label: `${sci(HE_E1 / 2, 2)} J; ${HE_R1.toFixed(2)} pm` },
      { id: "c", label: `${sci(HE_E1, 2)} J; ${(HE_R1 * 4).toFixed(1)} pm` },
      { id: "d", label: `${sci(-BOHR_ENERGY_J, 2)} J; 52.9 pm` },
    ],
    correct: "a",
    explanation: `E₁ = −2.18 × 10⁻¹⁸ × 2²/1² J ≈ ${sci(HE_E1, 2)} J (NCERT: −8.72 × 10⁻¹⁸ J, from 4 × 2.18); r₁ = 52.9 × 1²/2 = ${HE_R1.toFixed(2)} pm. Energy goes as Z², radius as 1/Z.`,
  },
  {
    id: "longest",
    format: "MCQ",
    prompt: ["Which of these transitions in hydrogen gives out light of the longest wavelength?"],
    options: [
      { id: "a", label: "n = 2 → n = 1" },
      { id: "b", label: "n = 3 → n = 2" },
      { id: "c", label: "n = 4 → n = 3" },
      { id: "d", label: "n = 5 → n = 2" },
    ],
    correct: "c",
    explanation: `Longest wavelength means smallest energy gap. Gaps shrink higher up the ladder: 4 → 3 gives ${nm1(transition(4, 3))} (infrared), against ${nm1(transition(3, 2))} for 3 → 2 and ${nm1(transition(2, 1))} for 2 → 1.`,
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The Balmer series of hydrogen lies in the visible region.", "Reason (R): All the Balmer lines are jumps that end on n = 2."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: `Both true, and R explains A: every gap ending on n = 2 lies between ${nm1(H_ALPHA)} and the series limit at ${BALMER_LIMIT.toFixed(1)} nm, which happens to be (mostly) the visible band. Ending on n = 1 gives bigger gaps (UV); on n = 3, smaller ones (IR).`,
  },
  {
    id: "limits",
    format: "MCQ",
    prompt: ["Which of these can Bohr's model NOT explain?"],
    options: [
      { id: "a", label: "The wavelengths of hydrogen's lines" },
      { id: "b", label: "The ionisation energy of hydrogen" },
      { id: "c", label: "The spectrum of helium atoms (two electrons)" },
      { id: "d", label: "Why the lines of He⁺ are shorter than hydrogen's" },
    ],
    correct: "c",
    explanation: "Bohr's model works for one electron (H, He⁺, Li²⁺). With two or more electrons, their repulsion breaks it. It also can't explain line splitting in fields, and it gives the electron a definite orbit, which lesson 2.5 shows is impossible.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Three spectra" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Bohr's model" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export type Source = "lamp" | "tube" | "sun";
export const SOURCES: { id: Source; name: string }[] = [
  { id: "lamp", name: "White lamp" },
  { id: "tube", name: "Hydrogen tube" },
  { id: "sun", name: "Sunlight" },
];

/** Planck's relation, stated here for the lesson (2.3 covers it fully). */
export const PHOTON_NOTE = `A photon of frequency ν carries energy E = hν (h = ${sci(PLANCK, 3)} J s): lesson 2.3 explains why.`;
