/**
 * Acid–base data for Unit 6 (lessons 6.6–6.9).
 * Activities are taken as concentrations (ideal dilute solutions).
 */

/** Ionic product of water. Kw = 1.0 × 10⁻¹⁴ at 298 K (NCERT). */
export const KW_298 = 1.0e-14;
/** Kw at 310 K (body temperature) ≈ 2.4 × 10⁻¹⁴ (data-book value; Checked Dec 2026). Neutral water is then pH ≈ 6.8. */
export const KW_310 = 2.4e-14;

/** Ethanoic acid's Ka as NCERT's worked examples use it (Table 6.6 prints 1.74 × 10⁻⁵). */
export const KA_ETHANOIC = 1.8e-5;
/** Ammonia's Kb, rounded as NCERT's worked examples use it (Table 6.7 prints 1.77 × 10⁻⁵). */
export const KB_AMMONIA = 1.8e-5;

export type SolutionKind = "strongAcid" | "strongBase" | "weakAcid" | "weakBase" | "weakAcidSalt" | "weakBaseSalt" | "neutralSalt";

export interface Solution {
  id: string;
  label: string;
  formula: string;
  kind: SolutionKind;
  /** Ka of the weak acid (or of the weak acid whose salt this is). */
  Ka?: number;
  /** Kb of the weak base (or of the weak base whose salt this is). */
  Kb?: number;
  /** H⁺ or OH⁻ released per formula unit, for strong acids and bases (Ba(OH)₂ gives 2). */
  n?: number;
}

export const SOLUTIONS: Solution[] = [
  { id: "HCl", label: "hydrochloric acid", formula: "HCl", kind: "strongAcid", n: 1 },
  { id: "CH3COOH", label: "ethanoic acid", formula: "CH₃COOH", kind: "weakAcid", Ka: KA_ETHANOIC },
  { id: "NaOH", label: "sodium hydroxide", formula: "NaOH", kind: "strongBase", n: 1 },
  { id: "NH3", label: "ammonia", formula: "NH₃", kind: "weakBase", Kb: KB_AMMONIA },
  { id: "CH3COONa", label: "sodium ethanoate", formula: "CH₃COONa", kind: "weakAcidSalt", Ka: KA_ETHANOIC },
  { id: "NH4Cl", label: "ammonium chloride", formula: "NH₄Cl", kind: "weakBaseSalt", Kb: KB_AMMONIA },
  { id: "NaCl", label: "sodium chloride", formula: "NaCl", kind: "neutralSalt" },
];

export const solution = (id: string): Solution => {
  const s = SOLUTIONS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown solution ${id}`);
  return s;
};

/**
 * Household liquids with universal indicator.
 * Typical pH values; real samples vary (lemon juice 2–3, an NCERT Ch. 6
 * exercise uses 2.2; vinegar 2.4–3.4, 2.9 used; tap water 6.5–8.5; baking soda ≈ 8.3;
 * soap 9–10; household ammonia 11–12). Checked Dec 2026.
 */
export const HOUSEHOLD: { id: string; label: string; pH: number }[] = [
  { id: "lemon", label: "lemon juice", pH: 2.2 },
  { id: "vinegar", label: "vinegar", pH: 2.9 },
  { id: "tap", label: "tap water", pH: 7.0 },
  { id: "soda", label: "baking soda", pH: 8.3 },
  { id: "soap", label: "soap", pH: 10.0 },
  { id: "ammonia", label: "household ammonia", pH: 11.6 },
];

/**
 * Universal indicator colours, interpolated between these stops.
 * Illustrative: brands differ; these follow the common "rainbow" chart (red at pH 1–3,
 * orange 4, yellow 5–6, green 7, blue-green 8, blue 9–10, violet 11 and above).
 */
export const UNIVERSAL_STOPS: { pH: number; rgb: [number, number, number]; name: string }[] = [
  { pH: 1, rgb: [220, 38, 38], name: "red" },
  { pH: 3, rgb: [234, 88, 12], name: "orange-red" },
  { pH: 4, rgb: [249, 115, 22], name: "orange" },
  { pH: 5, rgb: [250, 204, 21], name: "yellow" },
  { pH: 6, rgb: [190, 220, 50], name: "yellow-green" },
  { pH: 7, rgb: [34, 197, 94], name: "green" },
  { pH: 8, rgb: [20, 184, 166], name: "blue-green" },
  { pH: 9, rgb: [59, 130, 246], name: "blue" },
  { pH: 10, rgb: [79, 70, 229], name: "indigo" },
  { pH: 11, rgb: [124, 58, 237], name: "violet" },
  { pH: 13, rgb: [107, 33, 168], name: "purple" },
];

/**
 * Weak acids at 298 K: NCERT Table 6.6 (checked against the 2026-27 reprint): HF 3.5 × 10⁻⁴, HNO₂ 4.5 × 10⁻⁴,
 * HCOOH 1.8 × 10⁻⁴, C₆H₅COOH 6.5 × 10⁻⁵, CH₃COOH 1.74 × 10⁻⁵ (1.8 × 10⁻⁵ used
 * here, as in NCERT's worked examples), HOCl 3.0 × 10⁻⁸, HCN 4.9 × 10⁻¹⁰,
 * phenol 1.3 × 10⁻¹⁰.
 */
export const WEAK_ACIDS: { id: string; formula: string; name: string; Ka: number }[] = [
  { id: "HF", formula: "HF", name: "hydrofluoric acid", Ka: 3.5e-4 },
  { id: "HNO2", formula: "HNO₂", name: "nitrous acid", Ka: 4.5e-4 },
  { id: "HCOOH", formula: "HCOOH", name: "methanoic acid", Ka: 1.8e-4 },
  { id: "C6H5COOH", formula: "C₆H₅COOH", name: "benzoic acid", Ka: 6.5e-5 },
  { id: "CH3COOH", formula: "CH₃COOH", name: "ethanoic acid", Ka: KA_ETHANOIC },
  { id: "HOCl", formula: "HOCl", name: "hypochlorous acid", Ka: 3.0e-8 },
  { id: "HCN", formula: "HCN", name: "hydrocyanic acid", Ka: 4.9e-10 },
  { id: "C6H5OH", formula: "C₆H₅OH", name: "phenol", Ka: 1.3e-10 },
];

/**
 * Weak bases at 298 K: NCERT Table 6.7 (checked against the 2026-27 reprint): dimethylamine 5.4 × 10⁻⁴,
 * triethylamine 6.45 × 10⁻⁵, ammonia 1.77 × 10⁻⁵ (1.8 × 10⁻⁵ used), pyridine
 * 1.77 × 10⁻⁹, aniline 4.27 × 10⁻¹⁰.
 */
export const WEAK_BASES: { id: string; formula: string; name: string; Kb: number }[] = [
  { id: "(CH3)2NH", formula: "(CH₃)₂NH", name: "dimethylamine", Kb: 5.4e-4 },
  { id: "(C2H5)3N", formula: "(C₂H₅)₃N", name: "triethylamine", Kb: 6.45e-5 },
  { id: "NH3", formula: "NH₃", name: "ammonia", Kb: KB_AMMONIA },
  { id: "C5H5N", formula: "C₅H₅N", name: "pyridine", Kb: 1.77e-9 },
  { id: "C6H5NH2", formula: "C₆H₅NH₂", name: "aniline", Kb: 4.27e-10 },
];

/**
 * Two-colour indicators: HIn (acid colour) ⇌ H⁺ + In⁻ (base colour).
 * Checked Dec 2026 (standard data-book ranges): methyl orange changes over pH 3.1–4.4 (red → yellow, pKIn ≈ 3.5);
 * phenolphthalein over 8.3–10.0 (colourless → pink, pKIn ≈ 9.4).
 */
export const INDICATORS = {
  methylOrange: { name: "methyl orange", pKIn: 3.5, range: [3.1, 4.4] as [number, number] },
  phenolphthalein: { name: "phenolphthalein", pKIn: 9.4, range: [8.3, 10.0] as [number, number] },
};
export type IndicatorId = keyof typeof INDICATORS | "universal";

/** Carbonic acid Ka1 = 4.3 × 10⁻⁷, Ka2 = 4.7 × 10⁻¹¹ at 298 K (data-book values; NCERT Class XI gives none; Checked Dec 2026). */
export const KA_CARBONIC: [number, number] = [4.3e-7, 4.7e-11];

const ka = (id: string) => WEAK_ACIDS.find((a) => a.id === id)!.Ka;
const kb = (id: string) => WEAK_BASES.find((b) => b.id === id)!.Kb;

/**
 * Salts for the hydrolysis lesson (6.9), each with the acid and base it comes
 * from. A null K means the parent is strong. `carbonate` marks the carbonate
 * family (Na⁺ per carbonate: 2 for Na₂CO₃, 1 for NaHCO₃).
 */
export interface HydrolysingSalt {
  id: string;
  formula: string;
  name: string;
  acid: { formula: string; Ka: number | null };
  base: { formula: string; Kb: number | null };
  carbonate?: 1 | 2;
  /** The ion(s) that react with water. */
  hydrolysis: string;
}

export const HYDROLYSING_SALTS: HydrolysingSalt[] = [
  { id: "NaCl", formula: "NaCl", name: "sodium chloride", acid: { formula: "HCl", Ka: null }, base: { formula: "NaOH", Kb: null }, hydrolysis: "neither ion reacts with water" },
  { id: "KNO3", formula: "KNO₃", name: "potassium nitrate", acid: { formula: "HNO₃", Ka: null }, base: { formula: "KOH", Kb: null }, hydrolysis: "neither ion reacts with water" },
  { id: "CH3COONa", formula: "CH₃COONa", name: "sodium ethanoate", acid: { formula: "CH₃COOH", Ka: ka("CH3COOH") }, base: { formula: "NaOH", Kb: null }, hydrolysis: "CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻" },
  { id: "HCOONa", formula: "HCOONa", name: "sodium methanoate", acid: { formula: "HCOOH", Ka: ka("HCOOH") }, base: { formula: "NaOH", Kb: null }, hydrolysis: "HCOO⁻ + H₂O ⇌ HCOOH + OH⁻" },
  { id: "NaF", formula: "NaF", name: "sodium fluoride", acid: { formula: "HF", Ka: ka("HF") }, base: { formula: "NaOH", Kb: null }, hydrolysis: "F⁻ + H₂O ⇌ HF + OH⁻" },
  { id: "NaCN", formula: "NaCN", name: "sodium cyanide", acid: { formula: "HCN", Ka: ka("HCN") }, base: { formula: "NaOH", Kb: null }, hydrolysis: "CN⁻ + H₂O ⇌ HCN + OH⁻" },
  { id: "Na2CO3", formula: "Na₂CO₃", name: "sodium carbonate (washing soda)", acid: { formula: "H₂CO₃", Ka: KA_CARBONIC[1] }, base: { formula: "NaOH", Kb: null }, carbonate: 2, hydrolysis: "CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻" },
  { id: "NaHCO3", formula: "NaHCO₃", name: "sodium hydrogencarbonate (baking soda)", acid: { formula: "H₂CO₃", Ka: KA_CARBONIC[0] }, base: { formula: "NaOH", Kb: null }, carbonate: 1, hydrolysis: "HCO₃⁻ + H₂O ⇌ H₂CO₃ + OH⁻ (and HCO₃⁻ ⇌ H⁺ + CO₃²⁻)" },
  { id: "NH4Cl", formula: "NH₄Cl", name: "ammonium chloride", acid: { formula: "HCl", Ka: null }, base: { formula: "NH₃", Kb: kb("NH3") }, hydrolysis: "NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺" },
  { id: "C6H5NH3Cl", formula: "C₆H₅NH₃Cl", name: "anilinium chloride", acid: { formula: "HCl", Ka: null }, base: { formula: "C₆H₅NH₂", Kb: kb("C6H5NH2") }, hydrolysis: "C₆H₅NH₃⁺ + H₂O ⇌ C₆H₅NH₂ + H₃O⁺" },
  { id: "CH3COONH4", formula: "CH₃COONH₄", name: "ammonium ethanoate", acid: { formula: "CH₃COOH", Ka: ka("CH3COOH") }, base: { formula: "NH₃", Kb: kb("NH3") }, hydrolysis: "both: CH₃COO⁻ takes H⁺, NH₄⁺ gives H⁺" },
  { id: "NH4CN", formula: "NH₄CN", name: "ammonium cyanide", acid: { formula: "HCN", Ka: ka("HCN") }, base: { formula: "NH₃", Kb: kb("NH3") }, hydrolysis: "both, but CN⁻ is the stronger base" },
];
