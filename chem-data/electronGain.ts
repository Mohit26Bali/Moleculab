/**
 * Electron gain enthalpy Δ_egH, kJ mol⁻¹, for X(g) + e⁻ → X⁻(g). Negative when
 * energy is released. (Electron affinity, used in other books, is the energy
 * released: the same numbers with the opposite sign.)
 *
 * - `ncert`: NCERT Class XI Table 3.7, printed values (checked against the 2026-27 reprint).
 * - Other values: from measured electron affinities (Rienstra-Kiracofe et al., Chem.
 *   Rev. 2002, 102, 231; values rounded to the nearest kJ mol⁻¹). Cross-checked against PubChem (docs/data-review).
 * - `positive: true` with no `value`: the anion isn't stable, so no measured number
 *   exists. The page says "positive" rather than inventing one. NCERT's own numbers for
 *   the noble gases are estimates; they are kept as NCERT prints them and marked.
 */
export interface ElectronGain {
  value?: number;
  positive?: boolean;
  source: "ncert" | "measured" | "estimate";
}

const N = (value: number): ElectronGain => ({ value, source: "ncert" });
const M = (value: number): ElectronGain => ({ value, source: "measured" });
const E = (value: number): ElectronGain => ({ value, positive: value > 0, source: "estimate" });
const POS: ElectronGain = { positive: true, source: "measured" };

export const ELECTRON_GAIN_KJ: Readonly<Record<string, ElectronGain>> = {
  H: N(-73),
  He: E(48),
  Li: N(-60),
  Be: POS,
  B: M(-27),
  C: M(-122),
  N: POS,
  O: N(-141),
  F: N(-328),
  Ne: E(116),
  Na: N(-53),
  Mg: POS,
  Al: M(-42),
  Si: M(-134),
  P: M(-72),
  S: N(-200),
  Cl: N(-349),
  Ar: E(96),
  K: N(-48),
  Se: N(-195),
  Br: N(-325),
  Kr: E(96),
  Rb: N(-47),
  Te: N(-190),
  I: N(-295),
  Xe: E(77),
  Cs: N(-46),
  Po: N(-174),
  At: N(-270),
  Rn: E(68),
};

/**
 * Bond enthalpies of the halogen molecules, kJ mol⁻¹ (NCERT XI Table 5.3(a)), and
 * hydration enthalpies of the halide ions, kJ mol⁻¹ (lesson 3.5's fluorine twist).
 * The hydration enthalpies are commonly quoted textbook values (NCERT XI gives
 * none); tables differ by 10–20 kJ mol⁻¹, which doesn't change the conclusion (Checked Dec 2026).
 */
export const HALOGEN_BOND_KJ: Readonly<Record<string, number>> = { F: 155, Cl: 243, Br: 192, I: 151 };
export const HALIDE_HYDRATION_KJ: Readonly<Record<string, number>> = { F: -506, Cl: -364, Br: -335, I: -293 };
