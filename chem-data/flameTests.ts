/**
 * Flame-test colours (Practical F.1, salt analysis).
 * Checked Dec 2026 against the NCERT Class XI lab manual (Table 7.8: Ca brick red,
 * Sr crimson, Ba apple green, Cu green with a blue centre); Na and K are standard.
 * Line wavelengths are NIST vacuum values.
 * Na and K colour the flame with lines from the metal atoms themselves; for
 * Ca, Sr, Ba and Cu most of the colour comes from small molecules formed in
 * the flame, which give broad bands rather than sharp lines.
 */
export interface FlameTest {
  symbol: string;
  name: string;
  colourName: string;
  /** Display colour of the flame. */
  flame: string;
  emitter: "atom" | "molecule";
  /** What gives out the light. */
  source: string;
  /** Sharp atomic lines (nm, vacuum), for atomic emitters. */
  lines?: number[];
  /** Rough band ranges (nm), for molecular emitters. */
  bands?: [number, number][];
  note?: string;
}

export const FLAME_TESTS: FlameTest[] = [
  { symbol: "Na", name: "Sodium", colourName: "golden yellow", flame: "#fbbf24", emitter: "atom", source: "Na atoms", lines: [589.16, 589.76], note: "Two lines so close (589.2 and 589.8 nm) that they look like one." },
  {
    symbol: "K",
    name: "Potassium",
    colourName: "lilac",
    flame: "#c4b5fd",
    emitter: "atom",
    source: "K atoms",
    lines: [404.5, 766.7, 770.1],
    note: "Mostly deep red (767 and 770 nm) with a weak violet line; it looks lilac. Viewed through blue cobalt glass, which blocks sodium's yellow, because a trace of sodium hides it.",
  },
  { symbol: "Ca", name: "Calcium", colourName: "brick red", flame: "#f97316", emitter: "molecule", source: "CaOH molecules (and some Ca atoms)", bands: [[550, 560], [600, 630]] },
  { symbol: "Sr", name: "Strontium", colourName: "crimson", flame: "#dc2626", emitter: "molecule", source: "SrOH and SrCl molecules", bands: [[600, 615], [635, 690]] },
  { symbol: "Ba", name: "Barium", colourName: "apple green", flame: "#a3e635", emitter: "molecule", source: "BaOH and BaO molecules", bands: [[505, 535]] },
  { symbol: "Cu", name: "Copper", colourName: "green with a blue centre", flame: "#2dd4bf", emitter: "molecule", source: "CuCl and CuOH molecules", bands: [[425, 455], [510, 545]] },
];
