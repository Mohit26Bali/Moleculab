import { isBalanced, parseEquation } from "../basic-concepts/balance";

/**
 * Halogen reactions in solution (lesson 3.5).
 *
 * Displacement: a halogen X₂ takes electrons from halide ions Y⁻ when it is the
 * stronger oxidising agent, decided by standard electrode potentials (data, met
 * properly in Unit 7): X₂ + 2Y⁻ → 2X⁻ + Y₂.
 *
 * Colours are standard observations; the lab manual's iodine tests (violet in organic solvent) agree.
 */

export const HALOGENS = ["F", "Cl", "Br", "I"] as const;
export type Halogen = (typeof HALOGENS)[number];

/** Standard electrode potentials X₂ + 2e⁻ → 2X⁻, V. NCERT Table 7.1 (checked). */
export const E0: Record<Halogen, number> = { F: 2.87, Cl: 1.36, Br: 1.09, I: 0.54 };

export const NAMES: Record<Halogen, { element: string; halide: string; salt: string }> = {
  F: { element: "fluorine", halide: "fluoride", salt: "KF" },
  Cl: { element: "chlorine", halide: "chloride", salt: "KCl" },
  Br: { element: "bromine", halide: "bromide", salt: "KBr" },
  I: { element: "iodine", halide: "iodide", salt: "KI" },
};

/** Colour of the free halogen in water and in hexane (what the learner reads). */
export const COLOUR: Record<Halogen, { water: string; hexane: string; waterName: string; hexaneName: string }> = {
  F: { water: "#f4f1c9", hexane: "#f4f1c9", waterName: "pale yellow (reacts with water)", hexaneName: "—" },
  Cl: { water: "#d9f0a3", hexane: "#e8f5c8", waterName: "pale yellow-green", hexaneName: "very pale yellow-green" },
  Br: { water: "#f2a33a", hexane: "#d9541e", waterName: "orange", hexaneName: "orange-red" },
  I: { water: "#9a5a2a", hexane: "#9b3fd1", waterName: "brown", hexaneName: "violet" },
};

export interface Displacement {
  halogen: Halogen;
  halide: Halogen;
  reacts: boolean;
  /** Which halogen is free at the end (and colours the hexane). */
  free: Halogen;
  equation: string | null;
  demoOnly: boolean;
}

export function displacement(halogen: Halogen, halide: Halogen): Displacement {
  const reacts = halogen !== halide && E0[halogen] > E0[halide];
  return {
    halogen,
    halide,
    reacts,
    free: reacts ? halide : halogen,
    equation: reacts ? `${halogen}2 + 2${halide}- -> 2${halogen}- + ${halide}2` : null,
    demoOnly: halogen === "F",
  };
}

/** The 3 × 3 school grid (Cl, Br, I against Cl⁻, Br⁻, I⁻). */
export const GRID: Halogen[] = ["Cl", "Br", "I"];

export function equationBalances(eq: string): boolean {
  return isBalanced(parseEquation(eq));
}

/** The silver nitrate test for halide ions (salt analysis, Practical F). Colours and ammonia behaviour match NCERT 8.9.2 and the lab manual (checked). */
export interface SilverTest {
  halide: Halogen;
  precipitate: string | null;
  colour: string;
  colourName: string;
  dilute: boolean;
  concentrated: boolean;
  equation: string | null;
}

export const SILVER: Record<Halogen, SilverTest> = {
  F: { halide: "F", precipitate: null, colour: "transparent", colourName: "no precipitate (AgF is soluble)", dilute: true, concentrated: true, equation: null },
  Cl: { halide: "Cl", precipitate: "AgCl", colour: "#f4f4f2", colourName: "white", dilute: true, concentrated: true, equation: "Ag+ + Cl- -> AgCl" },
  Br: { halide: "Br", precipitate: "AgBr", colour: "#efe6c2", colourName: "cream (pale yellow)", dilute: false, concentrated: true, equation: "Ag+ + Br- -> AgBr" },
  I: { halide: "I", precipitate: "AgI", colour: "#f3d75a", colourName: "yellow", dilute: false, concentrated: false, equation: "Ag+ + I- -> AgI" },
};
