/**
 * Ionic-solid data for lesson 4.1, kJ mol⁻¹ and °C.
 * Checked Dec 2026: NaCl 788 kJ mol⁻¹ and its Born–Haber steps are NCERT's (Ch. 5,
 * Fig. 5.9: 108.4, 121, 496, −348.6, 788; Δ_fH −411.2). MgO 3791 is the usual
 * Born–Haber value (CRC 3795; some textbooks print 3850–3890). Melting points
 * NaCl 801 °C, MgO 2852 °C (newer CRC editions give 2825).
 */
export const LATTICE_KJ: Readonly<Record<string, number>> = { NaCl: 788, MgO: 3791 };

export const MELTING_C: Readonly<Record<string, number>> = { NaCl: 801, MgO: 2852 };

/**
 * Born–Haber steps for NaCl (kJ mol⁻¹), rounded from NCERT Fig. 5.9:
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
