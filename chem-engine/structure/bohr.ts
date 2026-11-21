import { AVOGADRO, BOHR_ENERGY_J, BOHR_RADIUS_PM, EV, LIGHT_SPEED, RYDBERG_H_CM } from "./constants";
import { nmFromPhotonEnergy, regionOf, type Region } from "./light";
import { noisy, type Rng } from "./noise";

/**
 * Bohr's model for hydrogen and hydrogen-like ions (He⁺, Li²⁺):
 * Eₙ = −2.18 × 10⁻¹⁸ Z²/n² J, rₙ = 52.9 n²/Z pm, and the Rydberg formula.
 * R_H belongs to hydrogen; for He⁺ and Li²⁺ results are good to 3 s.f.
 */

function checkLevel(n: number) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("n must be a whole number ≥ 1");
}

/** Energy of level n, J (negative: bound). */
export function levelEnergyJ(n: number, Z = 1): number {
  checkLevel(n);
  return (-BOHR_ENERGY_J * Z * Z) / (n * n);
}

/** Orbit radius of level n, pm. */
export function orbitRadiusPm(n: number, Z = 1): number {
  checkLevel(n);
  return (BOHR_RADIUS_PM * n * n) / Z;
}

/** Energy to remove the electron completely from level n. */
export function ionisationEnergy(n = 1, Z = 1): { joules: number; kJPerMol: number; eV: number } {
  const joules = -levelEnergyJ(n, Z);
  return { joules, kJPerMol: (joules * AVOGADRO) / 1000, eV: joules / EV };
}

const SERIES = ["Lyman", "Balmer", "Paschen", "Brackett", "Pfund"];

/** Spectral series named by the lower level. */
export function seriesName(lower: number): string {
  return SERIES[lower - 1] ?? `n = ${lower} series`;
}

export interface Transition {
  from: number;
  to: number;
  Z: number;
  /** true when the electron drops (light given out); false when it absorbs. */
  emission: boolean;
  /** Energy of the photon, J (always positive). */
  energyJ: number;
  wavenumberCm: number;
  wavelengthNm: number;
  frequencyHz: number;
  series: string;
  region: Region;
}

/** The photon for a jump between two levels (either direction). Rydberg: ṽ = R_H Z² (1/n₁² − 1/n₂²). */
export function transition(from: number, to: number, Z = 1): Transition {
  checkLevel(from);
  checkLevel(to);
  if (from === to) throw new RangeError("A jump needs two different levels");
  const lower = Math.min(from, to);
  const upper = Math.max(from, to);
  const wavenumberCm = RYDBERG_H_CM * Z * Z * (1 / lower ** 2 - 1 / upper ** 2);
  const wavelengthNm = 1e7 / wavenumberCm;
  return {
    from,
    to,
    Z,
    emission: from > to,
    energyJ: levelEnergyJ(upper, Z) - levelEnergyJ(lower, Z),
    wavenumberCm,
    wavelengthNm,
    frequencyHz: LIGHT_SPEED * wavenumberCm * 100,
    series: seriesName(lower),
    region: regionOf(wavelengthNm),
  };
}

/** Every emission line of one series, from upper levels up to maxN. */
export function seriesLines(lower: number, maxN = 7, Z = 1): Transition[] {
  const out: Transition[] = [];
  for (let n = lower + 1; n <= maxN; n++) out.push(transition(n, lower, Z));
  return out;
}

/** Wavelength of the series limit (an electron captured from n = ∞), nm. */
export function seriesLimitNm(lower: number, Z = 1): number {
  return (1e7 * lower * lower) / (RYDBERG_H_CM * Z * Z);
}

/**
 * Lines a gas can absorb when its atoms start in `startLevel`: only jumps
 * *up* from that level. Cold hydrogen sits in n = 1, so it absorbs only Lyman lines.
 */
export function absorptionLines(startLevel: number, maxN = 7, Z = 1): Transition[] {
  const out: Transition[] = [];
  for (let n = startLevel + 1; n <= maxN; n++) out.push(transition(startLevel, n, Z));
  return out;
}

// ── Franck–Hertz ──

/** FLAG (verify and cite): mercury's first excitation energy, eV (253.7 nm line). */
export const MERCURY_EXCITATION_EV = 4.887;

/**
 * Illustrative Franck–Hertz collector current (arbitrary units) at accelerating
 * voltage V: it climbs, then drops sharply each time electrons have just enough
 * energy to excite a mercury atom (every `gapEv` volts), then climbs again.
 */
export function franckHertzCurrent(volts: number, gapEv = MERCURY_EXCITATION_EV): number {
  if (volts <= 0) return 0;
  const frac = (volts % gapEv) / gapEv;
  // Most electrons lose their energy just past each multiple of the gap; recovery is gradual.
  const shape = frac < 0.06 ? 1 - frac / 0.06 + (frac / 0.06) * 0.15 : 0.15 + 0.85 * Math.pow((frac - 0.06) / 0.94, 1.6);
  const envelope = 0.3 + volts * 0.06;
  return envelope * (volts < gapEv ? 0.15 + 0.85 * Math.pow(volts / gapEv, 1.6) : shape);
}

/** Simulated readings with noise: [V, I] pairs at each voltage. */
export function franckHertzReadings(volts: number[], rng: Rng, relativeSd = 0.02): [number, number][] {
  return volts.map((v) => [v, noisy(franckHertzCurrent(v), relativeSd, rng)]);
}

/**
 * Voltages of the current's sharp drops, found from (noisy) readings: wherever
 * the current falls by over 40 % within three readings, the lowest reading just
 * after the fall is taken as the minimum.
 */
export function currentMinima(readings: [number, number][]): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < readings.length - 3) {
    if (readings[i + 3][1] < 0.6 * readings[i][1]) {
      let best = i + 1;
      for (let j = i + 1; j < Math.min(readings.length, i + 10); j++) if (readings[j][1] < readings[best][1]) best = j;
      out.push(readings[best][0]);
      const skipTo = readings[best][0] + 1; // one dip per volt at most
      while (i < readings.length && readings[i][0] < skipTo) i++;
    } else i++;
  }
  return out;
}

/** Wavelength of the light given out when an atom drops back by `ev` electronvolts. */
export const nmFromEv = (ev: number) => nmFromPhotonEnergy(ev * EV);
