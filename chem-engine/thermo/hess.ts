import { species } from "@/chem-data/thermo";
import { parseFormula } from "../basic-concepts/formula";

/**
 * Hess's law (NCERT XI §5.4): thermochemical equations with states, ΔrH° from
 * enthalpies of formation, combining equations, and solving for the multipliers
 * that turn given equations into a target.
 */

export interface Term {
  /** Species id with its state, e.g. "CO2(g)", "CuSO4·5H2O(s)", "Zn^2+(aq)". */
  id: string;
  n: number;
}

export interface ThermoEquation {
  reactants: Term[];
  products: Term[];
}

const STATE = /\((s|l|g|aq|graphite|diamond|rhombic)\)$/;

/** "1/2", "0.5", "2" or "" → a number. */
function coef(s: string): number {
  if (!s) return 1;
  if (s.includes("/")) {
    const [a, b] = s.split("/").map(Number);
    return a / b;
  }
  return Number(s);
}

/** Parse "C(graphite) + 1/2 O2(g) -> CO(g)". Every species needs its state. */
export function parseThermo(text: string): ThermoEquation {
  const sides = text.split(/\s*(?:->|→)\s*/);
  if (sides.length !== 2) throw new Error("Write the equation as: reactants -> products");
  const side = (s: string): Term[] =>
    s
      .trim()
      .split(/\s+\+\s+/)
      .map((t) => {
        const m = /^(\d+(?:\/\d+|\.\d+)?)?\s*(.+)$/.exec(t.trim());
        if (!m) throw new Error(`Can't read '${t}'`);
        const id = m[2].trim();
        if (!STATE.test(id)) throw new Error(`Give a state for '${id}', e.g. (g), (l), (s) or (aq)`);
        return { id, n: coef(m[1] ?? "") };
      });
  return { reactants: side(sides[0]), products: side(sides[1]) };
}

const fmtN = (n: number) => {
  if (n === 1) return "";
  const halves = Math.round(n * 2);
  if (Math.abs(n * 2 - halves) < 1e-9 && halves % 2 !== 0) return `${halves}/2 `;
  return `${Math.round(n * 1000) / 1000} `;
};

export function formatThermo(eq: ThermoEquation): string {
  const side = (ts: Term[]) => ts.map((t) => `${fmtN(t.n)}${t.id}`).join(" + ");
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}

/** Atoms and charge of one species. */
function composition(id: string): { atoms: Record<string, number>; charge: number } {
  const f = parseFormula(id.replace(STATE, ""));
  return { atoms: f.elements, charge: f.charge };
}

/** Atoms and charge balance (within rounding). */
export function isBalancedThermo(eq: ThermoEquation): boolean {
  const tally: Record<string, number> = {};
  let charge = 0;
  const add = (ts: Term[], sign: number) => {
    for (const t of ts) {
      const c = composition(t.id);
      for (const [el, k] of Object.entries(c.atoms)) tally[el] = (tally[el] ?? 0) + sign * k * t.n;
      charge += sign * c.charge * t.n;
    }
  };
  add(eq.reactants, -1);
  add(eq.products, 1);
  return Object.values(tally).every((v) => Math.abs(v) < 1e-9) && Math.abs(charge) < 1e-9;
}

/** ΔrH° = Σ n ΔfH°(products) − Σ n ΔfH°(reactants), kJ mol⁻¹. Checks the balance first. */
export function dHFromFormation(eq: ThermoEquation): number {
  if (!isBalancedThermo(eq)) throw new Error("The equation doesn't balance");
  const sum = (ts: Term[]) => ts.reduce((t, x) => t + x.n * species(x.id).dfH, 0);
  return Math.round((sum(eq.products) - sum(eq.reactants)) * 10) / 10;
}

/** Net amount of each species: products positive, reactants negative. */
export function netVector(eq: ThermoEquation): Map<string, number> {
  const v = new Map<string, number>();
  for (const t of eq.reactants) v.set(t.id, (v.get(t.id) ?? 0) - t.n);
  for (const t of eq.products) v.set(t.id, (v.get(t.id) ?? 0) + t.n);
  return v;
}

/** An equation back from a net vector (zero entries cancel and disappear). */
export function fromVector(v: Map<string, number>): ThermoEquation {
  const reactants: Term[] = [];
  const products: Term[] = [];
  for (const [id, n] of v) {
    if (Math.abs(n) < 1e-9) continue;
    (n < 0 ? reactants : products).push({ id, n: Math.abs(n) });
  }
  return { reactants, products };
}

export interface Given {
  eq: ThermoEquation;
  dH: number;
}

/** Σ kᵢ × (equation i), with ΔH = Σ kᵢ ΔHᵢ. A negative k reverses an equation. */
export function combine(givens: Given[], ks: number[]): { eq: ThermoEquation; dH: number; vector: Map<string, number> } {
  const v = new Map<string, number>();
  let dH = 0;
  givens.forEach((g, i) => {
    const k = ks[i] ?? 0;
    if (!k) return;
    for (const [id, n] of netVector(g.eq)) v.set(id, (v.get(id) ?? 0) + k * n);
    dH += k * g.dH;
  });
  return { eq: fromVector(v), dH: Math.round(dH * 10) / 10, vector: v };
}

/** Does a combined vector equal the target's (every species within rounding)? */
export function matches(v: Map<string, number>, target: ThermoEquation): boolean {
  const t = netVector(target);
  const ids = new Set([...v.keys(), ...t.keys()]);
  return [...ids].every((id) => Math.abs((v.get(id) ?? 0) - (t.get(id) ?? 0)) < 1e-9);
}

/**
 * The multipliers kᵢ with Σ kᵢ vᵢ = v_target: least squares by the normal
 * equations (Gaussian elimination), then checked exactly. Null if no
 * combination of the givens reaches the target.
 */
export function solveHess(target: ThermoEquation, givens: Given[]): number[] | null {
  const ids = [...new Set([...givens.flatMap((g) => [...netVector(g.eq).keys()]), ...netVector(target).keys()])];
  const A = ids.map((id) => givens.map((g) => netVector(g.eq).get(id) ?? 0));
  const b = ids.map((id) => netVector(target).get(id) ?? 0);
  const n = givens.length;
  // Normal equations: (AᵀA) k = Aᵀb.
  const M = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => A.reduce((s, row) => s + row[i] * row[j], 0)), A.reduce((s, row, r) => s + row[i] * b[r], 0)]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const ks = M.map((row, i) => Math.round((row[n] / row[i]) * 1e6) / 1e6);
  return matches(combine(givens, ks).vector, target) ? ks : null;
}
