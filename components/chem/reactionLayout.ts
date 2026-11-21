import { atomRadius, spriteExtent, spriteFor } from "./molecules";

/**
 * Lays out a reaction for a particle view and pairs every atom before with
 * an atom of the same element after, so an animation can move each atom from
 * its reactant to its product. Atoms are only ever moved — never created or
 * destroyed — which is the law of conservation of mass at the particle level.
 */

export interface LensSpecies {
  formula: string;
  count: number;
  /** Reactant that comes in from outside the view (e.g. O₂ from the air in an open crucible). */
  enters?: boolean;
  /** Product that leaves the view (e.g. CO₂ escaping from an open candle). */
  leaves?: boolean;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PlacedAtom {
  el: string;
  x: number;
  y: number;
  /** false if this atom is outside the view at this moment. */
  inView: boolean;
}

export interface AtomPath {
  id: number;
  el: string;
  r: number;
  from: PlacedAtom;
  to: PlacedAtom;
}

const GAP = 5;

/** Flow layout: molecules in rows, wrapping, centred; scaled down if they don't fit. */
function place(species: LensSpecies[], box: Box, flag: "enters" | "leaves", maxScale: number): { atoms: PlacedAtom[]; scale: number } {
  const molecules = species.flatMap((s) => Array.from({ length: s.count }, () => s));
  const inside = molecules.filter((m) => !m[flag]);
  const outside = molecules.filter((m) => m[flag]);

  const fit = (scale: number) => {
    const rows: { items: { m: LensSpecies; w: number; h: number }[]; width: number; height: number }[] = [];
    let row = { items: [] as { m: LensSpecies; w: number; h: number }[], width: 0, height: 0 };
    for (const m of inside) {
      const e = spriteExtent(m.formula);
      const w = 2 * e.w * scale;
      const h = 2 * e.h * scale;
      if (row.items.length && row.width + GAP + w > box.w) {
        rows.push(row);
        row = { items: [], width: 0, height: 0 };
      }
      row.width += (row.items.length ? GAP : 0) + w;
      row.height = Math.max(row.height, h);
      row.items.push({ m, w, h });
    }
    if (row.items.length) rows.push(row);
    const total = rows.reduce((a, r) => a + r.height, 0) + GAP * Math.max(0, rows.length - 1);
    return { rows, total };
  };

  let scale = maxScale;
  let layout = fit(scale);
  while (layout.total > box.h && scale > 0.3) {
    scale *= 0.9;
    layout = fit(scale);
  }

  const atoms: PlacedAtom[] = [];
  let y = box.y + (box.h - layout.total) / 2;
  for (const row of layout.rows) {
    let x = box.x + (box.w - row.width) / 2;
    for (const item of row.items) {
      const cx = x + item.w / 2;
      const cy = y + row.height / 2;
      for (const a of spriteFor(item.m.formula)) atoms.push({ el: a.el, x: cx + a.x * scale, y: cy + a.y * scale, inView: true });
      x += item.w + GAP;
    }
    y += row.height + GAP;
  }

  // Molecules outside the view wait (or end up) in a band above it.
  outside.forEach((m, i) => {
    const cx = box.x + ((i + 0.5) / outside.length) * box.w;
    const cy = box.y - 40 - (i % 3) * 14;
    for (const a of spriteFor(m.formula)) atoms.push({ el: a.el, x: cx + a.x * scale, y: cy + a.y * scale, inView: false });
  });

  return { atoms, scale };
}

/** `maxScale` above 1 lets a few molecules be drawn larger when there's room (default: natural size). */
export function layoutReaction(reactants: LensSpecies[], products: LensSpecies[], box: Box, maxScale = 1): { paths: AtomPath[]; scale: number } {
  const before = place(reactants, box, "enters", maxScale);
  const after = place(products, box, "leaves", maxScale);

  const countBy = (atoms: PlacedAtom[]) => atoms.reduce<Record<string, number>>((acc, a) => ((acc[a.el] = (acc[a.el] ?? 0) + 1), acc), {});
  const b = countBy(before.atoms);
  const a = countBy(after.atoms);
  for (const el of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if ((a[el] ?? 0) !== (b[el] ?? 0)) throw new Error(`Unbalanced: ${b[el] ?? 0} ${el} atoms before, ${a[el] ?? 0} after.`);
  }

  // Greedy nearest pairing per element, so atoms travel short, readable paths.
  const unused = new Set(before.atoms.map((_, i) => i));
  const scale = Math.min(before.scale, after.scale);
  const paths: AtomPath[] = after.atoms.map((to, id) => {
    let best = -1;
    let bestD = Infinity;
    for (const i of unused) {
      const f = before.atoms[i];
      if (f.el !== to.el) continue;
      const d = (f.x - to.x) ** 2 + (f.y - to.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    unused.delete(best);
    return { id, el: to.el, r: atomRadius(to.el) * scale, from: before.atoms[best], to };
  });
  return { paths, scale };
}
