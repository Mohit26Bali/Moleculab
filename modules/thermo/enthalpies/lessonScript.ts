import { NACL_CYCLE } from "@/chem-data/lattice";
import { COMBUSTION_KJ, SOLUTION_KJ, WATER_PHASE } from "@/chem-data/thermo";
import { bondEstimate, burnUnderCan, calorificValue, solveBornHaber, sublimation, type Fuel, type GasTerm } from "@/chem-engine/thermo/enthalpies";
import { dHFromFormation, parseThermo } from "@/chem-engine/thermo/hess";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const FUEL_LABEL: Record<Fuel, string> = { H2: "hydrogen", CH4: "methane", C2H5OH: "ethanol" };
export const OBS_GRAMS = 0.5;
export const OBS_WATER = 200;
export const OBS_DT: Record<Fuel, number> = { H2: burnUnderCan("H2", OBS_GRAMS, OBS_WATER, 2), CH4: burnUnderCan("CH4", OBS_GRAMS, OBS_WATER, 3), C2H5OH: burnUnderCan("C2H5OH", OBS_GRAMS, OBS_WATER, 4) };

export const PER_MOL = (["H2", "CH4", "C2H5OH"] as Fuel[]).map((f) => ({ label: FUEL_LABEL[f], value: -COMBUSTION_KJ[f] }));
export const PER_GRAM = (["H2", "CH4", "C2H5OH"] as Fuel[]).map((f) => ({ label: FUEL_LABEL[f], value: calorificValue(COMBUSTION_KJ[f], f) }));

/** Reactions for the bond-enthalpy estimator, each with the formation-table answer (everything a gas). */
export const BOND_REACTIONS: { id: string; label: string; reactants: GasTerm[]; products: GasTerm[]; table: string }[] = [
  { id: "ch4", label: "CH₄ + 2O₂ → CO₂ + 2H₂O", reactants: [{ formula: "CH4", n: 1 }, { formula: "O2", n: 2 }], products: [{ formula: "CO2", n: 1 }, { formula: "H2O", n: 2 }], table: "CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(g)" },
  { id: "hcl", label: "H₂ + Cl₂ → 2HCl", reactants: [{ formula: "H2", n: 1 }, { formula: "Cl2", n: 1 }], products: [{ formula: "HCl", n: 2 }], table: "H2(g) + Cl2(g) -> 2 HCl(g)" },
  { id: "nh3", label: "N₂ + 3H₂ → 2NH₃", reactants: [{ formula: "N2", n: 1 }, { formula: "H2", n: 3 }], products: [{ formula: "NH3", n: 2 }], table: "N2(g) + 3 H2(g) -> 2 NH3(g)" },
  { id: "h2o", label: "2H₂ + O₂ → 2H₂O", reactants: [{ formula: "H2", n: 2 }, { formula: "O2", n: 1 }], products: [{ formula: "H2O", n: 2 }], table: "2 H2(g) + O2(g) -> 2 H2O(g)" },
  { id: "c2h4", label: "C₂H₄ + H₂ → C₂H₆", reactants: [{ formula: "C2H4", n: 1 }, { formula: "H2", n: 1 }], products: [{ formula: "C2H6", n: 1 }], table: "C2H4(g) + H2(g) -> C2H6(g)" },
];
export const bondRow = (id: string) => {
  const r = BOND_REACTIONS.find((x) => x.id === id)!;
  return { ...r, estimate: bondEstimate(r.reactants, r.products), real: dHFromFormation(parseThermo(r.table)) };
};
export const CH4_BONDS = bondRow("ch4");

export const SUB_H = sublimation();
export const LATTICE = solveBornHaber("lattice");
/** Hydration of Na⁺ and Cl⁻ together, from ΔsolH = lattice + hydration (Hess). */
export const HYDRATION_SUM = Math.round((SOLUTION_KJ.NaCl - -NACL_CYCLE.lattice) * 10) / 10;

/** The named enthalpies, for the glossary bench. FLAG: example values from the data table and 4.1/5.3; VERIFY with the rest. */
export const GLOSSARY: { name: string; what: string; example: string }[] = [
  { name: "formation, ΔfH°", what: "1 mol of compound from its elements in their standard states", example: `C + O₂ → CO₂: −393.5` },
  { name: "combustion, ΔcH°", what: "1 mol burnt completely in oxygen", example: `CH₄: ${COMBUSTION_KJ.CH4}` },
  { name: "atomisation, ΔaH°", what: "1 mol of a substance broken into gaseous atoms", example: "½H₂ → H: +218" },
  { name: "bond dissociation", what: "1 mol of a particular bond broken, in the gas", example: "H–H: +435.8" },
  { name: "fusion, ΔfusH", what: "1 mol melted at its melting point", example: `ice: +${WATER_PHASE.fusH}` },
  { name: "vaporisation, ΔvapH", what: "1 mol boiled at its boiling point", example: `water: +${WATER_PHASE.vapH}` },
  { name: "sublimation, ΔsubH", what: "1 mol from solid straight to gas", example: `ice at 0 °C: +${SUB_H}` },
  { name: "ionisation, ΔiH", what: "1 mol of electrons removed from 1 mol of gaseous atoms", example: `Na: +${NACL_CYCLE.ionisation}` },
  { name: "electron gain, ΔegH", what: "1 mol of electrons added to 1 mol of gaseous atoms", example: `Cl: ${NACL_CYCLE.electronGain}` },
  { name: "lattice, ΔlatticeH", what: "1 mol of ionic solid separated into gaseous ions", example: `NaCl: +${NACL_CYCLE.lattice * -1}` },
  { name: "solution, ΔsolH", what: "1 mol dissolved in a large amount of solvent", example: `NH₄NO₃: +${SOLUTION_KJ.NH4NO3}` },
  { name: "dilution", what: "a solution diluted further", example: "H₂SO₄: heat out at every step" },
  { name: "neutralisation", what: "1 mol of water formed from acid and base", example: "strong + strong: −57.1" },
];

const kj = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);

export type RoundId = "fuels" | "bonds" | "phase" | "lattice" | "dilution";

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
    id: "fuels",
    title: "Which fuel is best?",
    question: "Per mole burnt, methane releases 890 kJ and hydrogen 286 kJ. Which releases more energy per gram?",
    options: [
      { id: "h2", label: "Hydrogen, by far: each mole weighs only 2 g" },
      { id: "ch4", label: "Methane: it releases more per mole" },
      { id: "same", label: "They're equal per gram" },
    ],
    correct: "h2",
    actLabel: "Compare per gram",
    watching: "Dividing by molar mass…",
    runMs: 3600,
    explanation: {
      see: `Hydrogen ${PER_GRAM[0].value.toFixed(0)} kJ g⁻¹, methane ${PER_GRAM[1].value.toFixed(1)}, ethanol ${PER_GRAM[2].value.toFixed(1)}. The can agreed in order, but every measurement fell short: much of the flame's heat warmed the air.`,
      particles: "Burning breaks C–H and H–H bonds and makes C=O and O–H bonds. Hydrogen carries no heavy carbon atoms, so almost all of its mass is fuel.",
      symbols: "Enthalpy of combustion ΔcH° is per mole; calorific value is per gram (= −ΔcH° / M). Rockets and future cars care about the second; it's why hydrogen is attractive. Glucose: 2808 kJ mol⁻¹ powers you.",
    },
  },
  {
    id: "bonds",
    title: "Counting bonds",
    question: "Estimate ΔH for CH₄ + 2O₂ → CO₂ + 2H₂O(g) from bond enthalpies: four C–H and two O=O broken; two C=O and four O–H made.",
    options: [
      { id: "near", label: `About ${kj(CH4_BONDS.estimate.dH)} kJ mol⁻¹, close to the real ${kj(CH4_BONDS.real)}` },
      { id: "pos", label: "Positive: breaking bonds always costs more" },
      { id: "exact", label: "Exactly the same as from enthalpies of formation, always" },
    ],
    correct: "near",
    actLabel: "Break and make",
    watching: "Bonds broken, then bonds made…",
    runMs: 5000,
    explanation: {
      see: `In: ${CH4_BONDS.estimate.broken} kJ to break. Out: ${CH4_BONDS.estimate.made} kJ from making. ΔH ≈ ${kj(CH4_BONDS.estimate.dH)}; from ΔfH: ${kj(CH4_BONDS.real)}.`,
      particles: "Every reaction pulls bonds apart (energy in) and forms new ones (energy out). Exothermic means the new bonds are stronger overall.",
      symbols: "ΔrH ≈ Σ(bonds broken) − Σ(bonds made), all in the gas phase. Mean bond enthalpies are averages over many molecules, so the answer is an estimate (here CO₂'s own C=O, 799, is used: the carbonyl average of 745 would give a poor answer).",
    },
  },
  {
    id: "phase",
    title: "Ice straight to vapour",
    question: `At 0 °C, ΔfusH(ice) = ${WATER_PHASE.fusH} and ΔvapH(water) = ${WATER_PHASE.vapH273} kJ mol⁻¹. What is ΔsubH for ice turning straight to vapour?`,
    options: [
      { id: "sum", label: `${SUB_H} kJ mol⁻¹: the two added` },
      { id: "diff", label: `${(WATER_PHASE.vapH273 - WATER_PHASE.fusH).toFixed(2)} kJ mol⁻¹: the difference` },
      { id: "fus", label: `${WATER_PHASE.fusH} kJ mol⁻¹: just melting` },
    ],
    correct: "sum",
    actLabel: "Two routes",
    watching: "Melt then boil, or straight up…",
    runMs: 4000,
    explanation: {
      see: "Frost on a cold morning vanishes without ever melting: sublimation. It takes as much energy as melting and boiling together.",
      particles: "Going from solid to gas breaks every hydrogen bond, whichever route.",
      symbols: `Hess's law: ΔsubH = ΔfusH + ΔvapH = ${WATER_PHASE.fusH} + ${WATER_PHASE.vapH273} = ${SUB_H} kJ mol⁻¹ (all at the same temperature).`,
    },
  },
  {
    id: "lattice",
    title: "Lattice enthalpy, measured",
    question: "No one can measure NaCl(s) → Na⁺(g) + Cl⁻(g) directly. How does the Born–Haber cycle (4.1) find it?",
    options: [
      { id: "cycle", label: "ΔfH(NaCl) equals the sum of all the steps, so the one unknown step is what's left" },
      { id: "measure", label: "By heating salt until it turns into gaseous ions" },
      { id: "guess", label: "It's estimated from the melting point" },
    ],
    correct: "cycle",
    actLabel: "Close the cycle",
    watching: "Every step but one…",
    runMs: 4500,
    explanation: {
      see: `Lattice enthalpy = −(ΔfH − Σ others) = ${(-LATTICE).toFixed(1)} kJ mol⁻¹ (table: ${-NACL_CYCLE.lattice}).`,
      particles: "Each step is measurable: subliming sodium, breaking Cl₂, ionising Na, adding an electron to Cl, and forming NaCl from the elements.",
      symbols: `And dissolving: ΔsolH = ΔlatticeH + ΔhydH. For NaCl, +${-NACL_CYCLE.lattice} + (hydration) = +${SOLUTION_KJ.NaCl}, so hydrating the two ions releases about ${(-HYDRATION_SUM).toFixed(0)} kJ mol⁻¹. The two nearly cancel: salt dissolves with almost no temperature change.`,
    },
  },
  {
    id: "dilution",
    title: "Acid into water",
    question: "Concentrated sulfuric acid is diluted step by step. Does each addition of water release heat?",
    options: [
      { id: "yes", label: "Yes, less and less as it gets more dilute" },
      { id: "first", label: "Only the first drop" },
      { id: "no", label: "No: dilution is just mixing" },
    ],
    correct: "yes",
    actLabel: "Dilute it",
    watching: "1, 2, 5, 10… moles of water",
    runMs: 5000,
    explanation: {
      see: "The heat released climbs steeply for the first few moles of water, then levels off towards about 96 kJ per mole of acid.",
      particles: "The acid's molecules ionise and get surrounded by water molecules (hydration), releasing energy; the first waters bind most strongly.",
      symbols: "Enthalpy of dilution: the extra ΔH on adding solvent to a solution. Safety: always add acid to water, slowly, so the small amount of acid meets a large heat sink; never water into acid, which can boil and spit.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "cv",
    format: "Numerical",
    prompt: ["ΔcH°(C₂H₅OH) = −1367 kJ mol⁻¹ (M = 46.07 g mol⁻¹). Its calorific value is:"],
    options: [
      { id: "a", label: "29.7 kJ g⁻¹" },
      { id: "b", label: "1367 kJ g⁻¹" },
      { id: "c", label: "62 980 kJ g⁻¹" },
      { id: "d", label: "0.034 kJ g⁻¹" },
    ],
    correct: "a",
    explanation: "1367 / 46.07 = 29.7 kJ g⁻¹.",
  },
  {
    id: "hcl",
    format: "Numerical",
    prompt: ["Bond enthalpies: H–H 436, Cl–Cl 242, H–Cl 431 kJ mol⁻¹. ΔH for H₂ + Cl₂ → 2HCl is about:"],
    options: [
      { id: "a", label: "−184 kJ" },
      { id: "b", label: "+184 kJ" },
      { id: "c", label: "−247 kJ" },
      { id: "d", label: "+247 kJ" },
    ],
    correct: "a",
    explanation: "(436 + 242) − 2 × 431 = 678 − 862 = −184 kJ.",
  },
  {
    id: "sub",
    format: "MCQ",
    prompt: ["ΔfusH = 6 kJ mol⁻¹ and ΔvapH = 45 kJ mol⁻¹ for water at 0 °C. ΔsubH is:"],
    options: [
      { id: "a", label: "51 kJ mol⁻¹" },
      { id: "b", label: "39 kJ mol⁻¹" },
      { id: "c", label: "45 kJ mol⁻¹" },
      { id: "d", label: "270 kJ mol⁻¹" },
    ],
    correct: "a",
    explanation: "Solid → liquid → gas: 6 + 45.",
  },
  {
    id: "endoAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): NH₄NO₃ dissolves endothermically.", "Reason (R): For NH₄NO₃ the lattice enthalpy is larger than the energy released by hydrating its ions."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: ΔsolH = ΔlatticeH + ΔhydH > 0.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Three flames" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The family" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
