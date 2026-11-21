import { checkQuantumNumbers, mostProbableRadius, radialNodes, radiusEnclosing, toPm } from "@/chem-engine/structure/orbitals";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const PEAK_1S_PM = toPm(mostProbableRadius(1, 0));
export const NODE_2S_PM = toPm(radialNodes(2, 0)[0]);
export const R90_1S = radiusEnclosing(1, 0, 0.9);

/** How close (eV) a trial energy must be to an allowed one to count as "found". */
export const FOUND_TOLERANCE_EV = 0.04;

export const QUANTUM_SETS: [number, number, number][] = [
  [2, 2, 0],
  [2, 1, -1],
  [3, 1, 2],
  [1, 0, 0],
  [3, 2, -2],
  [4, 0, 1],
];

export type RoundId = "peak" | "2s" | "nine" | "lobes" | "check" | "sg" | "degenerate";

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
    id: "peak",
    title: "Where is it?",
    question: "Hydrogen's electron is in its 1s orbital. At what distance from the nucleus is it most likely to be found?",
    options: [
      { id: "nucleus", label: "Right at the nucleus, where the cloud is densest" },
      { id: "bohr", label: "At about 52.9 pm, Bohr's radius" },
      { id: "even", label: "Equally likely at any distance inside the atom" },
    ],
    correct: "bohr",
    actLabel: "Count the dots shell by shell",
    watching: "Counting…",
    runMs: 1800,
    explanation: {
      see: "The cloud is densest at the centre, yet there is very little room there. A thin shell further out holds far more volume.",
      particles: `ψ² (chance per unit volume) is greatest at the nucleus. The chance per unit distance, r²R², multiplies by the shell's area, so it starts at zero and peaks at ${PEAK_1S_PM.toFixed(1)} pm.`,
      symbols: `Radial probability P(r) = 4πr²ψ² = r²R²; for 1s its maximum is at r = a₀ = ${PEAK_1S_PM.toFixed(1)} pm, where Bohr put the orbit. The 90 % boundary is at ${toPm(R90_1S).toFixed(0)} pm.`,
    },
  },
  {
    id: "2s",
    title: "1s vs 2s",
    question: "How does the 2s orbital compare with 1s?",
    options: [
      { id: "same", label: "Same shape and size; only the energy differs" },
      { id: "node", label: "Bigger, with a spherical shell inside where the electron is never found" },
      { id: "smaller", label: "Smaller and denser" },
    ],
    correct: "node",
    actLabel: "Draw 2s next to 1s",
    watching: "Drawing…",
    runMs: 1500,
    explanation: {
      see: `2s spreads much further out, and has an empty ring at ${NODE_2S_PM.toFixed(1)} pm between an inner and an outer region.`,
      particles: "The empty shell is a radial node: ψ passes through zero and changes sign there, so ψ² is zero. Inside it ψ has one sign, outside the other.",
      symbols: `Radial nodes = n − l − 1: none for 1s, one for 2s (at 2a₀ = ${NODE_2S_PM.toFixed(1)} pm), two for 3s.`,
    },
  },
  {
    id: "nine",
    title: "The n = 3 shell",
    question: "How many orbitals does the n = 3 shell have?",
    options: [
      { id: "3", label: "3" },
      { id: "6", label: "6" },
      { id: "9", label: "9" },
      { id: "18", label: "18" },
    ],
    correct: "9",
    actLabel: "Lay out the n = 3 shell",
    watching: "Laying out…",
    runMs: 2200,
    explanation: {
      see: "One 3s, three 3p and five 3d: nine orbitals, each with its own shape and direction.",
      particles: "l can be 0, 1 or 2 when n = 3; each l gives 2l + 1 orientations (values of m_l).",
      symbols: "Orbitals in shell n = n² = 9. Each holds two electrons, so the shell holds 2n² = 18. (18 is the number of electrons, not orbitals.)",
    },
  },
  {
    id: "lobes",
    title: "Two lobes",
    question: "A 2p orbital has two lobes, with a plane between them where ψ = 0. Where is an electron in this orbital?",
    options: [
      { id: "one", label: "In one lobe or the other, never crossing" },
      { id: "both", label: "The orbital is both lobes together; it can be found on either side, never on the plane" },
      { id: "split", label: "Half of it is in each lobe" },
    ],
    correct: "both",
    actLabel: "Colour the lobes by the sign of ψ",
    watching: "Colouring…",
    runMs: 1500,
    explanation: {
      see: "Two lobes, one coloured for positive ψ and one for negative, with no dots on the plane through the nucleus.",
      particles: "Both lobes are one orbital: one electron, described by one ψ. ψ² (where it may be found) is the same in both lobes; the sign differs.",
      symbols: "The sign doesn't change where the electron is found, but it matters when orbitals of two atoms overlap: same signs add (a bond), opposite signs cancel (antibonding). Unit 4 is built on this.",
    },
  },
  {
    id: "check",
    title: "Allowed?",
    question: "Is the set n = 2, l = 2, m_l = 0 allowed?",
    options: [
      { id: "yes", label: "Yes: it's a 2d orbital" },
      { id: "no", label: "No: l must be less than n" },
      { id: "ml", label: "No, but only because m_l must not be 0" },
    ],
    correct: "no",
    actLabel: "Check six sets",
    watching: "Checking…",
    runMs: 1400,
    explanation: {
      see: "There is no 2d orbital: the n = 2 shell has only 2s and 2p.",
      particles: "l counts angular nodes, and the total number of nodes is n − 1, so l can't reach n.",
      symbols: "n = 1, 2, 3, …; l = 0 … n − 1; m_l = −l … +l; m_s = ±½.",
    },
  },
  {
    id: "sg",
    title: "Stern and Gerlach",
    beyond: true,
    question: "A beam of silver atoms passes through a magnet that is stronger near one pole. Classically each atom is a tiny magnet pointing any which way. What lands on the screen?",
    options: [
      { id: "smear", label: "A continuous smear: every tilt gives a different push" },
      { id: "two", label: "Two separate spots, nothing between" },
      { id: "one", label: "One spot in the middle: the pushes average out" },
    ],
    correct: "two",
    actLabel: "Fire the beam",
    watching: "Atoms arriving…",
    runMs: 3200,
    explanation: {
      see: "The atoms pile up in two spots, nothing in between: a measured (simulated, with noise) result, not the smear classical physics predicts.",
      particles: "Silver's single outer electron has a built-in magnetism that can point only two ways relative to the field: spin up or spin down.",
      symbols: "That's the fourth quantum number: m_s = +½ or −½. It has an experiment behind it, not just a rule.",
    },
  },
  {
    id: "degenerate",
    title: "2s or 2p?",
    question: "In a hydrogen atom, which has the lower energy: 2s or 2p?",
    options: [
      { id: "2s", label: "2s" },
      { id: "2p", label: "2p" },
      { id: "same", label: "They are equal" },
    ],
    correct: "same",
    actLabel: "Solve for both",
    watching: "Solving…",
    runMs: 1600,
    explanation: {
      see: "Schrödinger's equation, solved for l = 0 and l = 1, gives the same −3.40 eV for 2s and 2p.",
      particles: "With only one electron, nothing shields the nucleus, so only n decides the energy. The orbitals of one shell are degenerate.",
      symbols: "Hydrogen: E depends on n alone. In atoms with more electrons 2s drops below 2p, which is lesson 2.7's starting point.",
    },
  },
];

const setLabel = (s: [number, number, number]) => `(${s.join(", ")})`;

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "impossible",
    format: "MCQ",
    prompt: ["Which set of quantum numbers (n, l, m_l) is NOT possible?"],
    options: [
      { id: "a", label: "(3, 2, −2)" },
      { id: "b", label: "(2, 1, 0)" },
      { id: "c", label: "(3, 1, 2)" },
      { id: "d", label: "(4, 3, 3)" },
    ],
    correct: "c",
    explanation: `For l = 1, m_l can only be −1, 0 or +1. ${setLabel([3, 1, 2])}: ${(() => {
      const r = checkQuantumNumbers(3, 1, 2);
      return r.ok ? "" : r.reason;
    })()}.`,
  },
  {
    id: "nodes",
    format: "Numerical",
    prompt: ["How many radial nodes do the 3p and 4d orbitals have?"],
    options: [
      { id: "a", label: "3p: 2; 4d: 2" },
      { id: "b", label: "3p: 1; 4d: 1" },
      { id: "c", label: "3p: 1; 4d: 2" },
      { id: "d", label: "3p: 0; 4d: 1" },
    ],
    correct: "b",
    explanation: "Radial nodes = n − l − 1: 3p → 3 − 1 − 1 = 1; 4d → 4 − 2 − 1 = 1. (Their angular nodes are 1 and 2.)",
  },
  {
    id: "electrons",
    format: "MCQ",
    prompt: ["What is the maximum number of electrons in the n = 3 shell?"],
    options: [
      { id: "a", label: "9" },
      { id: "b", label: "8" },
      { id: "c", label: "18" },
      { id: "d", label: "32" },
    ],
    correct: "c",
    explanation: "n² = 9 orbitals × 2 electrons each = 18. (8 is how many fill before 4s takes over, a lesson 2.7 subtlety.)",
  },
  {
    id: "name",
    format: "MCQ",
    prompt: ["An orbital has n = 4 and l = 2. It is a:"],
    options: [
      { id: "a", label: "4p orbital" },
      { id: "b", label: "4d orbital" },
      { id: "c", label: "2d orbital" },
      { id: "d", label: "4f orbital" },
    ],
    correct: "b",
    explanation: "l = 0, 1, 2, 3 → s, p, d, f; n gives the number in front: 4d.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): ψ² is the same in both lobes of a p orbital.", "Reason (R): The sign of ψ has no physical meaning."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true: squaring removes the sign. R is false: the sign matters whenever two orbitals overlap, as in bonding (same sign) and antibonding (opposite sign).",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Solve it by trial" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Quantum numbers" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
