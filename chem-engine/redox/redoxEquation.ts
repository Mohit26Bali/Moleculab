import { parseEquation, type Equation } from "../basic-concepts/balance";
import { fracEq, fracValue, oxidationNumbers, type Frac } from "./oxidationNumber";

/**
 * What happens to each element in an equation: its oxidation numbers on each
 * side, which rise (oxidised) and which fall (reduced), and the agents.
 */

export interface ONChange {
  element: string;
  from: Frac;
  to: Frac;
  fromSpecies: string;
  toSpecies: string;
  kind: "oxidised" | "reduced";
}

export type RedoxType = "combination" | "decomposition" | "displacement" | "disproportionation" | "other" | "not redox";

export interface RedoxAnalysis {
  equation: Equation;
  changes: ONChange[];
  isRedox: boolean;
  disproportionation: boolean;
  /** Species (reactant side) containing the element that is oxidised: the reducing agent. */
  reducingAgent: string | null;
  /** Species (reactant side) containing the element that is reduced: the oxidising agent. */
  oxidisingAgent: string | null;
  type: RedoxType;
}

const isElement = (formula: string) => {
  const r = oxidationNumbers(formula);
  return r.elements.length === 1 && r.charge === 0;
};

export function analyse(input: string | Equation): RedoxAnalysis {
  const equation = typeof input === "string" ? parseEquation(input) : input;
  const side = (terms: Equation["reactants"]) => terms.map((t) => ({ formula: t.formula, ons: oxidationNumbers(t.formula).elements }));
  const left = side(equation.reactants);
  const right = side(equation.products);
  const elements = [...new Set(left.flatMap((s) => s.ons.map((e) => e.element)))];

  const changes: ONChange[] = [];
  for (const el of elements) {
    const from = left.filter((s) => s.ons.some((e) => e.element === el)).map((s) => ({ species: s.formula, on: s.ons.find((e) => e.element === el)!.on }));
    const to = right.filter((s) => s.ons.some((e) => e.element === el)).map((s) => ({ species: s.formula, on: s.ons.find((e) => e.element === el)!.on }));
    for (const t of to) {
      // An element is unchanged if any reactant already has it at this oxidation number.
      if (from.some((f) => fracEq(f.on, t.on))) continue;
      // Pair with the reactant whose value it differs from (prefer a species that isn't also unchanged elsewhere).
      const f = from.find((x) => !to.some((y) => fracEq(y.on, x.on))) ?? from[0];
      if (!f) continue;
      changes.push({ element: el, from: f.on, to: t.on, fromSpecies: f.species, toSpecies: t.species, kind: fracValue(t.on) > fracValue(f.on) ? "oxidised" : "reduced" });
    }
  }

  const isRedox = changes.length > 0;
  const ox = changes.find((c) => c.kind === "oxidised");
  const red = changes.find((c) => c.kind === "reduced");
  const disproportionation = changes.some((a) => changes.some((b) => a.element === b.element && a.kind !== b.kind && a.fromSpecies === b.fromSpecies));

  let type: RedoxType = "not redox";
  if (isRedox) {
    const nr = equation.reactants.length;
    const np = equation.products.length;
    if (disproportionation) type = "disproportionation";
    else if (np === 1 && nr >= 2) type = "combination";
    else if (nr === 1 && np >= 2) type = "decomposition";
    else if (nr === 2 && np === 2 && equation.reactants.some((t) => isElement(t.formula)) && equation.products.some((t) => isElement(t.formula))) type = "displacement";
    else type = "other";
  }

  return { equation, changes, isRedox, disproportionation, reducingAgent: ox?.fromSpecies ?? null, oxidisingAgent: red?.fromSpecies ?? null, type };
}
