import { IONIC_RADIUS_PM } from "@/chem-data/radii";
import { oxidationRange, typicalFormula } from "@/chem-engine/periodic/valence";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";

export const PERIOD_3_OXIDES = ["Na2O", "MgO", "Al2O3", "SiO2", "P4O10", "SO2"];
export const AMPHOTERIC_TESTS = [
  { oxide: "Al2O3", reagent: "acid" as const },
  { oxide: "Al2O3", reagent: "alkali" as const },
  { oxide: "MgO", reagent: "alkali" as const },
  { oxide: "SiO2", reagent: "acid" as const },
];
export const NEUTRAL_TEST = ["CO2", "CO", "NO", "N2O"];
export const FORMULA_PAIRS: [string, string][] = [
  ["Al", "O"],
  ["Si", "Cl"],
  ["Ca", "N"],
];

const ionPm = (id: string) => IONIC_RADIUS_PM.find((i) => i.id === id)?.pm ?? NaN;
/** Charge ÷ radius (per pm × 1000), the "polarising power" behind the diagonal relationship. */
export const chargeDensity = (id: string, charge: number) => (charge / ionPm(id)) * 1000;
export const DIAGONAL_IONS = [
  { id: "Li+", charge: 1 },
  { id: "Na+", charge: 1 },
  { id: "Mg2+", charge: 2 },
];

export type RoundId = "oxides" | "amphoteric" | "neutral" | "formula" | "nitride" | "oxstate" | "diagonal";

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

const s = oxidationRange("S");
/** A signed number with a true minus sign. */
export const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

export const ROUNDS: Round[] = [
  {
    id: "oxides",
    title: "Oxides in water",
    question: "The oxides of period 3 (Na₂O, MgO, Al₂O₃, SiO₂, P₄O₁₀, SO₂) are each shaken with water and universal indicator. What pattern will the colours make?",
    options: [
      { id: "trend", label: "Alkaline on the left, acidic on the right, with neutral ones in between" },
      { id: "same", label: "All the same: an oxide is an oxide" },
      { id: "reverse", label: "Acidic on the left, alkaline on the right" },
    ],
    correct: "trend",
    actLabel: "Shake with water",
    watching: "Shaking each oxide with water and indicator…",
    runMs: 4200,
    explanation: {
      see: "Na₂O: purple (strongly alkaline). MgO: blue (weakly alkaline). Al₂O₃ and SiO₂: still green, because they don't dissolve. P₄O₁₀: red. SO₂: orange.",
      particles: "A metal oxide contains O²⁻ ions, which take H⁺ from water and leave OH⁻: basic. A non-metal oxide's molecules join with water to make an acid, which releases H⁺.",
      symbols: "Na₂O + H₂O → 2NaOH;  P₄O₁₀ + 6H₂O → 4H₃PO₄;  SO₂ + H₂O → H₂SO₃. Across a period oxides go from basic to acidic, following metallic character.",
    },
  },
  {
    id: "amphoteric",
    title: "Both at once",
    question: "Aluminium oxide didn't change the indicator in water. Now it is tried with dilute HCl and with dilute NaOH. What happens?",
    options: [
      { id: "both", label: "It dissolves in both" },
      { id: "acid", label: "It dissolves only in acid: it's a metal oxide, so it's basic" },
      { id: "neither", label: "It dissolves in neither: it's inert" },
    ],
    correct: "both",
    actLabel: "Try acid and alkali",
    watching: "Adding acid and alkali, with controls…",
    runMs: 3800,
    explanation: {
      see: "Al₂O₃ disappears in both the acid and the alkali. The controls behave as expected: MgO doesn't dissolve in alkali, SiO₂ doesn't dissolve in acid.",
      particles: "Aluminium sits at the boundary between metals and non-metals: its oxide can react as a base (with an acid) or as an acid (with a base).",
      symbols: "Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O;  Al₂O₃ + 2NaOH + 3H₂O → 2Na[Al(OH)₄]. An oxide that reacts with both is amphoteric.",
    },
  },
  {
    id: "neutral",
    title: "Neutral oxides",
    question: "Carbon dioxide turns universal indicator yellow (weakly acidic). What will carbon monoxide do?",
    options: [
      { id: "neutral", label: "Nothing: no change, and it reacts with neither acid nor alkali" },
      { id: "acidic", label: "The same: it is an oxide of carbon, so acidic" },
      { id: "basic", label: "Turn it blue: less oxygen, so basic" },
    ],
    correct: "neutral",
    actLabel: "Bubble the gases through",
    watching: "Bubbling CO₂, CO, NO and N₂O through indicator…",
    runMs: 3400,
    explanation: {
      see: "CO₂ turns the indicator yellow. CO, NO and N₂O leave it green, and also react with neither acid nor alkali.",
      particles: "These oxides don't form acids or bases with water at all.",
      symbols: "The fourth category: neutral oxides (CO, NO, N₂O). Not every oxide is basic, amphoteric or acidic.",
    },
  },
  {
    id: "formula",
    title: "Typical formulas",
    question: "Using typical valences from the group, what compounds do Al and O, Si and Cl, and Ca and N form?",
    options: [
      { id: "right", label: "Al₂O₃, SiCl₄, Ca₃N₂" },
      { id: "one", label: "AlO, SiCl, CaN" },
      { id: "swap", label: "Al₃O₂, Si₄Cl, Ca₂N₃" },
    ],
    correct: "right",
    actLabel: "Swap and cancel",
    watching: "Crossing the valences…",
    runMs: 3000,
    explanation: {
      see: FORMULA_PAIRS.map(([a, b]) => typicalFormula(a, b).formula).join(", ") + ".",
      particles: "Typical valence: groups 1, 2 and 13 use the group number (13 → 3); groups 14 to 17 use 18 − group. Each atom's valence is satisfied: two Al (3 each) match three O (2 each).",
      symbols: "Swap the valences as subscripts, then cancel any common factor. This gives one typical formula; many pairs have others: C forms CO and CO₂, S forms SO₂ and SO₃, P forms PCl₃ and PCl₅.",
    },
  },
  {
    id: "nitride",
    title: "Magnesium's other product",
    question: "Magnesium burned in air leaves a white ash. A few drops of water on the ash smell of ammonia and turn red litmus blue. The ammonia came from a compound of magnesium and nitrogen. What is its formula?",
    options: [
      { id: "Mg3N2", label: "Mg₃N₂" },
      { id: "MgN", label: "MgN" },
      { id: "Mg2N3", label: "Mg₂N₃" },
    ],
    correct: "Mg3N2",
    actLabel: "Burn it and test the ash",
    watching: "Burning magnesium, then wetting the ash…",
    runMs: 5000,
    explanation: {
      see: "A dazzling white flame and a white ash. Wetted, the ash gives off ammonia, which turns damp red litmus blue.",
      particles: "Air is four-fifths nitrogen. Hot enough, magnesium gives electrons to N₂ as well as to O₂: alongside Mg²⁺ and O²⁻, some Mg²⁺ and N³⁻ ions form.",
      symbols: "Mg valence 2, N valence 3 → Mg₃N₂ (typicalFormula). 3Mg + N₂ → Mg₃N₂, then Mg₃N₂ + 6H₂O → 3Mg(OH)₂ + 2NH₃. The formula the valences predicted is the one the reaction needs.",
    },
  },
  {
    id: "oxstate",
    title: "Valence or oxidation state?",
    question: "Sulfur forms H₂S, SO₂ and SO₃. Can one typical valence from the group describe all three?",
    options: [
      { id: "no", label: `No: sulfur's oxidation state ranges from ${signed(s.min)} to ${signed(s.max)}` },
      { id: "two", label: "Yes: sulfur always has valence 2" },
      { id: "six", label: "Yes: sulfur always has valence 6" },
    ],
    correct: "no",
    actLabel: "Work out the oxidation states",
    watching: "Assigning oxidation states…",
    runMs: 2600,
    explanation: {
      see: "H₂S: −2. SO₂: +4. SO₃: +6. Three different numbers for one element.",
      particles: "Valence is a count of bonds (or electrons used). Oxidation state is a signed bookkeeping charge: which atom is credited with the shared electrons.",
      symbols: `For p-block group g, oxidation states run from (g − 10) down to (g − 18): sulfur (group 16) from ${signed(s.max)} to ${signed(s.min)}, chlorine from +7 to −1. Unit 7 (redox) uses this.`,
    },
  },
  {
    id: "diagonal",
    title: "The diagonal relationship",
    question: "Lithium is in group 1 with sodium. When burned in air, which does it behave like?",
    options: [
      { id: "Mg", label: "Like magnesium: it forms a nitride too" },
      { id: "Na", label: "Like sodium: it's in sodium's group" },
      { id: "neither", label: "Like neither" },
    ],
    correct: "Mg",
    actLabel: "Burn Li, Na and Mg",
    watching: "Burning, then testing the ash for ammonia…",
    runMs: 5000,
    explanation: {
      see: "Lithium and magnesium ash both give ammonia with water (they formed nitrides); sodium's doesn't (it formed a peroxide, Na₂O₂).",
      particles: `Li⁺ (${ionPm("Li+")} pm) is almost exactly the size of Mg²⁺ (${ionPm("Mg2+")} pm); Na⁺ (${ionPm("Na+")} pm) is much bigger. A small ion pulls hard on the electrons of its neighbours (it polarises them), so Li⁺ behaves more like Mg²⁺. NCERT also cites a similar charge-to-radius ratio, but with these radii that ratio isn't close (Li⁺ ${chargeDensity("Li+", 1).toFixed(0)}, Mg²⁺ ${chargeDensity("Mg2+", 2).toFixed(0)}, Na⁺ ${chargeDensity("Na+", 1).toFixed(0)}, ×1000 pm⁻¹). The size match is the stronger argument; the relationship is an observed pattern, explained only roughly.`,
      symbols: "The diagonal relationship: Li–Mg, Be–Al, B–Si. Second-period elements also form at most four covalent bonds (only four valence orbitals, 2s and 2p) and make pπ–pπ multiple bonds (C=C, N≡N, O=O) where their heavier relatives mostly don't.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "nature",
    format: "MCQ",
    prompt: ["An element in group 15, period 3 forms an oxide. What is its likely nature?"],
    options: [
      { id: "a", label: "Acidic" },
      { id: "b", label: "Basic" },
      { id: "c", label: "Amphoteric" },
      { id: "d", label: "Neutral" },
    ],
    correct: "a",
    explanation: "Phosphorus is a non-metal: P₄O₁₀ dissolves to give phosphoric acid.",
  },
  {
    id: "neutral",
    format: "MCQ",
    prompt: ["Which of these is a neutral oxide?"],
    options: [
      { id: "a", label: "CO₂" },
      { id: "b", label: "N₂O" },
      { id: "c", label: "SO₂" },
      { id: "d", label: "Al₂O₃" },
    ],
    correct: "b",
    explanation: "N₂O (like CO and NO) reacts with neither acids nor bases. CO₂ and SO₂ are acidic; Al₂O₃ is amphoteric.",
  },
  {
    id: "formula",
    format: "MCQ",
    prompt: ["Predict the typical formula of the compound of magnesium and phosphorus."],
    options: [
      { id: "a", label: "Mg₃P₂" },
      { id: "b", label: "MgP" },
      { id: "c", label: "Mg₂P₃" },
      { id: "d", label: "MgP₂" },
    ],
    correct: "a",
    explanation: `Mg valence 2, P valence 3 (18 − 15): ${formatFormula(typicalFormula("Mg", "P").formula)}.`,
  },
  {
    id: "amph",
    format: "MCQ",
    prompt: ["Which equation shows that Al₂O₃ behaves as an acid?"],
    options: [
      { id: "a", label: "Al₂O₃ + 2NaOH + 3H₂O → 2Na[Al(OH)₄]" },
      { id: "b", label: "Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O" },
      { id: "c", label: "4Al + 3O₂ → 2Al₂O₃" },
      { id: "d", label: "Al₂O₃ + 3H₂O → 2Al(OH)₃" },
    ],
    correct: "a",
    explanation: "Reacting with a base (NaOH) means it is acting as an acid. With HCl it acts as a base. Both together: amphoteric.",
  },
  {
    id: "ash",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The ash from magnesium burned in air gives ammonia when water is added.", "Reason (R): Magnesium burns in the nitrogen of the air as well as the oxygen, forming Mg₃N₂."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: Mg₃N₂ + 6H₂O → 3Mg(OH)₂ + 2NH₃.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "On the bench" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
