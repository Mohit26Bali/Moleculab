import { METAL_COUPLES, type MetalCouple } from "@/chem-data/redox";
import { balanceEquation, type Equation } from "../basic-concepts/balance";

/** Faraday constant, C mol⁻¹. */
export const F = 96485;

export function couple(id: string): MetalCouple {
  const c = METAL_COUPLES.find((x) => x.id === id);
  if (!c) throw new Error(`unknown couple ${id}`);
  return c;
}

export const E0 = (id: string) => couple(id).E0;

/**
 * Does metal M push electrons onto the ions of N? Yes when N's couple has the
 * higher (more positive) reduction potential. A metal never displaces its own ion.
 */
export const willDisplace = (metalId: string, ionId: string) => metalId !== ionId && E0(ionId) > E0(metalId);

/** The balanced ionic equation M + Nⁿ⁺ → Mᵐ⁺ + N (or H₂), whether or not it actually goes. */
export function displacementEquation(metalId: string, ionId: string): Equation {
  const m = couple(metalId);
  const n = couple(ionId);
  const r = balanceEquation(`${m.metal} + ${n.ion} -> ${m.ion} + ${n.metal}`);
  if (!r.ok) throw new Error(r.message);
  return r.equation;
}

/** Electrons moved in the balanced equation (per equation as written). */
export function electronsTransferred(metalId: string, ionId: string): number {
  const eq = displacementEquation(metalId, ionId);
  return eq.reactants[0].coefficient * couple(metalId).n;
}

/** E°cell = E°(cathode, reduced) − E°(anode, oxidised). */
export const cellEmf = (cathodeId: string, anodeId: string) => E0(cathodeId) - E0(anodeId);

/** ΔG° = −nFE°, kJ mol⁻¹. */
export const dG0FromE0 = (n: number, E: number) => (-n * F * E) / 1000;

/** Metals above hydrogen in the series give H₂ with dilute acid. */
export const reactsWithAcid = (metalId: string) => metalId !== "H" && E0(metalId) < 0;

/** Couples sorted from the strongest reducing metal (most negative E°) down. */
export const activitySeries = (ids: string[]) => [...ids].sort((a, b) => E0(a) - E0(b));

/** "Cu + 2Ag^+ -> Cu^2+ + 2Ag" (formula notation, for formatFormula). */
export const equationText = (eq: Equation) => {
  const side = (ts: Equation["reactants"]) => ts.map((t) => `${t.coefficient === 1 ? "" : t.coefficient}${t.formula}`).join(" + ");
  return `${side(eq.reactants)} -> ${side(eq.products)}`;
};

export interface GalvanicCell {
  /** Where oxidation happens (the lower E°): the negative electrode. */
  anode: string;
  /** Where reduction happens (the higher E°): the positive electrode. */
  cathode: string;
  emf: number;
  /** Electrons transferred per equation as written. */
  n: number;
  equation: Equation;
  /** ΔG° for the cell reaction as written, kJ. */
  dG: number;
  /** "Zn | Zn²⁺ ‖ Cu²⁺ | Cu" (formula notation, for formatFormula). */
  notation: { anode: string; anodeIon: string; cathodeIon: string; cathode: string };
}

/** The cell built from two couples: whichever has the lower E° becomes the anode. Null for two identical electrodes. */
export function galvanicCell(a: string, b: string): GalvanicCell | null {
  if (a === b) return null;
  const [anode, cathode] = E0(a) < E0(b) ? [a, b] : [b, a];
  const emf = cellEmf(cathode, anode);
  const n = electronsTransferred(anode, cathode);
  const equation = displacementEquation(anode, cathode);
  const an = couple(anode);
  const ca = couple(cathode);
  return { anode, cathode, emf, n, equation, dG: dG0FromE0(n, emf), notation: { anode: an.metal, anodeIon: an.ion, cathodeIon: ca.ion, cathode: ca.metal } };
}
