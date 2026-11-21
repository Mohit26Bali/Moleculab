import { inK, type Conc, type Reaction } from "./reaction";

/**
 * The equilibrium composition, exactly: each concentration is c₀ + ν ξ for the
 * extent ξ, and ln Q(ξ) − ln K rises monotonically with ξ, so bisection between
 * the physical bounds (no concentration negative) always finds the root.
 * An exact numerical root, not a simulation.
 */
export function solveEquilibrium(r: Reaction, initial: Conc, K: number): { conc: Conc; extent: number } {
  const sp = r.species.filter(inK);
  let lo = -Infinity;
  let hi = Infinity;
  for (const s of sp) {
    const c0 = initial[s.id] ?? 0;
    if (s.nu > 0) lo = Math.max(lo, -c0 / s.nu);
    else hi = Math.min(hi, c0 / -s.nu);
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) throw new RangeError("No room to react: check the starting amounts");
  const at = (x: number): Conc => Object.fromEntries(sp.map((s) => [s.id, Math.max(0, (initial[s.id] ?? 0) + s.nu * x)]));
  const f = (x: number) => sp.reduce((t, s) => t + s.nu * Math.log(Math.max(1e-300, (initial[s.id] ?? 0) + s.nu * x)), 0) - Math.log(K);
  let a = lo;
  let b = hi;
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (f(m) < 0) a = m;
    else b = m;
    if (b - a <= 1e-15 * Math.max(1, Math.abs(m))) break;
  }
  const extent = (a + b) / 2;
  return { conc: at(extent), extent };
}
