/**
 * Solubility products at 298 K for lesson 6.10.
 * Values are NCERT Table 6.9's (checked against the 2026-27 reprint): AgCl 1.8 × 10⁻¹⁰,
 * AgBr 5.0 × 10⁻¹³, AgI 8.3 × 10⁻¹⁷, Ag₂CrO₄ 1.1 × 10⁻¹², BaSO₄ 1.1 × 10⁻¹⁰,
 * PbI₂ 7.1 × 10⁻⁹, CaF₂ 5.3 × 10⁻⁹, Mg(OH)₂ 1.8 × 10⁻¹¹, CaCO₃ 2.8 × 10⁻⁹. Modern
 * data differ for CaF₂ (≈ 3.5 × 10⁻¹¹) and Mg(OH)₂ (≈ 5.6 × 10⁻¹²); NCERT's are kept.
 */

export interface SparinglySoluble {
  /** Formula in formatFormula notation, e.g. "Ag2CrO4". */
  formula: string;
  name: string;
  cation: string;
  anion: string;
  /** Cations and anions per formula unit (Ag₂CrO₄: p = 2, q = 1). */
  p: number;
  q: number;
  Ksp: number;
  /** Colour of the precipitate. */
  colour: string;
}

export const SALTS: SparinglySoluble[] = [
  { formula: "AgCl", name: "silver chloride", cation: "Ag^+", anion: "Cl^-", p: 1, q: 1, Ksp: 1.8e-10, colour: "#f5f5f4" },
  { formula: "AgBr", name: "silver bromide", cation: "Ag^+", anion: "Br^-", p: 1, q: 1, Ksp: 5.0e-13, colour: "#fef3c7" },
  { formula: "AgI", name: "silver iodide", cation: "Ag^+", anion: "I^-", p: 1, q: 1, Ksp: 8.3e-17, colour: "#fde047" },
  { formula: "Ag2CrO4", name: "silver chromate", cation: "Ag^+", anion: "CrO4^2-", p: 2, q: 1, Ksp: 1.1e-12, colour: "#b91c1c" },
  { formula: "BaSO4", name: "barium sulfate", cation: "Ba^2+", anion: "SO4^2-", p: 1, q: 1, Ksp: 1.1e-10, colour: "#fafaf9" },
  { formula: "PbI2", name: "lead(II) iodide", cation: "Pb^2+", anion: "I^-", p: 1, q: 2, Ksp: 7.1e-9, colour: "#facc15" },
  { formula: "CaF2", name: "calcium fluoride", cation: "Ca^2+", anion: "F^-", p: 1, q: 2, Ksp: 5.3e-9, colour: "#f5f5f4" },
  { formula: "Mg(OH)2", name: "magnesium hydroxide", cation: "Mg^2+", anion: "OH^-", p: 1, q: 2, Ksp: 1.8e-11, colour: "#f5f5f4" },
  { formula: "CaCO3", name: "calcium carbonate", cation: "Ca^2+", anion: "CO3^2-", p: 1, q: 1, Ksp: 2.8e-9, colour: "#f5f5f4" },
];

export const salt = (formula: string): SparinglySoluble => {
  const s = SALTS.find((x) => x.formula === formula);
  if (!s) throw new Error(`unknown salt ${formula}`);
  return s;
};

/**
 * The AgNO₃ test: one drop (0.05 mL) of 0.010 M AgNO₃ into 10 mL of NaCl
 * solution gives [Ag⁺] ≈ 5 × 10⁻⁵ M. FLAG: the spec's 0.1 M AgNO₃ drop would
 * precipitate even from 10⁻⁶ M NaCl (Q = 5 × 10⁻¹⁰ > Ksp), so the drop here
 * is 0.010 M; drop volume 0.05 mL is typical. VERIFY.
 */
export const DROP_AG = 5e-5;
export const NACL_TUBES = [1e-6, 1e-5, 1e-2];

/**
 * Saturated brine: about 6.1 mol NaCl per litre at 298 K (≈ 36 g per 100 g water).
 * FLAG: at this concentration activities are far from concentrations, so a
 * "Ksp" for NaCl is only a saturation marker for the qualitative common-ion
 * demonstration (NCERT's purification of salt). VERIFY.
 */
export const BRINE_SAT = 6.1;

/** FLAG: BaCl₂ dissolves to about 1.5 mol L⁻¹ (≈ 36 g per 100 g water at 298 K); VERIFY. */
export const BACL2_SOLUBILITY = 1.5;
