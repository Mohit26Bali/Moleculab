/**
 * Conformations of ethane (NCERT 9.2.5).
 *
 * Turning one CH₃ against the other changes the H–C–C–H dihedral angle φ.
 * The energy rises and falls every 120°: E(φ) = (V/2)(1 + cos 3φ), with the
 * eclipsed conformations (φ = 0°, 120°, 240°) V = 12.5 kJ mol⁻¹ above the
 * staggered ones (60°, 180°, 300°).
 *
 * FLAG: the barrier (12.5 kJ mol⁻¹, NCERT) and the boiling points (CRC).
 */

export const BARRIER_KJ = 12.5;
export const R = 8.314;
const KB_OVER_H = 2.084e10; // s⁻¹ K⁻¹

/** Torsional energy above the staggered conformation, kJ mol⁻¹. */
export function ethaneEnergy(phiDeg: number, barrier = BARRIER_KJ): number {
  return (barrier / 2) * (1 + Math.cos((3 * phiDeg * Math.PI) / 180));
}

export function conformationName(phiDeg: number): "eclipsed" | "staggered" | "skew" {
  const m = ((phiDeg % 120) + 120) % 120;
  if (m < 5 || m > 115) return "eclipsed";
  if (Math.abs(m - 60) < 5) return "staggered";
  return "skew";
}

/** The barrier compared with RT, and how often a molecule crosses it (transition-state estimate). */
export function rotation(tK: number, barrier = BARRIER_KJ) {
  const rt = (R * tK) / 1000;
  return { rtKJ: rt, ratio: barrier / rt, perSecond: KB_OVER_H * tK * Math.exp(-barrier / rt) };
}

/** Population of molecules near angle φ relative to those near the staggered minimum: e^(−E/RT). */
export const relativePopulation = (phiDeg: number, tK: number) => Math.exp(-ethaneEnergy(phiDeg) / ((R * tK) / 1000));

export interface AlkaneBp {
  n: number;
  name: string;
  bpC: number;
  /** Melting point, for the solids. */
  mpC?: number;
}

/**
 * Straight-chain alkanes, boiling and melting points at 1 atm (°C). These agree
 * with NCERT XI Table 9.2 (given there in K) to within about 1 °C, except ethane's
 * melting point: NCERT prints 101.0 K (−172 °C), but the measured value is 90.4 K
 * (−182.8 °C), used here. Melting points only decide the state shown at 25 °C.
 */
export const ALKANE_BP: AlkaneBp[] = [
  { n: 1, name: "methane", bpC: -161.5, mpC: -182.5 },
  { n: 2, name: "ethane", bpC: -88.6, mpC: -182.8 },
  { n: 3, name: "propane", bpC: -42.1, mpC: -187.7 },
  { n: 4, name: "butane", bpC: -0.5, mpC: -138.3 },
  { n: 5, name: "pentane", bpC: 36.1, mpC: -129.7 },
  { n: 6, name: "hexane", bpC: 68.7, mpC: -95.3 },
  { n: 7, name: "heptane", bpC: 98.4, mpC: -90.6 },
  { n: 8, name: "octane", bpC: 125.7, mpC: -56.8 },
  { n: 10, name: "decane", bpC: 174.1, mpC: -29.7 },
  { n: 12, name: "dodecane", bpC: 216.3, mpC: -9.6 },
  { n: 16, name: "hexadecane", bpC: 287, mpC: 18.2 },
  { n: 20, name: "icosane", bpC: 343, mpC: 36.7 },
];

/** State at a temperature (°C). */
export function stateAt(a: AlkaneBp, tC: number): "gas" | "liquid" | "solid" {
  if (tC >= a.bpC) return "gas";
  if (a.mpC !== undefined && tC < a.mpC) return "solid";
  return "liquid";
}
