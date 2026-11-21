import { R } from "./gibbs";
import type { ThermoEquation } from "./hess";

/**
 * The first law (NCERT XI §5.2–5.3): ΔU = q + w with IUPAC's signs (energy into
 * the system is positive), expansion work, and ΔH = ΔU + Δn_g RT.
 */

/** Change in moles of gas: products minus reactants, counting only (g) species. */
export function deltaNg(eq: ThermoEquation): number {
  const gas = (ts: ThermoEquation["reactants"]) => ts.filter((t) => t.id.endsWith("(g)")).reduce((s, t) => s + t.n, 0);
  return gas(eq.products) - gas(eq.reactants);
}

/** ΔH = ΔU + Δn_g RT, kJ mol⁻¹. */
export const dHfromdU = (dU: number, dng: number, T = 298.15) => dU + (dng * R * T) / 1000;
/** ΔU = ΔH − Δn_g RT, kJ mol⁻¹. */
export const dUfromdH = (dH: number, dng: number, T = 298.15) => dH - (dng * R * T) / 1000;

/** ΔU = q + w (any consistent units). */
export const firstLaw = (q: number, w: number) => q + w;

/** Volume of n mol of ideal gas, litres, at T (K) and p (bar). */
export const gasVolumeL = (n: number, T = 298.15, pBar = 1) => (n * R * T) / (pBar * 100);

/** Work done on the gas against a constant external pressure, J: w = −p_ext ΔV (bar, L; 1 L bar = 100 J). */
export const workConstantP = (pExtBar: number, dVL: number) => -pExtBar * dVL * 100;

/**
 * Isothermal expansion of n mol of ideal gas from V1 to V2 (litres) at T,
 * in `steps` equal-volume steps, each against the pressure at the end of the
 * step. Returns the work done on the gas, J (negative for an expansion).
 */
export function workSteps(n: number, T: number, V1: number, V2: number, steps: number): number {
  let w = 0;
  const dV = (V2 - V1) / steps;
  for (let i = 1; i <= steps; i++) {
    const V = V1 + i * dV;
    const pBar = (n * R * T) / (V * 100);
    w += workConstantP(pBar, dV);
  }
  return w;
}

/** Reversible isothermal work, J: w = −nRT ln(V2/V1). */
export const workReversible = (n: number, T: number, V1: number, V2: number) => -n * R * T * Math.log(V2 / V1);

/** Free expansion (into a vacuum, p_ext = 0): no work at all. */
export const workFree = () => 0;

/** For an ideal gas, C_p − C_V = R (J K⁻¹ mol⁻¹). */
export const cpMinusCv = () => R;
