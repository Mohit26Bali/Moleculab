/**
 * Bench data for Unit 8.
 * FLAG: test results are standard textbook observations (NaHCO₃ fizzes only
 * with carboxylic acids; Tollens' reagent gives a silver mirror with
 * aldehydes, not ketones; esters smell fruity). VERIFY against NCERT and the
 * lab manual.
 */

export interface Bottle {
  id: string;
  name: string;
  smiles: string;
  group: string;
  /** The functional group's atoms, as atom indices in the SMILES (for highlighting). */
  groupAtoms: number[];
  nahco3: boolean;
  tollens: boolean;
  smell: string;
}

export const BOTTLES: Bottle[] = [
  { id: "ethanol", name: "ethanol", smiles: "CCO", group: "alcohol (–OH)", groupAtoms: [2], nahco3: false, tollens: false, smell: "sharp, spirity" },
  { id: "acid", name: "ethanoic acid", smiles: "CC(=O)O", group: "carboxylic acid (–COOH)", groupAtoms: [1, 2, 3], nahco3: true, tollens: false, smell: "vinegar" },
  { id: "ketone", name: "propanone", smiles: "CC(=O)C", group: "ketone (C=O)", groupAtoms: [1, 2], nahco3: false, tollens: false, smell: "nail-polish remover" },
  { id: "aldehyde", name: "propanal", smiles: "CCC=O", group: "aldehyde (–CHO)", groupAtoms: [2, 3], nahco3: false, tollens: true, smell: "pungent" },
  { id: "ester", name: "ethyl ethanoate", smiles: "CC(=O)OCC", group: "ester (–COO–)", groupAtoms: [1, 2, 3], nahco3: false, tollens: false, smell: "fruity (pear drops)" },
];

/** Molecules offered on the naming bench (SMILES, and what a learner might know them as). */
export const NAMING_PRESETS: { smiles: string; hint: string }[] = [
  { smiles: "CCC(C)CC", hint: "a branched alkane" },
  { smiles: "CCC(CC)CC(C)C", hint: "two substituents" },
  { smiles: "CC(C)CC(C)(C)C", hint: "isooctane" },
  { smiles: "CC=CC(C)C", hint: "an alkene" },
  { smiles: "C=CC=C", hint: "a diene" },
  { smiles: "CC#CC", hint: "an alkyne" },
  { smiles: "CC(O)CC", hint: "an alcohol" },
  { smiles: "OCCO", hint: "antifreeze" },
  { smiles: "CCC(=O)CC", hint: "a ketone" },
  { smiles: "CC(C)C=O", hint: "an aldehyde" },
  { smiles: "CC(Cl)CC(=O)O", hint: "a substituted acid" },
  { smiles: "COC(C)C", hint: "an ether" },
  { smiles: "CCC(=O)OC", hint: "an ester" },
  { smiles: "ClC(Cl)Cl", hint: "chloroform" },
];

/**
 * pKa values at 298 K for the electronic-effects lesson (8.4).
 * FLAG: CRC-style values (ethanoic 4.76, chloro- 2.86, dichloro- 1.29,
 * trichloro- 0.65, fluoro- 2.59, bromo- 2.90, iodo- 3.18, methanoic 3.75,
 * propanoic 4.87, butanoic 4.82, 2-chloro- 2.86, 3-chloro- 4.05, 4-chloro-
 * 4.52, phenol 10.0, ethanol ≈ 16). VERIFY.
 */
export interface Acid {
  id: string;
  name: string;
  smiles: string;
  pKa: number;
  family: "chloro" | "halo" | "distance" | "alkyl" | "alcohol";
}

export const ACIDS: Acid[] = [
  { id: "ethanoic", name: "ethanoic acid", smiles: "CC(=O)O", pKa: 4.76, family: "chloro" },
  { id: "chloro", name: "chloroethanoic acid", smiles: "ClCC(=O)O", pKa: 2.86, family: "chloro" },
  { id: "dichloro", name: "dichloroethanoic acid", smiles: "ClC(Cl)C(=O)O", pKa: 1.29, family: "chloro" },
  { id: "trichloro", name: "trichloroethanoic acid", smiles: "ClC(Cl)(Cl)C(=O)O", pKa: 0.65, family: "chloro" },
  { id: "fluoro", name: "fluoroethanoic acid", smiles: "FCC(=O)O", pKa: 2.59, family: "halo" },
  { id: "bromo", name: "bromoethanoic acid", smiles: "BrCC(=O)O", pKa: 2.9, family: "halo" },
  { id: "iodo", name: "iodoethanoic acid", smiles: "ICC(=O)O", pKa: 3.18, family: "halo" },
  { id: "methanoic", name: "methanoic acid", smiles: "C(=O)O", pKa: 3.75, family: "alkyl" },
  { id: "propanoic", name: "propanoic acid", smiles: "CCC(=O)O", pKa: 4.87, family: "alkyl" },
  { id: "butanoic", name: "butanoic acid", smiles: "CCCC(=O)O", pKa: 4.82, family: "distance" },
  { id: "2-chlorobutanoic", name: "2-chlorobutanoic acid", smiles: "CCC(Cl)C(=O)O", pKa: 2.86, family: "distance" },
  { id: "3-chlorobutanoic", name: "3-chlorobutanoic acid", smiles: "CC(Cl)CC(=O)O", pKa: 4.05, family: "distance" },
  { id: "4-chlorobutanoic", name: "4-chlorobutanoic acid", smiles: "ClCCCC(=O)O", pKa: 4.52, family: "distance" },
  { id: "phenol", name: "phenol", smiles: "", pKa: 10.0, family: "alcohol" },
  { id: "ethanol", name: "ethanol", smiles: "CCO", pKa: 16, family: "alcohol" },
];

export const acid = (id: string) => ACIDS.find((a) => a.id === id)!;

/**
 * Carbocations for hyperconjugation. `alphaH` counts C–H bonds next to the
 * positive carbon. FLAG: the stability order 3° > 2° > 1° > methyl is
 * qualitative (NCERT).
 */
export const CARBOCATIONS = [
  { id: "tert", label: "(CH₃)₃C⁺", name: "tertiary (2-methylpropan-2-yl)", alphaH: 9, rank: 4 },
  { id: "sec", label: "(CH₃)₂CH⁺", name: "secondary (propan-2-yl)", alphaH: 6, rank: 3 },
  { id: "prim", label: "CH₃CH₂⁺", name: "primary (ethyl)", alphaH: 3, rank: 2 },
  { id: "methyl", label: "CH₃⁺", name: "methyl", alphaH: 0, rank: 1 },
];

/**
 * Paper chromatography mixtures. FLAG: Rf values are illustrative (they depend
 * on the paper, the solvent and the ink brand); leaf pigments use a
 * propanone–petroleum ether solvent in which carotene runs nearly with the
 * front and chlorophyll b lowest. VERIFY against the lab manual.
 */
export interface ChromaMixture {
  id: string;
  name: string;
  components: { name: string; colour: string; rf: Record<string, number> }[];
}

export const CHROMA_SOLVENTS = ["water", "ethanol", "propanone–petroleum ether"] as const;
export type ChromaSolvent = (typeof CHROMA_SOLVENTS)[number];

export const CHROMA_MIXTURES: ChromaMixture[] = [
  {
    id: "ink",
    name: "black felt-tip ink",
    components: [
      { name: "yellow dye", colour: "#facc15", rf: { water: 0.82, ethanol: 0.35, "propanone–petroleum ether": 0.1 } },
      { name: "red dye", colour: "#ef4444", rf: { water: 0.55, ethanol: 0.62, "propanone–petroleum ether": 0.15 } },
      { name: "blue dye", colour: "#3b82f6", rf: { water: 0.3, ethanol: 0.8, "propanone–petroleum ether": 0.05 } },
    ],
  },
  {
    id: "leaf",
    name: "spinach leaf extract",
    components: [
      { name: "carotene", colour: "#f97316", rf: { water: 0.02, ethanol: 0.95, "propanone–petroleum ether": 0.95 } },
      { name: "xanthophyll", colour: "#eab308", rf: { water: 0.02, ethanol: 0.85, "propanone–petroleum ether": 0.7 } },
      { name: "chlorophyll a", colour: "#15803d", rf: { water: 0.01, ethanol: 0.8, "propanone–petroleum ether": 0.45 } },
      { name: "chlorophyll b", colour: "#65a30d", rf: { water: 0.01, ethanol: 0.75, "propanone–petroleum ether": 0.35 } },
    ],
  },
  {
    id: "green",
    name: "green food colouring",
    components: [
      { name: "yellow (tartrazine)", colour: "#facc15", rf: { water: 0.7, ethanol: 0.4, "propanone–petroleum ether": 0.05 } },
      { name: "blue (brilliant blue)", colour: "#2563eb", rf: { water: 0.45, ethanol: 0.55, "propanone–petroleum ether": 0.05 } },
    ],
  },
];

/** FLAG: benzoic acid solubility in water, g per 100 g (≈ 0.29 at 20 °C, ≈ 5.9 near 100 °C). VERIFY. */
export const BENZOIC_SOLUBILITY: { T: number; s: number }[] = [
  { T: 0, s: 0.17 },
  { T: 20, s: 0.29 },
  { T: 40, s: 0.56 },
  { T: 60, s: 1.2 },
  { T: 80, s: 2.75 },
  { T: 100, s: 5.9 },
];

/** Separation problems and the method that fits each. FLAG: the boiling points and the classic examples follow NCERT 8.8. */
export const METHOD_CASES: { id: string; mixture: string; method: string; why: string }[] = [
  { id: "benzoic", mixture: "benzoic acid with a little coloured impurity", method: "crystallisation", why: "far more soluble hot than cold; the impurity stays in the cold solution" },
  { id: "camphor", mixture: "camphor (or naphthalene) mixed with sand", method: "sublimation", why: "camphor turns straight to vapour on heating and back to solid on a cold surface" },
  { id: "chloroform", mixture: "chloroform (bp 61 °C) and aniline (bp 184 °C)", method: "simple distillation", why: "boiling points far apart" },
  { id: "ethanol", mixture: "ethanol (bp 78 °C) from water (bp 100 °C)", method: "fractional distillation", why: "boiling points close: needs many vaporise–condense cycles in a column" },
  { id: "aniline", mixture: "aniline from an aqueous reaction mixture", method: "steam distillation", why: "volatile in steam and immiscible with water; distils below its bp, so it doesn't decompose" },
  { id: "glycerol", mixture: "glycerol from spent lye in soap making", method: "distillation under reduced pressure", why: "decomposes at its normal bp (290 °C); lower pressure lowers the bp" },
  { id: "iodine", mixture: "iodine from water", method: "differential extraction", why: "much more soluble in an organic solvent (e.g. hexane) that doesn't mix with water" },
  { id: "dyes", mixture: "the dyes in an ink", method: "chromatography", why: "components travel at different rates between a stationary and a mobile phase" },
];

/** Compounds for the qualitative analysis bench (8.7). */
export const ANALYSIS_COMPOUNDS: { id: string; name: string; formula: string }[] = [
  { id: "glucose", name: "glucose", formula: "C6H12O6" },
  { id: "urea", name: "urea", formula: "CH4N2O" },
  { id: "aniline", name: "aniline", formula: "C6H7N" },
  { id: "thiophene", name: "thiophene", formula: "C4H4S" },
  { id: "thiourea", name: "thiourea", formula: "CH4N2S" },
  { id: "sulfanilic", name: "sulfanilic acid", formula: "C6H7NO3S" },
  { id: "chlorobenzene", name: "chlorobenzene", formula: "C6H5Cl" },
  { id: "bromobenzene", name: "bromobenzene", formula: "C6H5Br" },
  { id: "iodoform", name: "iodoform (triiodomethane)", formula: "CHI3" },
  { id: "chloroaniline", name: "4-chloroaniline", formula: "C6H6ClN" },
  { id: "ccl4", name: "tetrachloromethane", formula: "CCl4" },
];

/**
 * Boiling points (°C) at 1 atm, by IUPAC name, for the isomer lesson (8.3).
 * FLAG: CRC Handbook values, rounded; NCERT quotes pentane 309.1 K,
 * 2-methylbutane 301 K, 2,2-dimethylpropane 282.5 K.
 */
export const ISOMER_BP: Record<string, number> = {
  methane: -161.5,
  ethane: -88.6,
  propane: -42.1,
  butane: -0.5,
  "2-methylpropane": -11.7,
  pentane: 36.1,
  "2-methylbutane": 27.8,
  "2,2-dimethylpropane": 9.5,
  hexane: 68.7,
  "2-methylpentane": 60.3,
  "3-methylpentane": 63.3,
  "2,2-dimethylbutane": 49.7,
  "2,3-dimethylbutane": 58.0,
  heptane: 98.4,
  methanol: 64.7,
  ethanol: 78.3,
  methoxymethane: -24,
  "propan-1-ol": 97.2,
  "propan-2-ol": 82.3,
  methoxyethane: 7.4,
  "butan-1-ol": 117.7,
  "butan-2-ol": 99.5,
  "2-methylpropan-1-ol": 108,
  "2-methylpropan-2-ol": 82.4,
  ethoxyethane: 34.6,
  "1-methoxypropane": 39.1,
  "2-methoxypropane": 31,
};
