import { LIGHT_SPEED, ELEMENTARY_CHARGE } from "./constants";
import { gaussian, type Rng } from "./noise";

/**
 * Rutherford scattering, the nuclear atom, and Moseley's X-rays (NCERT XI §2.2).
 * SI units at the API unless a name says otherwise.
 */

/** Coulomb constant 1/(4πε₀), N m² C⁻². */
export const COULOMB_K = 8.9875517923e9;
export const MEV = 1e6 * ELEMENTARY_CHARGE;

/** Distance of closest approach for a head-on collision: d = kZze²/KE (m). */
export function closestApproach(keMeV: number, Z: number, z = 2): number {
  return (COULOMB_K * Z * z * ELEMENTARY_CHARGE ** 2) / (keMeV * MEV);
}

/** Deflection (radians) for impact parameter b: tan(θ/2) = d/(2b). */
export function scatterAngle(b: number, d: number): number {
  return 2 * Math.atan(d / (2 * b));
}

/** Impact parameter that gives deflection θ: b = (d/2)·cot(θ/2). */
export const impactFor = (thetaRad: number, d: number) => (d / 2) / Math.tan(thetaRad / 2);

/** Fraction of α particles deflected by more than θ, for nₜ nuclei per m² of foil: nₜ·π·b(θ)². */
export function fractionBeyond(thetaRad: number, keMeV: number, Z: number, atomsPerM2: number): number {
  return atomsPerM2 * Math.PI * impactFor(thetaRad, closestApproach(keMeV, Z)) ** 2;
}

/**
 * Gold foil set to reproduce NCERT's "about 1 in 20 000 bounce back" for 5 MeV
 * α particles (more than 90°). The simulation then uses this many atoms per m² for every foil.
 */
export const FOIL_ATOMS_PER_M2 = 1 / (20000 * Math.PI * impactFor(Math.PI / 2, closestApproach(5, 79)) ** 2);

/**
 * Simulated deflections (degrees) for `count` α particles: each meets its nearest
 * nucleus at an impact parameter drawn from the foil's density (single scattering).
 */
export function simulateNuclear(count: number, keMeV: number, Z: number, rng: Rng, atomsPerM2 = FOIL_ATOMS_PER_M2): number[] {
  const d = closestApproach(keMeV, Z);
  return Array.from({ length: count }, () => {
    const b = Math.sqrt(-Math.log(Math.max(rng(), 1e-300)) / (Math.PI * atomsPerM2));
    return (scatterAngle(b, d) * 180) / Math.PI;
  });
}

/**
 * Thomson's model: positive charge spread through the atom, so no single atom
 * can deflect an α by more than a tiny angle; passing many atoms gives a random
 * spread of about a degree. FLAG: illustrative spread.
 */
export function simulateThomson(count: number, rng: Rng, spreadDeg = 0.8): number[] {
  return Array.from({ length: count }, () => Math.abs(gaussian(rng)) * spreadDeg);
}

/** Counts in angle bins of `widthDeg`, 0–180°. */
export function histogram(anglesDeg: number[], widthDeg = 10): number[] {
  const bins = new Array(Math.ceil(180 / widthDeg)).fill(0);
  for (const a of anglesDeg) bins[Math.min(bins.length - 1, Math.floor(a / widthDeg))]++;
  return bins;
}

// ── Collapse of a classical atom ──

/** Classical electron radius, m. */
export const ELECTRON_CLASSICAL_RADIUS = 2.8179403262e-15;
/** Time for a classical electron to spiral in from radius r₀ while radiating (Larmor): t = r₀³/(4 r_e² c). */
export const collapseTime = (r0 = 5.29177e-11) => r0 ** 3 / (4 * ELECTRON_CLASSICAL_RADIUS ** 2 * LIGHT_SPEED);

// ── Moseley ──

/** Rydberg frequency R∞c, Hz. */
export const RYDBERG_FREQUENCY = 3.2898419603e15;
/** Kα X-ray frequency: ν = ¾ R∞c (Z − 1)². */
export const kAlphaFrequency = (Z: number) => 0.75 * RYDBERG_FREQUENCY * (Z - 1) ** 2;
export const kAlphaPm = (Z: number) => (LIGHT_SPEED / kAlphaFrequency(Z)) * 1e12;

// ── Nuclides ──

export interface Nuclide {
  Z: number;
  A: number;
  neutrons: number;
  electrons: number;
  charge: number;
}

export function nuclide(protons: number, neutrons: number, electrons: number): Nuclide {
  return { Z: protons, A: protons + neutrons, neutrons, electrons, charge: protons - electrons };
}

/** Protons, neutrons and electrons from a symbol's Z, A and charge (e.g. ⁸¹₃₅Br⁻). */
export function countParticles(Z: number, A: number, charge = 0): { protons: number; neutrons: number; electrons: number } {
  return { protons: Z, neutrons: A - Z, electrons: Z - charge };
}

export const areIsotopes = (a: { Z: number; A: number }, b: { Z: number; A: number }) => a.Z === b.Z && a.A !== b.A;
export const areIsobars = (a: { Z: number; A: number }, b: { Z: number; A: number }) => a.A === b.A && a.Z !== b.Z;
