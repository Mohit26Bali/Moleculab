import { parseFormula } from "@/chem-engine/basic-concepts/formula";
import { round3 } from "@/lib/round";

/**
 * 2D "sprites" for drawing molecules in particle views: each atom's element
 * and offset from the molecule's centre. Shapes are schematic (drawn to show
 * composition, not real bond angles), except where noted.
 */

export const ATOM_RADIUS: Record<string, number> = { H: 3, C: 4.5, N: 4.5, O: 4.8, Mg: 6, Na: 5.5, Al: 5.5, S: 5.5, Cl: 6, Ca: 6.5, Fe: 6, Cu: 6, Zn: 6, Ar: 5.5, Si: 5.5 };

export function atomRadius(element: string): number {
  return ATOM_RADIUS[element] ?? 4.5;
}

export interface SpriteAtom {
  el: string;
  x: number;
  y: number;
}

const SPRITES: Record<string, SpriteAtom[]> = {
  O2: [
    { el: "O", x: -4.5, y: 0 },
    { el: "O", x: 4.5, y: 0 },
  ],
  H2: [
    { el: "H", x: -2.8, y: 0 },
    { el: "H", x: 2.8, y: 0 },
  ],
  N2: [
    { el: "N", x: -4.2, y: 0 },
    { el: "N", x: 4.2, y: 0 },
  ],
  Cl2: [
    { el: "Cl", x: -5.5, y: 0 },
    { el: "Cl", x: 5.5, y: 0 },
  ],
  H2O: [
    { el: "O", x: 0, y: -1 },
    { el: "H", x: -5.5, y: 3.5 },
    { el: "H", x: 5.5, y: 3.5 },
  ],
  H2O2: [
    { el: "O", x: -4.5, y: 0 },
    { el: "O", x: 4.5, y: 0 },
    { el: "H", x: -9, y: 4.5 },
    { el: "H", x: 9, y: -4.5 },
  ],
  HCl: [
    { el: "H", x: -5, y: 0 },
    { el: "Cl", x: 3, y: 0 },
  ],
  CO: [
    { el: "C", x: -4, y: 0 },
    { el: "O", x: 4.5, y: 0 },
  ],
  CO2: [
    { el: "O", x: -9, y: 0 },
    { el: "C", x: 0, y: 0 },
    { el: "O", x: 9, y: 0 },
  ],
  CH4: [
    { el: "C", x: 0, y: 0 },
    { el: "H", x: 0, y: -6.5 },
    { el: "H", x: -6, y: 3 },
    { el: "H", x: 6, y: 3 },
    { el: "H", x: 0, y: 6 },
  ],
  NH3: [
    { el: "N", x: 0, y: 0 },
    { el: "H", x: -6, y: 3.5 },
    { el: "H", x: 6, y: 3.5 },
    { el: "H", x: 0, y: -6.5 },
  ],
  NaCl: [
    { el: "Na", x: -5.5, y: 0 },
    { el: "Cl", x: 6, y: 0 },
  ],
  MgO: [
    { el: "Mg", x: -5, y: 0 },
    { el: "O", x: 6, y: 0 },
  ],
  CaCO3: [
    { el: "Ca", x: -10, y: 0 },
    { el: "C", x: 5, y: 0 },
    { el: "O", x: 5, y: -8 },
    { el: "O", x: 12, y: 4.5 },
    { el: "O", x: -1.5, y: 4.5 },
  ],
};

/**
 * CₙH₂ₙ₊₂ alkanes (e.g. candle wax, C₂₅H₅₂) as a zig-zag chain: each carbon
 * carries two hydrogens on its outer side, and each end carbon one more.
 */
function alkaneChain(n: number): SpriteAtom[] {
  const step = 5.2;
  const width = (n - 1) * step;
  const atoms: SpriteAtom[] = [];
  for (let i = 0; i < n; i++) {
    const x = i * step - width / 2;
    const up = i % 2 === 0;
    const y = up ? -1.5 : 1.5;
    const hy = up ? -6.5 : 6.5;
    atoms.push({ el: "C", x, y }, { el: "H", x: x - 1.8, y: hy }, { el: "H", x: x + 1.8, y: hy });
  }
  atoms.push({ el: "H", x: -width / 2 - 5, y: -1.5 }, { el: "H", x: width / 2 + 5, y: (n - 1) % 2 === 0 ? -1.5 : 1.5 });
  return atoms;
}

export function spriteFor(formula: string): SpriteAtom[] {
  if (SPRITES[formula]) return SPRITES[formula];
  const { elements } = parseFormula(formula);
  const keys = Object.keys(elements);
  if (keys.length === 2 && elements.C && elements.H === 2 * elements.C + 2 && elements.C > 4) return alkaneChain(elements.C);
  const atoms = keys.flatMap((el) => Array.from({ length: elements[el] }, () => el));
  if (atoms.length === 1) return [{ el: atoms[0], x: 0, y: 0 }];
  // Golden-angle spiral: a compact, deterministic cluster for big molecules (e.g. sucrose).
  return atoms.map((el, i) => {
    const r = 2.3 * Math.sqrt(i + 0.5);
    const a = i * 2.39996;
    return { el, x: round3(r * Math.cos(a)), y: round3(r * Math.sin(a)) };
  });
}

/** Half-width and half-height of a sprite, including atom radii. */
export function spriteExtent(formula: string): { w: number; h: number } {
  const s = spriteFor(formula);
  return {
    w: Math.max(...s.map((a) => Math.abs(a.x) + atomRadius(a.el))),
    h: Math.max(...s.map((a) => Math.abs(a.y) + atomRadius(a.el))),
  };
}
