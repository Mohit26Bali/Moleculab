/**
 * A reaction for the equilibrium engine (NCERT XI Ch. 6): each species with its
 * signed coefficient (negative: reactant) and phase. Pure solids and liquids
 * are excluded from Q and K by `inK`, not by convention at each call site.
 */

export type Phase = "g" | "aq" | "l" | "s";

export interface SpeciesTerm {
  id: string;
  /** Display label, e.g. "H₂". */
  label: string;
  /** Signed stoichiometric coefficient: negative for reactants. */
  nu: number;
  phase: Phase;
}

export interface Reaction {
  id: string;
  label: string;
  species: SpeciesTerm[];
}

/** Does the species appear in Q and K? (Pure solids and liquids don't.) */
export const inK = (s: SpeciesTerm) => s.phase === "g" || s.phase === "aq";

/** Change in moles of gas, Δn_g = Σν over gases. */
export const deltaNGas = (r: Reaction) => r.species.filter((s) => s.phase === "g").reduce((t, s) => t + s.nu, 0);

export type Conc = Record<string, number>;
