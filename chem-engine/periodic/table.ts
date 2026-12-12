import { ATOMIC_MASS, MASS_NUMBER_LONGEST_LIVED } from "@/chem-data/atomicMasses";
import { ELEMENT_NAMES, FIRST_UNMEASURED_Z, GASES_25C, LIQUIDS_25C, METALLOIDS, NON_METALS } from "@/chem-data/periodicTable";
import { AUFBAU_ORDER, configure, subshell, type Configuration } from "../structure/configuration";

/**
 * The long form of the periodic table (NCERT XI Ch. 3), laid out as NCERT
 * draws it: La and Ac in group 3, and Ce–Lu and Th–Lr in two rows underneath.
 */

export type Block = "s" | "p" | "d" | "f";
export type State = "solid" | "liquid" | "gas" | "unknown";
export type Character = "metal" | "metalloid" | "non-metal" | "unknown";

export interface Element {
  Z: number;
  symbol: string;
  name: string;
  /** Standard atomic weight, or the mass number of the longest-lived isotope when `massNumberOnly`. */
  mass: number;
  massNumberOnly: boolean;
  period: number;
  /** 1–18, or null for the 28 elements of the two f-block rows. */
  group: number | null;
  /** Grid position: row 1–7 for the periods, 9 and 10 for the f-block rows (row 8 is the gap). */
  row: number;
  col: number;
  block: Block;
  state: State;
  character: Character;
}

export const ELEMENT_COUNT = 118;
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];

export function periodOf(Z: number): number {
  return PERIOD_ENDS.findIndex((end) => Z <= end) + 1;
}

/** Where Z sits in the table's 18-column grid. */
export function tablePosition(Z: number): { row: number; col: number; group: number | null } {
  if (!Number.isInteger(Z) || Z < 1 || Z > ELEMENT_COUNT) throw new RangeError(`Z must be 1 to ${ELEMENT_COUNT}`);
  const period = periodOf(Z);
  const start = period === 1 ? 1 : PERIOD_ENDS[period - 2] + 1;
  const k = Z - start; // 0-based position along the period
  let col: number;
  if (period === 1) col = Z === 1 ? 1 : 18;
  else if (period <= 3) col = k < 2 ? k + 1 : k + 11;
  else if (period <= 5) col = k + 1;
  else {
    // Periods 6 and 7: s (2), La/Ac in group 3, 14 f-elements below, then groups 4–18.
    if (k >= 3 && k <= 16) return { row: period + 3, col: k + 1, group: null };
    col = k < 3 ? k + 1 : k - 13;
  }
  return { row: period, col, group: col };
}

/**
 * Ground-state configurations that differ from the plain Aufbau order above Z = 36 (measured;
 * NIST Atomic Spectra Database). Entries set the subshells that change; 0 empties one.
 * Matches NIST ASD ground levels (checked).
 */
const HEAVY_EXCEPTIONS: Record<number, Configuration> = {
  41: { "5s": 1, "4d": 4 }, // Nb
  42: { "5s": 1, "4d": 5 }, // Mo
  44: { "5s": 1, "4d": 7 }, // Ru
  45: { "5s": 1, "4d": 8 }, // Rh
  46: { "5s": 0, "4d": 10 }, // Pd
  47: { "5s": 1, "4d": 10 }, // Ag
  57: { "4f": 0, "5d": 1 }, // La
  58: { "4f": 1, "5d": 1 }, // Ce
  64: { "4f": 7, "5d": 1 }, // Gd
  78: { "6s": 1, "5d": 9 }, // Pt
  79: { "6s": 1, "5d": 10 }, // Au
  89: { "5f": 0, "6d": 1 }, // Ac
  90: { "5f": 0, "6d": 2 }, // Th
  91: { "5f": 2, "6d": 1 }, // Pa
  92: { "5f": 3, "6d": 1 }, // U
  93: { "5f": 4, "6d": 1 }, // Np
  96: { "5f": 7, "6d": 1 }, // Cm
  103: { "6d": 0, "7p": 1 }, // Lr
};

/** Ground-state configuration for any Z: Unit 2's `configure` up to 36, then Aufbau plus the measured exceptions. */
export function groundState(Z: number): Configuration {
  if (Z <= 36) return configure(Z);
  if (!Number.isInteger(Z) || Z > ELEMENT_COUNT) throw new RangeError(`Z must be 1 to ${ELEMENT_COUNT}`);
  const c: Configuration = {};
  let left = Z;
  for (const s of AUFBAU_ORDER) {
    if (left <= 0) break;
    c[s.name] = Math.min(s.capacity, left);
    left -= c[s.name];
  }
  for (const [s, k] of Object.entries(HEAVY_EXCEPTIONS[Z] ?? {})) {
    if (k === 0) delete c[s];
    else c[s] = k;
  }
  return c;
}

/** True when the configuration of Z has been measured rather than predicted from the Aufbau order. */
export const configurationMeasured = (Z: number) => Z < FIRST_UNMEASURED_Z;

/** The block is the subshell the Aufbau order fills last (so He counts as s-block though it sits over the noble gases). */
export function blockOf(Z: number): Block {
  const { row, col } = tablePosition(Z);
  if (Z === 2 || col <= 2) return "s";
  if (row >= 9) return "f";
  return col >= 13 ? "p" : "d";
}

/** Electrons in each shell n = 1, 2, … (index n − 1). */
export function shellCounts(c: Configuration): number[] {
  const shells: number[] = [];
  for (const [name, k] of Object.entries(c)) {
    const { n } = subshell(name);
    while (shells.length < n) shells.push(0);
    shells[n - 1] += k;
  }
  return shells;
}

function stateOf(symbol: string, Z: number): State {
  if (Z >= FIRST_UNMEASURED_Z) return "unknown";
  return GASES_25C.has(symbol) ? "gas" : LIQUIDS_25C.has(symbol) ? "liquid" : "solid";
}

function characterOf(symbol: string, Z: number): Character {
  if (Z >= FIRST_UNMEASURED_Z) return "unknown";
  return NON_METALS.has(symbol) ? "non-metal" : METALLOIDS.has(symbol) ? "metalloid" : "metal";
}

export const ELEMENTS: readonly Element[] = ELEMENT_NAMES.map(([symbol, name], i) => {
  const Z = i + 1;
  const { row, col, group } = tablePosition(Z);
  const standard = ATOMIC_MASS[symbol];
  return {
    Z,
    symbol,
    name,
    mass: standard ?? MASS_NUMBER_LONGEST_LIVED[symbol],
    massNumberOnly: standard === undefined,
    period: periodOf(Z),
    group,
    row,
    col,
    block: blockOf(Z),
    state: stateOf(symbol, Z),
    character: characterOf(symbol, Z),
  };
});

export function element(Z: number): Element {
  const e = ELEMENTS[Z - 1];
  if (!e) throw new RangeError(`No element with Z = ${Z}`);
  return e;
}

/** "12.011", or "[98]" for an element with no standard atomic weight. */
export const massLabel = (e: Element) => (e.massNumberOnly ? `[${e.mass}]` : String(e.mass));
