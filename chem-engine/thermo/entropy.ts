import { WATER_PHASE, species } from "@/chem-data/thermo";
import { isBalancedThermo, type ThermoEquation } from "./hess";
import { seededRng } from "../structure/noise";

/**
 * Entropy (NCERT XI §5.6): counting arrangements, standard entropies, the
 * surroundings, and the second law.
 */

/** Boltzmann's constant, J K⁻¹. */
export const K_B = 1.380649e-23;

/** Ways to put k of N labelled particles in the left half: C(N, k). Exact up to N ≈ 50. */
export function arrangements(N: number, k: number): number {
  if (k < 0 || k > N) return 0;
  let w = 1;
  for (let i = 1; i <= Math.min(k, N - k); i++) w = (w * (N - i + 1)) / i;
  return Math.round(w);
}

/** ln C(N, k), for large N (by summing logs). */
export function lnArrangements(N: number, k: number): number {
  let s = 0;
  for (let i = 1; i <= Math.min(k, N - k); i++) s += Math.log(N - i + 1) - Math.log(i);
  return s;
}

/** W for every split k = 0…N. */
export const distribution = (N: number) => Array.from({ length: N + 1 }, (_, k) => arrangements(N, k));

/** S = k_B ln W, J K⁻¹ (per arrangement count, for one tiny system). */
export const boltzmannS = (W: number) => K_B * Math.log(W);

/** Every arrangement of N particles between two halves, as strings like "LRLL". */
export function allArrangements(N: number): string[] {
  return Array.from({ length: 2 ** N }, (_, m) => Array.from({ length: N }, (_, i) => ((m >> (N - 1 - i)) & 1 ? "R" : "L")).join(""));
}

/** ΔrS° = Σ n S°(products) − Σ n S°(reactants), J K⁻¹ mol⁻¹. */
export function dSFromStandard(eq: ThermoEquation): number {
  if (!isBalancedThermo(eq)) throw new Error("The equation doesn't balance");
  const sum = (ts: ThermoEquation["reactants"]) =>
    ts.reduce((t, x) => {
      const S = species(x.id).S;
      if (S === undefined) throw new Error(`No standard entropy for ${x.id}`);
      return t + x.n * S;
    }, 0);
  return Math.round((sum(eq.products) - sum(eq.reactants)) * 10) / 10;
}

/** The surroundings at temperature T take in −ΔH: ΔS_surr = −ΔH / T, J K⁻¹ mol⁻¹ (ΔH in kJ). */
export const dSsurr = (dHkJ: number, T: number) => (-dHkJ * 1000) / T;

/** ΔS_total = ΔS_sys + ΔS_surr. Positive: spontaneous (the second law). */
export function dStotal(dSsys: number, dHkJ: number, T: number): { surr: number; total: number; spontaneous: boolean } {
  const surr = dSsurr(dHkJ, T);
  const total = dSsys + surr;
  return { surr, total, spontaneous: total > 0 };
}

/**
 * The entropy of one mole of water from 0 K up to 400 K: a schematic rise
 * through the solid (S ∝ T³ near 0 K, then smoothly), a jump of ΔfusH/T at
 * 273 K, a rise of C_p ln(T₂/T₁) through the liquid, and a jump of ΔvapH/T at
 * 373 K. The solid's curve is a stated sketch; the jumps and the liquid are data.
 */
export function waterEntropy(T: number): number {
  const { fusS, fusT, vapH, vapT, cpLiquid } = WATER_PHASE;
  const sIce = 41.4; // at 273.15 K (from 69.9 at 298 K, back through the liquid and the melting)
  if (T <= fusT) {
    const x = T / fusT;
    return sIce * (x < 0.15 ? (x / 0.15) ** 3 * 0.06 : 0.06 + 0.94 * ((x - 0.15) / 0.85) ** 0.8);
  }
  const sLiq273 = sIce + fusS;
  if (T <= vapT) return sLiq273 + cpLiquid * Math.log(T / fusT);
  const sLiq373 = sLiq273 + cpLiquid * Math.log(vapT / fusT);
  return sLiq373 + (vapH * 1000) / vapT + 34 * Math.log(T / vapT);
}

/**
 * Random hops in a box of two halves (a seeded random walk): each tick one
 * particle, chosen at random, moves to the other half. Returns the number on the
 * left after each tick, starting from all on the left.
 */
export function hopRun(N: number, ticks: number, seed: number): number[] {
  const rng = seededRng(seed);
  let left = N;
  const out = [left];
  for (let i = 0; i < ticks; i++) {
    left += rng() < left / N ? -1 : 1;
    out.push(left);
  }
  return out;
}
