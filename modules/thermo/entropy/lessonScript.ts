import { species } from "@/chem-data/thermo";
import { dSFromStandard, dStotal, waterEntropy } from "@/chem-engine/thermo/entropy";
import { dHFromFormation, parseThermo } from "@/chem-engine/thermo/hess";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { kJ } from "@/lib/thermoFormat";

export type ObserveId = "barium" | "nitrate" | "bromine";
export const OBSERVE: { id: ObserveId; label: string }[] = [
  { id: "barium", label: "Stir Ba(OH)₂·8H₂O with NH₄Cl" },
  { id: "nitrate", label: "Dissolve NH₄NO₃" },
  { id: "bromine", label: "Open the bromine jar" },
];

export const BA = parseThermo("Ba(OH)2·8H2O(s) + 2 NH4Cl(s) -> BaCl2(aq) + 2 NH3(g) + 10 H2O(l)");
export const BA_DH = dHFromFormation(BA);
export const BA_DS = dSFromStandard(BA);
export const BA_TOTAL = dStotal(BA_DS, BA_DH, 298);
export const CACO3 = parseThermo("CaCO3(s) -> CaO(s) + CO2(g)");
export const CACO3_DS = dSFromStandard(CACO3);
export const NH3_DS = dSFromStandard(parseThermo("N2(g) + 3 H2(g) -> 2 NH3(g)"));

export const PHASES = [
  { label: "ice (0 °C)", S: Math.round(waterEntropy(273.15) * 10) / 10 },
  { label: "water (25 °C)", S: species("H2O(l)").S! },
  { label: "steam (25 °C, 1 bar)", S: species("H2O(g)").S! },
];

const J = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);

/** Reactions for the ΔS calculator (all with standard entropies in the table). */
export const ENTROPY_REACTIONS = [
  "Ba(OH)2·8H2O(s) + 2 NH4Cl(s) -> BaCl2(aq) + 2 NH3(g) + 10 H2O(l)",
  "CaCO3(s) -> CaO(s) + CO2(g)",
  "N2(g) + 3 H2(g) -> 2 NH3(g)",
  "2 SO2(g) + O2(g) -> 2 SO3(g)",
  "CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)",
  "H2O(l) -> H2O(g)",
  "2 NO2(g) -> N2O4(g)",
  "Fe2O3(s) + 2 Al(s) -> Al2O3(s) + 2 Fe(s)",
  "C(diamond) -> C(graphite)",
  "2 O3(g) -> 3 O2(g)",
] as const;

export type RoundId = "count" | "phases" | "reaction" | "surroundings" | "third";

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
    id: "count",
    title: "Counting arrangements",
    question: "Four labelled particles in a box with two halves. How many arrangements put all four on the left, and how many put two on each side?",
    options: [
      { id: "1-6", label: "1 and 6" },
      { id: "1-1", label: "1 and 1: each split is one arrangement" },
      { id: "4-4", label: "4 and 4" },
    ],
    correct: "1-6",
    actLabel: "List every arrangement",
    watching: "All 16 of them…",
    runMs: 5000,
    explanation: {
      see: "16 arrangements in all: 1 with all four left, 4 with three, 6 with two each side, 4 with one, 1 with none. An even spread is the most likely split.",
      particles: "With 100 particles the even split has about 10²⁹ arrangements; all on one side still has exactly one. Particles moving at random end up spread out, and never gather back: that's the bromine.",
      symbols: "Entropy counts arrangements: S = k ln W (Boltzmann). More ways to arrange the particles, and their energy, means more entropy. NCERT calls it randomness or disorder; the count is what it means.",
    },
  },
  {
    id: "phases",
    title: "Solid, liquid, gas",
    question: "Rank ice, liquid water and steam by entropy.",
    options: [
      { id: "slg", label: "Ice < water < steam" },
      { id: "same", label: "All the same: it's the same substance" },
      { id: "gls", label: "Steam < water < ice: the hardest, densest form has the most" },
    ],
    correct: "slg",
    actLabel: "Compare them",
    watching: "Lattice, liquid, gas…",
    runMs: 4000,
    explanation: {
      see: `Ice ${PHASES[0].S}, water ${PHASES[1].S}, steam ${PHASES[2].S} J K⁻¹ mol⁻¹. The biggest jump is into the gas.`,
      particles: "In ice each molecule is stuck in its place; in the liquid, molecules slide past each other; in the gas they roam the whole container. Far more arrangements each time.",
      symbols: "S(s) < S(l) ≪ S(g). A reaction that makes gas (from solids or liquids) almost always has ΔS > 0.",
    },
  },
  {
    id: "reaction",
    title: "The freezing beaker",
    question: "Ba(OH)₂·8H₂O(s) + 2NH₄Cl(s) → BaCl₂(aq) + 2NH₃(g) + 10H₂O(l). Two solids become a solution, a gas and lots of free water. Predict the sign of ΔS.",
    options: [
      { id: "plus", label: "Large and positive" },
      { id: "minus", label: "Negative: the beaker gets colder, so more ordered" },
      { id: "zero", label: "About zero" },
    ],
    correct: "plus",
    actLabel: "Add up the entropies",
    watching: "Σ S°(products) − Σ S°(reactants)…",
    runMs: 4000,
    explanation: {
      see: `ΔrS° = ${J(BA_DS)} J K⁻¹ mol⁻¹, while ΔrH° = ${kJ(BA_DH)} kJ mol⁻¹: strongly endothermic, yet it happens on its own.`,
      particles: "Eight waters locked in each crystal are freed into the liquid, two molecules of ammonia escape as gas, and the ions spread through the solution.",
      symbols: `ΔrS° = Σ n S°(products) − Σ n S°(reactants). For limestone, CaCO₃ → CaO + CO₂: ${J(CACO3_DS)}. For N₂ + 3H₂ → 2NH₃ (4 mol of gas → 2): ${J(NH3_DS)}.`,
    },
  },
  {
    id: "surroundings",
    title: "Counting the surroundings too",
    question: `The reaction takes ${BA_DH.toFixed(1)} kJ of heat from its surroundings at 298 K. The surroundings' entropy changes by −ΔH/T. Does the total entropy (system + surroundings) rise?`,
    options: [
      { id: "yes", label: `Yes: ${J(BA_DS)} for the system beats ${J(BA_TOTAL.surr)} for the surroundings` },
      { id: "no", label: "No: an endothermic reaction always lowers the total" },
      { id: "only", label: "Only the system counts" },
    ],
    correct: "yes",
    actLabel: "Balance the books",
    watching: "System, surroundings, total…",
    runMs: 4200,
    explanation: {
      see: `ΔS_sys ${J(BA_DS)}, ΔS_surr ${J(BA_TOTAL.surr)}, ΔS_total ${J(BA_TOTAL.total)} J K⁻¹ mol⁻¹: positive.`,
      particles: "Taking heat from the surroundings slows their molecules (fewer ways to share the energy): their entropy falls. But the system gains far more.",
      symbols: "Second law: in any spontaneous change, ΔS_total = ΔS_sys + ΔS_surr > 0. ΔS_surr = −ΔH/T. Exothermic reactions help the surroundings; endothermic ones need a big ΔS_sys, or a high T.",
    },
  },
  {
    id: "third",
    title: "Where does entropy start?",
    question: "Cool a perfect crystal towards absolute zero. What happens to its entropy?",
    options: [
      { id: "zero", label: "It goes to zero: one perfect arrangement, no motion" },
      { id: "neg", label: "It goes negative" },
      { id: "const", label: "It stays at its room-temperature value" },
    ],
    correct: "zero",
    actLabel: "Heat it from 0 K",
    watching: "0 K → 400 K…",
    runMs: 5000,
    explanation: {
      see: "Water's entropy climbs from zero, jumps by 22 at melting and by 109 at boiling (J K⁻¹ mol⁻¹).",
      particles: "At 0 K a perfect crystal has exactly one arrangement: W = 1, so S = k ln 1 = 0. Warming it gives the molecules more ways to share energy.",
      symbols: "Third law: S = 0 for a perfect crystal at 0 K. So entropies, unlike enthalpies, are absolute: that's why tables give S° even for elements (O₂ 205.1), but ΔfH° = 0.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "signs",
    format: "MCQ",
    prompt: ["For which change is ΔS negative?"],
    options: [
      { id: "a", label: "2SO₂(g) + O₂(g) → 2SO₃(g)" },
      { id: "b", label: "Ice melting" },
      { id: "c", label: "CaCO₃(s) → CaO(s) + CO₂(g)" },
      { id: "d", label: "NH₄NO₃ dissolving in water" },
    ],
    correct: "a",
    explanation: "Three moles of gas become two: fewer arrangements.",
  },
  {
    id: "caco3",
    format: "Numerical",
    prompt: ["S°: CaCO₃ 92.9, CaO 39.8, CO₂ 213.7 J K⁻¹ mol⁻¹. ΔrS° for CaCO₃ → CaO + CO₂ is:"],
    options: [
      { id: "a", label: "+160.6 J K⁻¹ mol⁻¹" },
      { id: "b", label: "−160.6 J K⁻¹ mol⁻¹" },
      { id: "c", label: "+346.4 J K⁻¹ mol⁻¹" },
      { id: "d", label: "+60.6 J K⁻¹ mol⁻¹" },
    ],
    correct: "a",
    explanation: "(39.8 + 213.7) − 92.9 = 160.6.",
  },
  {
    id: "endo",
    format: "MCQ",
    prompt: ["How can an endothermic reaction be spontaneous?"],
    options: [
      { id: "a", label: "Its system's entropy rises by more than the surroundings' entropy falls (ΔH/T)" },
      { id: "b", label: "It can't; the cold pack is a trick" },
      { id: "c", label: "The surroundings' entropy rises when they lose heat" },
      { id: "d", label: "Only if it is also fast" },
    ],
    correct: "a",
    explanation: "ΔS_total = ΔS_sys − ΔH/T > 0 when ΔS_sys is large enough.",
  },
  {
    id: "thirdAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The standard entropy of O₂(g) is not zero, though its standard enthalpy of formation is.", "Reason (R): Entropies are measured from zero at 0 K (third law); enthalpies of formation are measured from the elements."],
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
  { kind: "observe", title: "Cold, and it still happens" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Entropy" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
