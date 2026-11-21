/**
 * Solutes for the standard-solution bench (lesson 1.9 and the Toolbox).
 * `tint` is the colour of the dissolved substance (null = colourless) and
 * `tintPerMolar` how strongly it colours the flask (a Beer–Lambert-style 1 − 10^(−k·c), so
 * colour fades with dilution the way real solutions do). Both are cosmetic, never a measurement.
 */
export interface Solute {
  formula: string;
  name: string;
  tint: string | null;
  tintPerMolar: number;
  /** Why it isn't (or is) a good primary standard, where that matters. */
  note?: string;
}

export const SOLUTES: Solute[] = [
  {
    formula: "(COOH)2·2H2O",
    name: "Oxalic acid dihydrate",
    tint: null,
    tintPerMolar: 0,
    note: "A primary standard: pure, stable in air, and weighed as the dihydrate (Practical E.2).",
  },
  {
    formula: "Na2CO3",
    name: "Sodium carbonate (anhydrous)",
    tint: null,
    tintPerMolar: 0,
    note: "A primary standard for acid titrations (Practical E.4).",
  },
  { formula: "NaCl", name: "Sodium chloride", tint: null, tintPerMolar: 0 },
  { formula: "C6H12O6", name: "Glucose", tint: null, tintPerMolar: 0 },
  { formula: "CuSO4·5H2O", name: "Copper sulfate pentahydrate", tint: "#3b9cf0", tintPerMolar: 5 },
  {
    formula: "KMnO4",
    name: "Potassium permanganate",
    tint: "#9d1b8f",
    tintPerMolar: 300,
    note: "Not a primary standard: it slowly decomposes, so its solution is standardised by titrating it against oxalic acid.",
  },
  {
    formula: "NaOH",
    name: "Sodium hydroxide",
    tint: null,
    tintPerMolar: 0,
    note: "Not a primary standard: it absorbs water and CO₂ from the air while you weigh it, so its solution is standardised by titration.",
  },
];

export function solute(formula: string): Solute {
  const s = SOLUTES.find((x) => x.formula === formula);
  if (!s) throw new Error(`Unknown solute '${formula}'`);
  return s;
}

const PALE = [224, 242, 254]; // near-colourless water, light enough to read as "pale" on a dark page

/**
 * Fill colour of a solution in the flask drawings: a dilute solution is mixed
 * towards pale, a strong one towards the solute's own colour (cosmetic only).
 */
export function solutionFill(s: Solute, molarityM: number): { colour: string; opacity: number } {
  if (!s.tint) return { colour: "#7dd3fc", opacity: 0.28 };
  const t = 1 - Math.pow(10, -s.tintPerMolar * molarityM);
  const tint = [1, 3, 5].map((i) => parseInt(s.tint!.slice(i, i + 2), 16));
  const [r, g, b] = tint.map((c, i) => Math.round(PALE[i] + (c - PALE[i]) * t));
  return { colour: `rgb(${r}, ${g}, ${b})`, opacity: 0.35 + 0.5 * t };
}
