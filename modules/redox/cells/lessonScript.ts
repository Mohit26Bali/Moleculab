import { galvanicCell } from "@/chem-engine/redox/electrode";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const DANIELL = galvanicCell("Zn", "Cu")!;
export const CU_AG = galvanicCell("Cu", "Ag")!;

/**
 * Illustrative: the zinc-in-copper-sulfate beaker warming by a few degrees is
 * illustrative (it depends on amounts); a single Daniell cell (1.1 V) can't
 * light a red LED (about 1.8 V), but two in series can.
 */
export const BENCH_METALS = ["Mg", "Al", "Zn", "Fe", "Ni", "Sn", "Pb", "Cu", "Ag", "Au"];

export type RoundId = "direction" | "bridge" | "emf" | "silver";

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
    id: "direction",
    title: "Which way do the electrons go?",
    question: "Zinc in zinc sulfate on one side, copper in copper sulfate on the other, joined by a wire and a salt bridge. Which way do electrons flow through the wire?",
    options: [
      { id: "zn", label: "From zinc to copper: zinc is oxidised (anode), Cu²⁺ is reduced (cathode)" },
      { id: "cu", label: "From copper to zinc" },
      { id: "none", label: "They don't: only ions move" },
    ],
    correct: "zn",
    actLabel: "Close the circuit",
    watching: "Current flowing…",
    runMs: 5000,
    explanation: {
      see: "The voltmeter reads 1.10 V. Over hours the zinc thins and copper builds up on the copper rod; the blue fades.",
      particles: "The same electron transfer as zinc dipped in copper sulfate, but the electrons are made to travel through the wire to reach the copper ions.",
      symbols: "Anode (−): Zn → Zn²⁺ + 2e⁻. Cathode (+): Cu²⁺ + 2e⁻ → Cu. Zn | Zn²⁺ ‖ Cu²⁺ | Cu. Oxidation at the anode, reduction at the cathode.",
    },
  },
  {
    id: "bridge",
    title: "Take away the salt bridge",
    question: "Lift the salt bridge out. What happens to the voltmeter?",
    options: [
      { id: "zero", label: "It drops to 0: without ions moving between the beakers, charge builds up and the current stops" },
      { id: "same", label: "Nothing: the electrons still have the wire" },
      { id: "up", label: "It rises: the solutions can't mix" },
    ],
    correct: "zero",
    actLabel: "Lift the bridge",
    watching: "Lifting…",
    runMs: 3500,
    explanation: {
      see: "The reading falls to 0.00 V. Put the bridge back: 1.10 V again.",
      particles: "Zinc ions pile up on one side and copper ions are used up on the other. Ions in the bridge (K⁺ and NO₃⁻) move to cancel those charges.",
      symbols: "The bridge completes the circuit with ions, not electrons: no electrons ever enter the solution or the bridge.",
    },
  },
  {
    id: "emf",
    title: "The voltage from a table",
    question: "Standard electrode potentials: E°(Zn²⁺/Zn) = −0.76 V, E°(Cu²⁺/Cu) = +0.34 V. What is E° for the cell?",
    options: [
      { id: "110", label: "1.10 V" },
      { id: "042", label: "0.42 V" },
      { id: "m110", label: "−1.10 V" },
    ],
    correct: "110",
    actLabel: "Read the table",
    watching: "Subtracting…",
    runMs: 3500,
    explanation: {
      see: "The meter agrees: 1.10 V (with 1 M solutions at 298 K).",
      particles: "Each E° measures how strongly a half-cell pulls electrons, against the standard hydrogen electrode (set at 0).",
      symbols: `E°cell = E°(cathode) − E°(anode) = 0.34 − (−0.76) = 1.10 V. ΔG° = −nFE° = −2 × 96 485 × 1.10 = ${DANIELL.dG.toFixed(0).replace("-", "−")} kJ mol⁻¹: negative, so the reaction goes (5.7).`,
    },
  },
  {
    id: "silver",
    title: "Swap in silver",
    question: "Now copper against silver: Cu | Cu²⁺ ‖ Ag⁺ | Ag, with E°(Ag⁺/Ag) = +0.80 V. What does the meter read, and which is the anode?",
    options: [
      { id: "cuanode", label: "0.46 V, and copper is now the anode" },
      { id: "agnode", label: "0.46 V, with silver as the anode" },
      { id: "114", label: "1.14 V, copper still the cathode" },
    ],
    correct: "cuanode",
    actLabel: "Build the cell",
    watching: "Measuring…",
    runMs: 4500,
    explanation: {
      see: `The meter reads ${CU_AG.emf.toFixed(2)} V; the electrons now flow out of the copper.`,
      particles: "Copper gives electrons to silver ions, just as zinc gave them to copper ions. Whether a metal is anode or cathode depends on its partner.",
      symbols: "E°cell = 0.80 − 0.34 = 0.46 V. Cu → Cu²⁺ + 2e⁻; 2Ag⁺ + 2e⁻ → 2Ag. 7.2's activity series is this E° table read from the top: the further apart two metals are, the bigger the voltage.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "emf",
    format: "Numerical",
    prompt: ["E°(Mg²⁺/Mg) = −2.36 V and E°(Ag⁺/Ag) = +0.80 V. E° for Mg | Mg²⁺ ‖ Ag⁺ | Ag is:"],
    options: [
      { id: "a", label: "3.16 V" },
      { id: "b", label: "1.56 V" },
      { id: "c", label: "−3.16 V" },
      { id: "d", label: "0.80 V" },
    ],
    correct: "a",
    explanation: "0.80 − (−2.36) = 3.16 V.",
  },
  {
    id: "cathode",
    format: "MCQ",
    prompt: ["In the cell Zn | Zn²⁺ ‖ Ag⁺ | Ag, the cathode is:"],
    options: [
      { id: "a", label: "The silver electrode, where Ag⁺ is reduced" },
      { id: "b", label: "The zinc electrode, where Zn is oxidised" },
      { id: "c", label: "The salt bridge" },
      { id: "d", label: "Whichever electrode is heavier" },
    ],
    correct: "a",
    explanation: "Reduction happens at the cathode; silver has the higher E°.",
  },
  {
    id: "bridge",
    format: "MCQ",
    prompt: ["The salt bridge in a galvanic cell:"],
    options: [
      { id: "a", label: "Lets ions move to keep both solutions electrically neutral" },
      { id: "b", label: "Carries electrons between the beakers" },
      { id: "c", label: "Supplies the reactants" },
      { id: "d", label: "Is only there to stop the solutions mixing" },
    ],
    correct: "a",
    explanation: "Electrons go through the wire; ions go through the bridge, completing the circuit.",
  },
  {
    id: "largest",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A Mg–Cu cell gives a larger voltage than a Zn–Cu cell.", "Reason (R): Magnesium is further above copper in the electrochemical series than zinc is."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: 0.34 − (−2.36) = 2.70 V against 1.10 V.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Heat or electricity" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Electrode processes" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
