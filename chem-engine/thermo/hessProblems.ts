import { COMBUSTION_KJ, SOLUTION_KJ } from "@/chem-data/thermo";
import { dHFromFormation, parseThermo, type Given, type ThermoEquation } from "./hess";

/** A Hess's-law problem: given equations (with ΔH) and a target to reach. */
export interface HessProblem {
  id: string;
  title: string;
  target: ThermoEquation;
  givens: Given[];
  /** Where the given ΔH values come from. */
  note: string;
}

const g = (text: string, dH: number): Given => ({ eq: parseThermo(text), dH });
/** A given whose ΔH is worked from the formation table, so every problem is self-consistent. */
const gf = (text: string): Given => ({ eq: parseThermo(text), dH: dHFromFormation(parseThermo(text)) });

export const HESS_PROBLEMS: HessProblem[] = [
  {
    id: "co",
    title: "Carbon to carbon monoxide",
    target: parseThermo("C(graphite) + 1/2 O2(g) -> CO(g)"),
    givens: [g("C(graphite) + O2(g) -> CO2(g)", COMBUSTION_KJ["C(graphite)"]), g("CO(g) + 1/2 O2(g) -> CO2(g)", COMBUSTION_KJ.CO)],
    note: "Enthalpies of combustion of carbon and of carbon monoxide.",
  },
  {
    id: "cuso4",
    title: "Hydrating copper sulfate",
    target: parseThermo("CuSO4(s) + 5 H2O(l) -> CuSO4·5H2O(s)"),
    givens: [g("CuSO4(s) -> CuSO4(aq)", SOLUTION_KJ.CuSO4), g("CuSO4·5H2O(s) -> CuSO4(aq) + 5 H2O(l)", SOLUTION_KJ["CuSO4·5H2O"])],
    note: "Both dissolvings measured in a calorimeter (5.3).",
  },
  {
    id: "ch4",
    title: "Forming methane",
    target: parseThermo("C(graphite) + 2 H2(g) -> CH4(g)"),
    givens: [g("C(graphite) + O2(g) -> CO2(g)", COMBUSTION_KJ["C(graphite)"]), g("H2(g) + 1/2 O2(g) -> H2O(l)", COMBUSTION_KJ.H2), g("CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)", COMBUSTION_KJ.CH4)],
    note: "Three enthalpies of combustion (NCERT's style of problem).",
  },
  {
    id: "ethanol",
    title: "Forming ethanol",
    target: parseThermo("2 C(graphite) + 3 H2(g) + 1/2 O2(g) -> C2H5OH(l)"),
    givens: [g("C(graphite) + O2(g) -> CO2(g)", COMBUSTION_KJ["C(graphite)"]), g("H2(g) + 1/2 O2(g) -> H2O(l)", COMBUSTION_KJ.H2), g("C2H5OH(l) + 3 O2(g) -> 2 CO2(g) + 3 H2O(l)", COMBUSTION_KJ.C2H5OH)],
    note: "Enthalpies of combustion; ethanol's from a data book.",
  },
  {
    id: "hydrogenation",
    title: "Hydrogenating ethene",
    target: parseThermo("C2H4(g) + H2(g) -> C2H6(g)"),
    givens: [gf("C2H4(g) + 3 O2(g) -> 2 CO2(g) + 2 H2O(l)"), g("H2(g) + 1/2 O2(g) -> H2O(l)", COMBUSTION_KJ.H2), gf("C2H6(g) + 7/2 O2(g) -> 2 CO2(g) + 3 H2O(l)")],
    note: "Combustion enthalpies of ethene and ethane worked from the formation table.",
  },
];

export const hessProblem = (id: string) => {
  const p = HESS_PROBLEMS.find((x) => x.id === id);
  if (!p) throw new Error(`No Hess problem '${id}'`);
  return p;
};

/** Reactions for the ΔrH° calculator, all within the formation table. */
export const FORMATION_REACTIONS = [
  "Fe2O3(s) + 2 Al(s) -> Al2O3(s) + 2 Fe(s)",
  "CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)",
  "CaCO3(s) -> CaO(s) + CO2(g)",
  "N2(g) + 3 H2(g) -> 2 NH3(g)",
  "2 SO2(g) + O2(g) -> 2 SO3(g)",
  "C2H5OH(l) + 3 O2(g) -> 2 CO2(g) + 3 H2O(l)",
  "2 NO2(g) -> N2O4(g)",
  "Zn(s) + 2 H^+(aq) -> Zn^2+(aq) + H2(g)",
  "Mg(s) + 2 H^+(aq) -> Mg^2+(aq) + H2(g)",
  "C(diamond) -> C(graphite)",
  "C6H12O6(s) + 6 O2(g) -> 6 CO2(g) + 6 H2O(l)",
] as const;
