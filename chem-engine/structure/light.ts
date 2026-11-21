import { AVOGADRO, LIGHT_SPEED, PLANCK } from "./constants";

/**
 * Light as a wave and as photons: c = νλ, ṽ = 1/λ, E = hν = hc/λ.
 * Wavelengths are in nm at the API (vacuum values).
 */

export const frequencyFromNm = (nm: number) => LIGHT_SPEED / (nm * 1e-9);
export const nmFromFrequency = (hz: number) => (LIGHT_SPEED / hz) * 1e9;
/** Wavenumber in cm⁻¹. */
export const wavenumberFromNm = (nm: number) => 1 / (nm * 1e-7);
export const nmFromWavenumber = (perCm: number) => 1e7 / perCm;
/** Energy of one photon, J. */
export const photonEnergyJ = (nm: number) => PLANCK * frequencyFromNm(nm);
export const nmFromPhotonEnergy = (joules: number) => ((PLANCK * LIGHT_SPEED) / joules) * 1e9;
/** Energy of one mole of photons, kJ mol⁻¹. */
export const molarPhotonEnergyKJ = (nm: number) => (photonEnergyJ(nm) * AVOGADRO) / 1000;

export type Region = "X-ray" | "ultraviolet" | "visible" | "infrared" | "microwave";

/** Visible band used throughout: 380–750 nm. */
export const VISIBLE = { min: 380, max: 750 } as const;

export function regionOf(nm: number): Region {
  if (nm < 10) return "X-ray";
  if (nm < VISIBLE.min) return "ultraviolet";
  if (nm <= VISIBLE.max) return "visible";
  if (nm < 1e6) return "infrared";
  return "microwave";
}

/**
 * Approximate display colour of visible light (after Dan Bruton's mapping),
 * as [r, g, b] 0–255; null outside the visible band. Fades towards the
 * band's edges, where the eye is least sensitive.
 */
export function visibleRgb(nm: number): [number, number, number] | null {
  if (nm < VISIBLE.min || nm > VISIBLE.max) return null;
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) [r, g, b] = [-(nm - 440) / (440 - 380), 0, 1];
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm < 510) [r, g, b] = [0, 1, -(nm - 510) / 20];
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm < 645) [r, g, b] = [1, -(nm - 645) / 65, 0];
  else [r, g, b] = [1, 0, 0];
  const edge = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (750 - nm)) / 50 : 1;
  const to255 = (c: number) => Math.round(255 * Math.pow(c * edge, 0.8));
  return [to255(r), to255(g), to255(b)];
}

export type EmRegion = "gamma rays" | "X-rays" | "ultraviolet" | "visible" | "infrared" | "microwaves" | "radio waves";

/** The broad bands of the electromagnetic spectrum (boundaries are conventional). */
export function emRegion(nm: number): EmRegion {
  if (nm < 0.01) return "gamma rays";
  if (nm < 10) return "X-rays";
  if (nm < VISIBLE.min) return "ultraviolet";
  if (nm <= VISIBLE.max) return "visible";
  if (nm < 1e6) return "infrared";
  if (nm < 1e9) return "microwaves";
  return "radio waves";
}

export function visibleColour(nm: number): string | null {
  const c = visibleRgb(nm);
  return c ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : null;
}
