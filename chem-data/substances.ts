/**
 * Substances that appear on the bench. `appearance` is the real-world look
 * (used for piles, liquids and labels), never a quantity code.
 */
export type PhysicalState = "solid" | "liquid" | "gas";

/** What one "particle" of this substance is, for counting. */
export type ParticleKind = "atom" | "molecule" | "formula unit";

export interface Substance {
  id: string;
  name: string;
  formula: string;
  state: PhysicalState;
  particle: ParticleKind;
  appearance: string;
  /** Set for substances that can't really sit on a bench as written (e.g. free O atoms). */
  hypothetical?: string;
}

export const SUBSTANCES: Substance[] = [
  { id: "C", name: "Carbon (graphite)", formula: "C", state: "solid", particle: "atom", appearance: "#3f3f46" },
  { id: "Fe", name: "Iron", formula: "Fe", state: "solid", particle: "atom", appearance: "#a1a1aa" },
  { id: "Cu", name: "Copper", formula: "Cu", state: "solid", particle: "atom", appearance: "#c2773a" },
  { id: "Al", name: "Aluminium", formula: "Al", state: "solid", particle: "atom", appearance: "#d4d4d8" },
  { id: "NaCl", name: "Sodium chloride", formula: "NaCl", state: "solid", particle: "formula unit", appearance: "#f8fafc" },
  { id: "CaCO3", name: "Calcium carbonate", formula: "CaCO3", state: "solid", particle: "formula unit", appearance: "#f1f5f9" },
  { id: "C12H22O11", name: "Sucrose (table sugar)", formula: "C12H22O11", state: "solid", particle: "molecule", appearance: "#fafaf9" },
  { id: "H2O", name: "Water", formula: "H2O", state: "liquid", particle: "molecule", appearance: "#7dd3fc" },
  { id: "O", name: "Oxygen atoms", formula: "O", state: "gas", particle: "atom", appearance: "#e2e8f0", hypothetical: "Free O atoms don't stay single — they pair up into O₂ at once. Treat this as a thought experiment." },
  { id: "O2", name: "Oxygen", formula: "O2", state: "gas", particle: "molecule", appearance: "#e2e8f0" },
  { id: "H2", name: "Hydrogen", formula: "H2", state: "gas", particle: "molecule", appearance: "#e2e8f0" },
  { id: "N2", name: "Nitrogen", formula: "N2", state: "gas", particle: "molecule", appearance: "#e2e8f0" },
  { id: "CO2", name: "Carbon dioxide", formula: "CO2", state: "gas", particle: "molecule", appearance: "#e2e8f0" },
  { id: "CH4", name: "Methane", formula: "CH4", state: "gas", particle: "molecule", appearance: "#e2e8f0" },
];

export function substance(id: string): Substance {
  const s = SUBSTANCES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown substance '${id}'`);
  return s;
}
