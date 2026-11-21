import { parseFormula, type ParsedFormula } from "./formula";

/**
 * Balancing chemical equations exactly.
 *
 * Each element (and the charge, if any species is charged) gives one
 * conservation equation; the coefficients are the null space of that matrix,
 * found by Gaussian elimination over exact fractions (BigInt), then scaled to
 * the smallest positive whole numbers.
 */

export interface Term {
  formula: string;
  coefficient: number;
}

export interface Equation {
  reactants: Term[];
  products: Term[];
}

export type BalanceResult = { ok: true; equation: Equation } | { ok: false; reason: "not-unique" | "impossible"; message: string };

// ── exact fractions ──
interface Frac {
  n: bigint;
  d: bigint;
}
const ZERO = BigInt(0);
const ONE = BigInt(1);
const abs = (x: bigint) => (x < ZERO ? -x : x);
function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}
function frac(n: bigint, d: bigint = ONE): Frac {
  if (d < ZERO) [n, d] = [-n, -d];
  const g = gcd(n, d) || ONE;
  return { n: n / g, d: d / g };
}
const sub = (a: Frac, b: Frac) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
const div = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);
const isZero = (a: Frac) => a.n === ZERO;

/** Splits "2Mg + O2 -> 2MgO" into terms. Species are separated by " + " (spaces required, so "H+" stays a charge). */
export function parseEquation(text: string): Equation {
  const sides = text.split(/\s*(?:->|→|=|⟶)\s*/);
  if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim()) throw new Error("Write the equation as: reactants -> products");
  const side = (s: string): Term[] =>
    s
      .trim()
      .split(/\s+\+\s+/)
      .map((raw) => {
        const m = raw.trim().match(/^(\d+)\s*(.+)$/);
        return m ? { coefficient: Number(m[1]), formula: m[2] } : { coefficient: 1, formula: raw.trim() };
      });
  return { reactants: side(sides[0]), products: side(sides[1]) };
}

export function balanceEquation(input: Equation | string): BalanceResult {
  const eq = typeof input === "string" ? parseEquation(input) : input;
  const species = [...eq.reactants, ...eq.products];
  const parsed: ParsedFormula[] = species.map((t) => parseFormula(t.formula));
  const sign = species.map((_, i) => (i < eq.reactants.length ? 1 : -1));

  const elements = [...new Set(parsed.flatMap((p) => Object.keys(p.elements)))];
  const rows: Frac[][] = elements.map((el) => parsed.map((p, j) => frac(BigInt((p.elements[el] ?? 0) * sign[j]))));
  if (parsed.some((p) => p.charge !== 0)) rows.push(parsed.map((p, j) => frac(BigInt(p.charge * sign[j]))));

  // Reduced row echelon form.
  const cols = species.length;
  const pivotCols: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows.length; c++) {
    const pr = rows.findIndex((row, i) => i >= r && !isZero(row[c]));
    if (pr === -1) continue;
    [rows[r], rows[pr]] = [rows[pr], rows[r]];
    const pv = rows[r][c];
    rows[r] = rows[r].map((x) => div(x, pv));
    for (let i = 0; i < rows.length; i++) {
      if (i !== r && !isZero(rows[i][c])) {
        const f = rows[i][c];
        rows[i] = rows[i].map((x, k) => sub(x, mul(f, rows[r][k])));
      }
    }
    pivotCols.push(c);
    r++;
  }

  const free = Array.from({ length: cols }, (_, c) => c).filter((c) => !pivotCols.includes(c));
  if (free.length === 0) return { ok: false, reason: "impossible", message: "This can't be balanced: the atoms on the two sides can't be made to match." };
  if (free.length > 1)
    return {
      ok: false,
      reason: "not-unique",
      message: "This hides more than one independent reaction, so there's more than one way to balance it. Split it into separate equations.",
    };

  // One free column: set it to 1 and read the pivots.
  const f = free[0];
  const solution: Frac[] = Array.from({ length: cols }, () => frac(ZERO));
  solution[f] = frac(ONE);
  pivotCols.forEach((c, i) => {
    solution[c] = frac(-rows[i][f].n, rows[i][f].d);
  });

  const lcm = solution.reduce((acc, x) => (acc * x.d) / gcd(acc, x.d), ONE);
  let ints = solution.map((x) => (x.n * lcm) / x.d);
  if (ints.every((x) => x <= ZERO)) ints = ints.map((x) => -x);
  if (ints.some((x) => x <= ZERO)) return { ok: false, reason: "impossible", message: "This can't be balanced with positive amounts of every substance." };
  const g = ints.reduce((a, b) => gcd(a, b));
  const coeffs = ints.map((x) => Number(x / g));

  return {
    ok: true,
    equation: {
      reactants: eq.reactants.map((t, i) => ({ formula: t.formula, coefficient: coeffs[i] })),
      products: eq.products.map((t, i) => ({ formula: t.formula, coefficient: coeffs[eq.reactants.length + i] })),
    },
  };
}

/** Atom (and charge) totals on each side, for an atom counter. */
export function atomTally(eq: Equation): { element: string; left: number; right: number }[] {
  const count = (terms: Term[]) => {
    const totals: Record<string, number> = {};
    let charge = 0;
    for (const t of terms) {
      const p = parseFormula(t.formula);
      for (const [el, n] of Object.entries(p.elements)) totals[el] = (totals[el] ?? 0) + n * t.coefficient;
      charge += p.charge * t.coefficient;
    }
    return { totals, charge };
  };
  const L = count(eq.reactants);
  const R = count(eq.products);
  const elements = [...new Set([...Object.keys(L.totals), ...Object.keys(R.totals)])];
  const rows = elements.map((element) => ({ element, left: L.totals[element] ?? 0, right: R.totals[element] ?? 0 }));
  if (L.charge !== 0 || R.charge !== 0) rows.push({ element: "charge", left: L.charge, right: R.charge });
  return rows;
}

/** Every element (and the charge) matches on both sides. */
export function isBalanced(eq: Equation): boolean {
  return atomTally(eq).every((r) => r.left === r.right);
}

/** The coefficients share no common factor (2, 1, 2 rather than 4, 2, 4). */
export function isSimplest(eq: Equation): boolean {
  const cs = [...eq.reactants, ...eq.products].map((t) => t.coefficient);
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  return cs.reduce(gcd) === 1;
}
