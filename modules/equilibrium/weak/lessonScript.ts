import { KA_ETHANOIC, KB_AMMONIA, KW_298 } from "@/chem-data/acidBase";
import { weakSolution } from "@/chem-engine/equilibrium/acidBase";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export const ACID_C = 0.1;
export const E01 = weakSolution("acid", KA_ETHANOIC, ACID_C);
export const DILUTIONS = [0.1, 0.01, 0.001];
export const DILUTE = DILUTIONS.map((C) => ({ C, ...weakSolution("acid", KA_ETHANOIC, C) }));

/** Sodium ethanoate added to 0.10 M ethanoic acid, mol L⁻¹. */
export const SALT_STEPS = [0, 0.01, 0.05, 0.1];
export const SALTED = SALT_STEPS.map((S) => ({ S, ...weakSolution("acid", KA_ETHANOIC, ACID_C, S) }));

/** Dilute ammonia, then NH₄Cl to 1.0 M (solid dissolved, volume unchanged). */
export const NH3_C = 0.1;
export const NH4CL_S = 1.0;
export const NH3 = weakSolution("base", KB_AMMONIA, NH3_C);
export const NH3_SALT = weakSolution("base", KB_AMMONIA, NH3_C, NH4CL_S);
export const KA_NH4 = KW_298 / KB_AMMONIA;


const pct = (a: number) => `${(a * 100).toFixed(2)} %`;

export type RoundId = "estimate" | "dilute" | "commonIon" | "base";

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
    id: "estimate",
    title: "How much ionises?",
    question: "Ka for ethanoic acid is 1.8 × 10⁻⁵. In 0.10 M acid, about what fraction (α) of the molecules ionise, and what is the pH?",
    options: [
      { id: "small", label: "α ≈ 1.3 %, pH ≈ 2.9" },
      { id: "half", label: "α ≈ 50 %, pH ≈ 1.3" },
      { id: "all", label: "α = 100 %, pH = 1.0" },
    ],
    correct: "small",
    actLabel: "Measure it",
    watching: "Reaching equilibrium…",
    runMs: 3500,
    explanation: {
      see: `Methyl orange is red; the meter reads ${E01.pH.toFixed(2)}.`,
      particles: `About 1 molecule in 75 has given its H⁺ to water at any moment (α = ${pct(E01.alphaExact)}); molecules keep ionising and re-forming.`,
      symbols: `CH₃COOH ⇌ H⁺ + CH₃COO⁻: C(1 − α), Cα, Cα. Ka = Cα²/(1 − α) ≈ Cα², so α ≈ √(Ka/C) = ${pct(E01.alphaApprox)}, [H⁺] = Cα, pH = ½(pKa − log C) = ${E01.approxPH.toFixed(2)}. Exact: ${E01.pH.toFixed(2)}.`,
    },
  },
  {
    id: "dilute",
    title: "Dilute it",
    question: "Dilute the ethanoic acid from 0.10 M to 0.0010 M. Does the fraction ionised (α) go up or down?",
    options: [
      { id: "up", label: "Up: in more water, the ions find each other less often" },
      { id: "down", label: "Down: there's less acid" },
      { id: "same", label: "It stays the same: α is fixed by Ka" },
    ],
    correct: "up",
    actLabel: "Dilute tenfold, twice",
    watching: "0.10 M… 0.010 M… 0.0010 M…",
    runMs: 5000,
    explanation: {
      see: `α grows from ${pct(DILUTE[0].alphaExact)} to ${pct(DILUTE[2].alphaExact)}, yet the pH still rises (to ${DILUTE[2].pH.toFixed(2)}): there's less acid altogether.`,
      particles: "Ionising makes two particles from one. Diluting spreads them out, so recombination slows and more stay apart.",
      symbols: `Ostwald's dilution law: α ≈ √(Ka/C), so α rises √10 ≈ 3.2 times for each tenfold dilution. At 0.0010 M the shortcut says ${pct(DILUTE[2].alphaApprox)} against exact ${pct(DILUTE[2].alphaExact)}: (1 − α) ≈ 1 is wearing thin. Very dilute, √(Ka/C) passes 100 %, which is impossible.`,
    },
  },
  {
    id: "commonIon",
    title: "Add the salt",
    question: "Stir solid sodium ethanoate into the 0.10 M ethanoic acid with methyl orange. The red turns orange, then yellow. Why?",
    options: [
      { id: "common", label: "The extra CH₃COO⁻ pushes CH₃COOH ⇌ H⁺ + CH₃COO⁻ back, so [H⁺] falls" },
      { id: "base", label: "Sodium ethanoate is a strong base and neutralises the acid" },
      { id: "dilute", label: "The salt dilutes the acid" },
    ],
    correct: "common",
    actLabel: "Stir in the salt",
    watching: "Adding CH₃COONa…",
    runMs: 5000,
    explanation: {
      see: `pH ${SALTED[0].pH.toFixed(2)} → ${SALTED[3].pH.toFixed(2)} by 0.10 M of salt: methyl orange turns yellow above about 4.4.`,
      particles: `The ethanoate ions grab H⁺ back. Ionised fraction of the acid: ${pct(SALTED[0].alphaExact)} → ${pct(SALTED[3].alphaExact)}.`,
      symbols: "Ka = [H⁺][CH₃COO⁻]/[CH₃COOH], so [H⁺] = Ka × [acid]/[salt]. Equal acid and salt: [H⁺] = Ka, pH = pKa = 4.74. This is the common-ion effect (Le Chatelier on an ionic equilibrium).",
    },
  },
  {
    id: "base",
    title: "The same for a base",
    question: "Dilute ammonia with phenolphthalein is pink. Stir in solid NH₄Cl. What happens?",
    options: [
      { id: "fade", label: "The pink fades: NH₄⁺ pushes NH₃ + H₂O ⇌ NH₄⁺ + OH⁻ back, so [OH⁻] falls" },
      { id: "deeper", label: "It turns deeper pink" },
      { id: "none", label: "Nothing: NH₄Cl is a neutral salt" },
    ],
    correct: "fade",
    actLabel: "Stir in NH₄Cl",
    watching: "Adding NH₄Cl…",
    runMs: 4500,
    explanation: {
      see: `pH ${NH3.pH.toFixed(2)} → ${NH3_SALT.pH.toFixed(2)}: phenolphthalein is pink above about 10, colourless below about 8.3, so the pink almost disappears (Practical C.2).`,
      particles: "NH₄⁺ is the common ion. It also gives H⁺ to water a little: it is ammonia's conjugate acid.",
      symbols: `Kb(NH₃) = 1.8 × 10⁻⁵; Ka(NH₄⁺) = Kw/Kb = ${sci(KA_NH4, 1)}. For any conjugate pair Ka × Kb = Kw, so the weaker the acid, the stronger its conjugate base. Polybasic acids ionise in steps, each weaker: H₂CO₃ Ka1 = 4.3 × 10⁻⁷, Ka2 = 4.7 × 10⁻¹¹.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "hcooh",
    format: "Numerical",
    prompt: ["Methanoic acid has Ka = 1.8 × 10⁻⁴. For a 0.050 M solution, α and pH are about:"],
    options: [
      { id: "a", label: "α = 6.0 %, pH = 2.52" },
      { id: "b", label: "α = 0.36 %, pH = 3.74" },
      { id: "c", label: "α = 6.0 %, pH = 1.30" },
      { id: "d", label: "α = 60 %, pH = 1.52" },
    ],
    correct: "a",
    explanation: "α ≈ √(1.8 × 10⁻⁴ / 0.050) = 0.060; [H⁺] = Cα = 3.0 × 10⁻³ M, pH = 2.52.",
  },
  {
    id: "ostwald",
    format: "MCQ",
    prompt: ["A weak acid is diluted 100 times. Its degree of ionisation α:"],
    options: [
      { id: "a", label: "Rises about 10 times (α ∝ 1/√C)" },
      { id: "b", label: "Rises 100 times" },
      { id: "c", label: "Falls 10 times" },
      { id: "d", label: "Stays the same" },
    ],
    correct: "a",
    explanation: "α ≈ √(Ka/C): C falls 100 times, α rises √100 = 10 times (while it stays well below 1).",
  },
  {
    id: "buffer",
    format: "Numerical",
    prompt: ["A solution is 0.10 M in CH₃COOH and 0.20 M in CH₃COONa (Ka = 1.8 × 10⁻⁵). [H⁺] is:"],
    options: [
      { id: "a", label: "9.0 × 10⁻⁶ M" },
      { id: "b", label: "1.3 × 10⁻³ M" },
      { id: "c", label: "3.6 × 10⁻⁵ M" },
      { id: "d", label: "1.8 × 10⁻⁵ M" },
    ],
    correct: "a",
    explanation: "[H⁺] = Ka × [acid]/[salt] = 1.8 × 10⁻⁵ × 0.10/0.20 = 9.0 × 10⁻⁶ M (pH 5.05).",
  },
  {
    id: "kakb",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The weaker an acid, the stronger its conjugate base.", "Reason (R): For a conjugate acid–base pair, Ka × Kb = Kw."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: Kb = Kw/Ka grows as Ka shrinks. CN⁻ (from HCN, Ka 4.9 × 10⁻¹⁰) is a much stronger base than Cl⁻.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Two colour changes" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Weak acids, weak bases" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
