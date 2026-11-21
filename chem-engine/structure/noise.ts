/**
 * Seeded randomness for simulated measurements. A simulation that reports a
 * constant exactly would only animate a known result, so simulated
 * experiments add realistic random error; seeding keeps every run (and every
 * test, and the server and browser renders) identical.
 */

export type Rng = () => number;

/** mulberry32: a small, fast, seeded generator of numbers in [0, 1). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A standard normal deviate (Box–Muller). */
export function gaussian(rng: Rng): number {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** `value` with a random error whose standard deviation is `relativeSd` × |value|. */
export function noisy(value: number, relativeSd: number, rng: Rng): number {
  return value * (1 + relativeSd * gaussian(rng));
}

/** Least-squares straight line y = slope · x + intercept. */
export function lineFit(xs: number[], ys: number[]): { slope: number; intercept: number } {
  if (xs.length !== ys.length || xs.length < 2) throw new Error("Need at least two points");
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}
