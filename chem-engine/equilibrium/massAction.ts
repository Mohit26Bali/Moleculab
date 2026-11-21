import { inK, type Conc, type Reaction } from "./reaction";

/** Gas constant in L bar K⁻¹ mol⁻¹ (NCERT uses 0.0831). */
export const R_LBAR = 0.08314;

/** Q = Π cᵢ^νᵢ over species that appear in K (concentrations or partial pressures). */
export function reactionQuotient(r: Reaction, c: Conc): number {
  return r.species.filter(inK).reduce((q, s) => q * (c[s.id] ?? 0) ** s.nu, 1);
}

/** Kp = Kc (RT)^Δn (Kc in mol L⁻¹ units, Kp in bar). */
export const kpFromKc = (kc: number, dn: number, T: number) => kc * (R_LBAR * T) ** dn;
export const kcFromKp = (kp: number, dn: number, T: number) => kp / (R_LBAR * T) ** dn;

export type Direction = "forward" | "reverse" | "equilibrium";

/** Which way a mixture moves: Q < K forward, Q > K reverse (within a relative tolerance). */
export function direction(Q: number, K: number, tol = 0.01): Direction {
  if (Q > K * (1 + tol)) return "reverse";
  if (Q < K * (1 - tol)) return "forward";
  return "equilibrium";
}

/** K for the reversed equation, or the equation multiplied by n. */
export const kReversed = (K: number) => 1 / K;
export const kMultiplied = (K: number, n: number) => K ** n;
