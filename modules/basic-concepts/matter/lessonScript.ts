import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { DENSITY, WATER_HEATING, heatingCurve, steamVolumeL } from "@/chem-engine/basic-concepts/matter";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

// ── Heating 10 g of ice ──
export const ICE_G = 10;
export const CURVE = heatingCurve(WATER_HEATING, ICE_G, -20, 120);
const seg = (p: string) => CURVE.find((s) => s.phase === p)!;
export const MELT = seg("melting");
export const BOIL = seg("boiling");
/** The melting round runs from "all ice at 0 °C" to the liquid at 8 °C. */
export const MELT_RUN = { from: MELT.q0, to: MELT.q1 + ICE_G * WATER_HEATING.cLiquid * 8 };
/** The boiling round runs from water at 100 °C to all steam at 100 °C. */
export const BOIL_RUN = { from: BOIL.q0, to: BOIL.q1 };

// ── Steam ──
export const M_WATER = molarMass("H2O");
export const STEAM_L = steamVolumeL(1, M_WATER);
export const LIQUID_100_ML = 1 / DENSITY.water100C;
export const EXPANSION = (STEAM_L * 1000) / LIQUID_100_ML;
export const SPACING_FACTOR = Math.cbrt(EXPANSION);

// ── Ice vs water ──
export const ICE_CM3_PER_G = 1 / DENSITY.ice0C;
export const WATER_CM3_PER_G = 1 / DENSITY.water0C;
export const SUBMERGED = DENSITY.ice0C / DENSITY.water0C;

export type RoundId = "melt" | "boil" | "ice" | "air" | "split";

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
    id: "melt",
    title: "Melt the ice",
    question: "You heat a block of ice that is already at 0 °C. What happens to the water molecules as it melts?",
    options: [
      { id: "bigger", label: "They get bigger" },
      { id: "melt", label: "The molecules themselves melt" },
      { id: "faster", label: "They speed up, so the temperature rises" },
      { id: "loose", label: "They stay the same, but break free of the lattice and slide past each other" },
    ],
    correct: "loose",
    actLabel: "Heat the ice",
    watching: "Heating…",
    runMs: 5000,
    explanation: {
      see: "The ice melts, but the thermometer stays at 0 °C until the last of it has gone. Only then does the temperature rise.",
      particles: "The lattice comes apart; the size bar shows each molecule unchanged. They don't speed up while melting: the heat goes into loosening their hold on each other.",
      symbols: `H₂O(s) → H₂O(l): the formula doesn't change. On the heating curve, melting is the flat step: ${MELT.q1 - MELT.q0} J for ${ICE_G} g with no rise in temperature. After it, the slope is where the molecules do speed up.`,
    },
  },
  {
    id: "boil",
    title: "Boil it",
    question: "Keep heating until 1 g of water boils away at 100 °C. How much more room does it take up as steam?",
    options: [
      { id: "same", label: "About the same: it's the same molecules" },
      { id: "x2", label: "About twice as much" },
      { id: "x20", label: "About 20 times" },
      { id: "x1600", label: "About 1600 times" },
    ],
    correct: "x1600",
    actLabel: "Boil 1 g of water",
    watching: "Boiling…",
    runMs: 3500,
    explanation: {
      see: `About ${LIQUID_100_ML.toFixed(2)} mL of hot water becomes about ${STEAM_L.toFixed(2)} L of steam: a cube 1 cm across becomes one about ${SPACING_FACTOR.toFixed(0)} cm across.`,
      particles: `The lens had to zoom out to keep a few molecules in view. In steam they are about ${SPACING_FACTOR.toFixed(0)} times further apart than in the liquid, and fly freely.`,
      symbols: `n = 1 g ÷ ${M_WATER.toFixed(3)} g mol⁻¹ = ${(1 / M_WATER).toFixed(4)} mol; V = nRT/p = ${STEAM_L.toFixed(2)} L at 373 K and 1 atm. ${(STEAM_L * 1000).toFixed(0)} mL ÷ ${LIQUID_100_ML.toFixed(2)} mL ≈ ${EXPANSION.toFixed(0)} times. (You'll often see "1700×": that compares with 1 mL of cold water.)`,
    },
  },
  {
    id: "ice",
    title: "Ice or water?",
    question: "Ice and liquid water, both at 0 °C. In which are the molecules closer together?",
    options: [
      { id: "ice", label: "In ice: solids are always packed tighter" },
      { id: "liquid", label: "In liquid water" },
      { id: "same", label: "The same: it's the same substance at the same temperature" },
    ],
    correct: "liquid",
    actLabel: "Drop ice into water",
    watching: "Dropping…",
    runMs: 1800,
    explanation: {
      see: `The ice floats, with about ${(SUBMERGED * 100).toFixed(0)} % of it under the surface. Floating means it is less dense than the water. Lakes freeze from the top down for this reason.`,
      particles: "Ice's molecules are held in an open, honeycomb-like lattice (by hydrogen bonds, Unit 4). Melting collapses the open spaces, so the liquid packs tighter.",
      symbols: `1 g of ice takes ${ICE_CM3_PER_G.toFixed(3)} cm³; 1 g of water at 0 °C takes ${WATER_CM3_PER_G.toFixed(3)} cm³. Water is unusual: most solids are denser than their liquids.`,
    },
  },
  {
    id: "air",
    title: "What is air?",
    question: "Is air an element, a compound or a mixture?",
    options: [
      { id: "element", label: "An element" },
      { id: "compound", label: "A compound of nitrogen and oxygen" },
      { id: "mixture", label: "A mixture" },
    ],
    correct: "mixture",
    actLabel: "Zoom into air",
    watching: "Zooming in…",
    runMs: 1200,
    explanation: {
      see: "Air looks like one thing, the same everywhere, but its parts can be separated by a physical method: liquefy it and boil the parts off one by one (fractional distillation).",
      particles: "Several kinds of particle (N₂, O₂, Ar, …), each keeping its own identity and none bonded to another.",
      symbols: "No single formula fits air, and its composition varies a little from place to place. A compound has one formula and a fixed ratio; a mixture has neither.",
    },
  },
  {
    id: "split",
    title: "Can boiling split water?",
    question: "Water is made of hydrogen and oxygen. Can boiling pure water separate it into hydrogen gas and oxygen gas?",
    options: [
      { id: "yes", label: "Yes: boiling breaks it apart" },
      { id: "no", label: "No: that takes a chemical change, such as electrolysis" },
      { id: "some", label: "Partly: some of the steam is hydrogen" },
    ],
    correct: "no",
    actLabel: "Boil some, electrolyse some",
    watching: "Boiling and electrolysing…",
    runMs: 2600,
    explanation: {
      see: "Steam condenses back to plain water. Electrolysis, instead, gives two gases in a 2 : 1 ratio by volume: hydrogen and oxygen.",
      particles: "Boiling only moves whole H₂O molecules apart. In electrolysis the atoms themselves regroup into H₂ and O₂.",
      symbols: "H₂O(l) → H₂O(g) is a physical change. 2H₂O(l) → 2H₂(g) + O₂(g) is a chemical change: new substances. A compound can only be split by a chemical change.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "compound",
    format: "MCQ",
    prompt: ["Which of these is a compound?"],
    options: [
      { id: "a", label: "Oxygen, O₂" },
      { id: "b", label: "Sodium chloride, NaCl" },
      { id: "c", label: "Brass" },
      { id: "d", label: "Air" },
    ],
    correct: "b",
    explanation: "NaCl is two elements chemically combined in a fixed ratio. O₂ is an element (one kind of atom, even though it forms molecules); brass and air are mixtures.",
  },
  {
    id: "hetero",
    format: "MCQ",
    prompt: ["Which of these is a heterogeneous mixture?"],
    options: [
      { id: "a", label: "Sugar dissolved in water" },
      { id: "b", label: "Brass" },
      { id: "c", label: "Sand in water" },
      { id: "d", label: "Oxygen" },
    ],
    correct: "c",
    explanation: "You can see the sand grains: the composition isn't the same throughout. Sugar solution and brass are homogeneous mixtures; oxygen is an element.",
  },
  {
    id: "ozone",
    format: "MCQ",
    prompt: ["Ozone, O₃, is:"],
    options: [
      { id: "a", label: "An element" },
      { id: "b", label: "A compound, because each molecule has three atoms" },
      { id: "c", label: "A mixture of O and O₂" },
      { id: "d", label: "A homogeneous mixture" },
    ],
    correct: "a",
    explanation: "Every atom in it is oxygen, so it's an element. A molecule with several atoms is a compound only when they are atoms of different elements.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): A compound has properties different from those of the elements it contains.",
      "Reason (R): In a compound, the elements are chemically combined in a fixed ratio by mass.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: sodium (a reactive metal) and chlorine (a poisonous gas) combine into table salt. Combining makes a new substance with its own properties.",
  },
  {
    id: "plateau",
    format: "MCQ",
    prompt: ["While water boils at 100 °C, its temperature stays the same even though heat is still being supplied. The heat is used to:"],
    options: [
      { id: "a", label: "break the O–H bonds inside the molecules" },
      { id: "b", label: "pull the molecules apart from each other, into the gas" },
      { id: "c", label: "make the molecules move faster" },
      { id: "d", label: "make the molecules bigger" },
    ],
    correct: "b",
    explanation: "During a change of state the heat overcomes the attractions between molecules. The molecules themselves are untouched (steam is still H₂O), and their average speed is constant while the temperature is.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Zoom in" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Sort it out" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

export const JARS = ["copper", "water", "air"] as const;

/** What the symbols pane says about each starting jar. */
export const JAR_SYMBOLS: Record<(typeof JARS)[number], { formula: string; says: string }> = {
  copper: { formula: "Cu", says: "Atoms of one element, packed in a lattice." },
  water: { formula: "H₂O", says: "Molecules, each 2 H atoms joined to 1 O atom: always that ratio." },
  air: { formula: "N₂ + O₂ + Ar + …", says: "Several substances side by side, not joined to each other." },
};
