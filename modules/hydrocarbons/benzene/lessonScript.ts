import { RING_PRESETS, huckel, resonanceEnergy, ringPreset } from "@/chem-engine/hydrocarbons/aromaticity";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { RING_PRESETS, huckel, resonanceEnergy, ringPreset };

/**
 * Standard observations: benzene shaken with bromine water leaves the orange (the bromine
 * moves into the benzene layer); cold KMnO₄ stays purple. Benzene is
 * carcinogenic; school labs use methylbenzene for such tests.
 */
export const BROMINE = "#f97316";
export const PALE_BROMINE = "#fdba74";
export const PERMANGANATE = "#7e22ce";

export const HETERO: Record<string, string> = { pyridine: "N", pyrrole: "NH", furan: "O", thiophene: "S" };

export type RoundId = "energy" | "bonds" | "substitution" | "huckel";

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

const RE = resonanceEnergy();

export const ROUNDS: Round[] = [
  {
    id: "energy",
    title: "The missing energy",
    question: `Hydrogenating cyclohexene (one C=C) releases 120 kJ mol⁻¹. Kekulé's benzene has three C=C, so it should release 360. It releases only 208. What does that tell you?`,
    options: [
      { id: "stable", label: "Benzene is about 150 kJ mol⁻¹ more stable than three separate C=C bonds would make it" },
      { id: "unstable", label: "Benzene is less stable than expected" },
      { id: "fewer", label: "Benzene really has only two double bonds" },
    ],
    correct: "stable",
    actLabel: "Draw the energy levels",
    watching: "Cyclohexene… benzene… Kekulé's prediction…",
    runMs: 6000,
    explanation: {
      see: `Expected ${RE.expected}, measured ${RE.actual} kJ mol⁻¹: ${RE.resonance} kJ mol⁻¹ short.`,
      particles: "Benzene starts lower in energy than any structure with three separate double bonds: its π electrons are spread round the whole ring.",
      symbols: `Resonance (delocalisation) energy = ${RE.actual} − (${RE.expected}) = ${RE.resonance} kJ mol⁻¹ (Unit 5's Hess's law, applied to a structure that doesn't exist).`,
    },
  },
  {
    id: "bonds",
    title: "Single, double, or neither?",
    question: "In Kekulé's structure, single (154 pm) and double (133 pm) bonds alternate. X-ray diffraction measures benzene's six C–C bonds. What does it find?",
    options: [
      { id: "equal", label: "All six are 139 pm: neither single nor double" },
      { id: "alternate", label: "Alternately 154 and 133 pm" },
      { id: "flip", label: "They flip between 154 and 133 pm many times a second" },
    ],
    correct: "equal",
    actLabel: "Measure the bonds",
    watching: "X-ray diffraction…",
    runMs: 4500,
    explanation: {
      see: "A perfect hexagon: every C–C 139 pm, every angle 120°.",
      particles: "Each sp² carbon's unhybridised p orbital overlaps with both neighbours: six π electrons in a ring-shaped cloud above and below the plane. The two Kekulé structures are not flipping; the real molecule is one hybrid.",
      symbols: "Drawn as a hexagon with a circle, or as the two Kekulé structures with a double-headed resonance arrow (↔).",
    },
  },
  {
    id: "substitution",
    title: "Why no addition?",
    question: "Benzene is even more unsaturated than cyclohexene, yet it ignores bromine water. With Br₂ and FeBr₃ it gives bromobenzene, not a dibromide. Why substitution?",
    options: [
      { id: "keep", label: "Addition would destroy the delocalised ring and its 150 kJ mol⁻¹ of stability; substitution keeps it" },
      { id: "no-pi", label: "Benzene has no π electrons" },
      { id: "weak", label: "Bromine is too weak to add to anything" },
    ],
    correct: "keep",
    actLabel: "Compare the two paths",
    watching: "Addition?… substitution…",
    runMs: 4500,
    explanation: {
      see: "No change with bromine water or cold KMnO₄. Only a strong electrophile (made with a catalyst) reacts, and the ring survives.",
      particles: "The arenium ion (9.7) has two choices: add a nucleophile (losing aromaticity for good) or lose H⁺ (regaining it). It loses H⁺.",
      symbols: "C₆H₆ + Br₂ → C₆H₅Br + HBr (FeBr₃). Under forcing conditions benzene does add: 3H₂ (Ni, heat) → cyclohexane; 3Cl₂ (UV) → C₆H₆Cl₆ (BHC).",
    },
  },
  {
    id: "huckel",
    title: "What makes a ring aromatic?",
    question: "Cyclobutadiene (4 π electrons), benzene (6) and cyclooctatetraene (8) all have alternating single and double bonds. Which is aromatic?",
    options: [
      { id: "benzene", label: "Only benzene: 6 = 4n + 2" },
      { id: "all", label: "All three: alternating bonds are enough" },
      { id: "cot", label: "Benzene and cyclooctatetraene" },
    ],
    correct: "benzene",
    actLabel: "Count the π electrons",
    watching: "4… 6… 8…",
    runMs: 5000,
    explanation: {
      see: "Cyclobutadiene is so unstable it exists only below 35 K; cyclooctatetraene is tub-shaped and adds bromine like an alkene.",
      particles: "Delocalisation round a ring stabilises only for 2, 6, 10… π electrons. With 4 it destabilises (antiaromatic); cyclooctatetraene avoids that by buckling, so its p orbitals don't overlap all round (non-aromatic).",
      symbols: "Hückel's rule: planar, cyclic, fully conjugated, with (4n + 2) π electrons (n = 0, 1, 2…). Ions count too: C₅H₅⁻ and C₇H₇⁺ (6 π each) are aromatic.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "resonance",
    format: "Numerical",
    prompt: ["ΔH(hydrogenation) of cyclohexene is −120 kJ mol⁻¹ and of benzene −208 kJ mol⁻¹. The resonance energy of benzene is about:"],
    options: [
      { id: "a", label: "152 kJ mol⁻¹" },
      { id: "b", label: "88 kJ mol⁻¹" },
      { id: "c", label: "328 kJ mol⁻¹" },
      { id: "d", label: "208 kJ mol⁻¹" },
    ],
    correct: "a",
    explanation: "3 × (−120) = −360 expected; −208 − (−360) = 152 kJ mol⁻¹.",
  },
  {
    id: "bonds",
    format: "MCQ",
    prompt: ["The C–C bond length in benzene is:"],
    options: [
      { id: "a", label: "139 pm, between a single (154) and a double (133) bond" },
      { id: "b", label: "154 pm" },
      { id: "c", label: "133 pm" },
      { id: "d", label: "120 pm" },
    ],
    correct: "a",
    explanation: "All six equal, because the π electrons are delocalised.",
  },
  {
    id: "aromatic",
    format: "MCQ",
    prompt: ["Which species is aromatic?"],
    options: [
      { id: "a", label: "Cyclopentadienyl anion, C₅H₅⁻" },
      { id: "b", label: "Cyclopentadiene, C₅H₆" },
      { id: "c", label: "Cyclobutadiene, C₄H₄" },
      { id: "d", label: "Cycloheptatriene, C₇H₈" },
    ],
    correct: "a",
    explanation: "C₅H₅⁻: 4 + 2 (lone pair) = 6 π electrons, every carbon in the π system. C₅H₆ and C₇H₈ have an sp³ CH₂; C₄H₄ has 4 π electrons.",
  },
  {
    id: "addition",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Benzene undergoes electrophilic substitution rather than addition.", "Reason (R): Substitution keeps the delocalised π system and its extra stability."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A stubborn hydrocarbon" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Aromaticity" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
