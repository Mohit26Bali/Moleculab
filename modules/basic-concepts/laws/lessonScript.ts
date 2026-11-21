import { balanceEquation, type Equation } from "@/chem-engine/basic-concepts/balance";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { elementMass, gasVolumesFrom, massesFrom } from "@/chem-engine/basic-concepts/stoichiometry";
import type { LensSpecies } from "@/components/chem/reactionLayout";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

function balanced(text: string): Equation {
  const r = balanceEquation(text);
  if (!r.ok) throw new Error(r.message);
  return r.equation;
}

export const EQ = {
  mg: balanced("Mg + O2 -> MgO"),
  wax: balanced("C25H52 + O2 -> CO2 + H2O"),
  water: balanced("H2O -> H2 + O2"),
  steam: balanced("H2 + O2 -> H2O"),
  hcl: balanced("H2 + Cl2 -> HCl"),
  nh3: balanced("N2 + H2 -> NH3"),
};

// ── Round 1: magnesium in an open crucible ──
export const CRUCIBLE_G = 25.0;
export const MG_G = 2.4;
export const MG_BURN = massesFrom(EQ.mg, "Mg", MG_G);

// ── Round 2: a candle ──
export const CANDLE_G = 30.0;
export const WAX_BURNED_G = 0.5;
export const WAX_BURN = massesFrom(EQ.wax, "C25H52", WAX_BURNED_G);

// ── Round 3: sealed flasks ──
export const SEALED = { mgFlask: 152.4, candleFlask: 180.0 };

// ── Round 4: two water samples ──
export const WATER_SAMPLES = [9.0, 4.5].map((g, i) => ({
  label: i === 0 ? "River water (purified)" : "Water made in the lab",
  massG: g,
  h: elementMass("H2O", "H", g),
  o: elementMass("H2O", "O", g),
}));

// ── Round 5: H2O vs H2O2, each holding one mole of H2's worth of hydrogen ──
export const PAIR = ["H2O", "H2O2"].map((formula) => {
  const sample = molarMass(formula);
  return { formula, sample, h: elementMass(formula, "H", sample), o: elementMass(formula, "O", sample) };
});

// ── Round 6: gas syringes ──
export const H2_ML = 20;
export const STEAM_VOLUMES = gasVolumesFrom(EQ.steam, "H2", H2_ML);

export type ExperimentId = "mg" | "candle" | "sealed" | "water" | "pair" | "gas" | "dalton";

export interface Round {
  id: ExperimentId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  explanation: { see: string; particles: string; symbols: string };
}

const f3 = (x: number) => x.toFixed(3);

export const ROUNDS: Round[] = [
  {
    id: "mg",
    title: "Burning magnesium",
    question: `A ${MG_G.toFixed(1)} g strip of magnesium ribbon sits in an open crucible on the balance. You light it, and it burns with a dazzling white flame. Afterwards, will the balance read more, less or the same?`,
    options: [
      { id: "more", label: "More" },
      { id: "less", label: "Less" },
      { id: "same", label: "The same" },
    ],
    correct: "more",
    actLabel: "Light the ribbon",
    watching: "Burning…",
    explanation: {
      see: `The reading rose from ${f3(CRUCIBLE_G + MG_G)} g to ${f3(CRUCIBLE_G + MG_BURN.MgO)} g, and the grey ribbon became white powder.`,
      particles: `Oxygen molecules came in from the air and joined the magnesium atoms. No atom appeared from nowhere: the extra ${f3(MG_BURN.O2)} g is oxygen that was already in the air.`,
      symbols: `2Mg + O₂ → 2MgO: ${f3(MG_G)} g Mg + ${f3(MG_BURN.O2)} g O₂ = ${f3(MG_BURN.MgO)} g MgO.`,
    },
  },
  {
    id: "candle",
    title: "Burning a candle",
    question: "Now a candle on the balance. It burns for a while. Afterwards, will the balance read more, less or the same?",
    options: [
      { id: "more", label: "More" },
      { id: "less", label: "Less" },
      { id: "same", label: "The same" },
    ],
    correct: "less",
    actLabel: "Light the candle",
    watching: "Burning…",
    explanation: {
      see: `${f3(CANDLE_G)} g → ${f3(CANDLE_G - WAX_BURNED_G)} g: the candle lost ${f3(WAX_BURNED_G)} g.`,
      particles: "Wax and oxygen atoms regrouped into CO₂ and H₂O, gases that floated out of view and off the balance. The atoms didn't vanish; they left.",
      symbols: `C₂₅H₅₂ + 38 O₂ → 25 CO₂ + 26 H₂O: ${f3(WAX_BURNED_G)} g wax + ${f3(WAX_BURN.O2)} g O₂ = ${f3(WAX_BURN.CO2)} g CO₂ + ${f3(WAX_BURN.H2O)} g H₂O. The products actually weigh more than the wax: they just aren't on the balance.`,
    },
  },
  {
    id: "sealed",
    title: "Sealed flasks",
    question: "Repeat both experiments inside sealed flasks on the balance (enough air inside for each to burn). What happens to the two readings?",
    options: [
      { id: "split", label: "Magnesium flask heavier, candle flask lighter (as before)" },
      { id: "same", label: "Both stay exactly the same" },
      { id: "heavier", label: "Both get heavier" },
      { id: "lighter", label: "Both get lighter" },
    ],
    correct: "same",
    actLabel: "Seal, then burn",
    watching: "Burning inside the sealed flasks…",
    explanation: {
      see: `Neither reading moved: ${f3(SEALED.mgFlask)} g and ${f3(SEALED.candleFlask)} g, before and after.`,
      particles: "Sealed in, the oxygen was already inside and the products couldn't escape. Every atom stayed on the balance, just rearranged.",
      symbols: "Law of conservation of mass: in a chemical reaction matter is neither created nor destroyed, so the total mass of the reactants equals the total mass of the products. Rounds 1 and 2 only seemed to break it because they were open.",
    },
  },
  {
    id: "water",
    title: "Two water samples",
    question: `Two water samples, from different sources and of different sizes, are each broken down into hydrogen and oxygen: ${WATER_SAMPLES.map((s) => `${s.label.toLowerCase()}, ${s.massG.toFixed(1)} g`).join("; ")}. Will the mass ratio of hydrogen to oxygen differ?`,
    options: [
      { id: "source", label: "Yes, different sources give different ratios" },
      { id: "size", label: "Yes, the bigger sample has more oxygen per gram of hydrogen" },
      { id: "same", label: "No, it's always the same ratio" },
    ],
    correct: "same",
    actLabel: "Decompose both samples",
    watching: "Splitting the water…",
    explanation: {
      see: WATER_SAMPLES.map((s) => `${s.massG.toFixed(1)} g gave ${f3(s.h)} g H and ${f3(s.o)} g O`).join("; ") + ": different amounts, the same 1 : 7.94 ratio.",
      particles: "Every molecule in both samples is H₂O: two H atoms and one O atom, always. A fixed recipe per molecule means a fixed ratio by mass.",
      symbols: "Law of definite proportions: a given compound always contains exactly the same proportion of elements by mass, whatever its source. H : O = 2.016 : 15.999 = 1 : 7.94.",
    },
  },
  {
    id: "pair",
    title: "Water vs hydrogen peroxide",
    question: "Water (H₂O) and hydrogen peroxide (H₂O₂) contain only hydrogen and oxygen. Take a sample of each containing the same mass of hydrogen, 2.016 g. How do their masses of oxygen compare?",
    options: [
      { id: "equal", label: "Equal" },
      { id: "1:2", label: "In the ratio 1 : 2" },
      { id: "1:1.5", label: "In the ratio 1 : 1.5" },
      { id: "none", label: "No simple ratio" },
    ],
    correct: "1:2",
    actLabel: "Decompose both",
    watching: "Weighing the oxygen from each…",
    explanation: {
      see: `The same ${f3(PAIR[0].h)} g of hydrogen came with ${f3(PAIR[0].o)} g of oxygen in the water but ${f3(PAIR[1].o)} g in the peroxide.`,
      particles: "For every two H atoms, water has one O atom and hydrogen peroxide has two. Whole atoms can only give whole-number ratios.",
      symbols: `Law of multiple proportions: when two elements form more than one compound, the masses of one that combine with a fixed mass of the other are in a simple whole-number ratio. ${f3(PAIR[0].o)} : ${f3(PAIR[1].o)} = 1 : 2.`,
    },
  },
  {
    id: "gas",
    title: "Gas volumes",
    question: `Gas syringes at the same temperature and pressure (kept above 100 °C so the water stays a gas): ${H2_ML} mL of hydrogen reacts completely with ${STEAM_VOLUMES.O2} mL of oxygen. How much steam forms?`,
    options: [
      { id: "30", label: "30 mL" },
      { id: "20", label: "20 mL" },
      { id: "10", label: "10 mL" },
      { id: "15", label: "15 mL" },
    ],
    correct: String(STEAM_VOLUMES.H2O),
    actLabel: "Spark the mixture",
    watching: "Reacting…",
    explanation: {
      see: `${H2_ML} mL + ${STEAM_VOLUMES.O2} mL gave ${STEAM_VOLUMES.H2O} mL of steam, not ${H2_ML + STEAM_VOLUMES.O2}.`,
      particles: "In the lens, 4 H₂ + 2 O₂ became 4 H₂O: six particles became four, so the gas takes up less room. (Whether hydrogen and oxygen really come in pairs is the next question.)",
      symbols: `Gay-Lussac's law of gaseous volumes: gases combine, and form gaseous products, in simple whole-number ratios by volume at the same temperature and pressure. H₂ : O₂ : H₂O = ${H2_ML} : ${STEAM_VOLUMES.O2} : ${STEAM_VOLUMES.H2O} = 2 : 1 : 2.`,
    },
  },
  {
    id: "dalton",
    title: "Dalton's puzzle",
    question:
      "Suppose equal volumes of gas hold equal numbers of particles, and that hydrogen and oxygen are made of single atoms (as Dalton thought). Can 2 volumes of hydrogen and 1 volume of oxygen really make 2 volumes of steam?",
    options: [
      { id: "yes", label: "Yes, easily" },
      { id: "half", label: "No: each steam particle would need half an oxygen atom" },
      { id: "cool", label: "Only if the steam is cooled" },
    ],
    correct: "half",
    actLabel: "Try it with single atoms",
    watching: "Trying single atoms… then Avogadro's idea…",
    explanation: {
      see: "But 2 volumes + 1 volume really does give 2 volumes of steam (round 6), so something in the assumptions must be wrong.",
      particles: "With single atoms, 2 O atoms must supply 4 steam particles, so each O would have to split in two, and Dalton's atoms can't. With molecules it works: 2 O₂ hold 4 O atoms, one for each of the 4 H₂O.",
      symbols: "Avogadro's law: equal volumes of all gases at the same temperature and pressure contain equal numbers of molecules. Hydrogen and oxygen gases are made of diatomic molecules, H₂ and O₂.",
    },
  },
];

/** What the particle lens shows for each experiment (counts drawn to scale with the equations). */
export function lensFor(id: ExperimentId, open: boolean): { reactants: LensSpecies[]; products: LensSpecies[]; caption: string } {
  switch (id) {
    case "mg":
      return {
        reactants: [{ formula: "Mg", count: 4 }, { formula: "O2", count: 2, enters: open }],
        products: [{ formula: "MgO", count: 4 }],
        caption: open ? "Open crucible: O₂ comes in from the air." : "Sealed flask: the O₂ was inside all along.",
      };
    case "candle":
    case "sealed":
      return {
        reactants: [{ formula: "C25H52", count: 1 }, { formula: "O2", count: 38, enters: open }],
        products: [{ formula: "CO2", count: 25, leaves: open }, { formula: "H2O", count: 26, leaves: open }],
        caption: `One wax molecule (C₂₅H₅₂, a model for paraffin wax) needs 38 O₂. ${open ? "Open: the CO₂ and H₂O drift away." : "Sealed: everything stays."}`,
      };
    case "water":
      return { reactants: [{ formula: "H2O", count: 4 }], products: [{ formula: "H2", count: 4 }, { formula: "O2", count: 2 }], caption: "Every molecule, from either sample, is H₂O." };
    case "gas":
    case "dalton":
      return { reactants: [{ formula: "H2", count: 4 }, { formula: "O2", count: 2 }], products: [{ formula: "H2O", count: 4 }], caption: "2 volumes : 1 volume → 2 volumes, as particles." };
    default:
      return { reactants: [{ formula: "H2O", count: 2 }], products: [{ formula: "H2O", count: 2 }], caption: "" };
  }
}

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "conservation",
    format: "Numerical",
    prompt: ["3.0 g of carbon burns completely in a sealed flask containing 10.0 g of oxygen, forming 11.0 g of carbon dioxide. What mass of oxygen is left over?"],
    options: [
      { id: "a", label: "2.0 g" },
      { id: "b", label: "8.0 g" },
      { id: "c", label: "3.0 g" },
      { id: "d", label: "None" },
    ],
    correct: "a",
    explanation: "Mass is conserved: 3.0 g + 10.0 g = 13.0 g before, so 13.0 − 11.0 = 2.0 g of oxygen didn't react.",
  },
  {
    id: "co",
    format: "Numerical",
    prompt: ["In carbon monoxide, 12.0 g of carbon is combined with 16.0 g of oxygen; in carbon dioxide, with 32.0 g. The masses of oxygen are in the ratio:"],
    options: [
      { id: "a", label: "1 : 1" },
      { id: "b", label: "1 : 2" },
      { id: "c", label: "2 : 1" },
      { id: "d", label: "3 : 4" },
    ],
    correct: "b",
    explanation: "16.0 : 32.0 = 1 : 2, a simple whole-number ratio for a fixed mass of carbon: the law of multiple proportions again (CO has one O per C, CO₂ two).",
  },
  {
    id: "postulate",
    format: "MCQ",
    prompt: ["Which of Dalton's postulates explains the law of conservation of mass?"],
    options: [
      { id: "a", label: "All atoms of an element have the same mass" },
      { id: "b", label: "Atoms are neither created nor destroyed in a chemical reaction" },
      { id: "c", label: "Compounds form when atoms combine in a fixed ratio" },
      { id: "d", label: "Matter is made of indivisible atoms" },
    ],
    correct: "b",
    explanation: "If a reaction only rearranges atoms, and every atom keeps its mass, the total mass can't change. That's rounds 1–3 at the particle level.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: [
      "Assertion (A): 1 volume of nitrogen reacts with 3 volumes of hydrogen to give 2 volumes of ammonia (same temperature and pressure).",
      "Reason (R): Equal volumes of gases at the same temperature and pressure contain equal numbers of molecules.",
    ],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "N₂ + 3H₂ → 2NH₃: by Avogadro's law the volume ratio is the molecule ratio, 1 : 3 : 2. R explains A.",
  },
];

export type LessonStep =
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Find the pattern" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
