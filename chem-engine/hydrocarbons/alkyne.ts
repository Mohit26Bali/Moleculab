import { neighbours, type Molecule } from "@/chem-engine/organic/molecule";

/**
 * Alkynes (NCERT 9.4).
 *
 * Acidity: the more s character in the C–H carbon's hybrid, the closer it
 * holds the bonding pair, and the easier H⁺ leaves: sp (50 % s) > sp²
 * (33 %) > sp³ (25 %). A base removes an H only if the acid is stronger
 * (lower pKa) than the base's own conjugate acid.
 *
 * FLAG: pKa values (ethyne 25, ethene 44, ethane 50, water 15.7, ammonia
 * 38) and bond data (C–C 154 pm / 348 kJ mol⁻¹, C=C 134 / 614, C≡C 120 / 839).
 */

export const CH_ACIDS = [
  { name: "ethane", formula: "H₃C–CH₃", hybrid: "sp³", sChar: 25, pKa: 50 },
  { name: "ethene", formula: "H₂C=CH₂", hybrid: "sp²", sChar: 33, pKa: 44 },
  { name: "ethyne", formula: "HC≡CH", hybrid: "sp", sChar: 50, pKa: 25 },
] as const;

export const BASES = [
  { name: "NaOH (OH⁻)", conjugate: "H₂O", pKaH: 15.7 },
  { name: "NaNH₂ (NH₂⁻)", conjugate: "NH₃", pKaH: 38 },
  { name: "Na metal", conjugate: "H₂ (Na → Na⁺ + e⁻)", pKaH: 35 },
] as const;

export const CC_BONDS = [
  { bond: "C–C", pm: 154, kJ: 348, hybrid: "sp³", angle: "109.5°" },
  { bond: "C=C", pm: 134, kJ: 614, hybrid: "sp²", angle: "120°" },
  { bond: "C≡C", pm: 120, kJ: 839, hybrid: "sp", angle: "180°" },
] as const;

/** Does the base pull H⁺ off this C–H acid? (Reaction favoured when pKa(acid) < pKa(conjugate acid of base).) */
export const deprotonates = (acidPKa: number, basePKaH: number) => acidPKa < basePKaH;

/** A terminal alkyne has an H on a C≡C carbon (≡C–H): the acidic one. */
export function terminalAlkyneH(m: Molecule): number {
  return m.atoms.reduce((t, a, i) => (a.el === "C" && neighbours(m, i).some((n) => n.order === 3) ? t + a.h : t), 0);
}

/** CaC₂ + 2H₂O → C₂H₂ + Ca(OH)₂: ethyne from a mass of carbide (molar volume at room temperature, default 24.8 L at 298 K). */
export function carbide(massG: number, molarVolumeL = 24.8) {
  const M = 40.08 + 2 * 12.01;
  const mol = massG / M;
  return { mol, litres: mol * molarVolumeL, waterG: 2 * mol * 18.02 };
}
