import type { Equation } from "@/chem-engine/basic-concepts/balance";
import { round3 } from "@/lib/round";
import { atomRadius, spriteExtent, spriteFor } from "./molecules";
import type { Box } from "./reactionLayout";

/**
 * Lays out a reaction that runs one "event" (one copy of the balanced
 * equation) at a time until the limiting reagent runs out. Each event pulls
 * the nearest molecules of each reactant together and turns them into the
 * products at the same spot; molecules that never react stay where they are,
 * flagged as the excess. Every atom is moved, never created or destroyed.
 */

export interface PairPath {
  id: number;
  el: string;
  r: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Which reaction event moves this atom (0, 1, 2, …), or null if it is excess and never reacts. */
  event: number | null;
  /** Formula of the reactant molecule this atom starts in. */
  reactant: string;
}

export function pairingLayout(eq: Equation, counts: Record<string, number>, box: Box): { paths: PairPath[]; events: number; leftover: Record<string, number> } {
  const events = Math.min(...eq.reactants.map((t) => Math.floor((counts[t.formula] ?? 0) / t.coefficient)));

  // Reactant molecules on a grid, interleaved by a deterministic shuffle so the kinds mix.
  const molecules = eq.reactants.flatMap((t) => Array.from({ length: counts[t.formula] ?? 0 }, () => t.formula));
  const N = molecules.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt((N * box.w) / box.h)));
  const rows = Math.ceil(N / cols);
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const step = [7, 11, 13, 17, 19, 23].find((m) => gcd(m, N) === 1) ?? 1;
  const placed = molecules.map((formula, i) => {
    const slot = (i * step) % N;
    return {
      formula,
      x: box.x + ((slot % cols) + 0.5) * (box.w / cols),
      y: box.y + (Math.floor(slot / cols) + 0.5) * (box.h / rows),
      used: false,
    };
  });

  const paths: PairPath[] = [];
  let id = 0;
  const limitingFormula = [...eq.reactants].sort((a, b) => (counts[a.formula] ?? 0) / a.coefficient - (counts[b.formula] ?? 0) / b.coefficient)[0].formula;

  for (let e = 0; e < events; e++) {
    // Anchor on an unused molecule of the limiting reagent, then take the nearest of the rest.
    const anchor = placed.find((m) => !m.used && m.formula === limitingFormula)!;
    const chosen: typeof placed = [];
    for (const t of eq.reactants) {
      const pool = placed.filter((m) => !m.used && m.formula === t.formula && !chosen.includes(m)).sort((a, b) => (a.x - anchor.x) ** 2 + (a.y - anchor.y) ** 2 - ((b.x - anchor.x) ** 2 + (b.y - anchor.y) ** 2));
      chosen.push(...pool.slice(0, t.coefficient));
    }
    chosen.forEach((m) => (m.used = true));
    const cx = chosen.reduce((a, m) => a + m.x, 0) / chosen.length;
    const cy = chosen.reduce((a, m) => a + m.y, 0) / chosen.length;

    // Product slots, side by side around the event's centre.
    const productMols = eq.products.flatMap((t) => Array.from({ length: t.coefficient }, () => t.formula));
    const widths = productMols.map((f) => 2 * spriteExtent(f).w + 3);
    const total = widths.reduce((a, b) => a + b, 0);
    const slots: { el: string; x: number; y: number }[] = [];
    let x = cx - total / 2;
    productMols.forEach((f, k) => {
      const mx = x + widths[k] / 2;
      for (const a of spriteFor(f)) slots.push({ el: a.el, x: mx + a.x, y: cy + a.y });
      x += widths[k];
    });

    // Pair each product slot with a reactant atom of the same element.
    const source = chosen.flatMap((m) => spriteFor(m.formula).map((a) => ({ el: a.el, x: m.x + a.x, y: m.y + a.y, reactant: m.formula, taken: false })));
    for (const s of slots) {
      const atom = source.find((a) => !a.taken && a.el === s.el);
      if (!atom) throw new Error(`Unbalanced equation: no ${s.el} atom left for a product.`);
      atom.taken = true;
      paths.push({ id: id++, el: s.el, r: atomRadius(s.el), from: { x: round3(atom.x), y: round3(atom.y) }, to: { x: round3(s.x), y: round3(s.y) }, event: e, reactant: atom.reactant });
    }
    if (source.some((a) => !a.taken)) throw new Error("Unbalanced equation: atoms left over after forming the products.");
  }

  // Excess molecules stay put.
  const leftover: Record<string, number> = Object.fromEntries(eq.reactants.map((t) => [t.formula, 0]));
  for (const m of placed.filter((p) => !p.used)) {
    leftover[m.formula] += 1;
    for (const a of spriteFor(m.formula)) {
      const p = { x: round3(m.x + a.x), y: round3(m.y + a.y) };
      paths.push({ id: id++, el: a.el, r: atomRadius(a.el), from: p, to: p, event: null, reactant: m.formula });
    }
  }
  return { paths, events, leftover };
}
