import { combustionProducts, dumasN, empiricalFromCombustion, fromCombustion } from "@/chem-engine/organic/quantitative";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** The lesson's unknown: 0.230 g of a compound of C, H and O (it is ethanol), molar mass 46 g mol⁻¹. */
export const SAMPLE_G = 0.23;
export const MOLAR_MASS = 46;
const P = combustionProducts("C2H6O", SAMPLE_G);
export const CO2_G = P.co2G;
export const H2O_G = P.h2oG;
export const COMB = fromCombustion(SAMPLE_G, CO2_G, H2O_G);
export const EMP = empiricalFromCombustion(COMB);

/** NCERT's Dumas example. FLAG: NCERT's worked numbers. */
export const DUMAS = { sampleG: 0.3, vML: 50, tK: 300, pMm: 715, aqMm: 15 };
export const DUMAS_R = dumasN(DUMAS.sampleG, DUMAS.vML, DUMAS.tK, DUMAS.pMm, DUMAS.aqMm);

export const BENCH_COMPOUNDS: { name: string; formula: string }[] = [
  { name: "ethanol", formula: "C2H6O" },
  { name: "glucose", formula: "C6H12O6" },
  { name: "benzene", formula: "C6H6" },
  { name: "ethanoic acid", formula: "C2H4O2" },
  { name: "propanone", formula: "C3H6O" },
  { name: "benzoic acid", formula: "C7H6O2" },
  { name: "naphthalene", formula: "C10H8" },
  { name: "hexane", formula: "C6H14" },
];

export type RoundId = "carbon" | "hydrogen" | "formula" | "dumas";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  runMs: number;
  explanation: { see: string; particles: string; symbols: string };
}

const pc = (x: number) => `${x.toFixed(2)} %`;

export const ROUNDS: Round[] = [
  {
    id: "carbon",
    title: "Carbon from CO₂",
    question: `The KOH bulbs gained ${CO2_G.toFixed(3)} g of CO₂. How do you get the mass of carbon in the ${SAMPLE_G.toFixed(3)} g sample?`,
    options: [
      { id: "ratio", label: "Multiply by 12/44: every 44 g of CO₂ holds 12 g of carbon" },
      { id: "same", label: "It equals the mass of CO₂" },
      { id: "half", label: "Divide by 2" },
    ],
    correct: "ratio",
    actLabel: "Work it out",
    watching: "Weighing the bulbs…",
    runMs: 4000,
    explanation: {
      see: `${CO2_G.toFixed(3)} g of CO₂ caught.`,
      particles: "Every carbon atom in the sample ends up in a CO₂ molecule, and the KOH catches all of it: no carbon is lost or gained.",
      symbols: `C = ${CO2_G.toFixed(3)} × 12/44 = ${COMB.cG.toFixed(3)} g;  %C = ${COMB.cG.toFixed(3)} ÷ ${SAMPLE_G.toFixed(3)} × 100 = ${pc(COMB.pctC)}.`,
    },
  },
  {
    id: "hydrogen",
    title: "Hydrogen, and the oxygen",
    question: `The CaCl₂ tube gained ${H2O_G.toFixed(3)} g of water. %H comes from 2/18 of it. The compound contains only C, H and O. How is the oxygen found?`,
    options: [
      { id: "difference", label: "By difference: 100 − %C − %H" },
      { id: "water", label: "From the oxygen in the water" },
      { id: "cannot", label: "It can't be found" },
    ],
    correct: "difference",
    actLabel: "Finish the percentages",
    watching: "%H… then what's left…",
    runMs: 4000,
    explanation: {
      see: `${H2O_G.toFixed(3)} g of water caught.`,
      particles: "The oxygen in the CO₂ and water came partly from the CuO and the oxygen stream, not just the sample, so it can't be weighed this way.",
      symbols: `H = ${H2O_G.toFixed(3)} × 2/18 = ${COMB.hG.toFixed(3)} g → ${pc(COMB.pctH)};  %O = 100 − ${COMB.pctC.toFixed(2)} − ${COMB.pctH.toFixed(2)} = ${pc(COMB.pctO)}.`,
    },
  },
  {
    id: "formula",
    title: "The empirical formula",
    question: `C ${pc(COMB.pctC)}, H ${pc(COMB.pctH)}, O ${pc(COMB.pctO)}, and the molar mass is ${MOLAR_MASS} g mol⁻¹. What is the molecular formula?`,
    options: [
      { id: "c2h6o", label: "C₂H₆O" },
      { id: "ch3o", label: "CH₃O" },
      { id: "c4h12o2", label: "C₄H₁₂O₂" },
    ],
    correct: "c2h6o",
    actLabel: "Divide by atomic masses",
    watching: "Moles… ratio… whole numbers…",
    runMs: 5000,
    explanation: {
      see: "The same method as Unit 1 (1.7): percentages to moles to the simplest whole-number ratio.",
      particles: "In 100 g: 4.35 mol C, 13.0 mol H, 2.17 mol O, a 2 : 6 : 1 ratio of atoms.",
      symbols: `Empirical formula C₂H₆O (mass 46); molar mass 46, so n = 1: C₂H₆O. (It's ethanol, or methoxymethane: 8.1.)`,
    },
  },
  {
    id: "dumas",
    title: "Nitrogen by Dumas",
    question: `${DUMAS.sampleG} g of a compound gives ${DUMAS.vML} mL of N₂ at ${DUMAS.tK} K and ${DUMAS.pMm} mm Hg, collected over KOH solution (aqueous tension ${DUMAS.aqMm} mm). What is %N?`,
    options: [
      { id: "right", label: `${DUMAS_R.pct.toFixed(2)} %` },
      { id: "nostp", label: `${((28 * DUMAS.vML) / 22400 / DUMAS.sampleG * 100).toFixed(2)} % (no correction to STP)` },
      { id: "noaq", label: `${dumasN(DUMAS.sampleG, DUMAS.vML, DUMAS.tK, DUMAS.pMm).pct.toFixed(2)} % (aqueous tension ignored)` },
    ],
    correct: "right",
    actLabel: "Collect the nitrogen",
    watching: "Heating with CuO in CO₂… N₂ bubbling up…",
    runMs: 5000,
    explanation: {
      see: `${DUMAS.vML} mL of gas above the KOH, which has absorbed all the CO₂.`,
      particles: "CuO turns the nitrogen into N₂ (any nitrogen oxides are reduced back over hot copper). The gas is wet: part of the pressure is water vapour.",
      symbols: `p(dry) = ${DUMAS.pMm} − ${DUMAS.aqMm} = ${DUMAS_R.pDryMm} mm;  V(STP) = ${DUMAS_R.pDryMm} × ${DUMAS.vML} × 273 / (760 × ${DUMAS.tK}) = ${DUMAS_R.vStpML.toFixed(1)} mL;  N₂ = 28 × ${DUMAS_R.vStpML.toFixed(1)} / 22400 = ${DUMAS_R.nG.toFixed(4)} g → ${pc(DUMAS_R.pct)}.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "combustion",
    format: "Numerical",
    prompt: ["0.246 g of an organic compound gave 0.198 g of CO₂ and 0.1014 g of H₂O on combustion. The percentage of carbon is:"],
    options: [
      { id: "a", label: "21.95 %" },
      { id: "b", label: "80.49 %" },
      { id: "c", label: "4.58 %" },
      { id: "d", label: "54.0 %" },
    ],
    correct: "a",
    explanation: "0.198 × 12/44 = 0.054 g C; 0.054 ÷ 0.246 × 100 = 21.95 %. (And %H = 0.1014 × 2/18 ÷ 0.246 × 100 = 4.58 %.)",
  },
  {
    id: "kjeldahl",
    format: "Numerical",
    prompt: ["In Kjeldahl's method, the ammonia from 0.5 g of a compound neutralised 10 mL of 1 M H₂SO₄. The percentage of nitrogen is:"],
    options: [
      { id: "a", label: "56.0 %" },
      { id: "b", label: "28.0 %" },
      { id: "c", label: "14.0 %" },
      { id: "d", label: "112 %" },
    ],
    correct: "a",
    explanation: "10 mmol H₂SO₄ takes 20 mmol NH₃ = 20 mmol N = 0.28 g; 0.28 ÷ 0.5 × 100 = 56 %. Or %N = 1.4 × M × 2 × V / m.",
  },
  {
    id: "carius",
    format: "Numerical",
    prompt: ["In a Carius estimation, 0.15 g of a compound gave 0.12 g of AgBr. The percentage of bromine is (Ag 108, Br 80):"],
    options: [
      { id: "a", label: "34.04 %" },
      { id: "b", label: "80.0 %" },
      { id: "c", label: "63.8 %" },
      { id: "d", label: "42.6 %" },
    ],
    correct: "a",
    explanation: "Br = 0.12 × 80/188 = 0.0511 g; 0.0511 ÷ 0.15 × 100 = 34.04 %.",
  },
  {
    id: "kjeldahlLimit",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Kjeldahl's method cannot be used for nitro compounds or for nitrogen in a ring (pyridine).", "Reason (R): Nitrogen in these compounds is not converted to ammonium sulfate."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the method only measures nitrogen that becomes (NH₄)₂SO₄. Dumas works for all.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Burn it and weigh it" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Percentages by mass" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
