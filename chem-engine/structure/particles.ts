import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { ELECTRON_MASS, ELEMENTARY_CHARGE } from "./constants";
import { gaussian, noisy, type Rng } from "./noise";

/**
 * Discovering the sub-atomic particles (NCERT XI §2.1): cathode rays, e/m,
 * Millikan's oil drops, canal rays. SI units.
 */

export const PROTON_MASS = 1.67262192e-27;
export const NEUTRON_MASS = 1.67492750e-27;
export const ATOMIC_MASS_UNIT = 1.66053907e-27;

/** Charge-to-mass ratio of the electron, C kg⁻¹ (NCERT: 1.758820 × 10¹¹). */
export const ELECTRON_E_OVER_M = ELEMENTARY_CHARGE / ELECTRON_MASS;

export interface Charged {
  id: string;
  name: string;
  /** Charge in units of e (signed). */
  charge: number;
  massKg: number;
}

/** A singly charged positive ion of an element: the atom less one electron. */
export function positiveIon(symbol: string): Charged {
  return { id: `${symbol}+`, name: `${symbol}⁺ ion`, charge: 1, massKg: ATOMIC_MASS[symbol as keyof typeof ATOMIC_MASS] * ATOMIC_MASS_UNIT - ELECTRON_MASS };
}

export const ELECTRON: Charged = { id: "e", name: "electron", charge: -1, massKg: ELECTRON_MASS };
export const PROTON: Charged = { id: "p", name: "proton", charge: 1, massKg: PROTON_MASS };
export const ALPHA: Charged = { id: "alpha", name: "α particle", charge: 2, massKg: 6.6446573e-27 };

export const chargeToMass = (p: Charged) => (p.charge * ELEMENTARY_CHARGE) / p.massKg;

/**
 * Sideways force (N) on a particle moving in +x through an electric field Ey
 * (V m⁻¹, + means pointing up) and a magnetic field Bz (T, + means out of the
 * screen). F = q(E + v × B): with v along x and B along z, v × B points along −y.
 */
export function sidewaysForce(p: Charged, speed: number, Ey: number, Bz: number): number {
  const q = p.charge * ELEMENTARY_CHARGE;
  return q * (Ey - speed * Bz);
}

/** Thomson's balance: with the forces equal and opposite, v = E/B. */
export const balancedSpeed = (E: number, B: number) => E / B;
/** Speed after accelerating from rest through V volts. */
export const speedFromVolts = (p: Charged, volts: number) => Math.sqrt((2 * Math.abs(p.charge) * ELEMENTARY_CHARGE * volts) / p.massKg);
/** e/m from the balanced speed and the accelerating voltage: ½mv² = eV → e/m = v²/2V. */
export const eOverMFromBalance = (E: number, B: number, volts: number) => balancedSpeed(E, B) ** 2 / (2 * volts);

/** A measured e/m with random error (relative sd). */
export const measureChargeToMass = (p: Charged, rng: Rng, relativeSd = 0.015) => noisy(Math.abs(chargeToMass(p)), relativeSd, rng);

// ── Beam paths ──

export interface BeamSetup {
  volts: number;
  /** Electric field between the plates, V m⁻¹ (+ up). */
  Ey: number;
  /** Magnetic field, T (+ out of the screen). */
  Bz: number;
  /** Plate length and drift distance to the screen, m. */
  plateLength?: number;
  drift?: number;
  /** Half the gap between the plates, m: a particle that reaches it hits a plate. */
  halfGap?: number;
}

/** Path of a particle through the plates (numerically integrated) and on to the screen. Points are [x, y] in metres. */
export function beamPath(p: Charged, s: BeamSetup): { points: [number, number][]; screenY: number | null; hitPlate: boolean } {
  const L = s.plateLength ?? 0.05;
  const D = s.drift ?? 0.1;
  const half = s.halfGap ?? 0.01;
  const q = p.charge * ELEMENTARY_CHARGE;
  let vx = speedFromVolts(p, s.volts);
  let vy = 0;
  let x = 0;
  let y = 0;
  const points: [number, number][] = [[0, 0]];
  const steps = 400;
  const dt = L / vx / steps;
  for (let i = 0; i < steps * 3 && x < L; i++) {
    // a = (q/m)(E + v × B), with v × B = (vy·Bz, −vx·Bz)
    const ax = (q / p.massKg) * (vy * s.Bz);
    const ay = (q / p.massKg) * (s.Ey - vx * s.Bz);
    vx += ax * dt;
    vy += ay * dt;
    x += vx * dt;
    y += vy * dt;
    if (i % 20 === 0) points.push([x, y]);
    if (Math.abs(y) >= half) return { points: [...points, [x, Math.sign(y) * half]], screenY: null, hitPlate: true };
  }
  points.push([x, y]);
  const screenY = y + (vy / vx) * D;
  points.push([x + D, screenY]);
  return { points, screenY, hitPlate: false };
}

// ── Millikan ──

/** Density of the oil, kg m⁻³ (a typical apparatus oil); plate spacing, m (Millikan's 16 mm). */
export const OIL_DENSITY = 886;
export const PLATE_GAP = 0.016;
export const G = 9.81;

export interface Drop {
  /** Electrons it carries (hidden from the learner). */
  n: number;
  radiusM: number;
  /** Voltage that holds it still: qV/d = mg. */
  balanceVolts: number;
}

export const dropMass = (r: number) => (4 / 3) * Math.PI * r ** 3 * OIL_DENSITY;

export function makeDrops(count: number, rng: Rng): Drop[] {
  return Array.from({ length: count }, () => {
    const n = 1 + Math.floor(rng() * 6);
    // 0.4–0.9 µm: balancing voltages then fall between about 40 V and 2700 V.
    const radiusM = (0.4 + rng() * 0.5) * 1e-6;
    return { n, radiusM, balanceVolts: (dropMass(radiusM) * G * PLATE_GAP) / (n * ELEMENTARY_CHARGE) };
  });
}

/** The charge you would calculate from measured (noisy) radius and balancing voltage, C. */
export function measuredCharge(drop: Drop, rng: Rng, relativeSd = 0.01): number {
  const r = drop.radiusM * (1 + (relativeSd / 3) * gaussian(rng));
  const v = drop.balanceVolts * (1 + relativeSd * gaussian(rng));
  return (dropMass(r) * G * PLATE_GAP) / v;
}

/** How badly a candidate unit fits: the largest distance of any charge/unit from a whole number (0 = perfect, 0.5 = worst). */
export function unitMisfit(charges: number[], unit: number): number {
  return Math.max(...charges.map((q) => Math.abs(q / unit - Math.round(q / unit))));
}

/**
 * The largest unit charge for which every measured charge is within `tolerance`
 * of a whole multiple. Smaller units (e/2, e/3…) fit trivially, so the largest is taken.
 */
export function fitUnitCharge(charges: number[], tolerance = 0.12, lo = 0.5e-19, hi = 4e-19): number | null {
  for (let u = hi; u >= lo; u *= 0.9995) if (unitMisfit(charges, u) < tolerance) return refine(charges, u);
  return null;
}

/** Best unit near a candidate: least-squares over the assigned whole numbers. */
function refine(charges: number[], u: number): number {
  const ns = charges.map((q) => Math.max(1, Math.round(q / u)));
  return charges.reduce((a, q) => a + q, 0) / ns.reduce((a, n) => a + n, 0);
}

/** Euclid's greatest common divisor applied naively to measured values: noise makes it collapse towards a tiny number. */
export function naiveGcd(values: number[], epsilon = 1e-25): number {
  const g2 = (a: number, b: number): number => (b < epsilon ? a : g2(b, a % b));
  return values.reduce((a, b) => g2(Math.max(a, b), Math.min(a, b)));
}
