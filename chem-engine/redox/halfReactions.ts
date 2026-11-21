import { isBalanced, type Equation, type Term } from "../basic-concepts/balance";
import { parseFormula } from "../basic-concepts/formula";
import { fracValue, oxidationNumbers } from "./oxidationNumber";

/**
 * Balancing redox equations by NCERT's half-reaction (ion–electron) method,
 * step by step, and the oxidation-number method's bookkeeping alongside.
 * Electrons are written "e^-" and carry charge −1 and no atoms.
 */

export const E = "e^-";
export type Medium = "acid" | "base";

export interface HalfEq {
  left: Term[];
  right: Term[];
}

export interface HalfStep {
  label: string;
  eq: HalfEq;
}

export interface HalfResult {
  eq: HalfEq;
  steps: HalfStep[];
  electrons: number;
  kind: "oxidation" | "reduction";
  /** The element whose oxidation number changes, with its values. */
  key: { element: string; from: number; to: number };
}

const lcm = (a: number, b: number): number => {
  const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
  return (a * b) / g(a, b);
};

const atoms = (formula: string) => (formula === E ? {} : parseFormula(formula).elements);
const charge = (formula: string) => (formula === E ? -1 : parseFormula(formula).charge);

function sideCount(terms: Term[], el: string) {
  return terms.reduce((t, x) => t + x.coefficient * (atoms(x.formula)[el] ?? 0), 0);
}
function sideCharge(terms: Term[]) {
  return terms.reduce((t, x) => t + x.coefficient * charge(x.formula), 0);
}
function add(terms: Term[], formula: string, n: number): Term[] {
  if (n === 0) return terms;
  const i = terms.findIndex((t) => t.formula === formula);
  if (i >= 0) return terms.map((t, k) => (k === i ? { ...t, coefficient: t.coefficient + n } : t));
  return [...terms, { formula, coefficient: n }];
}
const copy = (eq: HalfEq): HalfEq => ({ left: eq.left.map((t) => ({ ...t })), right: eq.right.map((t) => ({ ...t })) });

/** Cancel species on both sides (H₂O, H⁺, OH⁻, e⁻) and drop zero terms. */
function cancel(eq: HalfEq): HalfEq {
  let left = eq.left.map((t) => ({ ...t }));
  let right = eq.right.map((t) => ({ ...t }));
  for (const t of left) {
    const r = right.find((x) => x.formula === t.formula);
    if (r) {
      const m = Math.min(t.coefficient, r.coefficient);
      t.coefficient -= m;
      r.coefficient -= m;
    }
  }
  left = left.filter((t) => t.coefficient > 0);
  right = right.filter((t) => t.coefficient > 0);
  return { left, right };
}

/** The element whose oxidation number differs between the two forms. */
function keyElement(from: string, to: string) {
  const a = oxidationNumbers(from).elements;
  const b = oxidationNumbers(to).elements;
  for (const x of a) {
    const y = b.find((e) => e.element === x.element);
    if (y && fracValue(y.on) !== fracValue(x.on)) return { element: x.element, from: fracValue(x.on), to: fracValue(y.on) };
  }
  throw new Error(`no element changes oxidation number between ${from} and ${to}`);
}

/** Balance from → to (either direction) in acid or base, recording each step. */
export function balanceHalf(from: string, to: string, medium: Medium): HalfResult {
  const key = keyElement(from, to);
  const steps: HalfStep[] = [];
  const nFrom = atoms(from)[key.element];
  const nTo = atoms(to)[key.element];
  const L = lcm(nFrom, nTo);
  let eq: HalfEq = { left: [{ formula: from, coefficient: L / nFrom }], right: [{ formula: to, coefficient: L / nTo }] };
  steps.push({ label: `Balance ${key.element}`, eq: copy(eq) });

  const oDiff = sideCount(eq.left, "O") - sideCount(eq.right, "O");
  if (oDiff !== 0) {
    eq = oDiff > 0 ? { ...eq, right: add(eq.right, "H2O", oDiff) } : { ...eq, left: add(eq.left, "H2O", -oDiff) };
    steps.push({ label: "Balance O with H₂O", eq: copy(eq) });
  }
  const hDiff = sideCount(eq.left, "H") - sideCount(eq.right, "H");
  if (hDiff !== 0) {
    eq = hDiff > 0 ? { ...eq, right: add(eq.right, "H^+", hDiff) } : { ...eq, left: add(eq.left, "H^+", -hDiff) };
    steps.push({ label: "Balance H with H⁺", eq: copy(eq) });
  }
  const qDiff = sideCharge(eq.left) - sideCharge(eq.right);
  if (qDiff !== 0) {
    eq = qDiff > 0 ? { ...eq, left: add(eq.left, E, qDiff) } : { ...eq, right: add(eq.right, E, -qDiff) };
    steps.push({ label: "Balance charge with electrons", eq: copy(eq) });
  }
  if (medium === "base") {
    const hl = eq.left.find((t) => t.formula === "H^+")?.coefficient ?? 0;
    const hr = eq.right.find((t) => t.formula === "H^+")?.coefficient ?? 0;
    const n = hl + hr;
    if (n > 0) {
      eq = { left: add(eq.left, "OH^-", n), right: add(eq.right, "OH^-", n) };
      steps.push({ label: `In base: add ${n}OH⁻ to both sides`, eq: copy(eq) });
      const toWater = (terms: Term[]) => {
        const h = terms.find((t) => t.formula === "H^+")?.coefficient ?? 0;
        if (!h) return terms;
        return add(add(terms.filter((t) => t.formula !== "H^+"), "OH^-", -h), "H2O", h).filter((t) => t.coefficient > 0);
      };
      eq = cancel({ left: toWater(eq.left), right: toWater(eq.right) });
      steps.push({ label: "H⁺ + OH⁻ → H₂O; cancel water", eq: copy(eq) });
    }
  }
  const electrons = (eq.left.find((t) => t.formula === E)?.coefficient ?? 0) + (eq.right.find((t) => t.formula === E)?.coefficient ?? 0);
  const kind = eq.right.some((t) => t.formula === E) ? "oxidation" : "reduction";
  return { eq, steps, electrons, kind, key };
}

export interface CombineResult {
  oxidation: HalfResult;
  reduction: HalfResult;
  /** Multipliers that make the electrons equal. */
  times: { oxidation: number; reduction: number };
  equation: Equation;
  balanced: boolean;
}

/**
 * Combine an oxidant (ox → red) with a reductant (red → ox): equalise the
 * electrons, add, cancel what appears on both sides.
 */
export function combine(oxidant: { from: string; to: string }, reductant: { from: string; to: string }, medium: Medium): CombineResult {
  const reduction = balanceHalf(oxidant.from, oxidant.to, medium);
  const oxidation = balanceHalf(reductant.from, reductant.to, medium);
  const n = lcm(reduction.electrons, oxidation.electrons);
  const times = { reduction: n / reduction.electrons, oxidation: n / oxidation.electrons };
  let sum: HalfEq = { left: [], right: [] };
  for (const [h, k] of [
    [reduction, times.reduction],
    [oxidation, times.oxidation],
  ] as const) {
    for (const t of h.eq.left) sum = { ...sum, left: add(sum.left, t.formula, t.coefficient * k) };
    for (const t of h.eq.right) sum = { ...sum, right: add(sum.right, t.formula, t.coefficient * k) };
  }
  sum = cancel(sum);
  const order = (terms: Term[]) => [...terms.filter((t) => !["H^+", "OH^-", "H2O"].includes(t.formula)), ...terms.filter((t) => ["H^+", "OH^-", "H2O"].includes(t.formula))];
  const equation: Equation = { reactants: order(sum.left.filter((t) => t.formula !== E)), products: order(sum.right.filter((t) => t.formula !== E)) };
  return { oxidation, reduction, times, equation, balanced: isBalanced(equation) };
}

/** "MnO4^- + 8H^+ + 5e^- -> Mn^2+ + 4H2O" (formula notation). */
export function halfText(eq: HalfEq): string {
  const side = (ts: Term[]) => ts.map((t) => `${t.coefficient === 1 ? "" : t.coefficient}${t.formula}`).join(" + ");
  return `${side(eq.left)} -> ${side(eq.right)}`;
}
