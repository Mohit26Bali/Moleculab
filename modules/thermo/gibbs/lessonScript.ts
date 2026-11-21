import { WATER_PHASE } from "@/chem-data/thermo";
import { K_FESCN } from "@/chem-engine/equilibrium/thiocyanate";
import { crossover, dG, dGFromK, gibbs } from "@/chem-engine/thermo/gibbs";
import { parseThermo } from "@/chem-engine/thermo/hess";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const ICE_T = crossover(WATER_PHASE.fusH, WATER_PHASE.fusS)!;
export const ICE_HOT = dG(WATER_PHASE.fusH, WATER_PHASE.fusS, 283.15);
export const ICE_COLD = dG(WATER_PHASE.fusH, WATER_PHASE.fusS, 263.15);
export const CACO3 = gibbs(parseThermo("CaCO3(s) -> CaO(s) + CO2(g)"));
export const CACO3_T = CACO3.crossover!;
export const FESCN_DG = dGFromK(K_FESCN, 298.15);

export type ObserveId = "ice" | "kiln";
export const OBSERVE: { id: ObserveId; label: string }[] = [
  { id: "ice", label: "Ice at +10 °C and −10 °C" },
  { id: "kiln", label: "Heat the lime kiln" },
];

/** Reactions for the ΔG plotter. */
export const GIBBS_REACTIONS = [
  "CaCO3(s) -> CaO(s) + CO2(g)",
  "N2(g) + 3 H2(g) -> 2 NH3(g)",
  "H2O(l) -> H2O(g)",
  "2 O3(g) -> 3 O2(g)",
  "3 O2(g) -> 2 O3(g)",
  "2 SO2(g) + O2(g) -> 2 SO3(g)",
  "2 NO2(g) -> N2O4(g)",
  "C(diamond) -> C(graphite)",
  "Ba(OH)2·8H2O(s) + 2 NH4Cl(s) -> BaCl2(aq) + 2 NH3(g) + 10 H2O(l)",
  "Fe2O3(s) + 2 Al(s) -> Al2O3(s) + 2 Fe(s)",
] as const;

const kj = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);

export type RoundId = "ice" | "signs" | "kiln" | "k";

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
    id: "ice",
    title: "Where melting turns round",
    question: `Melting ice: ΔH = +${WATER_PHASE.fusH} kJ mol⁻¹ (bad for it) and ΔS = +${WATER_PHASE.fusS} J K⁻¹ mol⁻¹ (good for it). At what temperature do they balance?`,
    options: [
      { id: "273", label: "About 273 K: T = ΔH / ΔS" },
      { id: "0", label: "0 K" },
      { id: "298", label: "298 K: room temperature" },
    ],
    correct: "273",
    actLabel: "Plot ΔG",
    watching: "ΔG = ΔH − TΔS…",
    runMs: 4500,
    explanation: {
      see: `At +10 °C (283 K) ΔG = ${kj(ICE_HOT)} kJ mol⁻¹: ice melts. At −10 °C (263 K) ΔG = ${kj(ICE_COLD)}: melting doesn't happen; freezing does.`,
      particles: "Melting costs energy (breaking hydrogen bonds) but gains entropy (freedom). TΔS grows with temperature, so above 273 K the entropy term wins.",
      symbols: `ΔG = ΔH − TΔS. ΔG = 0 when T = ΔH/ΔS = ${WATER_PHASE.fusH * 1000} / ${WATER_PHASE.fusS} = ${ICE_T.toFixed(0)} K: the melting point. Solid and liquid are in equilibrium there.`,
    },
  },
  {
    id: "signs",
    title: "Four kinds of reaction",
    question: "Which reaction is spontaneous at every temperature?",
    options: [
      { id: "always", label: "One with ΔH < 0 and ΔS > 0" },
      { id: "both", label: "One with ΔH > 0 and ΔS > 0" },
      { id: "cold", label: "One with ΔH < 0 and ΔS < 0" },
    ],
    correct: "always",
    actLabel: "Fill the table",
    watching: "Two signs, four cases…",
    runMs: 4500,
    explanation: {
      see: "Both terms help: ΔG is negative at every T. Ozone decomposing (2O₃ → 3O₂) is one; its reverse is never spontaneous.",
      particles: "When ΔH and ΔS pull opposite ways, temperature decides: high T lets the TΔS term win, low T lets ΔH win.",
      symbols: "ΔH < 0, ΔS > 0: always. ΔH > 0, ΔS < 0: never. Both > 0: when hot (limestone). Both < 0: when cold (ammonia synthesis, only below about 460 K).",
    },
  },
  {
    id: "kiln",
    title: "The lime kiln",
    question: `CaCO₃ → CaO + CO₂: ΔH° = ${kj(CACO3.dH)} kJ mol⁻¹ and ΔS° = ${kj(CACO3.dS)} J K⁻¹ mol⁻¹. Above what temperature does limestone decompose?`,
    options: [
      { id: "right", label: `About ${Math.round(CACO3_T)} K (${Math.round(CACO3_T - 273)} °C)` },
      { id: "298", label: "It decomposes at room temperature, only slowly" },
      { id: "never", label: "Never: ΔH > 0" },
    ],
    correct: "right",
    actLabel: "Turn up the kiln",
    watching: "300 K… 900 K… 1400 K…",
    runMs: 5500,
    explanation: {
      see: `Nothing until about ${Math.round(CACO3_T - 273)} °C; then CO₂ pours out and the limewater turns milky. Kilns run hotter, about 900–1000 °C.`,
      particles: "Every CaCO₃ that breaks up releases a molecule of gas: a big entropy gain that only wins once T is large.",
      symbols: `ΔG°(298) = ${kj(CACO3.dG298)} kJ mol⁻¹ (not spontaneous). T = ΔH/ΔS = ${(CACO3.dH * 1000).toFixed(0)} / ${CACO3.dS} = ${Math.round(CACO3_T)} K. An approximation: ΔH and ΔS change a little with T.`,
    },
  },
  {
    id: "k",
    title: "ΔG° and K",
    question: `In lesson 6.5, Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺ has K ≈ ${K_FESCN}. ΔG° = −RT ln K. Is ΔG° positive or negative?`,
    options: [
      { id: "neg", label: `Negative, about ${kj(FESCN_DG)} kJ mol⁻¹: K > 1 means products are favoured` },
      { id: "pos", label: "Positive: equilibria never go to completion" },
      { id: "zero", label: "Zero: it's at equilibrium" },
    ],
    correct: "neg",
    actLabel: "Convert",
    watching: "ln K, then −RT…",
    runMs: 3600,
    explanation: {
      see: `ΔG° = −(8.314 × 298 × ln ${K_FESCN}) / 1000 = ${kj(FESCN_DG)} kJ mol⁻¹. A ΔG° of −5.7 kJ mol⁻¹ means K ≈ 10; each −5.7 more multiplies K by 10.`,
      particles: "ΔG° compares pure products with pure reactants. A mixture always has lower G than either, so a reaction stops at equilibrium, where ΔG (not ΔG°) = 0.",
      symbols: "ΔG° < 0 ⇔ K > 1; ΔG° = 0 ⇔ K = 1; ΔG° > 0 ⇔ K < 1. Unit 6 picks this up.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "dg",
    format: "Numerical",
    prompt: ["For a reaction ΔH° = −92.2 kJ mol⁻¹ and ΔS° = −198.9 J K⁻¹ mol⁻¹. ΔG° at 298 K is:"],
    options: [
      { id: "a", label: "−32.9 kJ mol⁻¹" },
      { id: "b", label: "−151.5 kJ mol⁻¹" },
      { id: "c", label: "+32.9 kJ mol⁻¹" },
      { id: "d", label: "+59 180 kJ mol⁻¹" },
    ],
    correct: "a",
    explanation: "ΔG = −92.2 − 298 × (−0.1989) = −92.2 + 59.3 = −32.9 kJ mol⁻¹ (ΔS in kJ!).",
  },
  {
    id: "cross",
    format: "Numerical",
    prompt: ["For that reaction (N₂ + 3H₂ → 2NH₃), above what temperature is it no longer spontaneous?"],
    options: [
      { id: "a", label: "About 464 K" },
      { id: "b", label: "About 298 K" },
      { id: "c", label: "About 2.16 K" },
      { id: "d", label: "It is spontaneous at all temperatures" },
    ],
    correct: "a",
    explanation: "T = ΔH/ΔS = 92 200 / 198.9 ≈ 464 K. (Industry runs hotter, for speed, at high pressure.)",
  },
  {
    id: "k",
    format: "MCQ",
    prompt: ["A reaction has ΔG° = +11.4 kJ mol⁻¹ at 298 K. Its equilibrium constant is closest to:"],
    options: [
      { id: "a", label: "0.01" },
      { id: "b", label: "100" },
      { id: "c", label: "1" },
      { id: "d", label: "−11.4" },
    ],
    correct: "a",
    explanation: "Each +5.7 kJ mol⁻¹ divides K by 10: +11.4 → K ≈ 10⁻² (K is never negative).",
  },
  {
    id: "fastAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Diamond turning into graphite is spontaneous at room temperature.", "Reason (R): A spontaneous reaction must be fast."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true (ΔG° < 0), R is false: thermodynamics says whether, not how fast. Diamonds last for ever in practice.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "It depends on the temperature" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Gibbs energy" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
