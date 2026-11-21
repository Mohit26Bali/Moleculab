/** Avogadro constant, mol⁻¹. Exact by definition since the 2019 SI redefinition. */
export const AVOGADRO = 6.02214076e23;

/** Molar gas constant, J K⁻¹ mol⁻¹ (exact: N_A × k_B). */
export const GAS_CONSTANT = 8.314462618;

/** IUPAC standard temperature and pressure: 273.15 K and 1 bar. */
export const STP = { temperatureK: 273.15, pressurePa: 1e5 } as const;

export function molesFromMass(massG: number, molarMassGPerMol: number): number {
  return massG / molarMassGPerMol;
}

export function massFromMoles(moles: number, molarMassGPerMol: number): number {
  return moles * molarMassGPerMol;
}

export function particlesFromMoles(moles: number): number {
  return moles * AVOGADRO;
}

export function molesFromParticles(particles: number): number {
  return particles / AVOGADRO;
}

/** Ideal-gas volume in litres: V = nRT/p. */
export function gasVolumeL(moles: number, temperatureK: number = STP.temperatureK, pressurePa: number = STP.pressurePa): number {
  return ((moles * GAS_CONSTANT * temperatureK) / pressurePa) * 1000;
}

export function molesFromGasVolume(volumeL: number, temperatureK: number = STP.temperatureK, pressurePa: number = STP.pressurePa): number {
  return ((volumeL / 1000) * pressurePa) / (GAS_CONSTANT * temperatureK);
}

/** Molar volume of an ideal gas in litres (22.71 L at STP). */
export function molarVolumeL(temperatureK: number = STP.temperatureK, pressurePa: number = STP.pressurePa): number {
  return gasVolumeL(1, temperatureK, pressurePa);
}
