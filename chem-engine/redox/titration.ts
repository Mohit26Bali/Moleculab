import { combine, type CombineResult, type Medium } from "./halfReactions";

/**
 * A redox titration: titrant (an oxidising agent, in the burette) into a
 * measured volume of analyte (a reducing agent, in the flask). The mole ratio
 * comes from the balanced ionic equation; volumes in mL, concentrations in M.
 */
export interface Titration {
  oxidant: { from: string; to: string };
  reductant: { from: string; to: string };
  medium: Medium;
  titrantM: number;
  analyteM: number;
  analyteMl: number;
}

export interface TitrationResult {
  balanced: CombineResult;
  /** Coefficients of titrant and analyte in the balanced equation. */
  ratio: { titrant: number; analyte: number };
  endpointMl: number;
  /** Excess titrant (mol L⁻¹ in the flask) after `ml` added; 0 before the end point. */
  excessM: (ml: number) => number;
  /** Fraction of the analyte used up after `ml` added. */
  progress: (ml: number) => number;
}

export function titrate(t: Titration): TitrationResult {
  const balanced = combine(t.oxidant, t.reductant, t.medium);
  const coef = (formula: string) => balanced.equation.reactants.find((x) => x.formula === formula)?.coefficient ?? 0;
  const ratio = { titrant: coef(t.oxidant.from), analyte: coef(t.reductant.from) };
  const nAnalyte = (t.analyteM * t.analyteMl) / 1000;
  const nTitrantNeeded = (nAnalyte * ratio.titrant) / ratio.analyte;
  const endpointMl = (nTitrantNeeded / t.titrantM) * 1000;
  const excessM = (ml: number) => Math.max(0, ((ml - endpointMl) / 1000) * t.titrantM) / ((t.analyteMl + ml) / 1000);
  const progress = (ml: number) => Math.min(1, ml / endpointMl);
  return { balanced, ratio, endpointMl, excessM, progress };
}

/** Mass (g) of analyte from a titre: titre × titrant M × (analyte : titrant ratio) × molar mass. */
export function massFromTitre(titreMl: number, titrantM: number, ratio: { titrant: number; analyte: number }, molarMass: number) {
  return (titreMl / 1000) * titrantM * (ratio.analyte / ratio.titrant) * molarMass;
}
