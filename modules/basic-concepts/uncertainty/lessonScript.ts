import { apparentReading, productBounds, summariseTrials } from "@/chem-engine/basic-concepts/measurement";
import { evaluate } from "@/chem-engine/basic-concepts/sigFigs";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** Measuring cylinder (side view). Distances are in drawing units; levels in mL. */
export const CYLINDER = { trueLevel: 36.4, capacityMl: 50, eyeDistance: 110, depth: 30, lookFromAboveBy: 6 } as const;

export function readingFor(trueLevel: number, eyeLevel: number): number {
  return apparentReading(trueLevel, eyeLevel, CYLINDER.eyeDistance, CYLINDER.depth);
}

const fromAbove = readingFor(CYLINDER.trueLevel, CYLINDER.trueLevel + CYLINDER.lookFromAboveBy);

export const TRUE_MASS = 2.0;
export const TRIAL_TOLERANCE = { spread: 0.05, meanError: 0.02 };
export const STUDENTS = [
  { id: "A", readings: [1.95, 1.93, 1.94] },
  { id: "B", readings: [1.82, 1.95, 1.87] },
  { id: "C", readings: [2.01, 1.99, 2.0] },
  { id: "D", readings: [1.94, 2.05, 2.01] },
].map((s) => ({ ...s, summary: summariseTrials(s.readings, TRUE_MASS, TRIAL_TOLERANCE) }));

export type Cell = "precise-accurate" | "precise-off" | "scattered-accurate" | "scattered-off";
export function cellFor(s: { precise: boolean; accurate: boolean }): Cell {
  return s.precise ? (s.accurate ? "precise-accurate" : "precise-off") : s.accurate ? "scattered-accurate" : "scattered-off";
}

export const DIGIT_NUMBERS = [
  { text: "0.0025", unit: "m", source: "A seed measured on a millimetre ruler: 2.5 mm, written in metres." },
  { text: "2.500", unit: "g", source: "A sample on a balance that reads to 0.001 g." },
  { text: "100", unit: "mL", source: "A beaker with marks only every 50 mL." },
] as const;

export const RECT = { width: 2.5, dWidth: 0.1, height: 1.25, dHeight: 0.01 } as const;
export const RECT_BOUNDS = productBounds(RECT.width, RECT.dWidth, RECT.height, RECT.dHeight);
export const RECT_CALC = evaluate("2.5 × 1.25");

export const MASSES = [
  { text: "12.11", balance: "reads to 0.01 g" },
  { text: "18.0", balance: "reads to 0.1 g" },
  { text: "1.012", balance: "reads to 0.001 g" },
] as const;
export const MASS_CALC = evaluate(MASSES.map((m) => m.text).join(" + "));

export const ROUNDING_EXPR = "1.25 × 1.1 + 2.468";
export const ROUND_AT_END = evaluate(ROUNDING_EXPR);
export const ROUND_EACH_STEP = evaluate(ROUNDING_EXPR, { mode: "step" });

export type RoundId = "parallax" | "students" | "digits" | "multiply" | "add" | "when";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options?: Option[];
  correct?: string;
  actLabel: string;
  watching: string;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: Round[] = [
  {
    id: "parallax",
    title: "Reading from above",
    question: "Now you read the cylinder from above, looking down at the meniscus. Will your reading be too high, too low, or still correct?",
    options: [
      { id: "high", label: "Too high" },
      { id: "low", label: "Too low" },
      { id: "same", label: "Still correct, the liquid hasn't changed" },
    ],
    correct: "high",
    actLabel: "Look from above",
    watching: "Moving your eye up…",
    explanation: {
      see: `Your line of sight now crosses the scale above the meniscus, at about ${fromAbove.toFixed(1)} mL.`,
      particles: "Zoomed in: the scale is on the front of the glass, but the meniscus is in the middle of the cylinder, behind it. Look from above and the sight line hits the scale too high; look from below and it hits too low. That's parallax.",
      symbols: `Error = ${fromAbove.toFixed(1)} − ${CYLINDER.trueLevel} = +${(fromAbove - CYLINDER.trueLevel).toFixed(1)} mL. The rule: eye level with the bottom of the meniscus (for a dark solution like KMnO₄, whose bottom you can't see, read the top).`,
    },
  },
  {
    id: "students",
    title: "Four students",
    question: `Four students each weigh the same ${TRUE_MASS.toFixed(2)} g sample three times. Sort them into the grid: are their readings precise (close to each other)? Accurate (close to the true value)?`,
    actLabel: "Check my grid",
    watching: "Checking…",
    explanation: {
      see: "On the dartboards: A's darts are tightly grouped but off-centre; C's are grouped on the bullseye; B's are scattered and off; D's are scattered around the bullseye.",
      particles: "Zoomed in on the number line: precision is the spread of each student's dots; accuracy is how close their average (the tick) sits to the true 2.00 g line.",
      symbols: `Precise: spread ≤ ${TRIAL_TOLERANCE.spread} g. Accurate: mean within ${TRIAL_TOLERANCE.meanError} g of 2.00 g. D is the tricky one: an accurate average from imprecise readings, so the technique needs work even though the answer looks right.`,
    },
  },
  {
    id: "digits",
    title: "Which digits count?",
    question: "Tap every digit you think is significant in these three measurements.",
    actLabel: "Check my highlighting",
    watching: "Checking…",
    explanation: {
      see: "Each number came from a real instrument; the instrument decides how many digits mean something.",
      particles: "Zoomed in on the digits: in scientific notation the place-holder zeros disappear, and only the significant digits remain. 0.0025 → 2.5 × 10⁻³ (2 s.f.); 2.500 stays 2.500 (4 s.f.); 100 → 1 × 10² (1 s.f.).",
      symbols: "Leading zeros only locate the decimal point. Zeros at the end count only if there's a decimal point: 2.500 claims precision to 0.001 g. To show that 100 mL was measured to 3 s.f., write 100. or 1.00 × 10².",
    },
  },
  {
    id: "multiply",
    title: "Multiplying",
    question: "The card is 2.5 cm wide (on a ruler with 1 cm marks) and 1.25 cm tall (on a ruler with mm marks). Its area is 2.5 × 1.25 = 3.125 cm² on a calculator. How should you report it?",
    options: [
      { id: "3.125", label: "3.125 cm²" },
      { id: "3.13", label: "3.13 cm²" },
      { id: "3.1", label: "3.1 cm²" },
      { id: "3", label: "3 cm²" },
    ],
    correct: "3.1",
    actLabel: "Show the uncertainty",
    watching: "Drawing the smallest and largest possible card…",
    explanation: {
      see: `The width could be anywhere from 2.4 to 2.6 cm, so the true area could be anywhere from ${RECT_BOUNDS.min.toFixed(2)} to ${RECT_BOUNDS.max.toFixed(2)} cm².`,
      particles: "Zoomed in on the corner: the band of uncertainty is much wider sideways (±0.1 cm) than up and down (±0.01 cm). The rough width measurement limits the answer.",
      symbols: `2.5 (2 s.f.) × 1.25 (3 s.f.) = 3.125 → ${RECT_CALC.answer} cm² (2 s.f.). When you multiply or divide, keep the fewest significant figures of any measurement.`,
    },
  },
  {
    id: "add",
    title: "Adding",
    question: "Three samples are weighed on three different balances (12.11 g, 18.0 g and 1.012 g) and tipped into one beaker. What total mass should you report?",
    options: [
      { id: "31.122", label: "31.122 g" },
      { id: "31.12", label: "31.12 g" },
      { id: "31.1", label: "31.1 g" },
      { id: "31", label: "31 g" },
    ],
    correct: "31.1",
    actLabel: "Add them up",
    watching: "Adding column by column…",
    explanation: {
      see: "The 18.0 g balance only reads to 0.1 g, so the hundredths of that sample were never measured.",
      particles: "Zoomed in on the columns: the unknown digits (?) of 18.0 g make the hundredths and thousandths of the total unknown too.",
      symbols: `12.11 + 18.0 + 1.012 = 31.122 → ${MASS_CALC.answer} g. When you add or subtract, keep the fewest decimal places, not the fewest significant figures.`,
    },
  },
  {
    id: "when",
    title: "Round when?",
    question: `Work out ${ROUNDING_EXPR} with the rules, once rounding after every step, once rounding only at the end. Same answer?`,
    options: [
      { id: "same", label: "Yes, it always comes out the same" },
      { id: "differ", label: "No, they can give different answers" },
    ],
    correct: "differ",
    actLabel: "Work it out both ways",
    watching: "Working through both columns…",
    explanation: {
      see: "A 1.25 cm × 1.1 cm tile plus a 2.468 cm² sticker: what's the total area?",
      particles: `Zoomed in on the number line: the unrounded total is 3.843. Rounding the first step to 1.4 nudged everything up by 0.025, enough to tip the final answer from ${ROUND_AT_END.answer} to ${ROUND_EACH_STEP.answer}.`,
      symbols: `Round every step: ${ROUND_EACH_STEP.answer}. Round once at the end: ${ROUND_AT_END.answer}. Carry extra (guard) digits through the working and round once, at the end. That is the rule every tool in this app follows.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "area",
    format: "Numerical",
    prompt: ["A rectangle measures 4.20 cm by 1.5 cm. Report its area with the correct significant figures."],
    options: [
      { id: "a", label: "6.300 cm²" },
      { id: "b", label: "6.30 cm²" },
      { id: "c", label: "6.3 cm²" },
      { id: "d", label: "6 cm²" },
    ],
    correct: "c",
    explanation: `4.20 × 1.5 = 6.3 exactly here, but 1.5 has only 2 s.f., so report ${evaluate("4.20 × 1.5").answer} cm². Writing 6.30 would claim a precision the 1.5 cm ruler can't give.`,
  },
  {
    id: "count",
    format: "MCQ",
    prompt: ["How many significant figures are there in 0.02030?"],
    options: [
      { id: "3", label: "3" },
      { id: "4", label: "4" },
      { id: "5", label: "5" },
      { id: "6", label: "6" },
    ],
    correct: "4",
    explanation: "The leading zeros (0.0) only place the decimal point. 2, 0, 3 and the final 0 are significant: the final zero counts because there is a decimal point.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): A mass written as 2.035 g is always more accurate than one written as 2.0 g.",
      "Reason (R): More decimal places show a more precise instrument; accuracy is how close a result is to the true value.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation: "R is true, and it's exactly why A is false: extra digits show precision, not accuracy. A precise balance that is badly calibrated (like student A) gives precise but inaccurate results.",
  },
  {
    id: "units",
    format: "Numerical",
    prompt: ["How many seconds are there in 2 days? (Days are counted, and the conversion factors are defined.)"],
    options: [
      { id: "a", label: "2 880 s" },
      { id: "b", label: "86 400 s" },
      { id: "c", label: "172 800 s" },
      { id: "d", label: "1.7 × 10⁵ s" },
    ],
    correct: "c",
    explanation:
      "2 day × (24 h / 1 day) × (60 min / 1 h) × (60 s / 1 min) = 172 800 s. Everything is exact (a count and defined factors), so nothing limits the significant figures, and rounding to 1.7 × 10⁵ would throw information away.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Read the cylinder" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Tools" },
];

export const LEVEL_LABELS = { particles: "Up close" };
