/**
 * Thermodynamic data for Unit 5, at 298.15 K and 1 bar.
 *
 * Sources, in order: NCERT XI Ch. 5 (Table 5.2 and the worked examples), then
 * the NBS Tables of Chemical Thermodynamic Properties (1982) as reprinted in the
 * CRC Handbook. Every species that NCERT lists (Table 5.2, Appendix VI) was checked
 * against the 2026-27 reprint and follows it. Ba(OH)₂·8H₂O is from NBS tables
 * only (NCERT doesn't list it; Checked Dec 2026).
 */

export type Phase = "s" | "l" | "g" | "aq";

export interface Species {
  /** e.g. "CO2(g)", "Zn^2+(aq)" */
  id: string;
  /** Standard enthalpy of formation, kJ mol⁻¹ (0 for an element in its standard state). */
  dfH: number;
  /** Standard molar entropy, J K⁻¹ mol⁻¹ (ions: relative to H⁺(aq) = 0). */
  S?: number;
}

const sp = (id: string, dfH: number, S?: number): Species => ({ id, dfH, S });

export const SPECIES: readonly Species[] = [
  // Elements in their standard states.
  sp("H2(g)", 0, 130.7),
  sp("O2(g)", 0, 205.1),
  sp("N2(g)", 0, 191.6),
  sp("C(graphite)", 0, 5.7),
  sp("C(diamond)", 1.9, 2.4),
  sp("Fe(s)", 0, 27.3),
  sp("Al(s)", 0, 28.3),
  sp("Mg(s)", 0, 32.7),
  sp("Zn(s)", 0, 41.6),
  sp("Ca(s)", 0, 41.4),
  sp("Na(s)", 0, 51.2),
  sp("Cl2(g)", 0, 223.1),
  sp("S(rhombic)", 0, 31.8),
  // Compounds.
  sp("H2O(l)", -285.8, 69.9),
  sp("H2O(g)", -241.8, 188.8),
  sp("CO2(g)", -393.5, 213.7),
  sp("CO(g)", -110.5, 197.7),
  sp("CH4(g)", -74.8, 186.3),
  sp("C2H6(g)", -84.7, 229.6),
  sp("C2H4(g)", 52.3, 219.6),
  sp("C2H2(g)", 226.7, 200.9),
  sp("C2H5OH(l)", -277.7, 160.7),
  sp("C6H6(l)", 49.0, 173.3),
  sp("C6H12O6(s)", -1268, 212.1), // NCERT Appendix VI (consistent with its ΔcH° −2808)
  sp("NH3(g)", -46.1, 192.4),
  sp("NO(g)", 90.3, 210.8),
  sp("NO2(g)", 33.2, 240.1),
  sp("N2O4(g)", 9.2, 304.3),
  sp("HCl(g)", -92.3, 186.9),
  sp("SO2(g)", -296.8, 248.2),
  sp("SO3(g)", -395.7, 256.8),
  sp("CaCO3(s)", -1206.9, 92.9),
  sp("CaO(s)", -635.1, 39.8),
  sp("Fe2O3(s)", -824.2, 87.4),
  sp("Al2O3(s)", -1675.7, 50.9),
  sp("MgO(s)", -601.7, 26.9),
  sp("NaCl(s)", -411.2, 72.1),
  sp("O3(g)", 142.7, 238.9),
  // The barium hydroxide + ammonium chloride reaction (5.6). NBS values (Checked Dec 2026).
  sp("Ba(OH)2·8H2O(s)", -3342.2, 427),
  sp("NH4Cl(s)", -314.4, 94.6),
  sp("BaCl2(aq)", -872.0, 122.6),
  sp("I2(s)", 0, 116.1),
  sp("Br2(l)", 0, 152.2),
  // Ions in water (needed for metals in acid).
  sp("H^+(aq)", 0, 0),
  sp("Zn^2+(aq)", -153.9, -112.1),
  sp("Mg^2+(aq)", -466.9, -138.1),
  sp("Ca^2+(aq)", -542.8, -53.1),
];

export function species(id: string): Species {
  const s = SPECIES.find((x) => x.id === id);
  if (!s) throw new Error(`No thermodynamic data for '${id}'`);
  return s;
}

/** Specific heat capacity of water (and, as an approximation, dilute solutions), J g⁻¹ K⁻¹. NCERT uses 4.18. */
export const C_WATER = 4.18;

/**
 * Enthalpies of neutralisation per mole of water formed, kJ mol⁻¹.
 * Data-book values (NCERT Class XI gives none): strong acid + strong base
 * −57.1; ethanoic acid + NaOH −55.8 (sources give −55 to −56.1); Checked Dec 2026.
 */
export const NEUTRALISATION_KJ: Readonly<Record<string, { dH: number; weak: boolean }>> = {
  HCl: { dH: -57.1, weak: false },
  HNO3: { dH: -57.1, weak: false },
  CH3COOH: { dH: -55.8, weak: true },
};

export const BASES = ["NaOH", "KOH"] as const;

/**
 * Enthalpies of solution at infinite dilution, kJ mol⁻¹. Data-book values (Checked Dec 2026);
 * NCERT quotes some in Ch. 5 and Class XII Ch. 1.
 */
export const SOLUTION_KJ: Readonly<Record<string, number>> = {
  NaOH: -44.5,
  NH4NO3: 25.7,
  KNO3: 34.9,
  CaCl2: -82.8,
  CuSO4: -66.5,
  "CuSO4·5H2O": 11.7,
  NaCl: 3.9,
};

/**
 * Standard enthalpies of combustion, kJ mol⁻¹: NCERT XI (H₂ −285.8 and CH₄ −890.3
 * from the Ch. 5 text; glucose −2808 from Appendix VI). Ethanol is −1367: NCERT
 * Appendix VI rounds the measured −1366.8 to −1368, which would put the Hess cycle
 * for ethanol's ΔfH° (−277.7, also NCERT's) 1.3 kJ out.
 */
export const COMBUSTION_KJ: Readonly<Record<string, number>> = {
  H2: -285.8,
  CH4: -890.3,
  C2H5OH: -1367,
  C6H12O6: -2808,
  "C(graphite)": -393.5,
  CO: -283.0,
};

/**
 * Water's phase changes. ΔfusH 6.01 (NCERT rounds to 6.00) kJ mol⁻¹ and ΔfusS 22.0 J K⁻¹ mol⁻¹ at
 * 273.15 K; ΔvapH 40.79 kJ mol⁻¹ at 373.15 K (44.0 at 298 K, 45.05 at 273 K); molar heat
 * capacity of liquid water 75.3 J K⁻¹ mol⁻¹. Checked Dec 2026.
 */
export const WATER_PHASE = { fusH: 6.01, fusS: 22.0, fusT: 273.15, vapH: 40.79, vapT: 373.15, vapH298: 44.0, vapH273: 45.05, cpLiquid: 75.3 } as const;

/**
 * Integral enthalpy of solution of H₂SO₄ in n mol of water, kJ mol⁻¹ (the
 * dilution curve, lesson 5.5). Data-book (NBS) values, to show the shape
 * (∞ dilution −96.2 kJ mol⁻¹; Checked Dec 2026).
 */
export const H2SO4_DILUTION: readonly { n: number; dH: number }[] = [
  { n: 1, dH: -28.1 },
  { n: 2, dH: -41.9 },
  { n: 5, dH: -58.0 },
  { n: 10, dH: -67.0 },
  { n: 20, dH: -71.5 },
  { n: 50, dH: -73.3 },
  { n: 100, dH: -74.0 },
  { n: 1000, dH: -78.6 },
  { n: 100000, dH: -96.2 },
];

/**
 * Bond enthalpies that differ from the averages in chem-data/bonds.ts because the
 * molecule is special. C=O in CO₂ 799 kJ mol⁻¹ (the average over carbonyls
 * is NCERT's 741, Table 5.3).
 */
export const BOND_OVERRIDES: Readonly<Record<string, Readonly<Record<string, number>>>> = { CO2: { "C=O": 799 } };
