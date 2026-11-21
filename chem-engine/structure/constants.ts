import { AVOGADRO } from "../basic-concepts/mole";

/**
 * Physical constants for Unit 2 (Structure of Atom). SI values are exact by
 * definition since 2019 unless noted; the hydrogen constants are NCERT's.
 */

export { AVOGADRO };

/** Planck constant, J s (exact). */
export const PLANCK = 6.62607015e-34;
/** Speed of light in vacuum, m s⁻¹ (exact). */
export const LIGHT_SPEED = 299792458;
/** Elementary charge, C (exact). */
export const ELEMENTARY_CHARGE = 1.602176634e-19;
/** Electron mass, kg (CODATA 2018; NCERT rounds it to 9.1 × 10⁻³¹). */
export const ELECTRON_MASS = 9.1093837015e-31;

/** Rydberg constant for hydrogen, cm⁻¹ (NCERT: 109 677 cm⁻¹). */
export const RYDBERG_H_CM = 109677;
/**
 * Bohr energy constant for hydrogen, J: hcR_H. Derived from R_H, not typed in,
 * so spectra and energy levels can never disagree; NCERT quotes 2.18 × 10⁻¹⁸ J.
 */
export const BOHR_ENERGY_J = PLANCK * LIGHT_SPEED * RYDBERG_H_CM * 100;
/** Bohr radius as NCERT gives it, pm. */
export const BOHR_RADIUS_PM = 52.9;

/** 1 eV in joules. */
export const EV = ELEMENTARY_CHARGE;

/** Boltzmann constant, J K⁻¹ (exact). */
export const BOLTZMANN = 1.380649e-23;
/** Wien's displacement constant, m K. */
export const WIEN_B = 2.897771955e-3;
