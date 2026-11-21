import { inK, type Conc, type Reaction } from "./reaction";

export interface RateRun {
  t: number[];
  c: Record<string, number[]>;
  forward: number[];
  reverse: number[];
}

/** Forward and reverse rates for elementary steps: k_f Π[reactants]^|ν|, k_r Π[products]^ν. */
export function rates(r: Reaction, c: Conc, kf: number, kr: number): { forward: number; reverse: number } {
  const sp = r.species.filter(inK);
  const forward = kf * sp.filter((s) => s.nu < 0).reduce((p, s) => p * (c[s.id] ?? 0) ** -s.nu, 1);
  const reverse = kr * sp.filter((s) => s.nu > 0).reduce((p, s) => p * (c[s.id] ?? 0) ** s.nu, 1);
  return { forward, reverse };
}

/**
 * Concentrations against time, by RK4 on the elementary rate laws (each
 * concentration changes at ν × (forward − reverse)). Its long-time limit has
 * Q = k_f / k_r. Animation time units: the real reaction may be far faster.
 */
export function integrateRates(r: Reaction, initial: Conc, kf: number, kr: number, tEnd: number, dt: number): RateRun {
  const sp = r.species.filter(inK);
  const deriv = (c: Conc): Conc => {
    const { forward, reverse } = rates(r, c, kf, kr);
    return Object.fromEntries(sp.map((s) => [s.id, s.nu * (forward - reverse)]));
  };
  const add = (c: Conc, d: Conc, h: number): Conc => Object.fromEntries(sp.map((s) => [s.id, Math.max(0, (c[s.id] ?? 0) + h * d[s.id])]));
  let c: Conc = Object.fromEntries(sp.map((s) => [s.id, initial[s.id] ?? 0]));
  const out: RateRun = { t: [], c: Object.fromEntries(sp.map((s) => [s.id, []])), forward: [], reverse: [] };
  const steps = Math.round(tEnd / dt);
  for (let i = 0; i <= steps; i++) {
    out.t.push(i * dt);
    for (const s of sp) out.c[s.id].push(c[s.id]);
    const rr = rates(r, c, kf, kr);
    out.forward.push(rr.forward);
    out.reverse.push(rr.reverse);
    const k1 = deriv(c);
    const k2 = deriv(add(c, k1, dt / 2));
    const k3 = deriv(add(c, k2, dt / 2));
    const k4 = deriv(add(c, k3, dt));
    c = Object.fromEntries(sp.map((s) => [s.id, Math.max(0, c[s.id] + (dt / 6) * (k1[s.id] + 2 * k2[s.id] + 2 * k3[s.id] + k4[s.id]))]));
  }
  return out;
}
