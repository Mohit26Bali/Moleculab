import type { Reaction } from "@/chem-engine/equilibrium/reaction";

/**
 * Gas-phase equilibria for Unit 6.
 * Kc for H₂ + I₂ ⇌ 2HI at 731 K is 46.4: NCERT Table 6.2's experiments give
 * 46.4–47.6 (checked against the 2026-27 reprint).
 */
export const HI_REACTION: Reaction = {
  id: "hi",
  label: "H₂ + I₂ ⇌ 2HI",
  species: [
    { id: "H2", label: "H₂", nu: -1, phase: "g" },
    { id: "I2", label: "I₂", nu: -1, phase: "g" },
    { id: "HI", label: "HI", nu: 2, phase: "g" },
  ],
};
export const HI_KC_731 = 46.4;
export const HI_T = 731;

/** A ⇌ B, the simplest case (first order both ways). */
export const AB_REACTION: Reaction = {
  id: "ab",
  label: "A ⇌ B",
  species: [
    { id: "A", label: "A", nu: -1, phase: "aq" },
    { id: "B", label: "B", nu: 1, phase: "aq" },
  ],
};

/**
 * Starting mixtures for the "what stays constant?" table (mol L⁻¹), in the
 * style of NCERT's H₂/I₂/HI table. Illustrative starting amounts; the
 * equilibrium amounts are computed by the engine from Kc, not copied.
 */
export const HI_STARTS: { H2: number; I2: number; HI: number }[] = [
  { H2: 0.0224, I2: 0.0224, HI: 0 },
  { H2: 0.02, I2: 0.01, HI: 0 },
  { H2: 0.0, I2: 0.0, HI: 0.03 },
  { H2: 0.01, I2: 0.03, HI: 0.01 },
];

/**
 * Antoine constants for water, log₁₀(p/mmHg) = A − B/(C + t/°C), valid 1–100 °C.
 * A 8.07131, B 1730.63, C 233.426 (common textbook fit; gives 23.8 mmHg
 * = 3.17 kPa at 25 °C and 760 mmHg at 100 °C; the standard 1–100 °C fit, Checked Dec 2026).
 */
export const ANTOINE_WATER = { A: 8.07131, B: 1730.63, C: 233.426 };

/**
 * Henry's law for CO₂ in water at 298 K: c = kH·p.
 * kH ≈ 0.034 mol L⁻¹ atm⁻¹; a sealed soft drink holds CO₂ at roughly
 * 3–4 atm (3.5 used); air has p(CO₂) ≈ 0.0004 atm (Checked Dec 2026).
 */
export const KH_CO2 = 0.034;
export const SODA_P_ATM = 3.5;
export const AIR_P_CO2_ATM = 0.0004;
