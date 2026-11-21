import { CHROMA_MIXTURES, METHOD_CASES } from "@/chem-data/organic";
import { recrystallise } from "@/chem-engine/organic/purification";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { CHROMA_MIXTURES, METHOD_CASES };
export const INK = CHROMA_MIXTURES.find((m) => m.id === "ink")!;
export const inkIn = (solvent: string) => INK.components.map((c) => ({ name: c.name, colour: c.colour, rf: c.rf[solvent] }));

/** The recrystallisation in the lesson: 5.0 g of impure benzoic acid, 100 g of water. */
export const SAMPLE_G = 5;
export const WATER_G = 100;
export const RECRYST = recrystallise(SAMPLE_G, WATER_G);

export type RoundId = "rf" | "longer" | "crystals" | "method";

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
    id: "rf",
    title: "Why do the colours separate?",
    question: "A dot of black ink on filter paper, the bottom in water. The ink splits into yellow, red and blue bands at different heights. Why?",
    options: [
      { id: "phases", label: "Each dye is held differently by the paper and carried differently by the water" },
      { id: "mass", label: "The heaviest dye falls behind" },
      { id: "time", label: "The dyes started moving at different times" },
    ],
    correct: "phases",
    actLabel: "Run the chromatogram",
    watching: "Solvent rising…",
    runMs: 6000,
    explanation: {
      see: "Yellow travels furthest, then red, then blue, each a fixed fraction of the solvent's distance.",
      particles: "Every dye molecule keeps sticking to the paper (the stationary phase) and dissolving back into the moving water (the mobile phase). The dyes that spend more time dissolved travel further.",
      symbols: "Rf = distance moved by the spot ÷ distance moved by the solvent front. Here 0.82 (yellow), 0.55 (red), 0.30 (blue).",
    },
  },
  {
    id: "longer",
    title: "Run it longer",
    question: "Run a second strip for twice as long. What happens to each dye's Rf?",
    options: [
      { id: "same", label: "It stays the same: the spot and the front both travel further, in proportion" },
      { id: "double", label: "It doubles" },
      { id: "half", label: "It halves" },
    ],
    correct: "same",
    actLabel: "Run both strips",
    watching: "Short run… long run…",
    runMs: 5500,
    explanation: {
      see: "Every spot is higher on the long strip, but each stays at the same fraction of the front.",
      particles: "The share of time each dye spends dissolved doesn't depend on how long the run lasts.",
      symbols: "Rf is a property of the substance, the paper and the solvent, not of the time. Longer runs help separate spots with close Rf values.",
    },
  },
  {
    id: "crystals",
    title: "Recrystallising benzoic acid",
    question: "Impure benzoic acid is dissolved in the least boiling water, filtered hot, then cooled. Why does pure acid crystallise out?",
    options: [
      { id: "solubility", label: "It is far more soluble hot than cold; the small amount of impurity stays dissolved" },
      { id: "freezes", label: "The water freezes around it" },
      { id: "reacts", label: "The impurity reacts with the water" },
    ],
    correct: "solubility",
    actLabel: "Cool it down",
    watching: "100 °C… 60 °C… 20 °C…",
    runMs: 5500,
    explanation: {
      see: `Needle crystals grow as the solution cools: about ${RECRYST.crystals.toFixed(1)} g from ${SAMPLE_G.toFixed(1)} g.`,
      particles: "Hot water can hold about 20 times more benzoic acid than cold water. As it cools, the extra molecules pack into a crystal lattice, which leaves out the odd impurity molecule.",
      symbols: `5.9 g per 100 g at 100 °C, 0.29 g at 20 °C: ${RECRYST.crystals.toFixed(2)} g crystallises (${RECRYST.recovery.toFixed(0)} % recovery). Some always stays dissolved: that's the price of purity.`,
    },
  },
  {
    id: "method",
    title: "Which method?",
    question: "Aniline must be separated from a water-based reaction mixture. It boils at 184 °C but starts to decompose near that temperature. Which method?",
    options: [
      { id: "steam", label: "Steam distillation" },
      { id: "simple", label: "Simple distillation" },
      { id: "crystal", label: "Crystallisation" },
    ],
    correct: "steam",
    actLabel: "Match all eight",
    watching: "Matching mixtures to methods…",
    runMs: 5000,
    explanation: {
      see: "Steam is blown through the mixture; aniline and water distil together below 100 °C and separate into two layers.",
      particles: "Two liquids that don't mix each push up the total vapour pressure: the mixture boils when the two vapour pressures add up to atmospheric pressure, below either boiling point.",
      symbols: "Choose by property: solubility vs temperature (crystallisation), boiling points (simple or fractional distillation), volatile in steam and immiscible (steam distillation), sublimes (sublimation), partition between solvents (extraction), phases (chromatography).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "rf",
    format: "Numerical",
    prompt: ["A spot travels 3.2 cm while the solvent front travels 8.0 cm. Its Rf is:"],
    options: [
      { id: "a", label: "0.40" },
      { id: "b", label: "2.5" },
      { id: "c", label: "4.8" },
      { id: "d", label: "0.60" },
    ],
    correct: "a",
    explanation: "3.2 ÷ 8.0 = 0.40. Rf is always less than 1.",
  },
  {
    id: "ethanol",
    format: "MCQ",
    prompt: ["Ethanol (bp 78 °C) is to be separated from water (bp 100 °C). The best method is:"],
    options: [
      { id: "a", label: "Fractional distillation" },
      { id: "b", label: "Simple distillation" },
      { id: "c", label: "Sublimation" },
      { id: "d", label: "Crystallisation" },
    ],
    correct: "a",
    explanation: "Boiling points only 22 °C apart: a fractionating column gives many vaporise–condense cycles.",
  },
  {
    id: "steam",
    format: "MCQ",
    prompt: ["Steam distillation suits a substance that is:"],
    options: [
      { id: "a", label: "Volatile in steam, immiscible with water, and decomposes near its boiling point" },
      { id: "b", label: "Very soluble in water" },
      { id: "c", label: "A solid that sublimes" },
      { id: "d", label: "Non-volatile" },
    ],
    correct: "a",
    explanation: "It then distils below 100 °C with the steam and separates from the water afterwards (aniline, essential oils).",
  },
  {
    id: "rfConst",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A substance has the same Rf in the same solvent and paper, however long the chromatogram runs.", "Reason (R): The spot and the solvent front move further in proportion as time goes on."],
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
  { kind: "observe", title: "Ink and crystals" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Choosing a method" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
