import { dSFromStandard } from "../thermo/entropy";
import { dG, kFromDG } from "../thermo/gibbs";
import { dHFromFormation, parseThermo } from "../thermo/hess";
import { kcFromKp, reactionQuotient } from "./massAction";
import type { Reaction } from "./reaction";
import { solveEquilibrium } from "./solveEquilibrium";

/**
 * N₂O₄ (colourless) ⇌ 2NO₂ (brown), for lesson 6.3. K at any temperature comes
 * from Unit 5's data (ΔH° and ΔS° from the formation and entropy tables, taken
 * as constant), so the two units agree: Kp(298 K) ≈ 0.145 bar.
 */
export const N2O4_REACTION: Reaction = {
  id: "n2o4",
  label: "N₂O₄ ⇌ 2NO₂",
  species: [
    { id: "N2O4", label: "N₂O₄", nu: -1, phase: "g" },
    { id: "NO2", label: "NO₂", nu: 2, phase: "g" },
  ],
};

const EQ = parseThermo("N2O4(g) -> 2 NO2(g)");
export const N2O4_DH = dHFromFormation(EQ);
export const N2O4_DS = dSFromStandard(EQ);

/** Kp in bar (standard pressure 1 bar). */
export const kpN2O4 = (T: number) => kFromDG(dG(N2O4_DH, N2O4_DS, T), T);
/** Kc in mol L⁻¹ (Δn = +1). */
export const kcN2O4 = (T: number) => kcFromKp(kpN2O4(T), 1, T);

export interface SyringeState {
  N2O4: number;
  NO2: number;
  Q: number;
  K: number;
}

/**
 * The syringe holds `nTotal` mol, counted as N₂O₄ (each N₂O₄ ↔ 2NO₂), in
 * `volumeMl` at T. Returns the equilibrium concentrations.
 */
export function syringeEquilibrium(nTotal: number, volumeMl: number, T: number): SyringeState {
  const c0 = nTotal / (volumeMl / 1000);
  const K = kcN2O4(T);
  const { conc } = solveEquilibrium(N2O4_REACTION, { N2O4: c0, NO2: 0 }, K);
  return { N2O4: conc.N2O4, NO2: conc.NO2, Q: K, K };
}

/** Squeeze (or pull) at once from V1 to V2: every concentration scales by V1/V2 before anything reacts. */
export function squeezed(s: SyringeState, V1: number, V2: number): SyringeState {
  const f = V1 / V2;
  const c = { N2O4: s.N2O4 * f, NO2: s.NO2 * f };
  return { ...c, Q: reactionQuotient(N2O4_REACTION, c), K: s.K };
}
