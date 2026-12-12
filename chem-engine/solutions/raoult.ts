/**
 * Raoult's law for a solution of two volatile liquids (NCERT XII 1.4.1) and
 * its failures (1.5.2).
 *
 * Component 1 and 2 as NCERT numbers them; pressures in any one unit.
 */

function fraction(name: string, x: number) {
  if (!(x >= 0 && x <= 1) || !Number.isFinite(x)) throw new RangeError(`${name} must be between 0 and 1`);
}
function positive(name: string, x: number) {
  if (!(x > 0) || !Number.isFinite(x)) throw new RangeError(`${name} must be a positive number`);
}

export interface Vapour {
  /** Partial pressures p₁ = x₁p₁°, p₂ = x₂p₂° (eq. 1.12–1.13). */
  p1: number;
  p2: number;
  /** p_total = p₁ + p₂ (Dalton, eq. 1.14). */
  total: number;
  /** Mole fractions in the vapour, yᵢ = pᵢ/p_total (eq. 1.17–1.19). */
  y1: number;
  y2: number;
}

/** An ideal solution with mole fraction x2 of component 2. */
export function raoult(x2: number, p1o: number, p2o: number): Vapour {
  fraction("x₂", x2);
  positive("p₁°", p1o);
  positive("p₂°", p2o);
  const p1 = (1 - x2) * p1o;
  const p2 = x2 * p2o;
  const total = p1 + p2;
  return { p1, p2, total, y1: p1 / total, y2: p2 / total };
}

/** The liquid composition x₂ that gives a total vapour pressure (eq. 1.16 solved for x₂). */
export function x2ForTotal(total: number, p1o: number, p2o: number): number {
  positive("p₁°", p1o);
  positive("p₂°", p2o);
  if (p1o === p2o) throw new RangeError("With equal pure vapour pressures every composition gives the same total");
  const x2 = (total - p1o) / (p2o - p1o);
  if (!(x2 >= -1e-12 && x2 <= 1 + 1e-12)) throw new RangeError("No mixture of these two liquids has that total vapour pressure");
  return Math.min(1, Math.max(0, x2));
}

/**
 * A non-ideal solution, one-parameter Margules model (an illustration, not
 * NCERT's: it gives the shapes of Fig. 1.6). γ₁ = exp(A x₂²), γ₂ = exp(A x₁²).
 * A > 0: A–B attractions weaker than A–A and B–B (positive deviation);
 * A < 0: stronger (negative deviation); A = 0: ideal.
 */
export function margules(x2: number, p1o: number, p2o: number, A: number): Vapour {
  fraction("x₂", x2);
  positive("p₁°", p1o);
  positive("p₂°", p2o);
  if (!Number.isFinite(A) || Math.abs(A) > 4) throw new RangeError("The deviation parameter must be between −4 and 4");
  const x1 = 1 - x2;
  const p1 = x1 * Math.exp(A * x2 * x2) * p1o;
  const p2 = x2 * Math.exp(A * x1 * x1) * p2o;
  const total = p1 + p2;
  return { p1, p2, total, y1: p1 / total, y2: p2 / total };
}

/**
 * The azeotrope of a Margules mixture, if it has one: the composition where
 * the vapour has the same composition as the liquid (y₂ = x₂), which is where
 * p_total has its maximum (A > 0) or minimum (A < 0). Null if none.
 */
export function azeotrope(p1o: number, p2o: number, A: number): { x2: number; total: number } | null {
  const f = (x: number) => margules(x, p1o, p2o, A).y2 - x;
  // Scan for a sign change inside (0, 1), then bisect.
  const n = 400;
  let prev = f(1e-6);
  for (let i = 1; i <= n; i++) {
    const x = Math.min(1 - 1e-6, i / n);
    const cur = f(x);
    if (prev * cur < 0) {
      let a = (i - 1) / n || 1e-6;
      let b = x;
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (f(a) * f(m) <= 0) b = m;
        else a = m;
      }
      const x2 = (a + b) / 2;
      if (x2 < 0.005 || x2 > 0.995) return null;
      return { x2, total: margules(x2, p1o, p2o, A).total };
    }
    prev = cur;
  }
  return null;
}

/** The deviation from Raoult's law at x₂: positive if the real total is higher. */
export function deviation(x2: number, p1o: number, p2o: number, A: number): number {
  return margules(x2, p1o, p2o, A).total - raoult(x2, p1o, p2o).total;
}
