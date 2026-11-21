import { TILE_METALS } from "@/chem-data/redox";
import { couple, displacementEquation, electronsTransferred, willDisplace } from "@/chem-engine/redox/electrode";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import type { Equation } from "@/chem-engine/basic-concepts/balance";

export { TILE_METALS };

/** "Cu + 2Ag⁺ → Cu²⁺ + 2Ag" */
export const prettyEquation = (eq: Equation) => {
  const side = (ts: Equation["reactants"]) => ts.map((t) => `${t.coefficient === 1 ? "" : t.coefficient}${formatFormula(t.formula)}`).join(" + ");
  return `${side(eq.reactants)} → ${side(eq.products)}`;
};

/** "Cu → Cu²⁺ + 2e⁻" and "Ag⁺ + e⁻ → Ag" */
export const halfEquations = (metalId: string, ionId: string) => {
  const m = couple(metalId);
  const n = couple(ionId);
  const e = (k: number) => (k === 1 ? "e⁻" : `${k}e⁻`);
  return {
    oxidation: `${formatFormula(m.metal)} → ${formatFormula(m.ion)} + ${e(m.n)}`,
    reduction: n.id === "H" ? "2H⁺ + 2e⁻ → H₂" : `${formatFormula(n.ion)} + ${e(n.n)} → ${formatFormula(n.metal)}`,
  };
};

export const SILVER = { eq: prettyEquation(displacementEquation("Cu", "Ag")), electrons: electronsTransferred("Cu", "Ag") };
export const ZN_CU = prettyEquation(displacementEquation("Zn", "Cu"));

/** How many of the other four ions each tile metal displaces. */
export const TILE_COUNTS = TILE_METALS.map((m) => ({ m, count: TILE_METALS.filter((i) => willDisplace(m, i)).length }));

/**
 * Fizz in dilute HCl (bubbles 0–1). FLAG: qualitative; magnesium vigorous,
 * zinc steady, iron slow when cold, copper and silver none.
 */
export const ACID_FIZZ: Record<string, number> = { Mg: 1, Zn: 0.45, Fe: 0.15, Cu: 0, Ag: 0 };

export type RoundId = "silver" | "reverse" | "rank" | "hydrogen";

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
    id: "silver",
    title: "The silver tree",
    question: "Hang a coil of copper wire in colourless silver nitrate solution. What grows, and why does the solution turn blue?",
    options: [
      { id: "ag", label: "Silver crystals: Ag⁺ ions take electrons from the copper, and the Cu²⁺ formed is blue" },
      { id: "cu", label: "Copper crystals grow, and the nitrate turns blue" },
      { id: "none", label: "Nothing grows; the copper just slowly dissolves" },
    ],
    correct: "ag",
    actLabel: "Hang the coil",
    watching: "Waiting an hour (sped up)…",
    runMs: 5500,
    explanation: {
      see: "Shiny, branching silver crystals spread from the wire; the solution turns pale blue.",
      particles: "Each copper atom at the surface gives two electrons and leaves as Cu²⁺; each Ag⁺ that takes one electron settles on the wire as a silver atom.",
      symbols: `Cu → Cu²⁺ + 2e⁻ (oxidation); Ag⁺ + e⁻ → Ag (reduction), twice. Overall: ${SILVER.eq}, ${SILVER.electrons} electrons per copper atom. Copper is the reducing agent; Ag⁺ the oxidising agent.`,
    },
  },
  {
    id: "reverse",
    title: "The other way round",
    question: "Zinc in copper sulfate gets a brown copper coat. What happens to a copper strip in zinc sulfate?",
    options: [
      { id: "nothing", label: "Nothing: copper can't give its electrons to Zn²⁺" },
      { id: "zinc", label: "Zinc coats the copper" },
      { id: "both", label: "Both metals dissolve" },
    ],
    correct: "nothing",
    actLabel: "Try both",
    watching: "Waiting…",
    runMs: 5000,
    explanation: {
      see: "Zinc in CuSO₄: brown copper coat, the blue fades. Copper in ZnSO₄: still clean after hours.",
      particles: "Zinc atoms give up electrons more readily than copper atoms. Copper ions grab electrons from zinc; zinc ions can't pull them off copper.",
      symbols: `${ZN_CU} goes; Cu + Zn²⁺ → no reaction. The competition for electrons has a winner, and it goes one way only.`,
    },
  },
  {
    id: "rank",
    title: "Rank the metals",
    question: "From the full tile, rank the five metals by how readily they give electrons, most readily first.",
    options: [
      { id: "right", label: "Mg > Zn > Fe > Cu > Ag" },
      { id: "reverse", label: "Ag > Cu > Fe > Zn > Mg" },
      { id: "muddle", label: "Cu > Ag > Fe > Zn > Mg" },
    ],
    correct: "right",
    actLabel: "Count the wells",
    watching: "Counting…",
    runMs: 4000,
    explanation: {
      see: `Magnesium reacts in 4 wells, zinc 3, iron 2, copper 1, silver none.`,
      particles: "A metal can hand electrons to the ions of any metal below it, never to one above.",
      symbols: "This is the activity (electrochemical) series. A metal displaces the ions of any metal below it from solution.",
    },
  },
  {
    id: "hydrogen",
    title: "Where is hydrogen?",
    question: "Strips of the five metals go into dilute hydrochloric acid. Which fizz, giving hydrogen?",
    options: [
      { id: "three", label: "Mg, Zn and Fe: they lie above hydrogen in the series" },
      { id: "all", label: "All five: acids dissolve every metal" },
      { id: "mg", label: "Only magnesium" },
    ],
    correct: "three",
    actLabel: "Into the acid",
    watching: "Fizzing…",
    runMs: 4500,
    explanation: {
      see: "Magnesium fizzes hard, zinc steadily, iron slowly. Copper and silver stay clean.",
      particles: "H⁺ ions take electrons from metals above hydrogen in the series, pairing up as H₂ molecules.",
      symbols: "Zn + 2H⁺ → Zn²⁺ + H₂. Hydrogen sits between iron and copper. The ranking matches the standard electrode potentials E° (shown), which 7.7 measures: the more negative, the more readily the metal gives electrons.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "which",
    format: "MCQ",
    prompt: ["Which of these reactions takes place?"],
    options: [
      { id: "a", label: "Fe + CuSO₄ → FeSO₄ + Cu" },
      { id: "b", label: "Cu + FeSO₄ → CuSO₄ + Fe" },
      { id: "c", label: "Ag + ZnSO₄ → Ag₂SO₄ + Zn" },
      { id: "d", label: "Cu + MgSO₄ → CuSO₄ + Mg" },
    ],
    correct: "a",
    explanation: "Iron is above copper in the series, so it gives electrons to Cu²⁺. The others put a lower metal against a higher metal's ions.",
  },
  {
    id: "order",
    format: "MCQ",
    prompt: ["Metal X displaces Y from a solution of Y's salt. Z displaces X. Y does not displace Z. The order, most reactive first, is:"],
    options: [
      { id: "a", label: "Z > X > Y" },
      { id: "b", label: "X > Y > Z" },
      { id: "c", label: "Y > X > Z" },
      { id: "d", label: "X > Z > Y" },
    ],
    correct: "a",
    explanation: "X above Y; Z above X; so Z > X > Y (and Y below Z agrees).",
  },
  {
    id: "silverMol",
    format: "Numerical",
    prompt: ["In the silver tree, 0.010 mol of copper dissolves. How many moles of silver are deposited?"],
    options: [
      { id: "a", label: "0.020 mol" },
      { id: "b", label: "0.010 mol" },
      { id: "c", label: "0.005 mol" },
      { id: "d", label: "0.040 mol" },
    ],
    correct: "a",
    explanation: "Cu + 2Ag⁺ → Cu²⁺ + 2Ag: each Cu gives two electrons, enough for two Ag⁺.",
  },
  {
    id: "reduced",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): In Zn + Cu²⁺ → Zn²⁺ + Cu, zinc is reduced.", "Reason (R): Zinc is the more reactive metal."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "d",
    explanation: "A is false: zinc loses electrons, so it is oxidised (it is the reducing agent). R is true.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Metals in each other's solutions" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The activity series" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
