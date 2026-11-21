/**
 * Bond data for Unit 4, pm and kJ mol⁻¹. NCERT XI Tables 4.2 and 4.3 first.
 * VERIFY every value against the current edition (lesson 4.2 uses the ozone set;
 * 4.4 extends this file).
 */
export const OZONE_PM = {
  /** Both O–O bonds in O₃ (NCERT). VERIFY. */
  ozone: 128,
  /** An O–O single bond, as in H₂O₂ (NCERT). VERIFY. */
  single: 148,
  /** The O=O double bond in O₂ (NCERT). VERIFY. */
  double: 121,
} as const;

/** Measured bond angles at the central atom, degrees (NCERT XI §4.4). VERIFY. */
export const ANGLE_DEG: Readonly<Record<string, number>> = { CH4: 109.5, NH3: 107, H2O: 104.5, BF3: 120, CO2: 180, BeCl2: 180 };

/**
 * Dipole moments, debye (NCERT XI Table 4.5). VERIFY each against the current
 * edition: HF and HCl in particular are quoted differently in different tables.
 */
export const DIPOLE_D: Readonly<Record<string, number>> = {
  H2: 0, HF: 1.78, HCl: 1.07, HBr: 0.79, HI: 0.38, H2O: 1.85, H2S: 0.95, CO2: 0, NH3: 1.47, NF3: 0.23, CH4: 0, CHCl3: 1.04, CCl4: 0, BF3: 0,
};

/**
 * Average carbon–carbon bond enthalpies, kJ mol⁻¹ (lesson 4.5: a π bond adds less
 * than a σ bond). FLAG: textbook averages (C–C 348, C=C 614, C≡C 839); NCERT's
 * Table 4.3 may print slightly different values. VERIFY.
 */
export const CC_ENTHALPY_KJ = { single: 348, double: 614, triple: 839 } as const;

/**
 * Homonuclear diatomics: bond length (pm) and bond enthalpy (kJ mol⁻¹), for
 * lesson 4.6's "bond order against the measurements". FLAG: N₂, O₂ and H₂ follow
 * NCERT; Li₂, B₂, C₂ and F₂ are common data-book values (F₂ in particular is
 * quoted 142–144 pm and 155–159 kJ mol⁻¹). VERIFY each.
 */
export const DIATOMIC: Readonly<Record<string, { pm: number; kJ: number }>> = {
  H2: { pm: 74, kJ: 435.8 },
  Li2: { pm: 267, kJ: 105 },
  B2: { pm: 159, kJ: 290 },
  C2: { pm: 124, kJ: 602 },
  N2: { pm: 110, kJ: 946 },
  O2: { pm: 121, kJ: 498 },
  F2: { pm: 142, kJ: 158 },
};

/** O–O bond lengths in dioxygen species, pm. FLAG: data-book values (O₂²⁻ as in peroxides, O₂⁻ in superoxides). VERIFY. */
export const DIOXYGEN_PM: Readonly<Record<string, number>> = { "O2+": 112, O2: 121, "O2-": 133, "O2^2-": 149 };

export interface BondDatum {
  /** e.g. "C=C" */
  bond: string;
  order: number;
  pm: number;
  kJ: number;
  /** Where the value comes from. */
  source: "NCERT" | "data book";
}

/**
 * Bond lengths and (mean) bond enthalpies for lesson 4.4's lookup. Values for
 * bonds inside polyatomic molecules (C–C, C–H…) are averages over many compounds.
 * FLAG: NCERT XI Tables 4.2 and 4.3 first; the rest are common data-book values.
 * VERIFY each, especially C=O (745 average vs 799 in CO₂) and the N–N series.
 */
export const BOND_DATA: readonly BondDatum[] = [
  { bond: "H–H", order: 1, pm: 74, kJ: 435.8, source: "NCERT" },
  { bond: "C–C", order: 1, pm: 154, kJ: 348, source: "NCERT" },
  { bond: "C=C", order: 2, pm: 134, kJ: 614, source: "NCERT" },
  { bond: "C≡C", order: 3, pm: 120, kJ: 839, source: "NCERT" },
  { bond: "N–N", order: 1, pm: 145, kJ: 163, source: "data book" },
  { bond: "N=N", order: 2, pm: 125, kJ: 409, source: "data book" },
  { bond: "N≡N", order: 3, pm: 110, kJ: 946, source: "NCERT" },
  { bond: "O–O", order: 1, pm: 148, kJ: 146, source: "data book" },
  { bond: "O=O", order: 2, pm: 121, kJ: 498, source: "NCERT" },
  { bond: "C–O", order: 1, pm: 143, kJ: 360, source: "NCERT" },
  { bond: "C=O", order: 2, pm: 120, kJ: 745, source: "data book" },
  { bond: "C–H", order: 1, pm: 109, kJ: 414, source: "NCERT" },
  { bond: "N–H", order: 1, pm: 101, kJ: 389, source: "data book" },
  { bond: "O–H", order: 1, pm: 96, kJ: 464, source: "NCERT" },
  { bond: "H–F", order: 1, pm: 92, kJ: 565, source: "data book" },
  { bond: "H–Cl", order: 1, pm: 127, kJ: 431, source: "NCERT" },
  { bond: "H–Br", order: 1, pm: 141, kJ: 366, source: "data book" },
  { bond: "H–I", order: 1, pm: 160, kJ: 299, source: "NCERT" },
  { bond: "F–F", order: 1, pm: 142, kJ: 158, source: "data book" },
  { bond: "Cl–Cl", order: 1, pm: 199, kJ: 242, source: "NCERT" },
];

/**
 * The covalent-character bench (lesson 4.4). FLAG: VERIFY each observation:
 * LiCl's ready solubility in ethanol against NaCl's slight one; AlCl₃ subliming at
 * about 180 °C (178 °C is often quoted); NaCl melting at 801 °C.
 */
export const COVALENT_CHARACTER_BENCH = {
  ethanol: [
    { salt: "LiCl", dissolves: true },
    { salt: "NaCl", dissolves: false },
  ],
  sublimesAtC: { AlCl3: 180 },
  meltsAtC: { NaCl: 801 },
} as const;
