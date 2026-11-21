/**
 * Ionic-solid data for lesson 4.1, kJ mol⁻¹ and °C.
 * FLAG: NCERT XI §4.3 quotes NaCl's lattice enthalpy as 788 kJ mol⁻¹; MgO's
 * 3890 is a common textbook value (data books give 3791–3890). VERIFY both, and
 * the melting points (NaCl 801 °C, MgO 2852 °C).
 */
export const LATTICE_KJ: Readonly<Record<string, number>> = { NaCl: 788, MgO: 3890 };

export const MELTING_C: Readonly<Record<string, number>> = { NaCl: 801, MgO: 2852 };

/**
 * Born–Haber steps for NaCl (kJ mol⁻¹). FLAG: textbook values; VERIFY:
 * sublimation of Na 108, ½ Cl–Cl 121 (half of 242), Δ_iH(Na) 496, Δ_egH(Cl) −349,
 * lattice formation −788, Δ_fH(NaCl, s) −411.
 */
export const NACL_CYCLE = {
  sublimation: 108,
  halfBond: 121,
  ionisation: 496,
  electronGain: -349,
  lattice: -788,
  formation: -411,
} as const;
