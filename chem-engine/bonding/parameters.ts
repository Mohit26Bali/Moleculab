import { BOND_DATA, type BondDatum } from "@/chem-data/bonds";
import { ionRadius, type Ion } from "@/chem-data/radii";

/**
 * Bond parameters and polarity (NCERT XI §4.3–4.4): bond data, percentage ionic
 * character, and Fajans' rules.
 */

export function bondDatum(bond: string): BondDatum {
  const b = BOND_DATA.find((x) => x.bond === bond);
  if (!b) throw new Error(`No data for bond '${bond}'`);
  return b;
}

/** The bond's "family": its two atoms, e.g. "C–C", "C=C" and "C≡C" are all C·C. */
const family = (bond: string) => bond.split(/[–=≡]/).join("·");

/** The bonds with the same pair of atoms, in order of bond order. */
export function series(bond: string): BondDatum[] {
  const f = family(bond);
  return BOND_DATA.filter((b) => family(b.bond) === f).sort((a, b) => a.order - b.order);
}

/** e × 1 Å, in debye: a +1/−1 pair 100 pm apart has μ = 4.803 D. */
export const DEBYE_PER_E_ANGSTROM = 4.803;

/** The dipole moment if the bond were fully ionic (charges ±1 at distance d). */
export const fullyIonicD = (dPm: number) => (DEBYE_PER_E_ANGSTROM * dPm) / 100;

/** Percentage ionic character = μ_observed / μ_fully ionic × 100. */
export function percentIonic(muD: number, dPm: number): number {
  if (dPm <= 0) throw new RangeError("Bond length must be positive");
  return (100 * muD) / fullyIonicD(dPm);
}

/**
 * Fajans' rules as a ranking number (not a measurement): polarising power of
 * the cation (charge / radius²) times the anion's size and charge, which sets
 * how easily its cloud is distorted. Higher → more covalent character.
 * Cations with a d¹⁰ shell (Ag⁺, Cu⁺, Zn²⁺) polarise more than their size
 * suggests: the d electrons shield the nucleus poorly. The helper flags them;
 * it doesn't fold that into the number.
 */
export function covalentCharacter(cationId: string, anionId: string): { score: number; cation: Ion; anion: Ion; d10: boolean } {
  const cation = ionRadius(cationId);
  const anion = ionRadius(anionId);
  if (cation.charge <= 0 || anion.charge >= 0) throw new RangeError("Need a cation and an anion");
  const polarising = cation.charge / (cation.pm / 100) ** 2;
  const polarisability = (anion.pm / 100) ** 3 * Math.abs(anion.charge);
  return { score: polarising * polarisability, cation, anion, d10: ["Ag", "Cu", "Zn"].includes(cation.symbol) };
}

/** The more covalent of two salts by Fajans' rules (the first if equal). */
export function moreCovalent(a: [string, string], b: [string, string]): [string, string] {
  const sa = covalentCharacter(...a);
  const sb = covalentCharacter(...b);
  // A d¹⁰ cation against a same-charge noble-gas cation: d¹⁰ wins (Fajans' fourth rule).
  if (sa.cation.charge === sb.cation.charge && sa.d10 !== sb.d10 && a[1] === b[1]) return sa.d10 ? a : b;
  return sa.score >= sb.score ? a : b;
}
