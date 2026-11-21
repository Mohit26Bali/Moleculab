import type { Component } from "@/chem-engine/basic-concepts/matter";

/**
 * Samples for lesson 1.1's lens and free bench. `arrangement` is how the
 * particles sit (lattice / liquid / gas); `clumps` are components that exist
 * as grains or droplets (each one many molecules), which is what makes a
 * mixture heterogeneous.
 */
export interface Sample {
  id: string;
  name: string;
  components: (Component & { clump?: string })[];
  uniform: boolean;
  arrangement: "lattice" | "liquid" | "gas";
  /** Background colour of the jar contents in the "see" view. */
  look: string;
  note?: string;
}

export const SAMPLES: Sample[] = [
  { id: "copper", name: "Copper turnings", components: [{ formula: "Cu", share: 1 }], uniform: true, arrangement: "lattice", look: "#c2773a" },
  { id: "water", name: "Water", components: [{ formula: "H2O", share: 1 }], uniform: true, arrangement: "liquid", look: "#7dd3fc" },
  {
    id: "air",
    name: "Air",
    // FLAG (verify): dry air by volume, N₂ 78.08 %, O₂ 20.95 %, Ar 0.93 %; the rest (CO₂ etc.) is left out.
    components: [
      { formula: "N2", share: 78.08 },
      { formula: "O2", share: 20.95 },
      { formula: "Ar", share: 0.93 },
    ],
    uniform: true,
    arrangement: "gas",
    look: "#e2e8f0",
    note: "Argon is drawn as one particle in about twenty so you can see it; really it's about one in a hundred.",
  },
  {
    id: "saltwater",
    name: "Salt water",
    components: [
      { formula: "H2O", share: 18 },
      { formula: "NaCl", share: 2 },
    ],
    uniform: true,
    arrangement: "liquid",
    look: "#bae6fd",
  },
  {
    id: "brass",
    name: "Brass",
    components: [
      { formula: "Cu", share: 2 },
      { formula: "Zn", share: 1 },
    ],
    uniform: true,
    arrangement: "lattice",
    look: "#d4a72c",
    note: "An alloy: copper and zinc atoms share one lattice in no fixed ratio.",
  },
  {
    id: "milk",
    name: "Milk",
    components: [
      { formula: "H2O", share: 9 },
      { formula: "C57H110O6", share: 1, clump: "fat droplet" },
    ],
    uniform: false,
    arrangement: "liquid",
    look: "#f8fafc",
    note: "Fat droplets (many molecules each) float in water: a microscope shows them. Milk is a colloid, usually classed as heterogeneous.",
  },
  {
    id: "sandwater",
    name: "Sand in water",
    components: [
      { formula: "H2O", share: 9 },
      { formula: "SiO2", share: 1, clump: "sand grain" },
    ],
    uniform: false,
    arrangement: "liquid",
    look: "#a8a29e",
  },
  { id: "oxygen", name: "Oxygen", components: [{ formula: "O2", share: 1 }], uniform: true, arrangement: "gas", look: "#e2e8f0" },
  { id: "nacl", name: "Sodium chloride", components: [{ formula: "NaCl", share: 1 }], uniform: true, arrangement: "lattice", look: "#f8fafc" },
  { id: "sugar", name: "Sugar (sucrose)", components: [{ formula: "C12H22O11", share: 1 }], uniform: true, arrangement: "lattice", look: "#fafaf9" },
  { id: "co2", name: "Carbon dioxide", components: [{ formula: "CO2", share: 1 }], uniform: true, arrangement: "gas", look: "#e2e8f0" },
];

export function sample(id: string): Sample {
  const s = SAMPLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown sample '${id}'`);
  return s;
}

/** Whole-number particle counts for drawing, keeping every component visible. */
export function particleCounts(s: Sample, total: number): { formula: string; count: number; clump?: string }[] {
  const sum = s.components.reduce((a, c) => a + c.share, 0);
  return s.components.map((c) => ({ formula: c.formula, clump: c.clump, count: Math.max(1, Math.round((c.share / sum) * total)) }));
}
