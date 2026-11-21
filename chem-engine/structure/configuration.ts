import { SUBSHELL_LETTERS } from "./orbitals";

/**
 * Electronic configurations (NCERT XI Ch. 2, §2.6.5–2.6.7): the Aufbau order,
 * Pauli's exclusion principle, Hund's rule, the Cr and Cu exceptions, and ions.
 */

export interface Subshell {
  n: number;
  l: number;
  name: string;
  capacity: number;
}

const sub = (n: number, l: number): Subshell => ({ n, l, name: `${n}${SUBSHELL_LETTERS[l]}`, capacity: 2 * (2 * l + 1) });

/**
 * The Aufbau (Madelung) order: lower n + l first, and on a tie, lower n.
 * The *cause* is penetration and shielding; the n + l rule is a summary of it.
 */
export const AUFBAU_ORDER: Subshell[] = (() => {
  const all: Subshell[] = [];
  for (let n = 1; n <= 7; n++) for (let l = 0; l < Math.min(n, 4); l++) all.push(sub(n, l));
  return all.sort((a, b) => a.n + a.l - (b.n + b.l) || a.n - b.n);
})();

export function subshell(name: string): Subshell {
  const s = AUFBAU_ORDER.find((x) => x.name === name);
  if (!s) throw new Error(`Unknown subshell '${name}'`);
  return s;
}

/** Electrons per subshell. Keys are subshell names; only occupied ones appear. */
export type Configuration = Record<string, number>;

/** Configurations that differ from the plain Aufbau order, up to Z = 36: a half-filled or filled 3d is extra stable. */
const EXCEPTIONS: Record<number, Configuration> = {
  24: { "4s": 1, "3d": 5 },
  29: { "4s": 1, "3d": 10 },
};

function aufbau(electrons: number): Configuration {
  const c: Configuration = {};
  let left = electrons;
  for (const s of AUFBAU_ORDER) {
    if (left <= 0) break;
    const k = Math.min(s.capacity, left);
    c[s.name] = k;
    left -= k;
  }
  return c;
}

/** Ground-state configuration of the neutral atom, Z = 1–36. */
export function configure(Z: number): Configuration {
  if (!Number.isInteger(Z) || Z < 1 || Z > 36) throw new RangeError("Z must be 1 to 36");
  const c = aufbau(Z);
  if (EXCEPTIONS[Z]) Object.assign(c, EXCEPTIONS[Z]);
  return c;
}

/**
 * Configuration of an ion. Electrons leave the highest n first (and within it
 * the highest l): so 4s empties before 3d, though it filled first. Electrons
 * added to make an anion follow the Aufbau order.
 */
export function configureIon(Z: number, charge: number): Configuration {
  const c = { ...configure(Z) };
  if (charge > 0) {
    if (charge >= Z) throw new RangeError("Can't remove every electron");
    for (let k = 0; k < charge; k++) {
      const names = Object.keys(c).filter((s) => c[s] > 0);
      names.sort((a, b) => subshell(b).n - subshell(a).n || subshell(b).l - subshell(a).l);
      const out = names[0];
      c[out] -= 1;
      if (c[out] === 0) delete c[out];
    }
    return c;
  }
  if (charge < 0) {
    let add = -charge;
    for (const s of AUFBAU_ORDER) {
      if (add <= 0) break;
      const room = s.capacity - (c[s.name] ?? 0);
      const k = Math.min(room, add);
      if (k > 0) c[s.name] = (c[s.name] ?? 0) + k;
      add -= k;
    }
  }
  return c;
}

export const electronCount = (c: Configuration) => Object.values(c).reduce((a, b) => a + b, 0);

/** Subshell names in the conventional writing order: by n, then l (… 3d⁶ 4s²). */
export function writingOrder(c: Configuration): string[] {
  return Object.keys(c)
    .filter((s) => c[s] > 0)
    .sort((a, b) => subshell(a).n - subshell(b).n || subshell(a).l - subshell(b).l);
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

/** e.g. "1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶ 4s²" */
export function fullNotation(c: Configuration): string {
  return writingOrder(c)
    .map((s) => `${s}${sup(c[s])}`)
    .join(" ");
}

const NOBLE: [number, string][] = [
  [86, "Rn"],
  [54, "Xe"],
  [36, "Kr"],
  [18, "Ar"],
  [10, "Ne"],
  [2, "He"],
];

/** Noble-gas core notation, e.g. "[Ar] 3d⁶ 4s²". */
export function coreNotation(c: Configuration): string {
  for (const [z, sym] of NOBLE) {
    const core = aufbau(z);
    const coreHeld = Object.keys(core).every((s) => (c[s] ?? 0) >= core[s]);
    if (coreHeld && electronCount(c) > z) {
      const rest: Configuration = {};
      for (const s of Object.keys(c)) if (c[s] - (core[s] ?? 0) > 0) rest[s] = c[s] - (core[s] ?? 0);
      return `[${sym}] ${fullNotation(rest)}`;
    }
  }
  return fullNotation(c);
}

// ── Orbital boxes ──

export interface Box {
  up: number;
  down: number;
}

/** Hund filling of one subshell: one electron in each box (spins parallel) before any pairing. */
export function hundBoxes(l: number, electrons: number): Box[] {
  const k = 2 * l + 1;
  if (electrons > 2 * k) throw new RangeError("Too many electrons for this subshell");
  return Array.from({ length: k }, (_, i) => ({ up: i < electrons ? 1 : 0, down: i < electrons - k ? 1 : 0 }));
}

export function boxDiagram(c: Configuration): Record<string, Box[]> {
  return Object.fromEntries(Object.keys(c).map((s) => [s, hundBoxes(subshell(s).l, c[s])]));
}

export function unpairedElectrons(c: Configuration): number {
  return Object.values(boxDiagram(c))
    .flat()
    .filter((b) => b.up + b.down === 1).length;
}

/** Exchange pairs among n electrons of parallel spin in one subshell: n(n − 1)/2 (NCERT: 10 for d⁵, 6 for d⁴). */
export const exchangePairs = (parallel: number) => (parallel * (parallel - 1)) / 2;

// ── Checking a learner's diagram ──

export type Rule = "Pauli" | "Hund" | "Aufbau" | "count";
export interface Problem {
  rule: Rule;
  subshell?: string;
  message: string;
}

/**
 * Checks a box diagram for a neutral atom with Z electrons and names every rule
 * it breaks. The Cr and Cu exceptions are accepted as correct.
 */
export function checkDiagram(Z: number, diagram: Record<string, Box[]>): Problem[] {
  const problems: Problem[] = [];
  let total = 0;
  for (const [s, boxes] of Object.entries(diagram)) {
    for (const b of boxes) {
      total += b.up + b.down;
      if (b.up > 1 || b.down > 1 || b.up + b.down > 2) problems.push({ rule: "Pauli", subshell: s, message: `A ${s} box holds more than two electrons, or two with the same spin: no two electrons can share all four quantum numbers.` });
    }
    const filled = boxes.reduce((a, b) => a + b.up + b.down, 0);
    const singles = boxes.filter((b) => b.up + b.down === 1);
    const empties = boxes.filter((b) => b.up + b.down === 0).length;
    if (boxes.some((b) => b.up + b.down === 2) && empties > 0) problems.push({ rule: "Hund", subshell: s, message: `In ${s}, electrons are paired while a box is still empty: each box takes one electron before any pairs up.` });
    if (singles.length > 1 && singles.some((b) => b.down === 1) && singles.some((b) => b.up === 1) && filled < boxes.length + 1)
      problems.push({ rule: "Hund", subshell: s, message: `In ${s}, the single electrons should all have the same (parallel) spin.` });
  }
  if (total !== Z) problems.push({ rule: "count", message: `The atom has ${Z} electrons; the diagram shows ${total}.` });
  else {
    const want = configure(Z);
    const got: Configuration = {};
    for (const [s, boxes] of Object.entries(diagram)) {
      const k = boxes.reduce((a, b) => a + b.up + b.down, 0);
      if (k) got[s] = k;
    }
    const same = Object.keys({ ...want, ...got }).every((s) => (want[s] ?? 0) === (got[s] ?? 0));
    if (!same) {
      // Which subshell is occupied before a lower one is full?
      const order = AUFBAU_ORDER.map((x) => x.name);
      const highest = Math.max(...Object.keys(got).map((s) => order.indexOf(s)));
      const gap = order.slice(0, highest).find((s) => (got[s] ?? 0) < subshell(s).capacity);
      problems.push({ rule: "Aufbau", subshell: gap, message: gap ? `${gap} isn't full, yet a higher-energy subshell has electrons: fill the lowest energy first.` : "These electrons aren't in the lowest-energy arrangement." });
    }
  }
  return problems;
}
