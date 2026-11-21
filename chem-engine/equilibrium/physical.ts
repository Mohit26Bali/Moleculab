import { AIR_P_CO2_ATM, ANTOINE_WATER, KH_CO2 } from "@/chem-data/equilibrium";

/** Equilibrium vapour pressure of water, kPa, from the Antoine fit (T in kelvin, 274–373 K). */
export function vapourPressureKPa(T: number): number {
  const t = T - 273.15;
  return 10 ** (ANTOINE_WATER.A - ANTOINE_WATER.B / (ANTOINE_WATER.C + t)) * 0.133322;
}

/** Dissolved gas at equilibrium, mol L⁻¹, by Henry's law (CO₂ at 298 K). */
export const henryCO2 = (pAtm: number) => KH_CO2 * pAtm;
export const CO2_IN_OPEN_GLASS = henryCO2(AIR_P_CO2_ATM);

/** Small seeded PRNG (mulberry32), so every run of the model is the same. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(lambda: number, r: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > L);
  return k - 1;
}

export interface EvapStep {
  liquid: number;
  vapour: number;
  evaporated: number;
  condensed: number;
}

/**
 * A particle model of evaporation (stated as a model, not a measurement).
 * Each step, molecules leave the liquid surface at a rate that follows the
 * vapour pressure at T (Poisson, mean 2 at 298 K); each vapour molecule
 * returns with probability `stick`. With the lid off, vapour drifts away with
 * probability `escape`. Sealed, the vapour count settles where the two rates
 * match: n ≈ rate/stick, proportional to the vapour pressure.
 */
export function evaporationRun({ T, sealed, steps = 300, liquid0 = 400, vapour0 = 0, seed = 7, stick = 0.05, escape = 0.25 }: { T: number; sealed: boolean; steps?: number; liquid0?: number; vapour0?: number; seed?: number; stick?: number; escape?: number }): EvapStep[] {
  const r = rng(seed);
  const rate = 2 * (vapourPressureKPa(T) / vapourPressureKPa(298));
  let liquid = liquid0;
  let vapour = vapour0;
  const out: EvapStep[] = [{ liquid, vapour, evaporated: 0, condensed: 0 }];
  for (let i = 0; i < steps; i++) {
    const evaporated = Math.min(liquid, poisson(rate, r));
    let condensed = 0;
    let escaped = 0;
    for (let k = 0; k < vapour; k++) {
      const u = r();
      if (u < stick) condensed++;
      else if (!sealed && u < stick + escape) escaped++;
    }
    liquid += condensed - evaporated;
    vapour += evaporated - condensed - escaped;
    out.push({ liquid, vapour, evaporated, condensed });
  }
  return out;
}

/** Moving average of a series over `w` points (for smoothing the rate traces). */
export function movingAverage(xs: number[], w = 20): number[] {
  return xs.map((_, i) => {
    const from = Math.max(0, i - w + 1);
    const slice = xs.slice(from, i + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}
