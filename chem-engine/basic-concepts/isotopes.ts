import { PARTICLE_MASS_U, type Isotope } from "@/chem-data/isotopes";

/**
 * Average atomic mass = Σ (fraction × isotopic mass). Abundances are in %,
 * and needn't sum to exactly 100 (published values are rounded); they are
 * normalised first.
 */
export function averageAtomicMass(isotopes: Pick<Isotope, "mass" | "abundance">[]): number {
  const total = isotopes.reduce((a, i) => a + i.abundance, 0);
  if (total <= 0) throw new Error("Abundances must add up to more than zero.");
  return isotopes.reduce((a, i) => a + (i.abundance / total) * i.mass, 0);
}

/** Replaces a two-isotope element's abundances with `lighterPercent` and the rest. */
export function withLighterAbundance<T extends Isotope>(isotopes: T[], lighterPercent: number): T[] {
  if (isotopes.length !== 2) throw new Error("Only for elements with two isotopes.");
  const p = Math.min(100, Math.max(0, lighterPercent));
  return [
    { ...isotopes[0], abundance: p },
    { ...isotopes[1], abundance: 100 - p },
  ];
}

/** The mass of the separate particles an atom is built from (before any binding energy is released). */
export function massOfParts(protons: number, neutrons: number, electrons: number): number {
  return protons * PARTICLE_MASS_U.proton + neutrons * PARTICLE_MASS_U.neutron + electrons * PARTICLE_MASS_U.electron;
}

/**
 * Splits a sample of `n` atoms into whole-number counts per isotope that add
 * up to exactly `n` (largest-remainder rounding), for drawing a sample.
 */
export function sampleCounts(abundances: number[], n: number): number[] {
  const total = abundances.reduce((a, b) => a + b, 0);
  const exactCounts = abundances.map((a) => (a / total) * n);
  const counts = exactCounts.map(Math.floor);
  const order = exactCounts.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < n; k++) counts[order[k % order.length].i] += 1;
  return counts;
}
