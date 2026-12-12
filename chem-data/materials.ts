/**
 * Densities of bench materials at room temperature, g cm⁻³.
 * Data-book densities, Checked Dec 2026: iron 7.87, copper 8.96, aluminium 2.70, lead 11.34,
 * gold 19.3, glass ≈ 2.5 (varies with the glass), pine ≈ 0.50 (varies a lot).
 */
export interface Material {
  id: string;
  name: string;
  density: number;
  look: string;
}

export const MATERIALS: Material[] = [
  { id: "pine", name: "Pine wood", density: 0.5, look: "#c8a165" },
  { id: "glass", name: "Glass", density: 2.5, look: "#a5f3fc" },
  { id: "aluminium", name: "Aluminium", density: 2.7, look: "#d4d4d8" },
  { id: "iron", name: "Iron", density: 7.87, look: "#71717a" },
  { id: "copper", name: "Copper", density: 8.96, look: "#c2773a" },
  { id: "lead", name: "Lead", density: 11.34, look: "#52525b" },
  { id: "gold", name: "Gold", density: 19.3, look: "#facc15" },
];

export function material(id: string): Material {
  const m = MATERIALS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown material '${id}'`);
  return m;
}
