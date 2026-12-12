import { isBalanced, parseEquation } from "../basic-concepts/balance";

/**
 * Oxides with water, dilute acid and dilute alkali; metals burning in air
 * (lesson 3.6). Behaviour and indicator colours are cited observations, not
 * computed. Oxide characters follow NCERT 3.7 (checked).
 */

export type OxideCharacter = "basic" | "amphoteric" | "acidic" | "neutral";

/** Universal indicator colour by approximate pH. Illustrative: indicator brands differ slightly. */
export function indicatorColour(pH: number): { colour: string; name: string } {
  if (pH <= 2) return { colour: "#e11d48", name: "red" };
  if (pH <= 4) return { colour: "#f97316", name: "orange" };
  if (pH <= 6) return { colour: "#facc15", name: "yellow" };
  if (pH < 8) return { colour: "#4ade80", name: "green" };
  if (pH <= 10) return { colour: "#3b82f6", name: "blue" };
  return { colour: "#7c3aed", name: "purple" };
}

export interface Oxide {
  formula: string;
  element: string;
  period: 2 | 3;
  character: OxideCharacter;
  /** State at room temperature: gases are bubbled through. */
  state: "solid" | "gas" | "liquid";
  /** Approximate pH of the water it is shaken with (7 if it doesn't dissolve or react). */
  pH: number;
  water: string | null;
  acid: string | null;
  alkali: string | null;
  note?: string;
  demoOnly?: boolean;
}

export const OXIDES: Oxide[] = [
  { formula: "Li2O", element: "Li", period: 2, character: "basic", state: "solid", pH: 13, water: "Li2O + H2O -> 2LiOH", acid: "Li2O + 2HCl -> 2LiCl + H2O", alkali: null },
  { formula: "BeO", element: "Be", period: 2, character: "amphoteric", state: "solid", pH: 7, water: null, acid: "BeO + 2HCl -> BeCl2 + H2O", alkali: "BeO + 2NaOH + H2O -> Na2[Be(OH)4]", note: "Insoluble in water, but dissolves in both acid and alkali." },
  { formula: "B2O3", element: "B", period: 2, character: "acidic", state: "solid", pH: 5, water: "B2O3 + 3H2O -> 2H3BO3", acid: null, alkali: "B2O3 + 6NaOH -> 2Na3BO3 + 3H2O", note: "Boric acid is a very weak acid." },
  { formula: "CO2", element: "C", period: 2, character: "acidic", state: "gas", pH: 5, water: "CO2 + H2O -> H2CO3", acid: null, alkali: "CO2 + 2NaOH -> Na2CO3 + H2O", note: "Carbonic acid is weak: only yellow, not red." },
  { formula: "CO", element: "C", period: 2, character: "neutral", state: "gas", pH: 7, water: null, acid: null, alkali: null, note: "Reacts with neither acid nor alkali." },
  { formula: "N2O", element: "N", period: 2, character: "neutral", state: "gas", pH: 7, water: null, acid: null, alkali: null, note: "Reacts with neither acid nor alkali." },
  { formula: "NO", element: "N", period: 2, character: "neutral", state: "gas", pH: 7, water: null, acid: null, alkali: null, note: "Reacts with neither acid nor alkali (in air it turns into NO₂, which is acidic)." },
  { formula: "Na2O", element: "Na", period: 3, character: "basic", state: "solid", pH: 14, water: "Na2O + H2O -> 2NaOH", acid: "Na2O + 2HCl -> 2NaCl + H2O", alkali: null },
  { formula: "MgO", element: "Mg", period: 3, character: "basic", state: "solid", pH: 10, water: "MgO + H2O -> Mg(OH)2", acid: "MgO + 2HCl -> MgCl2 + H2O", alkali: null, note: "Magnesium hydroxide is only slightly soluble, so the solution is only weakly alkaline." },
  { formula: "Al2O3", element: "Al", period: 3, character: "amphoteric", state: "solid", pH: 7, water: null, acid: "Al2O3 + 6HCl -> 2AlCl3 + 3H2O", alkali: "Al2O3 + 2NaOH + 3H2O -> 2Na[Al(OH)4]", note: "Insoluble in water, but dissolves in both acid and alkali." },
  { formula: "SiO2", element: "Si", period: 3, character: "acidic", state: "solid", pH: 7, water: null, acid: null, alkali: "SiO2 + 2NaOH -> Na2SiO3 + H2O", note: "Acidic but insoluble: no change in water. It reacts only with hot, concentrated alkali." },
  { formula: "P4O10", element: "P", period: 3, character: "acidic", state: "solid", pH: 1, water: "P4O10 + 6H2O -> 4H3PO4", acid: null, alkali: "P4O10 + 12NaOH -> 4Na3PO4 + 6H2O" },
  { formula: "SO2", element: "S", period: 3, character: "acidic", state: "gas", pH: 3, water: "SO2 + H2O -> H2SO3", acid: null, alkali: "SO2 + 2NaOH -> Na2SO3 + H2O" },
  { formula: "SO3", element: "S", period: 3, character: "acidic", state: "solid", pH: 1, water: "SO3 + H2O -> H2SO4", acid: null, alkali: "SO3 + 2NaOH -> Na2SO4 + H2O", demoOnly: true, note: "Reacts violently with water: a data card, never done in a school lab." },
  { formula: "Cl2O7", element: "Cl", period: 3, character: "acidic", state: "liquid", pH: 1, water: "Cl2O7 + H2O -> 2HClO4", acid: null, alkali: "Cl2O7 + 2NaOH -> 2NaClO4 + H2O", demoOnly: true, note: "Explosive: a data card, never done in a school lab." },
];

export function oxide(formula: string): Oxide {
  const o = OXIDES.find((x) => x.formula === formula);
  if (!o) throw new Error(`No data for ${formula}`);
  return o;
}

/** What the learner sees when an oxide meets a reagent. */
export function oxideWith(o: Oxide, reagent: "water" | "acid" | "alkali"): { reacts: boolean; equation: string | null; pH: number } {
  const equation = o[reagent];
  if (reagent === "water") return { reacts: equation !== null, equation, pH: o.pH };
  return { reacts: equation !== null, equation, pH: reagent === "acid" ? 1 : 13 };
}

/** Metals burning in air: the oxide (or peroxide) and, for Li and Mg, a nitride too. */
export interface Burning {
  metal: string;
  flame: string;
  flameName: string;
  oxide: string;
  oxideEquation: string;
  nitride: string | null;
  nitrideEquation: string | null;
  /** The ash with water: a nitride gives ammonia. */
  ashWithWater: string | null;
}

export const BURNING: Burning[] = [
  { metal: "Mg", flame: "#ffffff", flameName: "dazzling white", oxide: "MgO", oxideEquation: "2Mg + O2 -> 2MgO", nitride: "Mg3N2", nitrideEquation: "3Mg + N2 -> Mg3N2", ashWithWater: "Mg3N2 + 6H2O -> 3Mg(OH)2 + 2NH3" },
  { metal: "Li", flame: "#ff3b3b", flameName: "crimson", oxide: "Li2O", oxideEquation: "4Li + O2 -> 2Li2O", nitride: "Li3N", nitrideEquation: "6Li + N2 -> 2Li3N", ashWithWater: "Li3N + 3H2O -> 3LiOH + NH3" },
  { metal: "Na", flame: "#ffb020", flameName: "golden yellow", oxide: "Na2O2", oxideEquation: "2Na + O2 -> Na2O2", nitride: null, nitrideEquation: null, ashWithWater: null },
];

export function burning(metal: string): Burning {
  const b = BURNING.find((x) => x.metal === metal);
  if (!b) throw new Error(`No burning data for ${metal}`);
  return b;
}

/** Every equation in this file balances in atoms and charge. */
export function allEquations(): string[] {
  return [...OXIDES.flatMap((o) => [o.water, o.acid, o.alkali]), ...BURNING.flatMap((b) => [b.oxideEquation, b.nitrideEquation, b.ashWithWater])].filter((e): e is string => e !== null);
}

export const balances = (eq: string) => isBalanced(parseEquation(eq));
