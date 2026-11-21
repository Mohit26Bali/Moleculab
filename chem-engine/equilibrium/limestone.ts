import { dSFromStandard } from "../thermo/entropy";
import { crossover, dG, kFromDG } from "../thermo/gibbs";
import { dHFromFormation, parseThermo } from "../thermo/hess";
import { R_LBAR } from "./massAction";
import type { Reaction } from "./reaction";

/**
 * CaCO₃(s) ⇌ CaO(s) + CO₂(g) in a sealed vessel, for lesson 6.4. Kp = p(CO₂)
 * (in bar): the solids drop out. Kp at any T comes from Unit 5's ΔH° and ΔS°,
 * taken as constant. FLAG: this approximation runs high at kiln temperatures
 * (measured p(CO₂) is about 0.2 atm at 1073 K and 1 atm near 1170 K); stated
 * on the page.
 */
export const LIME_REACTION: Reaction = {
  id: "lime",
  label: "CaCO₃(s) ⇌ CaO(s) + CO₂(g)",
  species: [
    { id: "CaCO3", label: "CaCO₃", nu: -1, phase: "s" },
    { id: "CaO", label: "CaO", nu: 1, phase: "s" },
    { id: "CO2", label: "CO₂", nu: 1, phase: "g" },
  ],
};

const EQ = parseThermo("CaCO3(s) -> CaO(s) + CO2(g)");
export const LIME_DH = dHFromFormation(EQ);
export const LIME_DS = dSFromStandard(EQ);
/** Temperature where Kp = 1 bar (ΔG° = 0). */
export const LIME_CROSSOVER = crossover(LIME_DH, LIME_DS)!;

export const kpLime = (T: number) => kFromDG(dG(LIME_DH, LIME_DS, T), T);

export const M_CACO3 = 100.09;

export interface VesselState {
  CaCO3: number;
  CaO: number;
  CO2: number;
  /** p(CO₂), bar. */
  p: number;
  Kp: number;
  /** False when the limestone ran out before p reached Kp (no equilibrium: all decomposed). */
  atEquilibrium: boolean;
}

/**
 * Equilibrium in a sealed vessel of V litres at T, starting from given moles.
 * Calcium is conserved (CaCO₃ + CaO) and so is carbon (CaCO₃ + CO₂).
 */
export function vesselEquilibrium({ CaCO3, CaO = 0, CO2 = 0, V, T }: { CaCO3: number; CaO?: number; CO2?: number; V: number; T: number }): VesselState {
  const Kp = kpLime(T);
  const nEq = (Kp * V) / (R_LBAR * T);
  // Extent x: CaCO₃ → CaO + CO₂ (negative x means CO₂ recombining with CaO).
  const xWanted = nEq - CO2;
  const x = Math.max(-Math.min(CO2, CaO), Math.min(CaCO3, xWanted));
  const state = { CaCO3: CaCO3 - x, CaO: CaO + x, CO2: CO2 + x };
  return { ...state, p: (state.CO2 * R_LBAR * T) / V, Kp, atEquilibrium: Math.abs(x - xWanted) < 1e-12 };
}

/** Pressure relaxing from p0 to pEnd (first order, an animation model), sampled at n + 1 points over t ∈ [0, 1]. */
export const relax = (p0: number, pEnd: number, n = 100, rate = 5) => Array.from({ length: n + 1 }, (_, i) => pEnd + (p0 - pEnd) * Math.exp(-rate * (i / n)));
