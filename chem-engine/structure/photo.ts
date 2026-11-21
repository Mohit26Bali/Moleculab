import { BOLTZMANN, EV, LIGHT_SPEED, PLANCK, WIEN_B } from "./constants";
import { photonEnergyJ } from "./light";
import { gaussian, lineFit, type Rng } from "./noise";

/**
 * Black-body radiation and the photoelectric effect (NCERT XI §2.3.2–2.3.3).
 * Wavelengths in nm at the API.
 */

// ── Black body ──

/** Planck's spectral radiance B_λ(T), W sr⁻¹ m⁻³. */
export function planck(nm: number, T: number): number {
  const l = nm * 1e-9;
  return (2 * PLANCK * LIGHT_SPEED ** 2) / l ** 5 / Math.expm1((PLANCK * LIGHT_SPEED) / (l * BOLTZMANN * T));
}

/** The classical (Rayleigh–Jeans) prediction, which grows without limit at short wavelengths: the "ultraviolet catastrophe". */
export function rayleighJeans(nm: number, T: number): number {
  const l = nm * 1e-9;
  return (2 * LIGHT_SPEED * BOLTZMANN * T) / l ** 4;
}

/** Wavelength of peak emission (Wien), nm. */
export const wienPeakNm = (T: number) => (WIEN_B / T) * 1e9;

/**
 * Rough colour of a glowing body, from its Planck curve sampled at red, green
 * and blue wavelengths; brightness follows the visible output. Illustrative.
 */
export function glowColour(T: number): { rgb: [number, number, number]; brightness: number } {
  const r = planck(610, T);
  const g = planck(550, T);
  const b = planck(465, T);
  const max = Math.max(r, g, b);
  const rgb = [r, g, b].map((c) => Math.round(255 * Math.pow(c / max, 0.45))) as [number, number, number];
  // Visible output relative to a 3000 K body, squashed into 0–1.
  const vis = (r + g + b) / (planck(610, 3000) + planck(550, 3000) + planck(465, 3000));
  return { rgb, brightness: Math.min(1, Math.pow(vis, 0.25)) };
}

// ── Photoelectric effect ──

/** Lowest frequency (Hz) that ejects electrons from a metal with work function W (eV). */
export const thresholdFrequency = (workEv: number) => (workEv * EV) / PLANCK;
/** Longest wavelength (nm) that ejects electrons. */
export const thresholdNm = (workEv: number) => ((PLANCK * LIGHT_SPEED) / (workEv * EV)) * 1e9;

/** Maximum kinetic energy (J) of ejected electrons, or null if the light is below the threshold (no electrons at all). */
export function maxKineticEnergyJ(nm: number, workEv: number): number | null {
  const ke = photonEnergyJ(nm) - workEv * EV;
  return ke > 0 ? ke : null;
}

/** Stopping potential V₀ (V): the reverse voltage that just stops the fastest electrons, eV₀ = KE_max. */
export function stoppingPotential(nm: number, workEv: number): number | null {
  const ke = maxKineticEnergyJ(nm, workEv);
  return ke === null ? null : ke / EV;
}

/**
 * Photocurrent (arbitrary units) with collector voltage V. Ejected electrons have
 * kinetic energies spread evenly from 0 to KE_max; a reverse voltage turns back
 * those below eV, so the current falls linearly to zero at V = −V₀. The number
 * ejected is proportional to the light's intensity (photons per second).
 */
export function photocurrent(nm: number, workEv: number, intensity: number, volts: number): number {
  const v0 = stoppingPotential(nm, workEv);
  if (v0 === null || intensity <= 0) return 0;
  if (volts >= 0) return intensity;
  return intensity * Math.max(0, 1 + volts / v0);
}

/** A measured stopping potential with random error (absolute, V). */
export function measureStoppingPotential(nm: number, workEv: number, rng: Rng, sdVolts = 0.03): number | null {
  const v0 = stoppingPotential(nm, workEv);
  return v0 === null ? null : Math.max(0, v0 + sdVolts * gaussian(rng));
}

/** From (ν, V₀) points: slope h/e gives h; the intercept gives the work function. */
export function fitPlanckConstant(points: { hz: number; volts: number }[]): { h: number; workEv: number; thresholdHz: number } {
  const { slope, intercept } = lineFit(
    points.map((p) => p.hz),
    points.map((p) => p.volts),
  );
  return { h: slope * EV, workEv: -intercept, thresholdHz: -intercept / slope };
}
