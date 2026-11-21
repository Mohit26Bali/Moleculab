import { COVALENT_RADIUS_PM } from "@/chem-data/radii";
import { ELECTRON_GAIN_KJ, HALIDE_HYDRATION_KJ, HALOGEN_BOND_KJ } from "@/chem-data/electronGain";
import { FIRST_IONISATION_EV } from "@/chem-data/ionisation";
import { KJ_PER_MOL_PER_EV } from "./ionisation";
import { slater } from "./slater";
import { ELEMENTS, groundState } from "./table";

/** Δ_egH in kJ mol⁻¹, or null where the anion isn't stable (Δ_egH positive, no measured number). */
export function electronGain(symbol: string): number | null {
  const v = ELECTRON_GAIN_KJ[symbol];
  if (!v) throw new RangeError(`No electron gain data for '${symbol}'`);
  return v.value ?? null;
}

/** Electron affinity is the energy *released*: the same size, the opposite sign. */
export const affinityFromGain = (dEgH: number) => -dEgH;
export const gainFromAffinity = (ea: number) => -ea;

const zOf = (s: string) => {
  const e = ELEMENTS.find((x) => x.symbol === s);
  if (!e) throw new Error(`Unknown element '${s}'`);
  return e.Z;
};

/**
 * Mulliken's idea: electronegativity is the average of how hard an atom holds
 * its own electron (IE) and how much it wants another (EA), in eV. Ground-state
 * values; an unstable anion counts as EA = 0. (Mulliken's own scale uses
 * valence-state energies, which is why this simple version misorders Be and B.)
 */
export function mullikenEv(symbol: string): number {
  const ie = FIRST_IONISATION_EV[symbol]?.ev;
  if (ie === undefined) throw new RangeError(`No ionisation energy for '${symbol}'`);
  const g = electronGain(symbol);
  const ea = g === null ? 0 : affinityFromGain(g) / KJ_PER_MOL_PER_EV;
  return (ie + ea) / 2;
}

/**
 * Allred and Rochow's idea: electronegativity is the pull Z_eff/r² felt by an
 * electron arriving at the edge of the atom (its covalent radius). Z_eff by
 * Slater's rules for that extra electron, so all the atom's valence electrons
 * shield it. Returned in e Å⁻²: a pull, not a Pauling number; compared by rank.
 */
export function allredRochowPull(symbol: string): number {
  const Z = zOf(symbol);
  const r = COVALENT_RADIUS_PM[symbol];
  if (r === undefined) throw new RangeError(`No covalent radius for '${symbol}'`);
  // The anion's electrons: for a main-group atom, one more electron fills the next
  // Aufbau slot, which is the configuration of element Z + 1. Slater's σ for that
  // arrangement, taken from the real nuclear charge Z.
  const zeff = slater(Z + 1, groundState(Z + 1)).zeff - 1;
  const rA = r / 100;
  return zeff / (rA * rA);
}

/**
 * Why fluorine is the strongest oxidising halogen though Cl has the more negative
 * Δ_egH: the cycle ½X₂(g) → X(g) → X⁻(g) → X⁻(aq), per X⁻, kJ mol⁻¹.
 */
export function halideCycle(x: string): { atomise: number; gain: number; hydrate: number; total: number } {
  const bond = HALOGEN_BOND_KJ[x];
  const gain = electronGain(x);
  const hydrate = HALIDE_HYDRATION_KJ[x];
  if (bond === undefined || gain === null || hydrate === undefined) throw new RangeError(`No cycle data for ${x}`);
  const atomise = bond / 2;
  return { atomise, gain, hydrate, total: atomise + gain + hydrate };
}
