import { ELECTRON_MASS, EV, PLANCK } from "./constants";
import { gaussian, type Rng } from "./noise";

/**
 * Matter waves and the uncertainty principle (NCERT XI §2.5).
 * SI units at the API unless a name says otherwise (Å = 10⁻¹⁰ m).
 */

/** de Broglie wavelength λ = h/mv, m. */
export function deBroglie(massKg: number, speed: number): number {
  if (!(massKg > 0) || !(speed > 0)) throw new RangeError("Mass and speed must be positive");
  return PLANCK / (massKg * speed);
}

/** λ = h/√(2m·KE), m. */
export const deBroglieFromKE = (massKg: number, keJ: number) => PLANCK / Math.sqrt(2 * massKg * keJ);

/** Wavelength of an electron accelerated through `volts`, m. */
export const electronWavelength = (volts: number) => deBroglieFromKE(ELECTRON_MASS, volts * EV);

/** Smallest possible spread in speed, given a spread in position: Δv ≥ h/(4π m Δx). */
export const minSpeedSpread = (massKg: number, dxM: number) => PLANCK / (4 * Math.PI * massKg * dxM);
/** Smallest possible spread in position, given a spread in speed: Δx ≥ h/(4π m Δv). */
export const minPositionSpread = (massKg: number, dvMs: number) => PLANCK / (4 * Math.PI * massKg * dvMs);

// ── Davisson and Germer ──

/** Davisson–Germer's value: spacing of the rows of atoms on the nickel surface, Å. */
export const NICKEL_ROW_SPACING_A = 2.15;

/** Angle (degrees) of the first diffraction peak for electrons of wavelength λ off rows spaced d: d sin θ = λ. Null if there is none. */
export function diffractionPeakDeg(lambdaA: number, dA = NICKEL_ROW_SPACING_A): number | null {
  const s = lambdaA / dA;
  return s < 1 ? (Math.asin(s) * 180) / Math.PI : null;
}

/**
 * Illustrative detector counts at angle θ (degrees): a smooth background that
 * falls with angle (what tiny balls would give) plus a diffraction peak where
 * d sin θ = λ. `rng` adds counting noise (√N).
 */
export function davissonGermerCounts(angleDeg: number, volts: number, rng?: Rng): number {
  const lambdaA = electronWavelength(volts) * 1e10;
  const peak = diffractionPeakDeg(lambdaA);
  const background = 400 * Math.cos((angleDeg * Math.PI) / 180) ** 1.5 + 60;
  const bump = peak === null ? 0 : 520 * Math.exp(-(((angleDeg - peak) / 5) ** 2));
  const mean = background + bump;
  return rng ? Math.max(0, mean + Math.sqrt(mean) * gaussian(rng)) : mean;
}

/** Angle of the largest count after a 3-point running average (smooths the noise). */
export function findPeakAngle(readings: [number, number][]): number {
  let best = readings[0][0];
  let bestY = -Infinity;
  for (let i = 1; i < readings.length - 1; i++) {
    const y = (readings[i - 1][1] + readings[i][1] + readings[i + 1][1]) / 3;
    // Only look past the smooth background's fall-off (θ > 15°).
    if (readings[i][0] > 15 && y > bestY) {
      bestY = y;
      best = readings[i][0];
    }
  }
  return best;
}

// ── Wave packets ──

/**
 * Sum of waves with wavenumbers spread (Gaussian, standard deviation `spreadK`)
 * around k0. Returns the summed wave and its envelope at each x.
 */
export function wavePacket(xs: number[], k0: number, spreadK: number, components = 201): { wave: number[]; envelope: number[] } {
  const ks = Array.from({ length: components }, (_, j) => k0 + spreadK * 4 * (j / (components - 1) - 0.5) * 2);
  const ws = ks.map((k) => Math.exp(-((k - k0) ** 2) / (2 * spreadK * spreadK)));
  const norm = ws.reduce((a, b) => a + b, 0);
  const wave: number[] = [];
  const envelope: number[] = [];
  for (const x of xs) {
    let re = 0;
    let im = 0;
    for (let j = 0; j < ks.length; j++) {
      re += ws[j] * Math.cos(ks[j] * x);
      im += ws[j] * Math.sin(ks[j] * x);
    }
    wave.push(re / norm);
    envelope.push(Math.hypot(re, im) / norm);
  }
  return { wave, envelope };
}

/** Standard deviation of x under the probability |ψ|² (the envelope squared). */
export function packetWidth(xs: number[], envelope: number[]): number {
  let s = 0;
  let sx = 0;
  let sxx = 0;
  for (let i = 0; i < xs.length; i++) {
    const p = envelope[i] ** 2;
    s += p;
    sx += p * xs[i];
    sxx += p * xs[i] * xs[i];
  }
  const mean = sx / s;
  return Math.sqrt(sxx / s - mean * mean);
}

// ── Double slit ──

/** Relative intensity behind two slits (separation d, width a) at angle θ, for wavelength λ (same length units). */
export function doubleSlitIntensity(thetaRad: number, lambda: number, d: number, a: number): number {
  const s = Math.sin(thetaRad);
  const beta = (Math.PI * a * s) / lambda;
  const sinc = beta === 0 ? 1 : Math.sin(beta) / beta;
  return Math.cos((Math.PI * d * s) / lambda) ** 2 * sinc * sinc;
}

/** Where `count` electrons land on a screen (positions −1 … 1), sampled one at a time from the intensity. */
export function sampleArrivals(count: number, rng: Rng, intensity: (u: number) => number): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const u = rng() * 2 - 1;
    if (rng() < intensity(u)) out.push(u);
  }
  return out;
}
