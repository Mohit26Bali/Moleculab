import { ELEMENTS } from "../periodic/table";

/**
 * Molecular orbital theory for homonuclear diatomics H₂ to Ne₂ and their ions
 * (NCERT XI §4.7). Orbitals fill by Aufbau, Pauli and Hund.
 *
 * Energy order: NCERT gives two. Up to N₂ (Z ≤ 7) 2s–2p mixing pushes σ2p above
 * π2p; from O₂ on σ2p lies below π2p. The order is chosen by the element, so
 * N₂⁺ keeps N₂'s order and O₂⁻ keeps O₂'s. The N₂/O₂ switch is as NCERT 4.7 draws it.
 */

export type MOId = "s1s" | "s1s*" | "s2s" | "s2s*" | "s2p" | "p2p" | "p2p*" | "s2p*";

export interface MOLevel {
  id: MOId;
  /** NCERT's notation, e.g. "σ*2s" or "π2p". */
  label: string;
  bonding: boolean;
  /** 1 for σ, 2 for the pair π2px = π2py. */
  degeneracy: number;
  /** The atomic orbitals it comes from. */
  from: "1s" | "2s" | "2p";
  /** Each orbital in the level (one for σ, two for π). */
  electrons: { up: number; down: number }[];
}

const DEF: Record<MOId, Omit<MOLevel, "id" | "electrons">> = {
  s1s: { label: "σ1s", bonding: true, degeneracy: 1, from: "1s" },
  "s1s*": { label: "σ*1s", bonding: false, degeneracy: 1, from: "1s" },
  s2s: { label: "σ2s", bonding: true, degeneracy: 1, from: "2s" },
  "s2s*": { label: "σ*2s", bonding: false, degeneracy: 1, from: "2s" },
  s2p: { label: "σ2pz", bonding: true, degeneracy: 1, from: "2p" },
  p2p: { label: "π2p", bonding: true, degeneracy: 2, from: "2p" },
  "p2p*": { label: "π*2p", bonding: false, degeneracy: 2, from: "2p" },
  "s2p*": { label: "σ*2pz", bonding: false, degeneracy: 1, from: "2p" },
};

export const MIXED_ORDER: MOId[] = ["s1s", "s1s*", "s2s", "s2s*", "p2p", "s2p", "p2p*", "s2p*"];
export const UNMIXED_ORDER: MOId[] = ["s1s", "s1s*", "s2s", "s2s*", "s2p", "p2p", "p2p*", "s2p*"];

/** Elements the diagrams cover. */
export const MO_ELEMENTS = ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne"] as const;
export type MOElement = (typeof MO_ELEMENTS)[number];

const zOf = (el: MOElement) => ELEMENTS.find((e) => e.symbol === el)!.Z;

/** σ2p above π2p (the "mixed" order) for B₂, C₂, N₂ and lighter. */
export const isMixed = (el: MOElement) => zOf(el) <= 7;

/** Electrons that fit: 4 in the 1s-only diagrams of H₂ and He₂, 20 (σ1s to σ*2p) beyond. */
export const moCapacity = (el: MOElement) => (zOf(el) > 2 ? 20 : 4);

export interface MODiagram {
  element: MOElement;
  charge: number;
  /** Electrons in the molecule (or the number placed so far). */
  electrons: number;
  mixed: boolean;
  /** Levels from lowest to highest energy; lighter molecules stop at σ*1s. */
  levels: MOLevel[];
}

export function electronCount(el: MOElement, charge = 0): number {
  return 2 * zOf(el) - charge;
}

/**
 * Fill the diagram for X₂ with the given charge. `placed` (optional) stops after
 * that many electrons, for filling one electron at a time.
 */
export function moDiagram(el: MOElement, charge = 0, placed?: number): MODiagram {
  const total = electronCount(el, charge);
  if (total < 0 || total > moCapacity(el)) throw new RangeError(`${el}₂ with charge ${charge}: ${total} electrons is outside 0–${moCapacity(el)}`);
  const n = Math.max(0, Math.min(total, placed ?? total));
  const mixed = isMixed(el);
  const order = (mixed ? MIXED_ORDER : UNMIXED_ORDER).filter((id) => zOf(el) > 2 || DEF[id].from === "1s");
  const levels: MOLevel[] = order.map((id) => ({ id, ...DEF[id], electrons: Array.from({ length: DEF[id].degeneracy }, () => ({ up: 0, down: 0 })) }));
  let left = n;
  for (const l of levels) {
    // Hund: one up in each orbital of the level first, then pair.
    for (const o of l.electrons) {
      if (left > 0) {
        o.up = 1;
        left--;
      }
    }
    for (const o of l.electrons) {
      if (left > 0) {
        o.down = 1;
        left--;
      }
    }
  }
  return { element: el, charge, electrons: n, mixed, levels };
}

const count = (l: MOLevel) => l.electrons.reduce((t, o) => t + o.up + o.down, 0);

export function bondingElectrons(d: MODiagram): { nb: number; na: number } {
  let nb = 0;
  let na = 0;
  for (const l of d.levels) {
    if (l.bonding) nb += count(l);
    else na += count(l);
  }
  return { nb, na };
}

/** Bond order = ½(N_b − N_a). */
export function bondOrder(d: MODiagram): number {
  const { nb, na } = bondingElectrons(d);
  return (nb - na) / 2;
}

export function unpaired(d: MODiagram): number {
  return d.levels.reduce((t, l) => t + l.electrons.reduce((s, o) => s + Math.abs(o.up - o.down), 0), 0);
}

export const isParamagnetic = (d: MODiagram) => unpaired(d) > 0;

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((c) => SUP[Number(c)]).join("");

/** The species' name, e.g. "O₂⁻", "N₂⁺", "O₂²⁻". */
export function speciesLabel(el: MOElement, charge = 0): string {
  const c = charge === 0 ? "" : `${Math.abs(charge) > 1 ? sup(Math.abs(charge)) : ""}${charge > 0 ? "⁺" : "⁻"}`;
  return `${el}₂${c}`;
}

/**
 * The configuration in NCERT's notation, e.g. for O₂:
 * KK (σ2s)² (σ*2s)² (σ2pz)² (π2px² = π2py²) (π*2px¹ = π*2py¹).
 * `kk` abbreviates the filled σ1s and σ*1s as KK (for X₂ beyond He₂).
 */
export function configuration(d: MODiagram, kk = true): string {
  const parts: string[] = [];
  let levels = d.levels;
  const core = levels.filter((l) => l.from === "1s");
  if (kk && levels.length > 2 && core.every((l) => count(l) === 2)) {
    parts.push("KK");
    levels = levels.filter((l) => l.from !== "1s");
  }
  for (const l of levels) {
    const c = count(l);
    if (!c) continue;
    if (l.degeneracy === 1) parts.push(`(${l.label})${sup(c)}`);
    else {
      const star = l.bonding ? "" : "*";
      parts.push(`(π${star}2px${sup(l.electrons[0].up + l.electrons[0].down)} = π${star}2py${sup(l.electrons[1].up + l.electrons[1].down)})`);
    }
  }
  return parts.join(" ") || "no electrons";
}
