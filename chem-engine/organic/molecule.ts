/**
 * Molecules as graphs, parsed from a subset of SMILES: the organic elements
 * C, N, O, S, F, Cl, Br, I written bare (implicit hydrogens), branches in
 * parentheses, single (default), double (=) and triple (#) bonds, and ring
 * closures with digits. Enough for the molecules of Units 8 and 9.
 */

export type Element = "C" | "N" | "O" | "S" | "F" | "Cl" | "Br" | "I";

export interface Atom {
  el: Element;
  /** Implicit hydrogens. */
  h: number;
}

export interface Bond {
  a: number;
  b: number;
  order: 1 | 2 | 3;
}

export interface Molecule {
  atoms: Atom[];
  bonds: Bond[];
}

const VALENCE: Record<Element, number> = { C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1, Br: 1, I: 1 };

export class SmilesError extends Error {}

/** Course molecules are small; larger input is refused so naming and isomer searches stay fast. */
export const MAX_SMILES_LENGTH = 200;
export const MAX_HEAVY_ATOMS = 30;

export function parseSmiles(input: string): Molecule {
  const s = input.trim();
  if (!s) throw new SmilesError("Type a SMILES string, e.g. CCO for ethanol.");
  if (s.length > MAX_SMILES_LENGTH) throw new SmilesError(`That SMILES is too long: up to ${MAX_SMILES_LENGTH} characters here.`);
  const atoms: Atom[] = [];
  const bonds: Bond[] = [];
  const stack: number[] = [];
  const rings = new Map<string, { atom: number; order: 1 | 2 | 3 }>();
  let prev = -1;
  let pending: 1 | 2 | 3 = 1;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    const two = s.slice(i, i + 2);
    if (two === "Cl" || two === "Br") {
      atoms.push({ el: two as Element, h: 0 });
      i += 2;
    } else if ("CNOSFI".includes(ch)) {
      atoms.push({ el: ch as Element, h: 0 });
      i += 1;
    } else if (ch === "(") {
      if (prev < 0) throw new SmilesError("A branch must follow an atom.");
      stack.push(prev);
      i += 1;
      continue;
    } else if (ch === ")") {
      if (!stack.length) throw new SmilesError("Unbalanced ')'.");
      prev = stack.pop()!;
      i += 1;
      continue;
    } else if (ch === "=" || ch === "#" || ch === "-") {
      pending = ch === "=" ? 2 : ch === "#" ? 3 : 1;
      i += 1;
      continue;
    } else if (/[1-9]/.test(ch)) {
      if (prev < 0) throw new SmilesError("A ring number must follow an atom.");
      const open = rings.get(ch);
      if (open) {
        bonds.push({ a: open.atom, b: prev, order: pending !== 1 ? pending : open.order });
        rings.delete(ch);
      } else rings.set(ch, { atom: prev, order: pending });
      pending = 1;
      i += 1;
      continue;
    } else {
      throw new SmilesError(`Can't read “${ch}” at position ${i + 1}. Use C, N, O, S, F, Cl, Br, I, ( ), =, # and ring digits.`);
    }
    const idx = atoms.length - 1;
    if (prev >= 0) bonds.push({ a: prev, b: idx, order: pending });
    pending = 1;
    prev = idx;
  }
  if (stack.length) throw new SmilesError("Unclosed '('.");
  if (atoms.length > MAX_HEAVY_ATOMS) throw new SmilesError(`Up to ${MAX_HEAVY_ATOMS} atoms (not counting H) here: that molecule has ${atoms.length}.`);
  if (rings.size) throw new SmilesError("A ring number is opened but never closed.");
  atoms.forEach((a, k) => {
    const used = bonds.filter((b) => b.a === k || b.b === k).reduce((t, b) => t + b.order, 0);
    const h = VALENCE[a.el] - used;
    if (h < 0) throw new SmilesError(`${a.el} has too many bonds (atom ${k + 1}).`);
    a.h = h;
  });
  return { atoms, bonds };
}

export const neighbours = (m: Molecule, i: number) => m.bonds.filter((b) => b.a === i || b.b === i).map((b) => ({ atom: b.a === i ? b.b : b.a, order: b.order }));
export const bondBetween = (m: Molecule, i: number, j: number) => m.bonds.find((b) => (b.a === i && b.b === j) || (b.a === j && b.b === i));

/** Molecular formula in Hill order (C, H, then alphabetical), formula notation ("C2H6O"). */
export function molecularFormula(m: Molecule): string {
  const counts: Record<string, number> = {};
  for (const a of m.atoms) {
    counts[a.el] = (counts[a.el] ?? 0) + 1;
    if (a.h) counts.H = (counts.H ?? 0) + a.h;
  }
  const order = ["C", "H", ...Object.keys(counts).filter((k) => k !== "C" && k !== "H").sort()];
  return order.filter((k) => counts[k]).map((k) => `${k}${counts[k] === 1 ? "" : counts[k]}`).join("");
}

/** Degree of unsaturation (rings + π bonds) from the formula: (2C + 2 + N − H − X) / 2. */
export function degreeOfUnsaturation(m: Molecule): number {
  const n = (el: string) => m.atoms.filter((a) => a.el === el).length;
  const H = m.atoms.reduce((t, a) => t + a.h, 0);
  const X = n("F") + n("Cl") + n("Br") + n("I");
  return (2 * n("C") + 2 + n("N") - H - X) / 2;
}

/** Condensed formula along a path is left to the namer; this gives a line formula like CH3CH2OH for simple chains. */
export function isAcyclic(m: Molecule): boolean {
  return m.bonds.length === m.atoms.length - 1;
}

/** Recompute implicit hydrogens after the graph has been edited (throws if an atom is over its valence). */
export function withHydrogens(m: Molecule): Molecule {
  const atoms = m.atoms.map((a, k) => {
    const used = m.bonds.filter((b) => b.a === k || b.b === k).reduce((t, b) => t + b.order, 0);
    const h = VALENCE[a.el] - used;
    if (h < 0) throw new SmilesError(`${a.el} has too many bonds (atom ${k + 1}).`);
    return { el: a.el, h };
  });
  return { atoms, bonds: m.bonds.map((b) => ({ ...b })) };
}

/**
 * SMILES for a molecule (hydrogens implicit). Acyclic molecules are written
 * from one end of the longest chain, branches in brackets; ring bonds get
 * closure digits.
 */
export function toSmiles(m: Molecule): string {
  if (!m.atoms.length) return "";
  // start at an end atom (degree 1), preferring carbon and a low index
  const deg = (i: number) => neighbours(m, i).length;
  const ends = m.atoms.map((_, i) => i).filter((i) => deg(i) <= 1);
  const start = ends.find((i) => m.atoms[i].el === "C") ?? ends[0] ?? 0;
  // DFS to find tree edges and ring-closure edges
  const order: number[] = [];
  const parent = new Map<number, number>([[start, -1]]);
  const closures: [number, number][] = [];
  const visit = (v: number) => {
    order.push(v);
    for (const n of neighbours(m, v)) {
      if (n.atom === parent.get(v)) continue;
      if (parent.has(n.atom)) {
        if (order.indexOf(n.atom) < order.indexOf(v)) closures.push([n.atom, v]);
        continue;
      }
      parent.set(n.atom, v);
      visit(n.atom);
    }
  };
  visit(start);
  const digits = new Map<number, string[]>();
  closures.forEach(([a, b], k) => {
    const d = String(k + 1);
    const o = bondBetween(m, a, b)!.order;
    const sym = o === 2 ? "=" : o === 3 ? "#" : "";
    digits.set(a, [...(digits.get(a) ?? []), sym + d]);
    digits.set(b, [...(digits.get(b) ?? []), d]);
  });
  const depth = (v: number, from: number): number => 1 + Math.max(0, ...neighbours(m, v).filter((n) => n.atom !== from && parent.get(n.atom) === v).map((n) => depth(n.atom, v)));
  const write = (v: number): string => {
    const kids = neighbours(m, v).filter((n) => parent.get(n.atom) === v);
    kids.sort((a, b) => depth(a.atom, v) - depth(b.atom, v));
    const main = kids.pop();
    const bond = (o: number) => (o === 2 ? "=" : o === 3 ? "#" : "");
    return m.atoms[v].el + (digits.get(v) ?? []).join("") + kids.map((k) => `(${bond(k.order)}${write(k.atom)})`).join("") + (main ? bond(main.order) + write(main.atom) : "");
  };
  return write(start);
}
