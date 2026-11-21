import { ANALYSIS_COMPOUNDS } from "@/chem-data/organic";
import { elementsOf, lassaigne, type LassaigneOptions } from "@/chem-engine/organic/analysis";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { ANALYSIS_COMPOUNDS };
export const compound = (id: string) => ANALYSIS_COMPOUNDS.find((c) => c.id === id)!;
export const analyse = (id: string, opts: LassaigneOptions = {}) => lassaigne(elementsOf(compound(id).formula), opts);
export const testOf = (id: string, testId: string, opts: LassaigneOptions = {}) => analyse(id, opts).tests.find((t) => t.id === testId)!;

/** The observe rack: three extracts, each tried with the three main tests. */
export const OBS_COMPOUNDS = ["aniline", "thiophene", "chlorobenzene"];
export const OBS_TESTS = ["prussian", "nitroprusside", "silver"];

export type RoundId = "fusion" | "nitric" | "both" | "halogen";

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

export const ROUNDS: Round[] = [
  {
    id: "fusion",
    title: "Why fuse with sodium?",
    question: "Chlorobenzene shaken with silver nitrate solution gives no precipitate, though it contains chlorine. Fused with sodium first, its extract gives white AgCl at once. Why?",
    options: [
      { id: "ions", label: "Its chlorine is covalently bonded; sodium turns it into Cl⁻ ions, which Ag⁺ can catch" },
      { id: "heat", label: "Heat makes silver nitrate more reactive" },
      { id: "na", label: "The sodium itself makes the precipitate" },
    ],
    correct: "ions",
    actLabel: "Fuse and test",
    watching: "Heating with sodium… boiling with water… filtering…",
    runMs: 5500,
    explanation: {
      see: "Straight from the bottle: no precipitate. The fusion extract: a white precipitate.",
      particles: "The tests detect ions in water. Molten sodium tears the molecule apart and catches each heteroatom as a sodium salt: NaCN, Na₂S, NaX.",
      symbols: "Na + C + N → NaCN;  2Na + S → Na₂S;  Na + X → NaX. The water extract is called the sodium fusion (Lassaigne's) extract.",
    },
  },
  {
    id: "nitric",
    title: "Why boil with nitric acid?",
    question: "Aniline has no halogen, yet its extract gives a white precipitate with AgNO₃, and thiophene's gives a black one. What must be done first?",
    options: [
      { id: "boil", label: "Boil the extract with dilute HNO₃: it drives off CN⁻ as HCN and S²⁻ as H₂S, which also precipitate silver" },
      { id: "filter", label: "Filter the extract twice" },
      { id: "ammonia", label: "Add ammonia first" },
    ],
    correct: "boil",
    actLabel: "Compare with and without",
    watching: "AgNO₃ straight in… then after boiling with HNO₃…",
    runMs: 5500,
    explanation: {
      see: "Without the acid: white AgCN from aniline, black Ag₂S from thiophene. After boiling with HNO₃: no precipitate from either.",
      particles: "Cyanide and sulfide form insoluble silver salts too. Acid turns them into HCN and H₂S gases, which boil off.",
      symbols: "CN⁻ + H⁺ → HCN↑;  S²⁻ + 2H⁺ → H₂S↑. Only then is a precipitate with AgNO₃ proof of a halogen. Nitric acid (not HCl or H₂SO₄): it adds no Cl⁻ and no SO₄²⁻.",
    },
  },
  {
    id: "both",
    title: "Nitrogen and sulfur together",
    question: "Thiourea, (NH₂)₂CS, contains both N and S. Its extract gives no Prussian blue. What does FeCl₃ show?",
    options: [
      { id: "red", label: "Blood red: N and S together form thiocyanate, SCN⁻, which colours Fe³⁺ red" },
      { id: "blue", label: "Prussian blue after all" },
      { id: "none", label: "Nothing: the N and S cancel out" },
    ],
    correct: "red",
    actLabel: "Add FeCl₃",
    watching: "Fe³⁺ meets the extract…",
    runMs: 5000,
    explanation: {
      see: "Blood red at once, and no Prussian blue. Fused with excess sodium instead, the extract gives Prussian blue and a violet nitroprusside test.",
      particles: "With too little sodium, C, N and S stay together as SCN⁻: there is no free CN⁻ for the Prussian blue test. Excess sodium breaks it: NaSCN + 2Na → NaCN + Na₂S.",
      symbols: "Na + C + N + S → NaSCN;  Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺ (blood red, the same ion as in 6.5).",
    },
  },
  {
    id: "halogen",
    title: "Which halogen?",
    question: "Three extracts give a white, a pale-yellow and a yellow precipitate with AgNO₃. Which one dissolves in dilute ammonia?",
    options: [
      { id: "white", label: "The white one (AgCl)" },
      { id: "yellow", label: "The yellow one (AgI)" },
      { id: "all", label: "All three" },
    ],
    correct: "white",
    actLabel: "Add ammonia",
    watching: "Adding ammonia solution…",
    runMs: 5000,
    explanation: {
      see: "AgCl (white) dissolves; AgBr (pale yellow) only partly; AgI (yellow) not at all.",
      particles: "Ammonia pulls Ag⁺ into [Ag(NH₃)₂]⁺. That's enough to dissolve AgCl, which has the most Ag⁺ to offer; AgI holds its silver too tightly.",
      symbols: "Ksp: AgCl 1.8 × 10⁻¹⁰ > AgBr 5.0 × 10⁻¹³ > AgI 8.3 × 10⁻¹⁷ (from 6.10). AgCl + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "prussian",
    format: "MCQ",
    prompt: ["A sodium fusion extract boiled with FeSO₄ and acidified gives a Prussian blue colour. The compound contains:"],
    options: [
      { id: "a", label: "Nitrogen" },
      { id: "b", label: "Sulfur" },
      { id: "c", label: "Chlorine" },
      { id: "d", label: "Oxygen" },
    ],
    correct: "a",
    explanation: "CN⁻ forms [Fe(CN)₆]⁴⁻, which with Fe³⁺ gives Prussian blue, Fe₄[Fe(CN)₆]₃.",
  },
  {
    id: "nitric",
    format: "MCQ",
    prompt: ["Before testing a fusion extract for halogens with AgNO₃, it is boiled with dilute nitric acid to:"],
    options: [
      { id: "a", label: "Decompose any CN⁻ and S²⁻" },
      { id: "b", label: "Dissolve the silver halide" },
      { id: "c", label: "Oxidise the halide to the halogen" },
      { id: "d", label: "Neutralise the silver nitrate" },
    ],
    correct: "a",
    explanation: "HCN and H₂S boil off; otherwise AgCN or Ag₂S would precipitate and look like a halogen test.",
  },
  {
    id: "bromine",
    format: "MCQ",
    prompt: ["An extract gives a pale-yellow precipitate with AgNO₃, sparingly soluble in ammonia. The halogen is:"],
    options: [
      { id: "a", label: "Bromine" },
      { id: "b", label: "Chlorine" },
      { id: "c", label: "Iodine" },
      { id: "d", label: "Fluorine" },
    ],
    correct: "a",
    explanation: "AgCl white (soluble in ammonia), AgBr pale yellow (sparingly soluble), AgI yellow (insoluble).",
  },
  {
    id: "fusion",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): An organic compound is fused with sodium before testing for nitrogen, sulfur and halogens.", "Reason (R): These elements are covalently bonded in the compound; fusion converts them into ions."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the tests are reactions of CN⁻, S²⁻ and X⁻ in solution.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Copper oxide and sodium" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Tests for the elements" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
