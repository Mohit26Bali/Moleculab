import { C_WATER, NEUTRALISATION_KJ } from "@/chem-data/thermo";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { dHfromdU, dUfromdH, deltaNg, gasVolumeL } from "@/chem-engine/thermo/firstLaw";
import { R } from "@/chem-engine/thermo/gibbs";
import { dHFromFormation, parseThermo } from "@/chem-engine/thermo/hess";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** A reaction on the syringe bench: the solid that's weighed out, and the gas it gives. */
export interface SyringeReaction {
  id: string;
  label: string;
  equation: string;
  solid: string;
  gas: string | null;
  dH: number;
}

const fromTable = (id: string, label: string, equation: string, solid: string, gas: string | null): SyringeReaction => ({ id, label, equation, solid, gas, dH: dHFromFormation(parseThermo(equation)) });

export const SYRINGE_REACTIONS: SyringeReaction[] = [
  fromTable("zn", "Zinc + acid", "Zn(s) + 2 H^+(aq) -> Zn^2+(aq) + H2(g)", "Zn", "H₂"),
  fromTable("mg", "Magnesium + acid", "Mg(s) + 2 H^+(aq) -> Mg^2+(aq) + H2(g)", "Mg", "H₂"),
  fromTable("caco3", "Marble chips + acid", "CaCO3(s) + 2 H^+(aq) -> Ca^2+(aq) + CO2(g) + H2O(l)", "CaCO3", "CO₂"),
  { id: "neut", label: "Neutralisation (no gas)", equation: "H^+(aq) + OH^-(aq) -> H2O(l)", solid: "NaOH", gas: null, dH: NEUTRALISATION_KJ.HCl.dH },
];

export const ACID_G = 50;

/** One syringe run: `grams` of the solid in 50 g of acid at 298 K and 1 bar. */
export function syringeRun(r: SyringeReaction, grams: number) {
  const n = grams / molarMass(r.solid);
  const dng = r.gas ? deltaNg(parseThermo(r.equation)) : 0;
  const dU = dUfromdH(r.dH, dng);
  const volumeMl = r.gas ? gasVolumeL(n * dng) * 1000 : 0;
  const qp = -r.dH * n * 1000;
  const qv = -dU * n * 1000;
  const work = -(n * dng * R * 298.15);
  return { n, dng, dU, volumeMl, qp, qv, work, dTp: qp / (ACID_G * C_WATER), dTv: qv / (ACID_G * C_WATER) };
}

export const ZN = SYRINGE_REACTIONS[0];
export const ZN_RUN = syringeRun(ZN, 0.26);
export const CYANAMIDE = parseThermo("NH2CN(s) + 3/2 O2(g) -> N2(g) + CO2(g) + H2O(l)");
export const CYANAMIDE_DU = -742.7;
export const CYANAMIDE_DH = dHfromdU(CYANAMIDE_DU, deltaNg(CYANAMIDE));

const f = (x: number, d = 1) => (x < 0 ? `−${(-x).toFixed(d)}` : x.toFixed(d));

export type RoundId = "work" | "signs" | "dhdu" | "expansion";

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
    id: "work",
    title: "Where did the energy go?",
    question: `0.26 g of zinc in acid releases the same chemical energy in both flasks. The sealed one ends ${f(ZN_RUN.dTv, 2)} °C warmer, the syringe one only ${f(ZN_RUN.dTp, 2)} °C. Where did the difference go?`,
    options: [
      { id: "work", label: "Into pushing the plunger and the air back: work done by the gas" },
      { id: "lost", label: "It was destroyed" },
      { id: "syringe", label: "The syringe absorbed it as heat" },
    ],
    correct: "work",
    actLabel: "Run both flasks",
    watching: "Hydrogen fills the syringe…",
    runMs: 5000,
    explanation: {
      see: `The syringe collects ${Math.round(ZN_RUN.volumeMl)} mL of hydrogen. Pushing back 1 bar through that volume takes ${f(-ZN_RUN.work, 1)} J: exactly the heat the syringe flask is missing (${f(ZN_RUN.qv - ZN_RUN.qp, 1)} J).`,
      particles: "Gas molecules hit the plunger and push it out against the atmosphere: some of the reaction's energy leaves as work instead of heat.",
      symbols: `w = −p ΔV = −Δn_g RT. Per mole of zinc: −(1)(8.314)(298) = −2.48 kJ. Energy is conserved: it just leaves by two routes, heat and work.`,
    },
  },
  {
    id: "signs",
    title: "Signs",
    question: "A gas in a cylinder is compressed: 50 J of work is done on it, and it gives out 20 J of heat. What is ΔU?",
    options: [
      { id: "30", label: "+30 J" },
      { id: "70", label: "+70 J" },
      { id: "m30", label: "−30 J" },
    ],
    correct: "30",
    actLabel: "Push the piston",
    watching: "Work in, heat out…",
    runMs: 3600,
    explanation: {
      see: "The gas is squeezed (energy in as work) and warms, then loses some heat to the cylinder walls (energy out).",
      particles: "Pushing the piston speeds the molecules up; heat leaking out slows some of them. Net: they end with 30 J more energy.",
      symbols: "First law: ΔU = q + w, counting everything into the system as positive (IUPAC, NCERT). q = −20 J, w = +50 J, so ΔU = +30 J. (Older physics books write ΔU = q − w, with w the work done by the gas: same physics, different sign.)",
    },
  },
  {
    id: "dhdu",
    title: "ΔU or ΔH?",
    question: "A sealed steel 'bomb' calorimeter keeps the volume fixed; an open coffee cup keeps the pressure fixed. Which measures ΔH?",
    options: [
      { id: "cup", label: "The coffee cup: heat at constant pressure is ΔH" },
      { id: "bomb", label: "The bomb: it's more accurate" },
      { id: "both", label: "Both: ΔU and ΔH are the same thing" },
    ],
    correct: "cup",
    actLabel: "Compare them",
    watching: "Constant V, then constant p…",
    runMs: 4000,
    explanation: {
      see: `For zinc and acid: ΔH = ${f(ZN.dH)} kJ mol⁻¹, ΔU = ${f(ZN_RUN.dU)}. NCERT's cyanamide, burnt in a bomb: ΔU = ${f(CYANAMIDE_DU)}, so ΔH = ${f(CYANAMIDE_DH)} kJ mol⁻¹. (NCERT's answer key says −743.9: its printed equation writes cyanamide as a gas, which makes Δn_g = −½. Cyanamide is a solid at 298 K, as the question says, so Δn_g = +½.)`,
      particles: "At constant volume no expansion work is possible, so all the energy change shows as heat: q_V = ΔU. At constant pressure some goes into pushing back the atmosphere: q_p = ΔH.",
      symbols: "H = U + pV, so ΔH = ΔU + Δn_g RT (Δn_g = moles of gas made − used). For reactions of solids and liquids alone, ΔH ≈ ΔU.",
    },
  },
  {
    id: "expansion",
    title: "Into a vacuum",
    question: "A gas expands into a vacuum (nothing to push against). How much work does it do?",
    options: [
      { id: "zero", label: "None: p_ext = 0, so w = 0" },
      { id: "max", label: "The most possible: nothing resists it" },
      { id: "same", label: "The same as against 1 bar" },
    ],
    correct: "zero",
    actLabel: "Compare expansions",
    watching: "Free, one step, two steps, reversible…",
    runMs: 6000,
    explanation: {
      see: "Free: no area, no work. One step against the final pressure: one rectangle. More steps: more area. Reversible (infinitely many tiny steps): the whole area under the curve, the most work possible.",
      particles: "Work needs something to push against. The harder the gas has to push, all the way, the more energy it hands over.",
      symbols: "w = −p_ext ΔV for each step; reversible isothermal: w = −nRT ln(V₂/V₁). Work depends on the path: it isn't a state function (5.1).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "compress",
    format: "MCQ",
    prompt: ["A gas is compressed by a piston. With IUPAC's convention, the work w is:"],
    options: [
      { id: "a", label: "Positive: work is done on the system" },
      { id: "b", label: "Negative: the volume decreases" },
      { id: "c", label: "Zero: no heat flows" },
      { id: "d", label: "Positive only if the gas warms" },
    ],
    correct: "a",
    explanation: "w = −p_ext ΔV, and ΔV < 0, so w > 0.",
  },
  {
    id: "dng",
    format: "Numerical",
    prompt: ["For 2H₂(g) + O₂(g) → 2H₂O(l) at 298 K, ΔH − ΔU is:"],
    options: [
      { id: "a", label: "−7.4 kJ" },
      { id: "b", label: "+7.4 kJ" },
      { id: "c", label: "−2.5 kJ" },
      { id: "d", label: "0" },
    ],
    correct: "a",
    explanation: "Δn_g = 0 − 3 = −3: ΔH − ΔU = −3 × 8.314 × 298 / 1000 = −7.4 kJ.",
  },
  {
    id: "bomb",
    format: "MCQ",
    prompt: ["Which quantity does a bomb calorimeter measure directly?"],
    options: [
      { id: "a", label: "ΔU, because the volume is constant" },
      { id: "b", label: "ΔH, because the pressure is constant" },
      { id: "c", label: "ΔG" },
      { id: "d", label: "The work done" },
    ],
    correct: "a",
    explanation: "q_V = ΔU.",
  },
  {
    id: "freeAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): When an ideal gas expands into a vacuum, no work is done.", "Reason (R): Work done in expansion is −p_ext ΔV, and p_ext is zero."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Two flasks" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The first law" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
