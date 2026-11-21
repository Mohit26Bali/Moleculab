/**
 * Schrödinger's equation for hydrogen, solved "by trial" (the shooting method).
 *
 * With ψ = R(r)·Y and u(r) = r·R(r), the radial equation in atomic units
 * (distances in a₀, energies in hartree) is
 *
 *   u″ = g(r) · u,   g(r) = l(l + 1)/r² − 2/r − 2E.
 *
 * Integrate outwards from the nucleus for a trial E. For almost every E, u
 * blows up to +∞ or −∞ far away (not normalisable, so not a real electron).
 * Only at the allowed energies does it settle towards zero; the sign of the
 * blow-up flips as E crosses each allowed energy, which lets us bracket them.
 */

export const HARTREE_EV = 27.211386245988;

export interface ShotResult {
  r: number[];
  u: number[];
  /** Which way u heads at the far end. */
  tail: "up" | "down";
}

/** Integrates u″ = g u outwards (Numerov) for trial energy E (eV) and angular momentum l. */
export function shoot(energyEv: number, l: number, rMax = 60, h = 0.01): ShotResult {
  const E = energyEv / HARTREE_EV;
  const g = (r: number) => (l * (l + 1)) / (r * r) - 2 / r - 2 * E;
  const steps = Math.round(rMax / h);
  const r: number[] = new Array(steps);
  const u: number[] = new Array(steps);
  // Near the nucleus u ≈ r^(l+1) (1 − r/(l+1)).
  const start = (x: number) => x ** (l + 1) * (1 - x / (l + 1));
  r[0] = h;
  r[1] = 2 * h;
  u[0] = start(h);
  u[1] = start(2 * h);
  const c = (h * h) / 12;
  for (let i = 1; i < steps - 1; i++) {
    r[i + 1] = (i + 2) * h;
    u[i + 1] = (2 * u[i] * (1 + 5 * c * g(r[i])) - u[i - 1] * (1 - c * g(r[i - 1]))) / (1 - c * g(r[i + 1]));
  }
  return { r, u, tail: u[steps - 1] >= 0 ? "up" : "down" };
}

/** The allowed energies (eV) for angular momentum l, found by scanning E and bisecting each flip of the tail. */
export function allowedEnergies(l: number, count = 3, rMax = 60): number[] {
  const out: number[] = [];
  const tail = (e: number) => shoot(e, l, rMax).tail;
  let prevE = -14.5;
  let prevT = tail(prevE);
  for (let e = prevE + 0.05; e < -0.3 && out.length < count; e += 0.05) {
    const t = tail(e);
    if (t !== prevT) {
      let a = prevE;
      let b = e;
      const ta = prevT;
      for (let k = 0; k < 40; k++) {
        const m = (a + b) / 2;
        if (tail(m) === ta) a = m;
        else b = m;
      }
      out.push((a + b) / 2);
    }
    prevE = e;
    prevT = t;
  }
  return out;
}
