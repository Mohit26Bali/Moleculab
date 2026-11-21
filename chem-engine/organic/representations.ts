import { longestPath } from "./layout";
import { isAcyclic, neighbours, type Element, type Molecule } from "./molecule";

/**
 * Ways of writing a molecule (NCERT 8.3): the condensed structural formula
 * (CH₃CH₂OH) and the complete structural formula (every atom and bond drawn,
 * on a grid). Bond-line drawings are `layout` + SkeletalDrawing.
 *
 * Both handle acyclic molecules only; for rings they return null.
 */

const BOND = ["", "", "=", "≡"];

/** Atom with its hydrogens: CH3, CH2, OH, NH2, Cl. */
const group = (m: Molecule, i: number) => {
  const a = m.atoms[i];
  return a.h ? `${a.el}H${a.h > 1 ? a.h : ""}` : a.el;
};
/** The same group written leftwards: HO, H2N. */
const groupLeft = (m: Molecule, i: number) => {
  const a = m.atoms[i];
  return a.h && a.el !== "C" ? `H${a.h > 1 ? a.h : ""}${a.el}` : group(m, i);
};

const isTerminalHetero = (m: Molecule, i: number) => m.atoms[i].el !== "C" && neighbours(m, i).length === 1;
const HALOGEN = new Set<Element>(["F", "Cl", "Br", "I"]);

/** Longest path through the "core": every atom except terminal heteroatoms (OH, =O, Cl…). */
function corePath(m: Molecule, core: Set<number>): number[] {
  const sub: Molecule = { atoms: m.atoms, bonds: m.bonds.filter((b) => core.has(b.a) && core.has(b.b)) };
  const start = [...core][0];
  const bfs = (from: number) => {
    const prev = new Map<number, number>([[from, -1]]);
    const q = [from];
    let last = from;
    while (q.length) {
      const x = q.shift()!;
      last = x;
      for (const n of neighbours(sub, x)) if (!prev.has(n.atom) && core.has(n.atom)) {
        prev.set(n.atom, x);
        q.push(n.atom);
      }
    }
    const path: number[] = [];
    for (let x = last; x !== -1; x = prev.get(x)!) path.unshift(x);
    return path;
  };
  return bfs(bfs(start).at(-1)!);
}

/**
 * The core chain, oriented so groups like OH and =O end up on the right
 * (CH3CH2OH, CH3CHO); otherwise in the order the SMILES was written.
 */
function orientedCore(m: Molecule, core: Set<number>): number[] {
  const path = corePath(m, core);
  const tail = (i: number) => neighbours(m, i).filter((n) => isTerminalHetero(m, n.atom)).length;
  const [t0, t1] = [tail(path[0]), tail(path.at(-1)!)];
  return path.length > 1 && (t0 > t1 || (t0 === t1 && path[0] > path.at(-1)!)) ? [...path].reverse() : path;
}

/** The chain the formulas are written along: every atom except terminal heteroatoms (or the one atom of CH3OH). */
function mainChain(m: Molecule): number[] {
  const core = new Set(m.atoms.map((_, i) => i).filter((i) => !isTerminalHetero(m, i)));
  if (core.size === 0) return longestPath(m);
  return orientedCore(m, core);
}

/** Terminal heteroatoms on atom i, written inline ("OOH" for =O + OH, "Cl3"), and those needing brackets. */
function terminals(m: Molecule, i: number, atEnd: boolean, leftwards: boolean) {
  const ts = neighbours(m, i).filter((n) => isTerminalHetero(m, n.atom));
  const dbl = ts.filter((n) => n.order > 1);
  const single = ts.filter((n) => n.order === 1);
  const counts = new Map<string, number>();
  for (const n of single) {
    const g = leftwards ? groupLeft(m, n.atom) : group(m, n.atom);
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  let inline = dbl.map((n) => group(m, n.atom)).join("");
  let bracketed = "";
  for (const [g, c] of counts) {
    const halogen = HALOGEN.has(g as Element);
    const many = c > 1 ? (g.length > 1 && !halogen ? `(${g})${c}` : `${g}${c}`) : g;
    if (atEnd || halogen || inline) inline += many;
    else bracketed += c > 1 ? many : `(${g})`;
  }
  return { inline, bracketed };
}

/** A carbon branch, written away from its parent: CH3, CH2CH3, CH(CH3)2. */
function branchText(m: Molecule, start: number, parent: number): string {
  const seen = new Set([parent]);
  let text = "";
  let cur = start;
  let prev = parent;
  for (;;) {
    seen.add(cur);
    const onward = neighbours(m, cur).filter((n) => n.atom !== prev && !isTerminalHetero(m, n.atom) && !seen.has(n.atom));
    const isEnd = onward.length === 0;
    const t = terminals(m, cur, isEnd, false);
    text += group(m, cur);
    if (isEnd) return text + t.inline + t.bracketed;
    // continue along the longest sub-branch; the rest go in brackets
    const depth = (a: number, from: number): number => 1 + Math.max(0, ...neighbours(m, a).filter((n) => n.atom !== from && !isTerminalHetero(m, n.atom)).map((n) => depth(n.atom, a)));
    const sorted = [...onward].sort((x, y) => depth(y.atom, cur) - depth(x.atom, cur));
    const [main, ...side] = sorted;
    text += t.inline + t.bracketed + bracketGroups(m, side, cur);
    text += BOND[main.order];
    prev = cur;
    cur = main.atom;
  }
}

/** Side branches in brackets, identical ones grouped: (CH3)2. */
function bracketGroups(m: Molecule, side: { atom: number; order: number }[], parent: number) {
  const texts = side.map((n) => `${BOND[n.order]}${branchText(m, n.atom, parent)}`);
  const counts = new Map<string, number>();
  for (const t of texts) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([t, c]) => `(${t})${c > 1 ? c : ""}`).join("");
}

/** Condensed structural formula in formula notation ("CH3CH(OH)CH3"); null for rings. */
export function condensedFormula(m: Molecule): string | null {
  if (!isAcyclic(m)) return null;
  if (m.atoms.length === 1) return group(m, 0);
  const core = new Set(m.atoms.map((_, i) => i).filter((i) => !isTerminalHetero(m, i)));
  if (core.size === 0) return null;
  const path = orientedCore(m, core);
  // Groups like OH and =O read best at the right-hand end (CH3CH2OH, CH3CHO);
  // otherwise follow the order the SMILES was written in.
  const onPath = new Set(path);
  let text = "";
  path.forEach((a, k) => {
    const first = k === 0 && path.length > 1;
    const end = k === 0 || k === path.length - 1;
    const t = terminals(m, a, end, first);
    const side = neighbours(m, a).filter((n) => !onPath.has(n.atom) && !isTerminalHetero(m, n.atom));
    text += first ? t.inline + group(m, a) + t.bracketed : group(m, a) + t.inline + t.bracketed;
    text += bracketGroups(m, side, a);
    if (k < path.length - 1) {
      const b = neighbours(m, a).find((n) => n.atom === path[k + 1])!;
      text += BOND[b.order];
    }
  });
  return text;
}

// ── complete structural formula ──

export interface GridAtom {
  el: string;
  x: number;
  y: number;
  /** Index of the heavy atom this H belongs to (H only). */
  on?: number;
}

export interface GridBond {
  a: number;
  b: number;
  order: number;
}

const HEAVY = 1.6;
const H_LEN = 0.8;
const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
];
const DIAG = [
  { x: 0.71, y: -0.71 },
  { x: -0.71, y: -0.71 },
  { x: 0.71, y: 0.71 },
  { x: -0.71, y: 0.71 },
];

/**
 * Complete structural formula on a grid: the longest chain left to right,
 * branches straight up or down, every hydrogen drawn. Returns null for rings,
 * or if a crowded molecule can't be laid out without overlaps.
 */
export function completeLayout(m: Molecule): { atoms: GridAtom[]; bonds: GridBond[] } | null {
  if (!isAcyclic(m)) return null;
  const atoms: GridAtom[] = m.atoms.map((a) => ({ el: a.el, x: NaN, y: NaN }));
  const bonds: GridBond[] = m.bonds.map((b) => ({ ...b }));
  const used = m.atoms.map(() => new Set<string>());
  const key = (d: { x: number; y: number }) => `${d.x},${d.y}`;
  const clear = (x: number, y: number, min: number) => atoms.every((p) => Number.isNaN(p.x) || Math.hypot(p.x - x, p.y - y) >= min);

  const path = mainChain(m);
  path.forEach((a, k) => {
    atoms[a].x = k * HEAVY;
    atoms[a].y = 0;
    if (k > 0) used[a].add(key(DIRS[1]));
    if (k < path.length - 1) used[a].add(key(DIRS[0]));
  });

  const place = (a: number, prefer: { x: number; y: number }[]): boolean => {
    for (const n of neighbours(m, a)) {
      if (!Number.isNaN(atoms[n.atom].x)) continue;
      const d = prefer.find((dd) => !used[a].has(key(dd)) && clear(atoms[a].x + dd.x * HEAVY, atoms[a].y + dd.y * HEAVY, 1.2));
      if (!d) return false;
      used[a].add(key(d));
      atoms[n.atom].x = atoms[a].x + d.x * HEAVY;
      atoms[n.atom].y = atoms[a].y + d.y * HEAVY;
      used[n.atom].add(key({ x: -d.x, y: -d.y }));
      // carry on in the same direction, then turn
      const next = [d, ...DIRS.filter((q) => q.x !== d.x || q.y !== d.y)];
      if (!place(n.atom, next)) return false;
    }
    return true;
  };
  for (const [k, a] of path.entries()) {
    const vertical = k % 2 ? [DIRS[3], DIRS[2]] : [DIRS[2], DIRS[3]];
    // chain ends send their groups (OH, Cl…) outwards first: CH3–CH2–O–H
    const order = k === path.length - 1 ? [DIRS[0], ...vertical, DIRS[1]] : k === 0 && path.length > 1 ? [DIRS[1], ...vertical, DIRS[0]] : [...vertical, DIRS[0], DIRS[1]];
    if (!place(a, order)) return null;
  }

  // hydrogens: straight directions first, then diagonals
  m.atoms.forEach((a, i) => {
    for (let h = 0; h < a.h; h++) {
      const free = [...DIRS, ...DIAG].find((d) => !used[i].has(key(d)) && clear(atoms[i].x + d.x * H_LEN, atoms[i].y + d.y * H_LEN, 0.55));
      if (!free) {
        atoms.push({ el: "?", x: NaN, y: NaN });
        return;
      }
      used[i].add(key(free));
      atoms.push({ el: "H", x: atoms[i].x + free.x * H_LEN, y: atoms[i].y + free.y * H_LEN, on: i });
      bonds.push({ a: i, b: atoms.length - 1, order: 1 });
    }
  });
  if (atoms.some((p) => p.el === "?" || Number.isNaN(p.x))) return null;
  return { atoms, bonds };
}
