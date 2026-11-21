/**
 * Chemistry quantity colors — see the Color System in chemistry-visualizer-scope.md.
 * Mirrors the CSS custom properties in app/globals.css for contexts Tailwind can't
 * reach (inline SVG attributes, Canvas fills). Never hardcode a hex in a component.
 */
export const QUANTITY_COLOR = {
  electron: "#3b82f6",
  positive: "#dc2626",
  curlyArrow: "#facc15",
  reactant: "#22d3ee",
  product: "#f472b6",
  K: "#f8fafc",
  Q: "#f97316",
  enthalpy: "#34d399",
  gibbs: "#a78bfa",
  particle: "#38bdf8",
  grid: "#4b4e54",
} as const;

/** CPK/Jmol atom colours — the convention learners meet everywhere else. */
export const ELEMENT_COLOR = {
  H: "#ffffff",
  C: "#909090",
  N: "#3050f8",
  O: "#ff0d0d",
  S: "#ffff30",
  Na: "#ab5cf2",
  Mg: "#8aff00",
  Al: "#bfa6a6",
  Cl: "#1ff01f",
  Ca: "#3dff00",
  Fe: "#e06633",
  Cu: "#c88033",
  Zn: "#7d80b0",
  Ar: "#80d1e3",
  Si: "#f0c8a0",
  F: "#90e050",
  P: "#ff8000",
  Br: "#a62929",
  I: "#940094",
  Xe: "#429eb0",
  B: "#ffb5b5",
  Be: "#c2ff00",
  Li: "#cc80ff",
  K: "#8f40d4",
} as const;

export function elementColor(symbol: string): string {
  return (ELEMENT_COLOR as Record<string, string>)[symbol] ?? "#ff1493";
}

/** UI marker for anything that maps to a syllabus practical (kept out of the quantity system). */
export const PRACTICAL_ACCENT = "#eab308";

export function rgbString([r, g, b]: readonly [number, number, number]): string {
  return `rgb(${r}, ${g}, ${b})`;
}

/** The home page's periodic-table lenses: one colour per category. */
export const LENS_COLOR = {
  block: { s: "#f87171", p: "#facc15", d: "#38bdf8", f: "#a78bfa" },
  character: { metal: "#60a5fa", metalloid: "#34d399", "non-metal": "#f472b6", unknown: "#6c6f76" },
  state: { solid: "#d0d1d4", liquid: "#38bdf8", gas: "#fbbf24", unknown: "#6c6f76" },
} as const;
