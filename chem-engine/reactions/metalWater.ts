import { isBalanced, parseEquation, type Equation } from "../basic-concepts/balance";

/**
 * Metals with water (lesson 3.4). What is *seen* is cited observation, not
 * computed: the vigour is a five-step descriptive scale, not a rate constant.
 * The equations are checked by Unit 1's atom counter.
 *
 * The general reaction: M → Mⁿ⁺ + n e⁻; 2H₂O + 2e⁻ → H₂ + 2OH⁻.
 *
 * FLAG (verify against your lab manual / NCERT XI Ch. 10 of the older syllabus):
 * the descriptions, Mg's slowness in cold water, Ca's milkiness, Al's protection
 * by its oxide layer.
 */

/** 0 no visible reaction · 1 very slow · 2 steady · 3 vigorous · 4 violent (the hydrogen ignites) · 5 explosive. */
export type Vigour = 0 | 1 | 2 | 3 | 4 | 5;

export const VIGOUR_LABEL: Record<Vigour, string> = {
  0: "no visible reaction",
  1: "very slow",
  2: "steady",
  3: "vigorous",
  4: "violent",
  5: "explosive",
};

export type Water = "cold" | "hot";

export interface MetalWaterResult {
  metal: string;
  water: Water;
  vigour: Vigour;
  /** Electrons each metal atom gives up. */
  electrons: number;
  equation: string;
  observation: string;
  /** Does the metal float? (Li, Na and K are less dense than water.) */
  floats: boolean;
  /** Does it melt from the heat of reaction? */
  melts: boolean;
  /** Colour of a flame, if the hydrogen ignites. */
  flame?: string;
  /** Is the hydroxide only slightly soluble (cloudy water)? */
  cloudy: boolean;
  /** Phenolphthalein turns pink (an alkali forms). */
  alkali: boolean;
  /** Shown only as an animation or data card: never done in a school lab. */
  demoOnly: boolean;
  note?: string;
}

const R = (r: Omit<MetalWaterResult, "demoOnly" | "cloudy" | "floats" | "melts"> & Partial<MetalWaterResult>): MetalWaterResult => ({ demoOnly: false, cloudy: false, floats: false, melts: false, ...r });

const TABLE: MetalWaterResult[] = [
  R({ metal: "Li", water: "cold", vigour: 2, electrons: 1, equation: "2Li + 2H2O -> 2LiOH + H2", floats: true, alkali: true, observation: "Floats and fizzes steadily; it does not melt. The water around it turns pink." }),
  R({ metal: "Na", water: "cold", vigour: 3, electrons: 1, equation: "2Na + 2H2O -> 2NaOH + H2", floats: true, melts: true, alkali: true, observation: "Melts into a shiny ball and skates about on the surface, fizzing hard. Pink trails follow it." }),
  R({ metal: "K", water: "cold", vigour: 4, electrons: 1, equation: "2K + 2H2O -> 2KOH + H2", floats: true, melts: true, alkali: true, flame: "#c39bff", observation: "Melts at once; the hydrogen catches fire with a lilac flame, and it crackles and spits. Pink trails." }),
  R({ metal: "Rb", water: "cold", vigour: 5, electrons: 1, equation: "2Rb + 2H2O -> 2RbOH + H2", floats: false, melts: true, alkali: true, flame: "#d26aff", demoOnly: true, observation: "Explodes. Never done in a school lab: shown as an animation only." }),
  R({ metal: "Cs", water: "cold", vigour: 5, electrons: 1, equation: "2Cs + 2H2O -> 2CsOH + H2", floats: false, melts: true, alkali: true, flame: "#7c9cff", demoOnly: true, observation: "Explodes violently, even in ice-cold water. Never done in a school lab: animation only." }),
  R({ metal: "Mg", water: "cold", vigour: 1, electrons: 2, equation: "Mg + 2H2O -> Mg(OH)2 + H2", alkali: true, observation: "Hardly anything at first; a few tiny bubbles collect on the ribbon over many minutes, and the water slowly turns faintly pink." }),
  R({ metal: "Mg", water: "hot", vigour: 2, electrons: 2, equation: "Mg + 2H2O -> Mg(OH)2 + H2", alkali: true, observation: "Steady bubbles from the ribbon; the water turns pink." }),
  R({ metal: "Ca", water: "cold", vigour: 2, electrons: 2, equation: "Ca + 2H2O -> Ca(OH)2 + H2", cloudy: true, alkali: true, observation: "Sinks and fizzes steadily; the water turns milky (calcium hydroxide is only slightly soluble) and pink." }),
  R({ metal: "Ca", water: "hot", vigour: 3, electrons: 2, equation: "Ca + 2H2O -> Ca(OH)2 + H2", cloudy: true, alkali: true, observation: "Fizzes vigorously; milky and pink." }),
  R({ metal: "Al", water: "cold", vigour: 0, electrons: 3, equation: "2Al + 6H2O -> 2Al(OH)3 + 3H2", alkali: false, observation: "Nothing visible.", note: "A thin, tough layer of Al₂O₃ seals the surface. With the layer broken (amalgamated with mercury(II) chloride, never done in a school lab) aluminium does react, slowly." }),
  R({ metal: "Al", water: "hot", vigour: 0, electrons: 3, equation: "2Al + 6H2O -> 2Al(OH)3 + 3H2", alkali: false, observation: "Still nothing visible.", note: "The oxide layer protects it in hot water too." }),
];

export const WATER_METALS = ["Li", "Na", "K", "Rb", "Cs", "Mg", "Ca", "Al"] as const;

export function metalWithWater(metal: string, water: Water = "cold"): MetalWaterResult {
  const r = TABLE.find((x) => x.metal === metal && x.water === water) ?? TABLE.find((x) => x.metal === metal && x.water === "cold");
  if (!r) throw new Error(`No data for ${metal} with water`);
  return r;
}

export function equationOf(r: MetalWaterResult): Equation {
  return parseEquation(r.equation);
}

/** Every equation in the table balances (atoms; no charges here). */
export const allBalanced = () => TABLE.every((r) => isBalanced(parseEquation(r.equation)));

/** Moles of H₂ per mole of metal (= electrons given ÷ 2). */
export const hydrogenPerMetal = (r: MetalWaterResult) => r.electrons / 2;
