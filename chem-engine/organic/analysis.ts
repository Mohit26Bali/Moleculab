import { parseFormula } from "@/chem-engine/basic-concepts/formula";

/**
 * Qualitative analysis of organic compounds (NCERT 8.10.1–8.10.2).
 *
 * - Carbon and hydrogen: heat with copper(II) oxide. C → CO₂ (limewater milky);
 *   H → H₂O (anhydrous CuSO₄ white → blue).
 * - N, S and halogens: fuse with sodium (Lassaigne's test). Covalently bound
 *   atoms become ions in the water extract: Na + C + N → NaCN, 2Na + S → Na₂S,
 *   Na + X → NaX. With N and S both present and too little sodium, NaSCN forms;
 *   with excess sodium it breaks down to NaCN and Na₂S.
 *
 * Test colours and reagent order follow NCERT 8.9.2 (checked); the thiocyanate
 * case (blood red, no Prussian blue) and its breakdown with excess sodium.
 */

export type ExtractIon = "CN⁻" | "S²⁻" | "SCN⁻" | "Cl⁻" | "Br⁻" | "I⁻";
export type Halogen = "Cl" | "Br" | "I";
export const HALOGENS: Halogen[] = ["Cl", "Br", "I"];

export interface TestResult {
  id: "limewater" | "cuso4" | "prussian" | "nitroprusside" | "leadAcetate" | "thiocyanate" | "silver";
  element: string;
  reagent: string;
  positive: boolean;
  /** What you see. */
  result: string;
  /** Solution colour (null = colourless or unchanged). */
  colour: string | null;
  /** Precipitate colour, if any. */
  precipitate?: string;
  equation?: string;
}

export const COLOURS = {
  milky: "#e7e5e4",
  cuso4Blue: "#3b82f6",
  cuso4White: "#f5f5f4",
  prussian: "#1e3a8a",
  greenish: "#a3b18a",
  violet: "#8b5cf6",
  pbs: "#1c1917",
  bloodRed: "#b91c1c",
  yellowFe: "#d6b25e",
  agcl: "#f5f5f4",
  agbr: "#f3eba0",
  agi: "#facc15",
  ag2s: "#292524",
} as const;

export const SILVER_HALIDE: Record<Halogen, { name: string; colour: string; look: string; ammonia: string }> = {
  Cl: { name: "AgCl", colour: COLOURS.agcl, look: "white", ammonia: "dissolves in dilute ammonia" },
  Br: { name: "AgBr", colour: COLOURS.agbr, look: "pale yellow", ammonia: "dissolves only partly (in concentrated ammonia)" },
  I: { name: "AgI", colour: COLOURS.agi, look: "yellow", ammonia: "does not dissolve in ammonia" },
};

export class AnalysisError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisError";
  }
}

/** Element counts of an organic compound from its formula; it must contain carbon. */
export function elementsOf(formula: string): Record<string, number> {
  const { elements } = parseFormula(formula);
  if (!elements.C) throw new AnalysisError("An organic compound contains carbon.");
  const allowed = new Set(["C", "H", "N", "O", "S", "Cl", "Br", "I", "F", "P"]);
  const bad = Object.keys(elements).filter((e) => !allowed.has(e));
  if (bad.length) throw new AnalysisError(`This bench handles C, H, N, O, S, P and halogens, not ${bad.join(", ")}.`);
  return elements;
}

/** Heating with CuO: CO₂ turns limewater milky; water turns anhydrous CuSO₄ blue. */
export function copperOxideTest(elements: Record<string, number>): TestResult[] {
  const c = (elements.C ?? 0) > 0;
  const h = (elements.H ?? 0) > 0;
  return [
    {
      id: "limewater",
      element: "C",
      reagent: "gas through limewater",
      positive: c,
      result: c ? "limewater turns milky" : "limewater stays clear",
      colour: c ? COLOURS.milky : null,
      precipitate: c ? COLOURS.milky : undefined,
      equation: "C + 2CuO → 2Cu + CO₂;  CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O",
    },
    {
      id: "cuso4",
      element: "H",
      reagent: "anhydrous CuSO₄ in the tube's mouth",
      positive: h,
      result: h ? "white CuSO₄ turns blue" : "CuSO₄ stays white",
      colour: h ? COLOURS.cuso4Blue : COLOURS.cuso4White,
      equation: "2H + CuO → Cu + H₂O;  5H₂O + CuSO₄ → CuSO₄·5H₂O",
    },
  ];
}

/** The ions in the sodium fusion extract. */
export function fusionIons(elements: Record<string, number>, excessSodium = false): ExtractIon[] {
  const n = (elements.N ?? 0) > 0;
  const s = (elements.S ?? 0) > 0;
  const ions: ExtractIon[] = [];
  if (n && s && !excessSodium) ions.push("SCN⁻");
  else {
    if (n) ions.push("CN⁻");
    if (s) ions.push("S²⁻");
  }
  for (const x of HALOGENS) if ((elements[x] ?? 0) > 0) ions.push(`${x}⁻` as ExtractIon);
  return ions;
}

export interface LassaigneOptions {
  /** Fused with excess sodium: any SCN⁻ breaks down to CN⁻ and S²⁻. */
  excessSodium?: boolean;
  /** Boil the extract with dilute HNO₃ before adding AgNO₃ (to remove CN⁻ and S²⁻). */
  boilWithNitric?: boolean;
}

export interface LassaigneResult {
  ions: ExtractIon[];
  tests: TestResult[];
  /** Elements the tests show, in the order C, H, N, S, Cl, Br, I. */
  detected: string[];
}

/** Every test on the sodium fusion extract of a compound with these elements. */
export function lassaigne(elements: Record<string, number>, opts: LassaigneOptions = {}): LassaigneResult {
  const { excessSodium = false, boilWithNitric = true } = opts;
  const ions = fusionIons(elements, excessSodium);
  const has = (i: ExtractIon) => ions.includes(i);
  const cn = has("CN⁻");
  const s2 = has("S²⁻");
  const scn = has("SCN⁻");
  const halides = HALOGENS.filter((x) => has(`${x}⁻` as ExtractIon));

  const tests: TestResult[] = [
    {
      id: "prussian",
      element: "N",
      reagent: "boil with FeSO₄, then add FeCl₃ and conc. H₂SO₄",
      positive: cn,
      result: cn ? "Prussian blue" : "no blue colour",
      colour: cn ? COLOURS.prussian : COLOURS.yellowFe,
      equation: "6CN⁻ + Fe²⁺ → [Fe(CN)₆]⁴⁻;  3[Fe(CN)₆]⁴⁻ + 4Fe³⁺ → Fe₄[Fe(CN)₆]₃·xH₂O",
    },
    {
      id: "nitroprusside",
      element: "S",
      reagent: "sodium nitroprusside",
      positive: s2,
      result: s2 ? "violet" : "no violet colour",
      colour: s2 ? COLOURS.violet : null,
      equation: "S²⁻ + [Fe(CN)₅NO]²⁻ → [Fe(CN)₅NOS]⁴⁻",
    },
    {
      id: "leadAcetate",
      element: "S",
      reagent: "ethanoic acid, then lead ethanoate",
      positive: s2,
      result: s2 ? "black precipitate of PbS" : "no precipitate",
      colour: null,
      precipitate: s2 ? COLOURS.pbs : undefined,
      equation: "S²⁻ + Pb²⁺ → PbS↓",
    },
    {
      id: "thiocyanate",
      element: "N and S",
      reagent: "FeCl₃",
      positive: scn,
      result: scn ? "blood red" : "no red colour",
      colour: scn ? COLOURS.bloodRed : COLOURS.yellowFe,
      equation: "Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺",
    },
  ];

  // Silver nitrate. Without the nitric acid boil, CN⁻ and S²⁻ (and SCN⁻) also precipitate silver.
  const interfering: string[] = [];
  if (!boilWithNitric) {
    if (cn) interfering.push("AgCN (white)");
    if (s2) interfering.push("Ag₂S (black)");
    if (scn) interfering.push("AgSCN (white)");
  }
  const halideText = halides.map((x) => `${SILVER_HALIDE[x].look} ${SILVER_HALIDE[x].name}`);
  const silverPositive = halides.length > 0 || interfering.length > 0;
  const silverColour = s2 && !boilWithNitric ? COLOURS.ag2s : halides.length ? SILVER_HALIDE[halides[halides.length - 1]].colour : interfering.length ? COLOURS.agcl : undefined;
  tests.push({
    id: "silver",
    element: "Cl, Br, I",
    reagent: boilWithNitric ? "boil with dilute HNO₃, then AgNO₃" : "AgNO₃ straight away (no HNO₃)",
    positive: silverPositive,
    result: silverPositive ? `precipitate: ${[...halideText, ...interfering].join(" + ")}${interfering.length && !halides.length ? " (misleading: no halogen)" : ""}` : "no precipitate",
    colour: null,
    precipitate: silverColour,
    equation: halides.length ? "X⁻ + Ag⁺ → AgX↓" : boilWithNitric ? "CN⁻ + H⁺ → HCN↑;  S²⁻ + 2H⁺ → H₂S↑ (removed)" : undefined,
  });

  const detected = ["C", "H"].filter((e) => (elements[e] ?? 0) > 0);
  if (cn || scn) detected.push("N");
  if (s2 || scn) detected.push("S");
  detected.push(...halides);
  return { ions, tests, detected };
}

/** The sodium fusion equations for the ions formed. */
export function fusionEquations(ions: ExtractIon[]): string[] {
  const eq: Record<ExtractIon, string> = {
    "CN⁻": "Na + C + N → NaCN",
    "S²⁻": "2Na + S → Na₂S",
    "SCN⁻": "Na + C + N + S → NaSCN",
    "Cl⁻": "Na + Cl → NaCl",
    "Br⁻": "Na + Br → NaBr",
    "I⁻": "Na + I → NaI",
  };
  return ions.map((i) => eq[i]);
}
