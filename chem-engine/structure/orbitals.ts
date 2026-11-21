import { BOHR_RADIUS_PM } from "./constants";

/**
 * Hydrogen's orbitals (NCERT XI Ch. 2, §2.6). Distances are in units of the
 * Bohr radius a₀ (52.9 pm) unless a name says otherwise.
 *
 * ψ(r, θ, φ) = R_nl(r) · Y(θ, φ), with Y the *real* angular functions chemists
 * draw (pₓ, d_xy …). ψ can be positive or negative; ψ² is the probability density.
 */

export const SUBSHELL_LETTERS = ["s", "p", "d", "f"] as const;

function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}

/** Generalised Laguerre polynomial L_k^α(x), by the three-term recurrence. */
export function laguerre(k: number, alpha: number, x: number): number {
  if (k === 0) return 1;
  let prev = 1;
  let cur = 1 + alpha - x;
  for (let i = 1; i < k; i++) {
    const next = ((2 * i + 1 + alpha - x) * cur - (i + alpha) * prev) / (i + 1);
    prev = cur;
    cur = next;
  }
  return cur;
}

function checkNl(n: number, l: number) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("n must be a whole number ≥ 1");
  if (!Number.isInteger(l) || l < 0 || l >= n) throw new RangeError("l must be a whole number from 0 to n − 1");
}

/** Radial function R_nl(r) for hydrogen, r in a₀, normalised so ∫R²r²dr = 1. */
export function radial(n: number, l: number, r: number): number {
  checkNl(n, l);
  const rho = (2 * r) / n;
  const norm = Math.sqrt((2 / n) ** 3 * (factorial(n - l - 1) / (2 * n * factorial(n + l))));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

/** Radial probability density P(r) = r²R², the chance per unit distance of finding the electron at distance r. */
export function radialProbability(n: number, l: number, r: number): number {
  return r * r * radial(n, l, r) ** 2;
}

/** Simpson's rule integral of P(r) from 0 to `upTo` a₀. */
export function probabilityWithin(n: number, l: number, upTo: number, steps = 2000): number {
  const h = upTo / steps;
  let s = radialProbability(n, l, 0) + radialProbability(n, l, upTo);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * radialProbability(n, l, i * h);
  return (s * h) / 3;
}

/** Distance (a₀) at which P(r) is greatest. */
export function mostProbableRadius(n: number, l: number): number {
  const max = 4 * n * n + 10;
  let best = 0;
  let bestP = -1;
  for (let i = 1; i <= 20000; i++) {
    const r = (i / 20000) * max;
    const p = radialProbability(n, l, r);
    if (p > bestP) {
      bestP = p;
      best = r;
    }
  }
  return best;
}

/** Radius (a₀) of the sphere holding `fraction` of the probability: the boundary surface. */
export function radiusEnclosing(n: number, l: number, fraction = 0.9): number {
  let lo = 0;
  let hi = 6 * n * n + 20;
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2;
    if (probabilityWithin(n, l, mid, 1000) < fraction) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Positions (a₀) of the radial nodes, where R changes sign (r > 0). */
export function radialNodes(n: number, l: number): number[] {
  const max = 4 * n * n + 10;
  const out: number[] = [];
  const steps = 8000;
  let prev = radial(n, l, max / steps);
  for (let i = 2; i <= steps; i++) {
    const r = (i / steps) * max;
    const cur = radial(n, l, r);
    if (prev === 0 || prev * cur < 0) {
      let a = r - max / steps;
      let b = r;
      for (let k = 0; k < 50; k++) {
        const m = (a + b) / 2;
        if (radial(n, l, a) * radial(n, l, m) <= 0) b = m;
        else a = m;
      }
      out.push((a + b) / 2);
    }
    prev = cur;
  }
  return out;
}

export const toPm = (a0: number) => a0 * BOHR_RADIUS_PM;

// ── Real angular functions ──

export interface RealOrbital {
  /** Key, e.g. "px", "dxy", "fz3". */
  id: string;
  /** Display label, e.g. "pₓ", "d_xy". */
  label: string;
  l: number;
  /** m_l when the real orbital is a single m_l (0 only); null when it mixes +m and −m. */
  ml: number | null;
  /** A plane through the nucleus where this orbital is not zero everywhere: two in-plane unit vectors (x, y, z). */
  plane: { u: [number, number, number]; v: [number, number, number]; name: string };
  /** The unnormalised-by-r angular part, as a function of x, y, z with r = 1 (a point on the unit sphere). */
  angular: (x: number, y: number, z: number) => number;
}

const PI = Math.PI;
const XZ = { u: [1, 0, 0] as [number, number, number], v: [0, 0, 1] as [number, number, number], name: "xz plane" };
const XY = { u: [1, 0, 0] as [number, number, number], v: [0, 1, 0] as [number, number, number], name: "xy plane" };
const YZ = { u: [0, 1, 0] as [number, number, number], v: [0, 0, 1] as [number, number, number], name: "yz plane" };
const DIAG = { u: [Math.SQRT1_2, Math.SQRT1_2, 0] as [number, number, number], v: [0, 0, 1] as [number, number, number], name: "plane through z and the x = y line" };

export const REAL_ORBITALS: RealOrbital[] = [
  { id: "s", label: "s", l: 0, ml: 0, plane: XZ, angular: () => 1 / (2 * Math.sqrt(PI)) },
  { id: "pz", label: "p_z", l: 1, ml: 0, plane: XZ, angular: (_x, _y, z) => Math.sqrt(3 / (4 * PI)) * z },
  { id: "px", label: "pₓ", l: 1, ml: null, plane: XZ, angular: (x) => Math.sqrt(3 / (4 * PI)) * x },
  { id: "py", label: "p_y", l: 1, ml: null, plane: YZ, angular: (_x, y) => Math.sqrt(3 / (4 * PI)) * y },
  { id: "dz2", label: "d_z²", l: 2, ml: 0, plane: XZ, angular: (_x, _y, z) => Math.sqrt(5 / (16 * PI)) * (3 * z * z - 1) },
  { id: "dxz", label: "d_xz", l: 2, ml: null, plane: XZ, angular: (x, _y, z) => Math.sqrt(15 / (4 * PI)) * x * z },
  { id: "dyz", label: "d_yz", l: 2, ml: null, plane: YZ, angular: (_x, y, z) => Math.sqrt(15 / (4 * PI)) * y * z },
  { id: "dxy", label: "d_xy", l: 2, ml: null, plane: XY, angular: (x, y) => Math.sqrt(15 / (4 * PI)) * x * y },
  { id: "dx2y2", label: "d_x²−y²", l: 2, ml: null, plane: XY, angular: (x, y) => Math.sqrt(15 / (16 * PI)) * (x * x - y * y) },
  { id: "fz3", label: "f_z³", l: 3, ml: 0, plane: XZ, angular: (_x, _y, z) => Math.sqrt(7 / (16 * PI)) * z * (5 * z * z - 3) },
  { id: "fxz2", label: "f_xz²", l: 3, ml: null, plane: XZ, angular: (x, _y, z) => Math.sqrt(21 / (32 * PI)) * x * (5 * z * z - 1) },
  { id: "fyz2", label: "f_yz²", l: 3, ml: null, plane: YZ, angular: (_x, y, z) => Math.sqrt(21 / (32 * PI)) * y * (5 * z * z - 1) },
  { id: "fxyz", label: "f_xyz", l: 3, ml: null, plane: DIAG, angular: (x, y, z) => Math.sqrt(105 / (4 * PI)) * x * y * z },
  { id: "fzx2y2", label: "f_z(x²−y²)", l: 3, ml: null, plane: XZ, angular: (x, y, z) => Math.sqrt(105 / (16 * PI)) * z * (x * x - y * y) },
  { id: "fxx23y2", label: "f_x(x²−3y²)", l: 3, ml: null, plane: XY, angular: (x, y) => Math.sqrt(35 / (32 * PI)) * x * (x * x - 3 * y * y) },
  { id: "fyy23x2", label: "f_y(3x²−y²)", l: 3, ml: null, plane: XY, angular: (x, y) => Math.sqrt(35 / (32 * PI)) * y * (3 * x * x - y * y) },
];

export function realOrbital(id: string): RealOrbital {
  const o = REAL_ORBITALS.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown orbital '${id}'`);
  return o;
}

export const orbitalsOfL = (l: number) => REAL_ORBITALS.filter((o) => o.l === l);

/** ψ at a point (x, y, z in a₀) for orbital n + real angular function. */
export function psi(n: number, o: RealOrbital, x: number, y: number, z: number): number {
  const r = Math.hypot(x, y, z);
  if (r === 0) return o.l === 0 ? radial(n, 0, 0) * o.angular(0, 0, 1) : 0;
  return radial(n, o.l, r) * o.angular(x / r, y / r, z / r);
}

// ── Quantum numbers ──

export const orbitalName = (n: number, l: number) => `${n}${SUBSHELL_LETTERS[l] ?? `(l=${l})`}`;
export const orbitalsInShell = (n: number) => n * n;
export const electronsInShell = (n: number) => 2 * n * n;
export const orbitalsInSubshell = (l: number) => 2 * l + 1;
export const nodeCounts = (n: number, l: number) => ({ radial: n - l - 1, angular: l, total: n - 1 });

export type QuantumCheck = { ok: true; name: string } | { ok: false; reason: string };

/** Whether (n, l, m_l[, m_s]) can describe an electron in an atom, with the rule that fails. */
export function checkQuantumNumbers(n: number, l: number, ml: number, ms?: number): QuantumCheck {
  if (!Number.isInteger(n) || n < 1) return { ok: false, reason: "n must be a whole number 1, 2, 3, …" };
  if (!Number.isInteger(l) || l < 0) return { ok: false, reason: "l must be a whole number 0, 1, 2, …" };
  if (l >= n) return { ok: false, reason: `l must be less than n: for n = ${n}, l can be 0 to ${n - 1}` };
  if (!Number.isInteger(ml) || Math.abs(ml) > l) return { ok: false, reason: `m_l must be a whole number from −l to +l: for l = ${l}, ${l === 0 ? "only 0" : `−${l} to +${l}`}` };
  if (ms !== undefined && ms !== 0.5 && ms !== -0.5) return { ok: false, reason: "m_s can only be +½ or −½" };
  return { ok: true, name: orbitalName(n, l) };
}
