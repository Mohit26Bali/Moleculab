import { dSFromStandard } from "./entropy";
import { dHFromFormation, type ThermoEquation } from "./hess";

/**
 * Gibbs energy (NCERT XI §5.6.3–5.7): ΔG = ΔH − TΔS at constant T and p, the
 * crossover temperature, and ΔG° = −RT ln K.
 *
 * ΔH and ΔS are taken as independent of temperature (the Ellingham
 * approximation, stated on the page), so ΔG is a straight line in T.
 */

/** Gas constant, J K⁻¹ mol⁻¹. */
export const R = 8.314;

/** ΔG in kJ mol⁻¹ from ΔH (kJ mol⁻¹), ΔS (J K⁻¹ mol⁻¹) and T (K). */
export const dG = (dH: number, dS: number, T: number) => dH - (T * dS) / 1000;

/** The temperature where ΔG = 0 (ΔH and ΔS of the same sign), else null. */
export function crossover(dH: number, dS: number): number | null {
  if (dS === 0 || Math.sign(dH) !== Math.sign(dS)) return null;
  return (dH * 1000) / dS;
}

export type SignCase = "always" | "never" | "hot" | "cold";

/**
 * The four cases: ΔH < 0, ΔS > 0 spontaneous at all T; ΔH > 0, ΔS < 0 never;
 * both positive: only above the crossover (entropy wins when hot); both
 * negative: only below it (enthalpy wins when cold).
 */
export function signCase(dH: number, dS: number): SignCase {
  if (dH <= 0 && dS >= 0) return "always";
  if (dH >= 0 && dS <= 0) return "never";
  return dH > 0 ? "hot" : "cold";
}

export const SIGN_CASE_TEXT: Record<SignCase, string> = {
  always: "spontaneous at every temperature",
  never: "never spontaneous (the reverse always is)",
  hot: "spontaneous only above the crossover temperature",
  cold: "spontaneous only below the crossover temperature",
};

/** K = exp(−ΔG° / RT), with ΔG° in kJ mol⁻¹. */
export const kFromDG = (dGkJ: number, T: number) => Math.exp((-dGkJ * 1000) / (R * T));

/** ΔG° = −RT ln K, kJ mol⁻¹. */
export const dGFromK = (K: number, T: number) => (-R * T * Math.log(K)) / 1000;

export interface GibbsSummary {
  dH: number;
  dS: number;
  dG298: number;
  crossover: number | null;
  case: SignCase;
}

/** Everything 5.7 needs about a reaction, from the data table. */
export function gibbs(eq: ThermoEquation): GibbsSummary {
  const dH = dHFromFormation(eq);
  const dS = dSFromStandard(eq);
  return { dH, dS, dG298: Math.round(dG(dH, dS, 298.15) * 10) / 10, crossover: crossover(dH, dS), case: signCase(dH, dS) };
}
