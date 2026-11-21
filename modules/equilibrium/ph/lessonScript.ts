import { HOUSEHOLD, KA_ETHANOIC, KW_310 } from "@/chem-data/acidBase";
import { alpha, mixtureOf, naiveStrongAcidPH, neutralPH, solvePH, universalIndicator } from "@/chem-engine/equilibrium/acidBase";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";

export { HOUSEHOLD };

export const HCL = solvePH(mixtureOf([{ id: "HCl", C: 0.1 }]));
export const ETH = solvePH(mixtureOf([{ id: "CH3COOH", C: 0.1 }]));
export const ETH_ALPHA = alpha(0.1, KA_ETHANOIC).exact;

/**
 * Bubbles drawn from [H₃O⁺] on a compressed (square-root) scale, so the weak
 * acid still shows a few. FLAG: illustrative; the real rate also depends on
 * the HA molecules reacting at the metal surface, so the gap is smaller than
 * the [H₃O⁺] ratio suggests.
 */
export const fizz = (H: number) => Math.min(1, Math.sqrt(H / 0.1));

/** 0.1 M HCl diluted tenfold at a time. */
export const DILUTION = Array.from({ length: 10 }, (_, i) => {
  const C = 10 ** -(i + 1);
  return { C, exact: solvePH(mixtureOf([{ id: "HCl", C }])).pH, naive: naiveStrongAcidPH(C) };
});

export const NAOH = solvePH(mixtureOf([{ id: "NaOH", C: 0.01 }]));
export const NEUTRAL_310 = neutralPH(KW_310);

export type RoundId = "strong" | "log" | "dilute" | "kw";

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
    id: "strong",
    title: "Strong and weak",
    question: "Both tubes hold 0.10 M acid, same volume, same strip of magnesium. Why does it fizz so much faster in HCl?",
    options: [
      { id: "ions", label: "HCl is fully ionised; ethanoic acid only slightly, so it has far fewer H₃O⁺ ions" },
      { id: "conc", label: "The HCl is more concentrated" },
      { id: "cl", label: "Chloride ions attack the magnesium" },
    ],
    correct: "ions",
    actLabel: "Drop in the magnesium",
    watching: "Fizzing…",
    runMs: 4500,
    explanation: {
      see: `HCl fizzes hard; ethanoic acid gives a slow trickle of bubbles. pH ${HCL.pH.toFixed(2)} against ${ETH.pH.toFixed(2)}.`,
      particles: `Every HCl molecule gives its H⁺ to water. Only about ${(ETH_ALPHA * 100).toFixed(1)} in 100 ethanoic acid molecules do; the rest stay whole.`,
      symbols: `HCl + H₂O → H₃O⁺ + Cl⁻ (complete). CH₃COOH + H₂O ⇌ H₃O⁺ + CH₃COO⁻ (an equilibrium, Ka = 1.8 × 10⁻⁵). [H₃O⁺]: ${sci(HCL.H, 1)} against ${sci(ETH.H, 1)} mol L⁻¹. Mg + 2H₃O⁺ → Mg²⁺ + H₂ + 2H₂O.`,
    },
  },
  {
    id: "log",
    title: "A log scale",
    question: "pH = −log[H₃O⁺]. If [H₃O⁺] falls tenfold, from 0.1 to 0.01 M, what happens to the pH?",
    options: [
      { id: "up1", label: "It rises by 1, from 1 to 2" },
      { id: "down1", label: "It falls by 1" },
      { id: "up10", label: "It rises tenfold, from 1 to 10" },
    ],
    correct: "up1",
    actLabel: "Dilute tenfold, twice",
    watching: "0.1 M → 0.01 M → 0.001 M…",
    runMs: 4500,
    explanation: {
      see: "The indicator steps from red towards orange: one pH unit for every tenfold dilution.",
      particles: "Each step leaves a tenth as many H₃O⁺ ions per litre.",
      symbols: "pH = −log[H₃O⁺]: 0.1 → 1, 0.01 → 2, 0.001 → 3. Lower pH means more acidic; one unit is a factor of 10.",
    },
  },
  {
    id: "dilute",
    title: "Can an acid reach pH 8?",
    question: "Keep diluting 0.1 M HCl tenfold. The shortcut pH = −log C says 10⁻⁸ M HCl is pH 8. Is it?",
    options: [
      { id: "no", label: "No: it levels off just below 7, because water supplies H₃O⁺ too" },
      { id: "yes", label: "Yes: pH 8" },
      { id: "past", label: "It passes 7 slowly and ends near 9" },
    ],
    correct: "no",
    actLabel: "Dilute again and again",
    watching: "10⁻¹… 10⁻⁵… 10⁻⁸…",
    runMs: 6000,
    explanation: {
      see: `An acid never turns alkaline by dilution: 10⁻⁸ M HCl reads pH ${DILUTION[7].exact.toFixed(2)}, not ${DILUTION[7].naive.toFixed(0)}.`,
      particles: "Pure water already holds 10⁻⁷ M H₃O⁺ from its own ionisation. Once the acid adds less than that, water's share takes over.",
      symbols: "Charge balance: [H₃O⁺] = [Cl⁻] + [OH⁻] = C + Kw/[H₃O⁺]. For C = 10⁻⁸: [H₃O⁺] = 1.05 × 10⁻⁷, pH 6.98. The shortcut ignores water.",
    },
  },
  {
    id: "kw",
    title: "Kw, pH and pOH",
    question: "Kw = [H₃O⁺][OH⁻] = 1.0 × 10⁻¹⁴ at 298 K. In 0.010 M NaOH, what is [H₃O⁺]?",
    options: [
      { id: "e12", label: "1.0 × 10⁻¹² M, so pH 12" },
      { id: "e2", label: "1.0 × 10⁻² M" },
      { id: "zero", label: "Zero: there's no acid" },
    ],
    correct: "e12",
    actLabel: "Dip the pH meter",
    watching: "Reading…",
    runMs: 3500,
    explanation: {
      see: `The meter reads ${NAOH.pH.toFixed(2)}; universal indicator turns ${universalIndicator(NAOH.pH).name}.`,
      particles: "Even in alkali a few water molecules swap H⁺; the OH⁻ crowd keeps [H₃O⁺] tiny, but never zero.",
      symbols: `[H₃O⁺] = Kw/[OH⁻] = 10⁻¹⁴ / 10⁻² = 10⁻¹² M. pH + pOH = 14 at 298 K. Kw grows with temperature: at 310 K (body temperature) Kw ≈ 2.4 × 10⁻¹⁴, and neutral water is pH ${NEUTRAL_310.toFixed(1)}. "pH 7 is neutral" is true at 298 K only.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "baoh",
    format: "Numerical",
    prompt: ["What is the pH of 0.050 M Ba(OH)₂ at 298 K? (It is a strong base.)"],
    options: [
      { id: "a", label: "13.0" },
      { id: "b", label: "12.7" },
      { id: "c", label: "1.0" },
      { id: "d", label: "1.3" },
    ],
    correct: "a",
    explanation: "Each Ba(OH)₂ gives two OH⁻: [OH⁻] = 0.10 M, pOH = 1, pH = 14 − 1 = 13.",
  },
  {
    id: "pairs",
    format: "MCQ",
    prompt: ["In NH₃ + H₂O ⇌ NH₄⁺ + OH⁻, the conjugate acid–base pairs are:"],
    options: [
      { id: "a", label: "NH₄⁺/NH₃ and H₂O/OH⁻" },
      { id: "b", label: "NH₃/H₂O and NH₄⁺/OH⁻" },
      { id: "c", label: "NH₄⁺/OH⁻ only" },
      { id: "d", label: "There are none: NH₃ has no H⁺ to give" },
    ],
    correct: "a",
    explanation: "A pair differs by one H⁺. NH₃ accepts H⁺ to become NH₄⁺; H₂O gives H⁺ and becomes OH⁻. Here water acts as an acid.",
  },
  {
    id: "e8",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The pH of 1.0 × 10⁻⁸ M HCl is not 8.", "Reason (R): At this dilution, water's own ionisation supplies more H₃O⁺ than the acid does."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: [H₃O⁺] = 1.05 × 10⁻⁷ M, pH 6.98.",
  },
  {
    id: "strongconc",
    format: "MCQ",
    prompt: ["Which solution has the lower pH: 0.10 M CH₃COOH or 0.0010 M HCl?"],
    options: [
      { id: "a", label: "0.10 M CH₃COOH (pH ≈ 2.9 against 3.0)" },
      { id: "b", label: "0.0010 M HCl, because HCl is strong" },
      { id: "c", label: "Both are pH 3" },
      { id: "d", label: "Can't tell without Kw" },
    ],
    correct: "a",
    explanation: "Strong means fully ionised, not concentrated. 1.3 % of 0.10 M (1.3 × 10⁻³ M H₃O⁺) beats all of 0.0010 M.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A rainbow and two fizzes" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Acids, bases and pH" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
