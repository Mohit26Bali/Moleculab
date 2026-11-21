import { DIATOMIC, DIOXYGEN_PM } from "@/chem-data/bonds";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export type RoundId = "h2" | "he2" | "o2" | "n2o2" | "ions";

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
    id: "h2",
    title: "Two orbitals in, two out",
    question: "The 1s orbitals of two H atoms combine into molecular orbitals spread over both nuclei. How many molecular orbitals do they make?",
    options: [
      { id: "two", label: "Two: a bonding one, lower in energy, and an antibonding one, higher" },
      { id: "one", label: "One: the two orbitals merge into a single orbital" },
      { id: "four", label: "Four: each orbital holds two electrons, so four" },
    ],
    correct: "two",
    actLabel: "Combine the orbitals",
    watching: "Adding and subtracting the waves…",
    runMs: 4500,
    explanation: {
      see: "In phase, the waves add and build up density between the nuclei. Out of phase, they cancel there, leaving a node.",
      particles: "Electrons between the nuclei pull both nuclei together: bonding (σ1s), lower energy. Electrons kept off the axis between them let the nuclei repel: antibonding (σ*1s), higher energy.",
      symbols: "As many MOs come out as atomic orbitals go in (LCAO). H₂: (σ1s)², bond order ½(2 − 0) = 1.",
    },
  },
  {
    id: "he2",
    title: "Does He₂ exist?",
    question: "He₂ would have four electrons in the same two molecular orbitals. Does it form a bond?",
    options: [
      { id: "no", label: "No: two bonding and two antibonding electrons cancel, so bond order 0" },
      { id: "yes", label: "Yes: four electrons shared makes a double bond" },
      { id: "weak", label: "Yes, a single bond, since He has two electrons each" },
    ],
    correct: "no",
    actLabel: "Fill the diagram",
    watching: "Placing four electrons…",
    runMs: 3600,
    explanation: {
      see: "Two arrows in σ1s, two in σ*1s.",
      particles: "Antibonding electrons undo bonding ones (in fact a little more). Nothing holds the atoms together.",
      symbols: "He₂: (σ1s)² (σ*1s)², bond order ½(2 − 2) = 0. Helium is a monatomic gas.",
    },
  },
  {
    id: "o2",
    title: "Why oxygen is magnetic",
    question: "O₂ has 16 electrons. Fill its MO diagram: how many electrons end up unpaired?",
    options: [
      { id: "two", label: "Two: one in each π*2p orbital" },
      { id: "zero", label: "None: 16 is even, so they all pair" },
      { id: "four", label: "Four" },
    ],
    correct: "two",
    actLabel: "Fill O₂",
    watching: "Aufbau, Pauli, Hund…",
    runMs: 6000,
    explanation: {
      see: "The last two electrons go one into each π*2p orbital, with parallel spins. Two unpaired electrons: O₂ is attracted into a magnetic field.",
      particles: "π*2px and π*2py have equal energy, so Hund's rule (lesson 2.7) puts one electron in each before pairing.",
      symbols: "O₂: KK (σ2s)² (σ*2s)² (σ2pz)² (π2px² = π2py²) (π*2px¹ = π*2py¹). Bond order ½(10 − 6) = 2: still a double bond, as Lewis said, but now paramagnetic.",
    },
  },
  {
    id: "n2o2",
    title: "N₂ against O₂",
    question: "Compare N₂ (14 electrons) and O₂. Which has the higher bond order, and which is magnetic?",
    options: [
      { id: "n2", label: "N₂ has bond order 3 and is diamagnetic; O₂ has 2 and is paramagnetic" },
      { id: "o2", label: "O₂ has the higher bond order; N₂ is paramagnetic" },
      { id: "same", label: "Both bond order 3; neither magnetic" },
    ],
    correct: "n2",
    actLabel: "Compare the diagrams",
    watching: "Filling N₂ and O₂…",
    runMs: 4000,
    explanation: {
      see: `N₂: ${DIATOMIC.N2.kJ} kJ mol⁻¹, ${DIATOMIC.N2.pm} pm. O₂: ${DIATOMIC.O2.kJ} kJ mol⁻¹, ${DIATOMIC.O2.pm} pm. Higher bond order, stronger and shorter bond.`,
      particles: "O₂'s two extra electrons go into antibonding π*, which lowers the bond order. Notice too that σ2p and π2p swap places: for N₂ and lighter, 2s and 2p orbitals mix and push σ2p up (NCERT draws both orders).",
      symbols: "N₂: KK (σ2s)² (σ*2s)² (π2px² = π2py²) (σ2pz)², bond order ½(8 − 2) = 3, all paired.",
    },
  },
  {
    id: "ions",
    title: "O₂⁺, O₂, O₂⁻",
    question: "Remove an electron from O₂ to make O₂⁺, or add one to make O₂⁻. Arrange O₂⁺, O₂ and O₂⁻ by bond length, shortest first.",
    options: [
      { id: "plus", label: "O₂⁺ < O₂ < O₂⁻: removing an antibonding electron strengthens the bond" },
      { id: "minus", label: "O₂⁻ < O₂ < O₂⁺: more electrons, stronger bond" },
      { id: "same", label: "All the same: the nuclei don't change" },
    ],
    correct: "plus",
    actLabel: "Fill the three",
    watching: "O₂⁺, then O₂, then O₂⁻…",
    runMs: 4500,
    explanation: {
      see: `O₂⁺ ${DIOXYGEN_PM["O2+"]} pm, O₂ ${DIOXYGEN_PM.O2} pm, O₂⁻ ${DIOXYGEN_PM["O2-"]} pm (data-book values).`,
      particles: "The electron that changes is in π*, which is antibonding. Taking it away raises the bond order; adding one lowers it.",
      symbols: "Bond orders 2.5, 2, 1.5 (and O₂²⁻, the peroxide ion, 1). All three are paramagnetic; O₂²⁻ is not.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "n2plus",
    format: "MCQ",
    prompt: ["What is the bond order of N₂⁺, and is it paramagnetic?"],
    options: [
      { id: "a", label: "2.5, paramagnetic" },
      { id: "b", label: "3, diamagnetic" },
      { id: "c", label: "2.5, diamagnetic" },
      { id: "d", label: "3.5, paramagnetic" },
    ],
    correct: "a",
    explanation: "One electron fewer than N₂, taken from bonding σ2pz: ½(7 − 2) = 2.5, with one unpaired electron.",
  },
  {
    id: "he2",
    format: "MCQ",
    prompt: ["Why does He₂ not exist?"],
    options: [
      { id: "a", label: "It has equal numbers of bonding and antibonding electrons, so its bond order is 0" },
      { id: "b", label: "Helium has no electrons to share" },
      { id: "c", label: "Its bond order is 1, too weak to survive" },
      { id: "d", label: "Helium atoms are too small to overlap" },
    ],
    correct: "a",
    explanation: "(σ1s)² (σ*1s)²: ½(2 − 2) = 0.",
  },
  {
    id: "order",
    format: "MCQ",
    prompt: ["Arrange O₂, O₂⁺, O₂⁻ and O₂²⁻ in decreasing order of bond order."],
    options: [
      { id: "a", label: "O₂⁺ > O₂ > O₂⁻ > O₂²⁻" },
      { id: "b", label: "O₂²⁻ > O₂⁻ > O₂ > O₂⁺" },
      { id: "c", label: "O₂ > O₂⁺ > O₂⁻ > O₂²⁻" },
      { id: "d", label: "All equal to 2" },
    ],
    correct: "a",
    explanation: "2.5, 2, 1.5, 1: each added electron goes into π*.",
  },
  {
    id: "para",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): O₂ is paramagnetic.", "Reason (R): O₂ has two unpaired electrons, one in each π*2p orbital."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A. The Lewis structure O=O can't show this.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A magnet and a liquid" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "MO theory" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
