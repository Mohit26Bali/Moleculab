import { subshell, type Configuration } from "../structure/configuration";
import type { Block } from "./table";

export interface Location {
  period: number;
  /** 1–18, or null for an f-block element (NCERT draws them in two rows below). */
  group: number | null;
  block: Block;
  working: string[];
}

/**
 * Where an element sits, read from its configuration as a learner would:
 * - period: the highest n among its s and p electrons (the shell being filled);
 * - block: the subshell filled last: p if np has electrons; else f while (n−2)f is
 *   part-filled, or full with no (n−1)d electron; else d if (n−1)d has electrons; else s;
 * - group: s-block = ns electrons; d-block = ns + (n−1)d electrons; p-block = 10 + ns + np.
 *
 * The rules fail for a handful of elements whose real configuration doesn't match
 * where the table puts them (He, Pd, Lu, Th, Lr); lesson 3.2 names them.
 */
export function locateFromConfig(c: Configuration): Location {
  const occupied = Object.keys(c).filter((s) => c[s] > 0);
  const n = Math.max(...occupied.filter((s) => subshell(s).l <= 1).map((s) => subshell(s).n));
  const s = c[`${n}s`] ?? 0;
  const p = c[`${n}p`] ?? 0;
  const d = c[`${n - 1}d`] ?? 0;
  const f = c[`${n - 2}f`] ?? 0;
  const working = [`highest shell with s or p electrons: n = ${n} → period ${n}`];
  if (p > 0) {
    working.push(`last electron in ${n}p → p-block`, `group = 10 + ${s} (${n}s) + ${p} (${n}p) = ${10 + s + p}`);
    return { period: n, group: 10 + s + p, block: "p", working };
  }
  if (f > 0 && (f < 14 || d === 0)) {
    working.push(`${n - 2}f is filling → f-block (drawn in the rows below the table)`);
    return { period: n, group: null, block: "f", working };
  }
  if (d > 0) {
    working.push(`last electron in ${n - 1}d → d-block`, `group = ${s} (${n}s) + ${d} (${n - 1}d) = ${s + d}`);
    return { period: n, group: s + d, block: "d", working };
  }
  working.push(`last electron in ${n}s → s-block`, `group = ${s} (number of ${n}s electrons)`);
  return { period: n, group: s, block: "s", working };
}

/** Period lengths, from the subshells filled in each period (Aufbau order). */
export const PERIOD_LENGTHS = [2, 8, 8, 18, 18, 32, 32];

/** "4s 3d 4p" for period 4: the subshells that fill across a period. */
export function subshellsOfPeriod(period: number): string[] {
  const order = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
  const starts = order.map((s, i) => (s.endsWith("s") ? i : -1)).filter((i) => i >= 0);
  const from = starts[period - 1];
  const to = starts[period] ?? order.length;
  return order.slice(from, to);
}

export const capacityOf = (name: string) => subshell(name).capacity;
