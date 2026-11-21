import { neighbours, type Molecule } from "./molecule";

/**
 * 2D coordinates for a bond-line (skeletal) drawing of an acyclic molecule:
 * the longest path of heavy atoms as a zigzag, branches hanging up or down,
 * and their own chains zigzagging away from the spine. Bond length 1.
 * Rings are drawn as regular polygons.
 */

export interface Point {
  x: number;
  y: number;
}

const rot = (v: Point, deg: number): Point => {
  const r = (deg * Math.PI) / 180;
  return { x: v.x * Math.cos(r) - v.y * Math.sin(r), y: v.x * Math.sin(r) + v.y * Math.cos(r) };
};

function farthest(m: Molecule, from: number, blocked: Set<number>): { atom: number; path: number[] } {
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  let last = from;
  while (queue.length) {
    const x = queue.shift()!;
    last = x;
    for (const n of neighbours(m, x)) if (!prev.has(n.atom) && !blocked.has(n.atom)) {
      prev.set(n.atom, x);
      queue.push(n.atom);
    }
  }
  const path: number[] = [];
  for (let x = last; x !== -1; x = prev.get(x)!) path.unshift(x);
  return { atom: last, path };
}

/** The longest path (by atom count) in an acyclic molecule. */
export function longestPath(m: Molecule): number[] {
  if (!m.atoms.length) return [];
  const a = farthest(m, 0, new Set()).atom;
  return farthest(m, a, new Set()).path;
}

export function layout(m: Molecule, spine?: number[]): Point[] {
  const pos: Point[] = m.atoms.map(() => ({ x: 0, y: 0 }));
  if (m.bonds.length >= m.atoms.length) return ringLayout(m);
  const main = spine && spine.length ? extendSpine(m, spine) : longestPath(m);
  const placed = new Set<number>();
  main.forEach((a, k) => {
    pos[a] = { x: k * Math.cos(Math.PI / 6), y: k % 2 ? -0.5 : 0 };
    placed.add(a);
  });

  main.forEach((a, k) => {
    const up = k % 2 === 1;
    const kids = neighbours(m, a).filter((n) => !placed.has(n.atom)).map((n) => n.atom);
    const isEnd = (k === 0 || k === main.length - 1) && main.length > 1;
    let dirs: Point[];
    if (main.length === 1) {
      // A single centre atom (CHCl₃, methanol): spread the substituents evenly.
      dirs = kids.map((_, i) => rot({ x: 1, y: 0 }, (360 * i) / kids.length - 90));
    } else if (isEnd) {
      // Continue the zigzag outward; fan several substituents around that direction.
      const inner = main[k === 0 ? 1 : k - 1];
      const axis = { x: pos[a].x - pos[inner].x, y: pos[a].y - pos[inner].y };
      const zig = rot(axis, (k === 0 ? 1 : -1) * (up ? -60 : 60));
      dirs = kids.length === 1 ? [zig] : kids.length === 2 ? [rot(axis, -60), rot(axis, 60)] : [rot(axis, -90), axis, rot(axis, 90)];
    } else {
      const outward: Point = { x: 0, y: up ? -1 : 1 };
      dirs = kids.length === 1 ? [outward] : [outward, { x: 0, y: -outward.y }];
    }
    kids.forEach((kid, i) => {
      pos[kid] = { x: pos[a].x + dirs[i].x, y: pos[a].y + dirs[i].y };
      placed.add(kid);
    });
    kids.forEach((kid, i) => growChain(kid, dirs[i], 1));
  });

  /** Zigzag a branch chain onward from `atom`. */
  function growChain(atom: number, dir: Point, d: number) {
    const kids = neighbours(m, atom).filter((n) => !placed.has(n.atom)).map((n) => n.atom);
    if (!kids.length) return;
    const zig = rot(dir, d % 2 ? 60 : -60);
    const dirs = kids.length === 1 ? [zig] : kids.length === 2 ? [zig, rot(dir, d % 2 ? -60 : 60)] : [zig, dir, rot(dir, d % 2 ? -60 : 60)];
    kids.forEach((kid, i) => {
      pos[kid] = { x: pos[atom].x + dirs[i].x, y: pos[atom].y + dirs[i].y };
      placed.add(kid);
    });
    kids.forEach((kid) => growChain(kid, dir, d + 1));
  }
  return pos;
}

/** Extend a carbon parent chain to the longest heavy-atom path through it (so –OH or –Cl at an end continues the zigzag). */
function extendSpine(m: Molecule, spine: number[]): number[] {
  const set = new Set(spine);
  const ext = (end: number, inner: number) => {
    const next = neighbours(m, end).filter((n) => n.atom !== inner && !set.has(n.atom) && m.atoms[n.atom].el !== "C");
    return next.length === 1 && neighbours(m, next[0].atom).length === 1 ? [next[0].atom] : [];
  };
  if (spine.length === 1) return spine;
  return [...ext(spine[0], spine[1]).reverse(), ...spine, ...ext(spine[spine.length - 1], spine[spine.length - 2])];
}

function ringLayout(m: Molecule): Point[] {
  const n = m.atoms.length;
  const r = 1 / (2 * Math.sin(Math.PI / n));
  // Walk the ring in bond order.
  const order: number[] = [0];
  while (order.length < n) {
    const last = order[order.length - 1];
    const next = neighbours(m, last).map((x) => x.atom).find((a) => !order.includes(a));
    if (next === undefined) break;
    order.push(next);
  }
  const pos: Point[] = m.atoms.map(() => ({ x: 0, y: 0 }));
  order.forEach((a, k) => (pos[a] = { x: r * Math.cos((2 * Math.PI * k) / n - Math.PI / 2), y: r * Math.sin((2 * Math.PI * k) / n - Math.PI / 2) }));
  return pos;
}
