/**
 * Work functions of metals for the photoelectric lab, eV.
 * NCERT XI Table 2.2 (checked against the 2026-27 reprint): Li 2.42, Na 2.3, K 2.25,
 * Mg 3.7, Cu 4.8, Ag 4.3.
 */
export interface Metal {
  symbol: string;
  name: string;
  workFunctionEv: number;
  look: string;
}

export const METALS: Metal[] = [
  { symbol: "K", name: "Potassium", workFunctionEv: 2.25, look: "#d4d4d8" },
  { symbol: "Na", name: "Sodium", workFunctionEv: 2.3, look: "#e5e7eb" },
  { symbol: "Li", name: "Lithium", workFunctionEv: 2.42, look: "#cbd5e1" },
  { symbol: "Mg", name: "Magnesium", workFunctionEv: 3.7, look: "#a1a1aa" },
  { symbol: "Ag", name: "Silver", workFunctionEv: 4.3, look: "#e2e8f0" },
  { symbol: "Cu", name: "Copper", workFunctionEv: 4.8, look: "#c2773a" },
];

export function metal(symbol: string): Metal {
  const m = METALS.find((x) => x.symbol === symbol);
  if (!m) throw new Error(`Unknown metal '${symbol}'`);
  return m;
}
