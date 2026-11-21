import { ATOMIC_MASS, MASS_NUMBER_LONGEST_LIVED } from "@/chem-data/atomicMasses";
import { DENSITY_G_CM3, KNOWN_1869 } from "@/chem-data/history";
import { ELEMENTS } from "./table";

/** Döbereiner's triad test: the middle element's mass against the mean of the outer two. */
export function triad(a: string, b: string, c: string): { predicted: number; actual: number; errorPct: number } {
  const predicted = (ATOMIC_MASS[a] + ATOMIC_MASS[c]) / 2;
  const actual = ATOMIC_MASS[b];
  return { predicted, actual, errorPct: ((predicted - actual) / actual) * 100 };
}

/** Mendeleev's method for a gap: average a property over the known neighbours. */
export function neighbourAverage(neighbours: string[], property: "mass" | "density"): number {
  const values = neighbours.map((s) => (property === "mass" ? ATOMIC_MASS[s] : DENSITY_G_CM3[s]));
  if (values.some((v) => v === undefined)) throw new RangeError(`Missing ${property} for one of ${neighbours.join(", ")}`);
  return values.reduce((x, y) => x + y, 0) / values.length;
}

/** The elements of 1869, in order of atomic mass (how Newlands and Mendeleev had to order them). */
export function knownByMass(): string[] {
  return [...KNOWN_1869].sort((x, y) => ATOMIC_MASS[x] - ATOMIC_MASS[y]);
}

/** Newlands's octaves: the 1869 elements by mass, in rows of seven. */
export function octaves(): string[][] {
  const order = knownByMass();
  const rows: string[][] = [];
  for (let i = 0; i < order.length; i += 7) rows.push(order.slice(i, i + 7));
  return rows;
}

/**
 * Neighbouring pairs whose mass order disagrees with their atomic-number order.
 * With `massNumbers`, elements with no standard atomic weight use the mass number
 * of their longest-lived isotope (that is what puts U/Np on the list).
 */
export function inversions(maxZ: number, massNumbers = false): [string, string][] {
  const mass = (s: string) => ATOMIC_MASS[s] ?? (massNumbers ? MASS_NUMBER_LONGEST_LIVED[s] : undefined);
  const out: [string, string][] = [];
  for (let Z = 1; Z < maxZ; Z++) {
    const a = ELEMENTS[Z - 1].symbol;
    const b = ELEMENTS[Z].symbol;
    const ma = mass(a);
    const mb = mass(b);
    if (ma !== undefined && mb !== undefined && ma > mb) out.push([a, b]);
  }
  return out;
}
