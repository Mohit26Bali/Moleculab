/**
 * Data for Class XII Unit 1 (Solutions). Every value is NCERT Class XII
 * Chemistry Part I, Unit 1 (Reprint 2026-27), checked against the book on
 * 2026-12-12, unless a comment says otherwise.
 */

/** Table 1.1: types of solutions. */
export interface SolutionType {
  kind: "gaseous" | "liquid" | "solid";
  solute: "gas" | "liquid" | "solid";
  solvent: "gas" | "liquid" | "solid";
  example: string;
}
export const SOLUTION_TYPES: SolutionType[] = [
  { kind: "gaseous", solute: "gas", solvent: "gas", example: "mixture of oxygen and nitrogen gases" },
  { kind: "gaseous", solute: "liquid", solvent: "gas", example: "chloroform mixed with nitrogen gas" },
  { kind: "gaseous", solute: "solid", solvent: "gas", example: "camphor in nitrogen gas" },
  { kind: "liquid", solute: "gas", solvent: "liquid", example: "oxygen dissolved in water" },
  { kind: "liquid", solute: "liquid", solvent: "liquid", example: "ethanol dissolved in water" },
  { kind: "liquid", solute: "solid", solvent: "liquid", example: "glucose dissolved in water" },
  { kind: "solid", solute: "gas", solvent: "solid", example: "solution of hydrogen in palladium" },
  { kind: "solid", solute: "liquid", solvent: "solid", example: "amalgam of mercury with sodium" },
  { kind: "solid", solute: "solid", solvent: "solid", example: "copper dissolved in gold" },
];

/** Table 1.2: Henry's law constants in water, K_H in kbar (p = K_H x). */
export interface HenryConstant {
  gas: string;
  formula: string;
  T: number;
  kbar: number;
  note?: string;
}
export const HENRY_KBAR: HenryConstant[] = [
  { gas: "helium", formula: "He", T: 293, kbar: 144.97 },
  { gas: "hydrogen", formula: "H2", T: 293, kbar: 69.16 },
  { gas: "nitrogen", formula: "N2", T: 293, kbar: 76.48 },
  { gas: "nitrogen", formula: "N2", T: 303, kbar: 88.84 },
  { gas: "oxygen", formula: "O2", T: 293, kbar: 34.86 },
  { gas: "oxygen", formula: "O2", T: 303, kbar: 46.82 },
  { gas: "argon", formula: "Ar", T: 298, kbar: 40.3 },
  { gas: "carbon dioxide", formula: "CO2", T: 298, kbar: 1.67 },
  { gas: "formaldehyde", formula: "HCHO", T: 298, kbar: 1.83e-5 },
  {
    gas: "methane",
    formula: "CH4",
    T: 298,
    kbar: 0.413,
    note: "As NCERT prints it. Methane is only slightly soluble (about 1.4 mmol L⁻¹ at 1 atm), which gives K_H ≈ 40 kbar: the printed 0.413 looks like a slip for 41.3.",
  },
  { gas: "vinyl chloride", formula: "C2H3Cl", T: 298, kbar: 0.611 },
];
export const henryConstant = (formula: string, T: number) => HENRY_KBAR.find((h) => h.formula === formula && h.T === T);

/** Table 1.3: molal boiling-point elevation and freezing-point depression constants. */
export interface SolventConstants {
  id: string;
  name: string;
  formula: string;
  /** Boiling and freezing points of the pure solvent, K; constants in K kg mol⁻¹. */
  bp: number;
  Kb: number;
  fp: number;
  Kf: number;
  note?: string;
}
export const SOLVENTS: SolventConstants[] = [
  { id: "water", name: "water", formula: "H2O", bp: 373.15, Kb: 0.52, fp: 273.0, Kf: 1.86, note: "Table 1.3 prints the freezing point as 273.0 K; NCERT's examples use 273.15 K, as the app does." },
  { id: "ethanol", name: "ethanol", formula: "C2H6O", bp: 351.5, Kb: 1.2, fp: 155.7, Kf: 1.99 },
  { id: "cyclohexane", name: "cyclohexane", formula: "C6H12", bp: 353.74, Kb: 2.79, fp: 279.55, Kf: 20.0 },
  { id: "benzene", name: "benzene", formula: "C6H6", bp: 353.3, Kb: 2.53, fp: 278.6, Kf: 5.12, note: "Example 1.12 uses Kf = 4.9 for benzene; the table gives 5.12." },
  { id: "chloroform", name: "chloroform", formula: "CHCl3", bp: 334.4, Kb: 3.63, fp: 209.6, Kf: 4.79 },
  { id: "ccl4", name: "carbon tetrachloride", formula: "CCl4", bp: 350.0, Kb: 5.03, fp: 250.5, Kf: 31.8 },
  { id: "cs2", name: "carbon disulphide", formula: "CS2", bp: 319.4, Kb: 2.34, fp: 164.2, Kf: 3.83 },
  { id: "ether", name: "diethyl ether", formula: "C4H10O", bp: 307.8, Kb: 2.02, fp: 156.9, Kf: 1.79 },
  { id: "acetic", name: "acetic acid", formula: "C2H4O2", bp: 391.1, Kb: 2.93, fp: 290.0, Kf: 3.9 },
];
export const solvent = (id: string) => {
  const s = SOLVENTS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown solvent '${id}'`);
  return s;
};
/** The freezing point of pure water the app uses (NCERT's examples), K. */
export const WATER_FP_K = 273.15;

/** Table 1.4: van 't Hoff factor i at 0.1, 0.01 and 0.001 mol kg⁻¹, and for complete dissociation. */
export const VANT_HOFF_TABLE: { salt: string; i: [number, number, number]; complete: number }[] = [
  { salt: "NaCl", i: [1.87, 1.94, 1.97], complete: 2 },
  { salt: "KCl", i: [1.85, 1.94, 1.98], complete: 2 },
  { salt: "MgSO4", i: [1.21, 1.53, 1.82], complete: 2 },
  { salt: "K2SO4", i: [2.32, 2.7, 2.84], complete: 3 },
];
export const VANT_HOFF_MOLALITIES = [0.1, 0.01, 0.001] as const;

/** Vapour pressures used in NCERT's examples. */
export const VAPOUR_PRESSURE = {
  /** Example 1.5, 298 K, mm Hg. */
  CHCl3_mmHg: 200,
  CH2Cl2_mmHg: 415,
  /** Intext question 1.9, 298 K, mm Hg. */
  water298_mmHg: 23.8,
  /** Example 1.6, bar. */
  benzeneEx16_bar: 0.85,
} as const;

/** "Water boils at 373.15 K (100 °C) because at this temperature the vapour pressure of water is 1.013 bar." */
export const ATM_BAR = 1.013;
/** "A solution of 1 mol of sucrose in 1000 g of water boils at 373.52 K." */
export const SUCROSE_1M_BP_K = 373.52;

/** NCERT 1.3.2: scuba tanks hold air diluted with helium (percent). */
export const SCUBA_MIX = { He: 11.7, N2: 56.2, O2: 32.1 } as const;

/** NCERT 1.5.2: azeotropes. */
export const AZEOTROPES = {
  ethanolWater: { kind: "minimum boiling" as const, ethanolVolPercent: 95 },
  nitricWater: { kind: "maximum boiling" as const, hno3MassPercent: 68, bpK: 393.5 },
};

/** NCERT 1.6.4: normal saline is 0.9 % (mass/volume) NaCl, isotonic with blood cells. */
export const SALINE_W_V_PERCENT = 0.9;

/** NCERT 1.2: commercial bleach is 3.62 % NaOCl by mass; a 35 % (V/V) glycol antifreeze freezes at 255.4 K (−17.6 °C). */
export const BLEACH_NAOCL_MASS_PERCENT = 3.62;
export const ANTIFREEZE_35_FP_K = 255.4;
/** NCERT 1.2: a litre of sea water (1030 g) holds about 6 × 10⁻³ g of O₂, "5.8 ppm". */
export const SEA_WATER = { massG: 1030, o2G: 6e-3, ppm: 5.8 } as const;

/** NCERT's mol of water per litre, used in Example 1.4. */
export const WATER_MOL_PER_L = 55.5;

/** The gas constant in the units NCERT uses for osmotic pressure. */
export const R_L_BAR = 0.083;
export const R_EXACT_L_BAR = 0.08314;

/**
 * Solubility of KNO₃ in water, g per 100 g water (standard data-book table;
 * NCERT gives no numbers, only the rule that an endothermic dissolution,
 * ΔsolH > 0, dissolves more when hot). ΔsolH(KNO₃) = +34.9 kJ mol⁻¹ (chem-data/thermo.ts).
 */
export const KNO3_SOLUBILITY: { T: number; g: number }[] = [
  { T: 0, g: 13.3 },
  { T: 20, g: 31.6 },
  { T: 40, g: 63.9 },
  { T: 60, g: 110 },
  { T: 80, g: 169 },
  { T: 100, g: 246 },
];

/** Air's O₂ share by volume (chem-data/samples.ts uses the same 20.95 %); 1 atm = 1.013 bar. */
export const AIR_O2_BAR = 0.2095 * 1.013;
export const AIR_N2_BAR = 0.7808 * 1.013;
