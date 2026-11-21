import {
  WATER_DENSITY_G_PER_ML,
  describeSolution,
  dilutedMolarity,
  massForMolarity,
  molality,
  molarity,
  molarityFromMass,
  warmedVolumeML,
} from "@/chem-engine/basic-concepts/concentration";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

// ── The practical (E.2): 250 mL of M/10 oxalic acid ──

export const OXALIC = "(COOH)2·2H2O";
export const M_OXALIC = molarMass(OXALIC);
export const FLASK_ML = 250;
export const TARGET_M = 0.1;
/** What the recipe says to weigh, before rounding to the balance. */
export const TARGET_MASS_EXACT = massForMolarity(TARGET_M, FLASK_ML, M_OXALIC);
/** In hundredths of a gram, so the weighing steps add exactly. */
export const TARGET_CENTIGRAMS = Math.round(TARGET_MASS_EXACT * 100);
export const WEIGHED_G = TARGET_CENTIGRAMS / 100;
export const MOLES = WEIGHED_G / M_OXALIC;
export const M_MADE = molarityFromMass(WEIGHED_G, M_OXALIC, FLASK_ML);

/** Volumes in tenths of a mL during making up, so additions add exactly. */
export const DISSOLVE_DECI_ML = 1900;
export const POUR_TO_DECI_ML = 2480;
export const SQUIRT_DECI_ML = 5;
export const DROP_DECI_ML = 1;

// ── Round numbers ──

export const OVERSHOOT_ML = 2;
export const M_OVERSHOOT = molarity(MOLES, FLASK_ML + OVERSHOOT_ML);

export const WARM_ML = warmedVolumeML(FLASK_ML, 25, 50);
export const M_WARM = molarity(MOLES, WARM_ML);
/**
 * Approximation (stated on the page): the dilute solution's mass is taken as the
 * same volume of water at 25 °C. Warming changes neither that mass nor the moles.
 */
export const SOLUTION_25 = describeSolution({ weighedFormula: OXALIC, weighedMassG: WEIGHED_G, solutionVolumeML: FLASK_ML, solutionMassG: FLASK_ML * WATER_DENSITY_G_PER_ML[25] });
export const MOLALITY = molality(MOLES, SOLUTION_25.solventMassG);

export const PIPETTE_ML = 10;
export const DILUTE_TO_ML = 100;
export const M_DILUTED = dilutedMolarity(M_MADE, PIPETTE_ML, DILUTE_TO_ML);

// ── Pattern: NCERT's 3 M NaCl, density 1.25 g mL⁻¹ (verify against the book) ──

export const NACL_M = 3;
export const NACL_DENSITY = 1.25;
export const NACL = describeSolution({ weighedFormula: "NaCl", weighedMassG: NACL_M * molarMass("NaCl"), solutionVolumeML: 1000, solutionMassG: 1000 * NACL_DENSITY });
export const NACL_WATER_MOLES = NACL.solventMassG / molarMass("H2O");

export const f3 = (x: number) => x.toPrecision(3);
export const f4 = (x: number) => x.toPrecision(4);

export type RoundId = "overshoot" | "warm" | "dilute";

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

export const ROUNDS: Round[] = [
  {
    id: "overshoot",
    title: "Past the mark",
    question: `Making up the flask, you add one squirt too many: the meniscus ends ${OVERSHOOT_ML} mL above the mark. Is the solution's molarity now too high, too low, or still ${f3(M_MADE)} M?`,
    options: [
      { id: "high", label: "Too high: there's more liquid" },
      { id: "low", label: "Too low" },
      { id: "same", label: "Unchanged: the same mass of acid dissolved" },
    ],
    correct: "low",
    actLabel: "Squirt too far",
    watching: "Adding water…",
    explanation: {
      see: `The liquid sits ${OVERSHOOT_ML} mL past the mark: the flask now holds ${FLASK_ML + OVERSHOOT_ML} mL, not ${FLASK_ML}.`,
      particles: "Not one acid molecule was added: the same number is spread through more water, so there are fewer in every millilitre.",
      symbols: `M = n ÷ V = ${f4(MOLES)} mol ÷ ${((FLASK_ML + OVERSHOOT_ML) / 1000).toFixed(3)} L = ${f4(M_OVERSHOOT)} M, below ${f4(M_MADE)} M. You can't pour the extra out (it carries acid with it): the solution has to be made again.`,
    },
  },
  {
    id: "warm",
    title: "Warm it up",
    question: "The finished solution is warmed from 25 °C to 50 °C. What happens to its molarity and its molality?",
    options: [
      { id: "both", label: "Both fall" },
      { id: "molarity", label: "Molarity falls; molality stays the same" },
      { id: "molality", label: "Molality falls; molarity stays the same" },
      { id: "neither", label: "Neither changes: nothing was added" },
    ],
    correct: "molarity",
    actLabel: "Warm the flask to 50 °C",
    watching: "Warming…",
    explanation: {
      see: `The liquid expands up the neck to about ${WARM_ML.toFixed(1)} mL. That's why a volumetric flask is marked for one temperature (usually 20 or 25 °C).`,
      particles: "The same acid molecules and the same water molecules, just a little further apart. Nothing was added or lost.",
      symbols: `Molarity uses the volume: ${f4(M_MADE)} → ${f4(M_WARM)} M. Molality uses the mass of water, which doesn't change: about ${f3(MOLALITY)} mol kg⁻¹ before and after. The expansion is estimated from pure water's densities (0.99705 → 0.98804 g mL⁻¹), a fair approximation for so dilute a solution.`,
    },
  },
  {
    id: "dilute",
    title: "Dilute it",
    question: `You pipette ${PIPETTE_ML}.0 mL of your ${f3(M_MADE)} M solution into a ${DILUTE_TO_ML} mL flask and make it up to the mark. What is the new molarity?`,
    options: [
      { id: "same", label: `${f3(M_MADE)} M: it's the same solution` },
      { id: "tenth", label: `${f3(M_DILUTED)} M` },
      { id: "hundredth", label: `${f3(M_DILUTED / 10)} M` },
      { id: "ten", label: `${f3(M_MADE * 10)} M` },
    ],
    correct: "tenth",
    actLabel: "Pipette and make up",
    watching: "Diluting…",
    explanation: {
      see: `${PIPETTE_ML} mL became ${DILUTE_TO_ML} mL: ten times the volume.`,
      particles: "Every acid molecule in the pipette ends up in the new flask, now spread through ten times the volume.",
      symbols: `Moles don't change on dilution, so M₁V₁ = M₂V₂: ${f3(M_MADE)} × ${PIPETTE_ML} = M₂ × ${DILUTE_TO_ML}, M₂ = ${f3(M_DILUTED)} M.`,
    },
  },
];

const NA2CO3_G = massForMolarity(0.1, 250, molarMass("Na2CO3"));
const SUCROSE_MOL = 34.2 / molarMass("C12H22O11");
const SUCROSE_m = molality(SUCROSE_MOL, 500);
const HCL_V2 = (1.0 * 50) / 0.25;

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "na2co3",
    format: "Numerical",
    prompt: ["What mass of anhydrous Na₂CO₃ (M = 105.99 g mol⁻¹) is needed to make 250 mL of a 0.1 M solution? (Practical E.4)"],
    options: [
      { id: "a", label: `${NA2CO3_G.toFixed(2)} g` },
      { id: "b", label: `${(NA2CO3_G * 4).toFixed(1)} g` },
      { id: "c", label: `${(NA2CO3_G * 10).toFixed(1)} g` },
      { id: "d", label: `${(NA2CO3_G * 1000).toFixed(0)} g` },
    ],
    correct: "a",
    explanation: `moles = M × V = 0.1 × 0.250 L = 0.025 mol; mass = 0.025 × 105.99 = ${NA2CO3_G.toFixed(2)} g. ${(NA2CO3_G * 4).toFixed(1)} g would make a whole litre; ${(NA2CO3_G * 1000).toFixed(0)} g forgets to turn mL into L.`,
  },
  {
    id: "sugar",
    format: "Numerical",
    prompt: ["34.2 g of sucrose (C₁₂H₂₂O₁₁, M = 342.3 g mol⁻¹) is dissolved in 500 g of water. What is the molality?"],
    options: [
      { id: "a", label: `${(SUCROSE_m / 2).toFixed(3)} mol kg⁻¹` },
      { id: "b", label: `${SUCROSE_m.toFixed(3)} mol kg⁻¹` },
      { id: "c", label: `${(SUCROSE_m / 1000).toFixed(4)} mol kg⁻¹` },
      { id: "d", label: `${(SUCROSE_m * 2).toFixed(3)} mol kg⁻¹` },
    ],
    correct: "b",
    explanation: `moles = 34.2 ÷ 342.3 = ${SUCROSE_MOL.toFixed(4)} mol, in 0.500 kg of water: m = ${SUCROSE_MOL.toFixed(4)} ÷ 0.500 = ${SUCROSE_m.toFixed(3)} mol kg⁻¹. ${(SUCROSE_m / 2).toFixed(3)} is just the moles: it forgets to divide by the kilograms.`,
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): The molality of a solution does not change when it is warmed.",
      "Reason (R): Molality is moles of solute per kilogram of solvent, and neither changes with temperature.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both are true and R explains A: molality is built from moles and a mass, unlike molarity, which uses a volume that expands on warming.",
  },
  {
    id: "hcl",
    format: "Numerical",
    prompt: ["How much water must be added to 50 mL of 1.0 M HCl to dilute it to 0.25 M?"],
    options: [
      { id: "a", label: `${HCL_V2 - 50} mL` },
      { id: "b", label: `${HCL_V2} mL` },
      { id: "c", label: "12.5 mL" },
      { id: "d", label: "50 mL" },
    ],
    correct: "a",
    explanation: `M₁V₁ = M₂V₂: 1.0 × 50 = 0.25 × V₂, so V₂ = ${HCL_V2} mL in total. That's ${HCL_V2 - 50} mL of water added to the 50 mL already there. (${HCL_V2} mL is the final volume, not the water added.)`,
  },
  {
    id: "invert",
    format: "MCQ",
    prompt: ["After making the flask up to the mark, why do you stopper it and turn it over several times?"],
    options: [
      { id: "a", label: "To dissolve any crystals left on the bottom" },
      { id: "b", label: "The water added last sits on top; mixing makes every part the same concentration" },
      { id: "c", label: "To let air bubbles escape so the volume is right" },
      { id: "d", label: "To warm the solution back to room temperature" },
    ],
    correct: "b",
    explanation: "Everything had dissolved before you made up to the mark (you swirled at three-quarters full). The last water was poured on top and stays there until it is mixed, so a sample from the neck would be weaker than one from the bulb.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Make the solution" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Four ways to say how much" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
