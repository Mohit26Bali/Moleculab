import { configure, configureIon, coreNotation, exchangePairs, unpairedElectrons } from "@/chem-engine/structure/configuration";
import { probabilityWithin } from "@/chem-engine/structure/orbitals";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const P_2S = probabilityWithin(2, 0, 1);
export const P_2P = probabilityWithin(2, 1, 1);
export const P_4S = probabilityWithin(4, 0, 1);
export const P_3D = probabilityWithin(3, 2, 1);
export const pct = (x: number) => `${(x * 100).toFixed(x < 0.01 ? 2 : 1)} %`;

export const CR = coreNotation(configure(24));
export const CR_AUFBAU = "[Ar] 3d⁴ 4s²";
export const CU = coreNotation(configure(29));
export const FE = coreNotation(configure(26));
export const FE2 = coreNotation(configureIon(26, 2));
export const FE3 = coreNotation(configureIon(26, 3));

export type RoundId = "penetration" | "hund" | "k" | "cr" | "fe2" | "unpaired";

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
    id: "penetration",
    title: "2s or 2p?",
    question: "In hydrogen, 2s and 2p have the same energy. In lithium, the third electron must go into n = 2. Which is lower now?",
    options: [
      { id: "2s", label: "2s" },
      { id: "2p", label: "2p" },
      { id: "same", label: "Still the same, as in hydrogen" },
    ],
    correct: "2s",
    actLabel: "Compare them near the core",
    watching: "Comparing…",
    runMs: 1800,
    explanation: {
      see: "In lithium the 2s level sits clearly below 2p; in hydrogen they were level.",
      particles: `The two 1s electrons form a core that shields the nucleus. The 2s graph has a small inner bump inside the core; 2p has almost none. 2s penetrates the core, so it feels more of the nucleus's +3 charge: its effective nuclear charge, Z_eff, is higher.`,
      symbols: `Chance of being within 1 a₀ of the nucleus (hydrogen-shaped orbitals): 2s ${pct(P_2S)}, 2p ${pct(P_2P)}. Less shielded → lower energy: within a shell, s < p < d.`,
    },
  },
  {
    id: "hund",
    title: "Carbon's 2p",
    question: "Carbon has two electrons in 2p. How do they sit in the three 2p boxes?",
    options: [
      { id: "paired", label: "Paired in one box" },
      { id: "parallel", label: "In separate boxes, with parallel spins" },
      { id: "opposite", label: "In separate boxes, with opposite spins" },
    ],
    correct: "parallel",
    actLabel: "Place carbon's 2p electrons",
    watching: "Placing…",
    runMs: 1500,
    explanation: {
      see: "One electron in each of two 2p boxes, both arrows pointing the same way; the third box stays empty.",
      particles: "Electrons in different orbitals (say pₓ and p_y) stay further apart than two squeezed into one, so they repel less. Parallel spins lower the energy further (exchange energy).",
      symbols: `Hund's rule of maximum multiplicity: in a subshell, each orbital takes one electron, all with the same spin, before any pairing. Carbon: 1s² 2s² 2p², ${unpairedElectrons(configure(6))} unpaired.`,
    },
  },
  {
    id: "k",
    title: "Potassium",
    question: "Argon's 3p is full. Where does potassium's 19th electron go?",
    options: [
      { id: "3d", label: "3d: n = 3 is the shell being filled" },
      { id: "4s", label: "4s" },
      { id: "4p", label: "4p" },
    ],
    correct: "4s",
    actLabel: "Add potassium's 19th electron",
    watching: "Adding…",
    runMs: 1500,
    explanation: {
      see: "The electron goes into 4s, even though 3d belongs to a lower shell.",
      particles: `4s penetrates the argon core (it has inner bumps right down near the nucleus); 3d stays outside it. Within 1 a₀: 4s ${pct(P_4S)}, 3d ${pct(P_3D)}. So in potassium 4s is less shielded and lower in energy.`,
      symbols: "K: [Ar] 4s¹. The (n + l) rule remembers the order: 4s has 4 + 0 = 4, 3d has 3 + 2 = 5, so 4s first. It is a summary of penetration, not the cause.",
    },
  },
  {
    id: "cr",
    title: "Chromium",
    question: "Chromium has 24 electrons. Its configuration is:",
    options: [
      { id: "aufbau", label: CR_AUFBAU },
      { id: "half", label: CR },
      { id: "d6", label: "[Ar] 3d⁶" },
    ],
    correct: "half",
    actLabel: "Look up chromium's measured configuration",
    watching: "Looking it up…",
    runMs: 1500,
    explanation: {
      see: "One 4s electron moves into 3d, leaving every 3d box with one electron.",
      particles: "Five parallel spins in a half-filled d subshell is an especially stable arrangement: the electrons are spread symmetrically and can exchange places with each other in more ways.",
      symbols: `Exchange pairs among parallel d electrons: d⁵ has ${exchangePairs(5)}, d⁴ only ${exchangePairs(4)} (NCERT). So Cr = ${CR}. Copper does the same to fill 3d: ${CU}.`,
    },
  },
  {
    id: "fe2",
    title: "Iron loses two",
    question: `Iron is ${FE}. It loses two electrons to form Fe²⁺. Which two go?`,
    options: [
      { id: "4s", label: "Both 4s electrons" },
      { id: "3d", label: "Two 3d electrons: they went in last" },
      { id: "one", label: "One from 4s, one from 3d" },
    ],
    correct: "4s",
    actLabel: "Ionise iron",
    watching: "Removing two electrons…",
    runMs: 1600,
    explanation: {
      see: `Fe²⁺ = ${FE2}: the 4s row is empty, the 3d row unchanged.`,
      particles: "Once 3d holds electrons, 3d lies below 4s in energy, and 4s (the outermost, n = 4) is the first to go. 4s fills first, yet empties first.",
      symbols: `Ions: remove electrons from the highest n first. Fe²⁺ ${FE2} (${unpairedElectrons(configureIon(26, 2))} unpaired); Fe³⁺ ${FE3} (${unpairedElectrons(configureIon(26, 3))} unpaired, a half-filled d⁵).`,
    },
  },
  {
    id: "unpaired",
    title: "Nitrogen and oxygen",
    question: "How many unpaired electrons do nitrogen and oxygen atoms have?",
    options: [
      { id: "a", label: "N: 3, O: 2" },
      { id: "b", label: "N: 3, O: 4" },
      { id: "c", label: "N: 1, O: 2" },
      { id: "d", label: "N: 3, O: 0" },
    ],
    correct: "a",
    actLabel: "Fill nitrogen and oxygen",
    watching: "Filling…",
    runMs: 1500,
    explanation: {
      see: "Nitrogen's three 2p electrons take one box each; oxygen's fourth has to pair up.",
      particles: "Unpaired electrons make an atom paramagnetic (drawn into a magnetic field). Oxygen *molecules* turn out to be paramagnetic too, which simple bonding pictures can't explain: Unit 4's surprise.",
      symbols: `N: 1s² 2s² 2p³, ${unpairedElectrons(configure(7))} unpaired. O: 1s² 2s² 2p⁴, ${unpairedElectrons(configure(8))} unpaired.`,
    },
  },
];

const fe2u = unpairedElectrons(configureIon(26, 2));
const fe3u = unpairedElectrons(configureIon(26, 3));

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "cu",
    format: "MCQ",
    prompt: ["The electronic configuration of copper (Z = 29) is:"],
    options: [
      { id: "a", label: "[Ar] 3d⁹ 4s²" },
      { id: "b", label: CU },
      { id: "c", label: "[Ar] 3d¹⁰ 4p¹" },
      { id: "d", label: "[Ar] 3d⁸ 4s² 4p¹" },
    ],
    correct: "b",
    explanation: `${CU}: a completely filled 3d¹⁰ is extra stable, so one 4s electron moves into 3d (like chromium's half-filled 3d⁵).`,
  },
  {
    id: "fe",
    format: "MCQ",
    prompt: ["Which is correct for the iron ions?"],
    options: [
      { id: "a", label: `Fe²⁺ ${FE2}, ${fe2u} unpaired; Fe³⁺ ${FE3}, ${fe3u} unpaired` },
      { id: "b", label: "Fe²⁺ [Ar] 3d⁴ 4s², 4 unpaired; Fe³⁺ [Ar] 3d³ 4s², 3 unpaired" },
      { id: "c", label: `Fe²⁺ ${FE2}, 6 unpaired; Fe³⁺ ${FE3}, 5 unpaired` },
      { id: "d", label: "Fe²⁺ [Ar] 3d⁵ 4s¹, 6 unpaired; Fe³⁺ [Ar] 3d⁵, 5 unpaired" },
    ],
    correct: "a",
    explanation: `The 4s electrons leave first: Fe²⁺ ${FE2} and Fe³⁺ ${FE3}. Hund: d⁶ is five singles plus one pair (${fe2u} unpaired); d⁵ is five singles (${fe3u}).`,
  },
  {
    id: "hund",
    format: "MCQ",
    prompt: ["Which box diagram for nitrogen's 2p electrons breaks Hund's rule?"],
    options: [
      { id: "a", label: "2p: [↑][↑][↑]" },
      { id: "b", label: "2p: [↑↓][↑][ ]" },
      { id: "c", label: "2p: [↓][↓][↓]" },
      { id: "d", label: "None of them" },
    ],
    correct: "b",
    explanation: "Pairing while a box is empty breaks Hund's rule. [↓][↓][↓] is fine: all three spins are parallel (the choice of up or down is only a convention).",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): In potassium, the 19th electron enters 4s rather than 3d.",
      "Reason (R): The 4s orbital penetrates the inner electrons more than 3d, so it is less shielded and lower in energy.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R is the cause: penetration and shielding set the order. The (n + l) rule only summarises it.",
  },
  {
    id: "cause",
    format: "MCQ",
    prompt: ["Which statement gives the physical cause (not just a rule of thumb) for 2s lying below 2p in lithium?"],
    options: [
      { id: "a", label: "2s has the lower value of n + l" },
      { id: "b", label: "2s penetrates the 1s core, so it feels a larger effective nuclear charge" },
      { id: "c", label: "2s is closer to the nucleus on average than 2p" },
      { id: "d", label: "s orbitals are always lower than p orbitals, even in hydrogen" },
    ],
    correct: "b",
    explanation: "Penetration is the cause. (a) is the mnemonic; (c) is false (2s's average distance is actually slightly larger; it's the small inner bump that matters); (d) is false for hydrogen, where 2s and 2p are equal.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Add electrons" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The filling rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** The observe step builds H → Be. */
export const OBSERVE_TARGET = 4;
