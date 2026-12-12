import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { compose, from100g, warmed } from "@/chem-engine/solutions/composition";
import { SALINE_W_V_PERCENT, SEA_WATER, SOLUTION_TYPES } from "@/chem-data/solutions";
import type { CheckQuestion, Option } from "@/components/lesson/types";

export const M = {
  glycol: molarMass("C2H6O2"),
  water: molarMass("H2O"),
  glucose: molarMass("C6H12O6"),
  NaCl: molarMass("NaCl"),
  benzene: molarMass("C6H6"),
  CCl4: molarMass("CCl4"),
  urea: molarMass("CH4N2O"),
  KI: molarMass("KI"),
};

/** NCERT Example 1.1: 20 % ethylene glycol by mass (100 g: 20 g glycol, 80 g water). */
export const ANTIFREEZE = compose({ ...from100g(20), soluteM: M.glycol, solventM: M.water, density: 1.024 });
/** Out of 100 molecules, how many are glycol. */
export const GLYCOL_PER_100 = Math.round(ANTIFREEZE.xSolute * 100);

/** Normal saline: 0.9 g NaCl per 100 mL of solution (density ≈ 1.005 g mL⁻¹). */
export const SALINE = compose({ soluteG: SALINE_W_V_PERCENT, solventG: 100 * 1.005 - SALINE_W_V_PERCENT, soluteM: M.NaCl, solventM: M.water, density: 1.005 });

/**
 * A 0.50 M glucose solution (90.08 g per litre; density ≈ 1.031 g mL⁻¹, an
 * estimate from glucose's partial volume of about 0.62 mL g⁻¹) warmed from 25
 * to 50 °C, taking the solution to expand like water: 0.91 % (0.99705 → 0.98804 g mL⁻¹).
 */
export const GLUCOSE_25 = compose({ soluteG: 90.08, solventG: 1031 - 90.08, soluteM: M.glucose, solventM: M.water, density: 1.031 });
export const EXPANSION = 0.99705 / 0.98804 - 1;
export const GLUCOSE_50 = warmed(GLUCOSE_25, EXPANSION);

/** Sea water O₂ (NCERT 1.2): 6 × 10⁻³ g in a 1030 g litre. */
export const SEA_PPM = (SEA_WATER.o2G / SEA_WATER.massG) * 1e6;

// ── NCERT intext questions 1.1, 1.2, 1.4, 1.5 for the check step ──
const q11 = (22 / (22 + 122)) * 100;
const q12 = compose({ ...from100g(30), soluteM: M.benzene, solventM: M.CCl4 }).xSolute;
/** Intext 1.4: urea for 2.5 kg of 0.25 mol kg⁻¹ solution. Per kg of water: 0.25 mol urea; the solution is 1000 + 0.25 M g. */
const q14 = (2500 * 0.25 * M.urea) / (1000 + 0.25 * M.urea);
const ki = compose({ ...from100g(20), soluteM: M.KI, solventM: M.water, density: 1.202 });

export type RoundId = "molecules" | "warm" | "ppm" | "palladium";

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

const f = (x: number, d = 3) => x.toFixed(d);

export const ROUNDS: Round[] = [
  {
    id: "molecules",
    title: "20 % by mass",
    question: "The antifreeze is 20 % ethylene glycol by mass. Out of every 100 molecules in it, about how many are glycol?",
    options: [
      { id: "seven", label: "About 7" },
      { id: "twenty", label: "20, as the label says" },
      { id: "twentyfive", label: "25: 20 g of glycol to 80 g of water is 1 : 4" },
    ],
    correct: "seven",
    actLabel: "Count the molecules",
    watching: "Counting…",
    runMs: 4000,
    explanation: {
      see: "The bottle says 20 %, and 20 % of the mass is glycol. But a glycol molecule weighs 62 u and a water molecule 18 u.",
      particles: `In 100 g: ${f(ANTIFREEZE.soluteMol)} mol glycol and ${f(ANTIFREEZE.solventMol, 2)} mol water. Heavy glycol molecules are few: about ${GLYCOL_PER_100} in every 100.`,
      symbols: `x(glycol) = ${f(ANTIFREEZE.soluteMol)} ÷ (${f(ANTIFREEZE.soluteMol)} + ${f(ANTIFREEZE.solventMol)}) = ${f(ANTIFREEZE.xSolute)}; x(water) = ${f(ANTIFREEZE.xSolvent)}. They add to 1 (NCERT Example 1.1: 0.068).`,
    },
  },
  {
    id: "warm",
    title: "Warm it",
    question: "A flask of 0.50 M glucose is warmed from 25 °C to 50 °C. Nothing evaporates. What happens to its molarity and its molality?",
    options: [
      { id: "molarity", label: "Molarity falls a little; molality stays the same" },
      { id: "both", label: "Both stay the same: no glucose was added or lost" },
      { id: "molality", label: "Molality falls; molarity stays the same" },
    ],
    correct: "molarity",
    actLabel: "Warm the flask",
    watching: "Warming…",
    runMs: 4500,
    explanation: {
      see: "The liquid climbs about 1 % up the neck of the flask: same glucose, same water, a bigger volume.",
      particles: "Warm molecules jostle further apart. The count of glucose molecules and of water molecules doesn't change, only the space they fill.",
      symbols: `Molarity (per litre of solution): ${f(GLUCOSE_25.molarity!)} → ${f(GLUCOSE_50.molarity!)} mol L⁻¹. Molality (per kg of solvent): ${f(GLUCOSE_25.molality)} → ${f(GLUCOSE_50.molality)} mol kg⁻¹. Mass %, ppm, mole fraction and molality don't depend on temperature; molarity does.`,
    },
  },
  {
    id: "ppm",
    title: "Oxygen for the fish",
    question: "A litre of sea water weighs 1030 g and holds about 6 mg of dissolved oxygen. How would you write that?",
    options: [
      { id: "ppm", label: "About 5.8 ppm (parts per million by mass)" },
      { id: "percent", label: "About 0.6 %" },
      { id: "ppm6000", label: "About 6000 ppm" },
    ],
    correct: "ppm",
    actLabel: "Weigh it out",
    watching: "Weighing…",
    runMs: 3500,
    explanation: {
      see: "6 mg of oxygen in a kilogram of water: far too little for a percentage to be useful.",
      particles: "About 1 O₂ molecule for every 300 000 water molecules, yet it keeps fish and corals alive.",
      symbols: `ppm = mass of O₂ ÷ mass of solution × 10⁶ = 0.006 ÷ 1030 × 10⁶ = ${SEA_PPM.toFixed(1)} ppm (= 0.00058 %). Pollutants in water and air are quoted the same way.`,
    },
  },
  {
    id: "palladium",
    title: "A metal that drinks hydrogen",
    question: "A strip of palladium soaks up hydrogen gas and stays a shiny, uniform metal. What is it now?",
    options: [
      { id: "solid", label: "A solid solution: hydrogen (solute) dissolved in palladium (solvent)" },
      { id: "mixture", label: "Not a solution: a gas can't dissolve in a solid" },
      { id: "gas", label: "A gaseous solution, since the solute is a gas" },
    ],
    correct: "solid",
    actLabel: "Fill the palladium",
    watching: "Hydrogen soaking in…",
    runMs: 4500,
    explanation: {
      see: "The metal swells slightly but looks the same all through: one phase, uniform composition.",
      particles: "Tiny hydrogen atoms tuck into the gaps between palladium atoms.",
      symbols: "The solvent decides the state of the solution. Palladium is the solvent and is solid, so this is a solid solution of a gas (NCERT Table 1.1). Amalgams (mercury in sodium) and copper in gold are solid solutions too.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "masspercent",
    format: "Numerical (NCERT intext 1.1)",
    prompt: ["22 g of benzene is dissolved in 122 g of carbon tetrachloride. What is the mass percentage of benzene?"],
    options: [
      { id: "a", label: `${q11.toFixed(1)} %` },
      { id: "b", label: "18.0 %" },
      { id: "c", label: "22.0 %" },
      { id: "d", label: "84.7 %" },
    ],
    correct: "a",
    explanation: `22 ÷ (22 + 122) × 100 = ${q11.toFixed(2)} %; carbon tetrachloride is the other ${(100 - q11).toFixed(2)} %. 18.0 % divides by the solvent's mass, not the solution's.`,
  },
  {
    id: "molefraction",
    format: "Numerical (NCERT intext 1.2)",
    prompt: ["A solution is 30 % benzene by mass in carbon tetrachloride. What is the mole fraction of benzene?"],
    options: [
      { id: "a", label: "0.300" },
      { id: "b", label: q12.toFixed(3) },
      { id: "c", label: "0.429" },
      { id: "d", label: "0.700" },
    ],
    correct: "b",
    explanation: `In 100 g: 30 ÷ ${M.benzene.toFixed(1)} = ${(30 / M.benzene).toFixed(3)} mol benzene, 70 ÷ ${M.CCl4.toFixed(1)} = ${(70 / M.CCl4).toFixed(3)} mol CCl₄. x = ${q12.toFixed(3)}. Benzene's molecules are lighter, so its share by number is bigger than by mass.`,
  },
  {
    id: "urea",
    format: "Numerical (NCERT intext 1.4)",
    prompt: ["What mass of urea (NH₂CONH₂) is needed to make 2.5 kg of a 0.25 molal aqueous solution?"],
    options: [
      { id: "a", label: "37.5 g" },
      { id: "b", label: `${q14.toFixed(1)} g` },
      { id: "c", label: "15.0 g" },
      { id: "d", label: "150 g" },
    ],
    correct: "b",
    explanation: `Per kg of water: 0.25 mol × ${M.urea.toFixed(2)} = ${(0.25 * M.urea).toFixed(2)} g urea, ${(1000 + 0.25 * M.urea).toFixed(2)} g of solution. Scale to 2500 g: ${q14.toFixed(1)} g. 37.5 g forgets that the 2.5 kg includes the urea.`,
  },
  {
    id: "temperature",
    format: "MCQ",
    prompt: ["Which way of stating concentration changes when a solution is warmed?"],
    options: [
      { id: "a", label: "Molality" },
      { id: "b", label: "Mole fraction" },
      { id: "c", label: "Molarity" },
      { id: "d", label: "Mass percentage" },
    ],
    correct: "c",
    explanation: "Molarity counts per litre of solution, and volume grows on warming. The others use masses or amounts, which don't change.",
  },
  {
    id: "ki",
    format: "Numerical (NCERT intext 1.5)",
    prompt: ["20 % (mass/mass) aqueous KI has a density of 1.202 g mL⁻¹. What is its molality?"],
    options: [
      { id: "a", label: `${ki.molality.toFixed(2)} mol kg⁻¹` },
      { id: "b", label: `${ki.molarity!.toFixed(2)} mol kg⁻¹` },
      { id: "c", label: "1.20 mol kg⁻¹" },
      { id: "d", label: "0.0264 mol kg⁻¹" },
    ],
    correct: "a",
    explanation: `100 g holds 20 g KI (${ki.soluteMol.toFixed(4)} mol) in 80 g water: m = ${ki.molality.toFixed(2)} mol kg⁻¹. With the density, the 100 g fills ${ki.solutionMl!.toFixed(1)} mL, so M = ${ki.molarity!.toFixed(2)} mol L⁻¹; and x(KI) = ${ki.xSolute.toFixed(4)}.`,
  },
];

export const TYPES = SOLUTION_TYPES;

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Antifreeze and a saline drip" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Seven ways to say how much" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** Bench solutes. */
export const BENCH_SOLUTES = [
  { id: "glucose", name: "glucose", formula: "C6H12O6" },
  { id: "NaCl", name: "sodium chloride", formula: "NaCl" },
  { id: "urea", name: "urea", formula: "CH4N2O" },
  { id: "glycol", name: "ethylene glycol", formula: "C2H6O2" },
] as const;
