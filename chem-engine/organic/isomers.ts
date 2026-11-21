import { longestPath } from "./layout";
import { neighbours, type Molecule } from "./molecule";

/**
 * Structural isomers by enumeration (NCERT 8.6.1). Saturated, acyclic
 * molecules only: CₙH₂ₙ₊₂ (alkanes) and CₙH₂ₙ₊₂O (alcohols and ethers).
 * Heavy-atom trees are grown one atom at a time and kept once each by a
 * canonical string (the smallest rooted form over all roots).
 */

type El = "C" | "O";
const MAX_DEGREE: Record<El, number> = { C: 4, O: 2 };

interface Tree {
  el: El[];
  adj: number[][];
}

function rooted(t: Tree, v: number, parent: number): string {
  const kids = t.adj[v].filter((u) => u !== parent).map((u) => rooted(t, u, v)).sort();
  return t.el[v] + (kids.length ? `(${kids.join("")})` : "");
}

function canonical(t: Tree): string {
  let best = "";
  for (let v = 0; v < t.el.length; v++) {
    const s = rooted(t, v, -1);
    if (!best || s < best) best = s;
  }
  return best;
}

function grow(trees: Tree[], el: El): Tree[] {
  const out = new Map<string, Tree>();
  for (const t of trees)
    for (let v = 0; v < t.el.length; v++) {
      if (t.adj[v].length >= MAX_DEGREE[t.el[v]]) continue;
      const n = t.el.length;
      const nt: Tree = { el: [...t.el, el], adj: [...t.adj.map((a) => [...a]), [v]] };
      nt.adj[v].push(n);
      const key = canonical(nt);
      if (!out.has(key)) out.set(key, nt);
    }
  return [...out.values()];
}

/** SMILES for a tree, written from one end of its longest chain. */
function treeSmiles(t: Tree): string {
  const m: Molecule = { atoms: t.el.map((el) => ({ el, h: 0 })), bonds: t.adj.flatMap((a, i) => a.filter((j) => j > i).map((j) => ({ a: i, b: j, order: 1 as const }))) };
  const path = longestPath(m);
  const onPath = new Set(path);
  // prefer starting at a carbon end
  const start = t.el[path[0]] === "O" && t.el[path.at(-1)!] === "C" ? path.at(-1)! : path[0];
  const write = (v: number, parent: number): string => {
    const kids = t.adj[v].filter((u) => u !== parent);
    // continue along the main chain last, branches (shortest first) in brackets
    const depth = (u: number, from: number): number => 1 + Math.max(0, ...t.adj[u].filter((w) => w !== from).map((w) => depth(w, u)));
    kids.sort((a, b) => (onPath.has(a) ? 1 : 0) - (onPath.has(b) ? 1 : 0) || depth(a, v) - depth(b, v));
    const main = kids.pop();
    return t.el[v] + kids.map((k) => `(${write(k, v)})`).join("") + (main !== undefined ? write(main, v) : "");
  };
  return write(start, -1);
}

export class IsomerError extends Error {}

/** Every structural isomer with `carbons` C and `oxygens` (0 or 1) O, saturated and acyclic, as SMILES. */
export function isomerSmiles(carbons: number, oxygens: 0 | 1 = 0): string[] {
  if (carbons < 1 || carbons > 8) throw new IsomerError("Between 1 and 8 carbons, please.");
  let trees: Tree[] = [{ el: ["C"], adj: [[]] }];
  for (let i = 1; i < carbons; i++) trees = grow(trees, "C");
  if (oxygens) trees = grow(trees, "O").concat(insertEtherO(trees));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of trees) {
    const k = canonical(t);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(treeSmiles(t));
  }
  return out;
}

/** Ethers: an O placed into each C–C bond of each carbon tree. */
function insertEtherO(trees: Tree[]): Tree[] {
  const out: Tree[] = [];
  for (const t of trees)
    t.adj.forEach((a, i) =>
      a.filter((j) => j > i).forEach((j) => {
        const n = t.el.length;
        const adj = t.adj.map((x) => [...x]);
        adj[i] = adj[i].map((x) => (x === j ? n : x));
        adj[j] = adj[j].map((x) => (x === i ? n : x));
        out.push({ el: [...t.el, "O"], adj: [...adj, [i, j]] });
      }),
    );
  return out;
}

/** Number of alkane isomers CₙH₂ₙ₊₂. */
export const alkaneIsomerCount = (n: number) => isomerSmiles(n).length;

// ── classifying a pair ──

export type GroupClass = "alkane" | "alcohol" | "ether";

export function classOf(m: Molecule): GroupClass {
  const o = m.atoms.findIndex((a) => a.el === "O");
  if (o < 0) return "alkane";
  return m.atoms[o].h ? "alcohol" : "ether";
}

/** Canonical form of the carbon skeleton (O removed; for ethers the two sides stay separate). */
function carbonSkeleton(m: Molecule): string {
  const carbons = m.atoms.map((a, i) => i).filter((i) => m.atoms[i].el === "C");
  const idx = new Map(carbons.map((c, k) => [c, k]));
  const t: Tree = { el: carbons.map(() => "C"), adj: carbons.map(() => []) };
  for (const b of m.bonds)
    if (idx.has(b.a) && idx.has(b.b)) {
      t.adj[idx.get(b.a)!].push(idx.get(b.b)!);
      t.adj[idx.get(b.b)!].push(idx.get(b.a)!);
    }
  return canonical(t);
}

/** Canonical form of the whole molecule (heavy atoms). */
export function canonicalForm(m: Molecule): string {
  return canonical({ el: m.atoms.map((a) => a.el as El), adj: m.atoms.map((_, i) => neighbours(m, i).map((n) => n.atom)) });
}

export type IsomerKind = "identical" | "not isomers" | "chain" | "position" | "functional group" | "metamerism";

/**
 * The NCERT category for two structures with the same molecular formula:
 * chain (different carbon skeleton), position (same skeleton, group moved),
 * functional group (alcohol against ether), metamerism (ethers with different
 * alkyl groups on either side of the O).
 */
export function isomerKind(a: Molecule, b: Molecule): IsomerKind {
  const formula = (m: Molecule) => {
    const c = m.atoms.filter((x) => x.el === "C").length;
    const o = m.atoms.filter((x) => x.el === "O").length;
    const h = m.atoms.reduce((t, x) => t + x.h, 0);
    return `${c}-${h}-${o}`;
  };
  if (formula(a) !== formula(b)) return "not isomers";
  if (canonicalForm(a) === canonicalForm(b)) return "identical";
  const ca = classOf(a);
  const cb = classOf(b);
  if (ca !== cb) return "functional group";
  if (ca === "ether") return "metamerism";
  if (ca === "alkane") return "chain";
  return carbonSkeleton(a) === carbonSkeleton(b) ? "position" : "chain";
}

// ── stereo preview ──

/** Carbons bonded to four different groups (stereocentres). */
export function chiralCentres(m: Molecule): number[] {
  const branch = (v: number, parent: number): string => {
    const kids = neighbours(m, v).filter((n) => n.atom !== parent).map((n) => branch(n.atom, v));
    for (let h = 0; h < m.atoms[v].h; h++) kids.push("H");
    return m.atoms[v].el + `(${kids.sort().join(",")})`;
  };
  return m.atoms
    .map((a, i) => ({ a, i }))
    .filter(({ a, i }) => {
      if (a.el !== "C" || a.h > 1 || neighbours(m, i).length + a.h !== 4) return false;
      const groups = neighbours(m, i).map((n) => branch(n.atom, i));
      if (a.h) groups.push("H");
      return new Set(groups).size === 4;
    })
    .map(({ i }) => i);
}
