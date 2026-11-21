import { ALKANE_BP, BARRIER_KJ, ethaneEnergy, relativePopulation, rotation } from "@/chem-engine/hydrocarbons/conformation";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { ALKANE_BP, BARRIER_KJ, ethaneEnergy, relativePopulation, rotation };

const R298 = rotation(298);
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** 4.1e10 → "4 × 10¹⁰" */
export const sci = (x: number) => {
  const e = Math.floor(Math.log10(x));
  return `${Math.round(x / 10 ** e)} × 10${String(e).replace("-", "⁻").replace(/\d/g, (d) => SUP[Number(d)])}`;
};

export type RoundId = "bp" | "rotate" | "stable" | "separate";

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
    id: "bp",
    title: "Longer chains boil higher",
    question: "Methane boils at −162 °C, octane at 126 °C, and icosane (C₂₀) is a wax. Why does the boiling point rise so steadily with chain length?",
    options: [
      { id: "london", label: "Longer molecules touch their neighbours over more surface: stronger London (dispersion) forces" },
      { id: "hbond", label: "Longer chains form more hydrogen bonds" },
      { id: "bonds", label: "Boiling breaks more C–C bonds in a long chain" },
    ],
    correct: "london",
    actLabel: "Plot the series",
    watching: "C1… C4… C8… C20…",
    runMs: 5000,
    explanation: {
      see: "Gases up to butane, liquids from pentane, waxy solids by about C₁₈ (candle wax).",
      particles: "Alkanes are non-polar: only London forces hold them together, and these grow with the number of electrons and the contact area. No C–C bond breaks when an alkane boils.",
      symbols: "About 20–30 °C higher per extra CH₂ in the middle of the series. Branching lowers the boiling point (8.3: pentane 36 °C, 2,2-dimethylpropane 9.5 °C).",
    },
  },
  {
    id: "rotate",
    title: "Can ethane twist?",
    question: "In ethane, CH₃–CH₃, can one CH₃ group turn about the C–C bond while the other stays still?",
    options: [
      { id: "yes", label: "Yes: a σ bond is symmetric about its axis, so turning doesn't break the overlap" },
      { id: "no", label: "No: the bond would break, as with a C=C" },
      { id: "heat", label: "Only above about 500 °C" },
    ],
    correct: "yes",
    actLabel: "Turn the back carbon",
    watching: "0°… 60°… 120°…",
    runMs: 6000,
    explanation: {
      see: "The Newman projection: three front H fixed, three back H turning. Eclipsed (lined up) and staggered (in between) come round every 60°.",
      particles: "The C–C σ bond is a head-on overlap of two sp³ orbitals (4.5): it looks the same from every side, so rotating keeps it intact. A π bond (sideways overlap) would break: no rotation about C=C (9.3).",
      symbols: "The shapes produced by rotation about single bonds are conformations (conformers). Sawhorse and Newman projections draw them.",
    },
  },
  {
    id: "stable",
    title: "Staggered or eclipsed?",
    question: "Which conformation of ethane has the lower energy, and roughly by how much?",
    options: [
      { id: "staggered", label: `Staggered, by about ${BARRIER_KJ} kJ mol⁻¹` },
      { id: "eclipsed", label: "Eclipsed, by about 12.5 kJ mol⁻¹" },
      { id: "same", label: "They have the same energy" },
    ],
    correct: "staggered",
    actLabel: "Plot the energy",
    watching: "Following the energy as it turns…",
    runMs: 6000,
    explanation: {
      see: `The energy rises to ${BARRIER_KJ} kJ mol⁻¹ at each eclipsed position (0°, 120°, 240°) and falls to zero at each staggered one (60°, 180°, 300°).`,
      particles: "In the eclipsed form, the C–H bonding electron pairs on the two carbons are as close as they can get and repel: torsional strain. Staggered keeps them as far apart as possible.",
      symbols: "E(φ) = (V/2)(1 + cos 3φ), V = 12.5 kJ mol⁻¹. Three maxima, three minima per turn.",
    },
  },
  {
    id: "separate",
    title: "Can the conformers be separated?",
    question: "Staggered ethane is more stable. Could you bottle pure staggered ethane and pure eclipsed ethane separately?",
    options: [
      { id: "no", label: "No: at room temperature each molecule turns billions of times a second" },
      { id: "yes", label: "Yes, by distillation" },
      { id: "cold", label: "Yes, by cooling to 0 °C" },
    ],
    correct: "no",
    actLabel: "Compare with RT",
    watching: "RT at 298 K…",
    runMs: 5000,
    explanation: {
      see: "One compound, one boiling point: ethane. No one has separated its conformations.",
      particles: `RT at 298 K is ${R298.rtKJ.toFixed(2)} kJ mol⁻¹: the barrier is only about ${R298.ratio.toFixed(0)} RT, so collisions push molecules over it constantly, about ${sci(R298.perSecond)} times a second.`,
      symbols: "Conformers are not isomers. (Stereoisomers such as cis/trans-but-2-ene (9.3) need a bond broken to interconvert, so they can be separated.)",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "newman",
    format: "MCQ",
    prompt: ["In a Newman projection of ethane, the front and back C–H bonds lie exactly behind one another. This conformation is:"],
    options: [
      { id: "a", label: "Eclipsed, the least stable" },
      { id: "b", label: "Staggered, the most stable" },
      { id: "c", label: "Skew, the most stable" },
      { id: "d", label: "A different compound" },
    ],
    correct: "a",
    explanation: "Dihedral angle 0°: eclipsed, 12.5 kJ mol⁻¹ above staggered.",
  },
  {
    id: "dihedral",
    format: "MCQ",
    prompt: ["The H–C–C–H dihedral angle in staggered ethane is:"],
    options: [
      { id: "a", label: "60° (and 180°, 300°)" },
      { id: "b", label: "0°" },
      { id: "c", label: "120°" },
      { id: "d", label: "109.5°" },
    ],
    correct: "a",
    explanation: "Each back H sits exactly between two front H.",
  },
  {
    id: "bp",
    format: "MCQ",
    prompt: ["Arrange in increasing boiling point: hexane, butane, octane, ethane."],
    options: [
      { id: "a", label: "Ethane < butane < hexane < octane" },
      { id: "b", label: "Octane < hexane < butane < ethane" },
      { id: "c", label: "All about the same: all alkanes" },
      { id: "d", label: "Butane < ethane < hexane < octane" },
    ],
    correct: "a",
    explanation: "Longer chain, stronger London forces, higher boiling point.",
  },
  {
    id: "conformers",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The conformations of ethane cannot be isolated at room temperature.", "Reason (R): The energy barrier to rotation (12.5 kJ mol⁻¹) is small compared with the energy of collisions at room temperature."],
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
  { kind: "observe", title: "Gases, liquids and wax" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Shapes of alkanes" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
