import { subshell, type Configuration } from "../structure/configuration";

/**
 * Slater's rules (1930): a rule of thumb for the effective nuclear charge,
 * Z_eff = Z − σ, felt by one electron. Beyond NCERT; lesson 3.3 uses it as the
 * hand-workable *model*, beside Clementi–Raimondi's Hartree–Fock values.
 *
 * Electrons are grouped (1s)(2s,2p)(3s,3p)(3d)(4s,4p)(4d)(4f)(5s,5p)… For the
 * chosen electron, others contribute to σ:
 * - in its own group: 0.35 each (0.30 within 1s);
 * - for an s or p electron: 0.85 each from shell n − 1 (including (n−1)d), 1.00 from n − 2 and below;
 * - for a d or f electron: 1.00 each from every group to its left;
 * - groups to its right: nothing.
 *
 * Known blind spots, which the lessons show on purpose: s and p electrons of the
 * same shell are treated alike (so no B/Be or Al/Mg dip), pairing is ignored (no
 * O/N dip), and a filled (n−1)d shields like any other n − 1 electron (so Ga ≈ Al
 * is missed).
 */

export interface SlaterGroup {
  n: number;
  /** "sp", "d" or "f" */
  kind: "sp" | "d" | "f";
  label: string;
}

export interface SlaterTerm {
  label: string;
  count: number;
  each: number;
}

export interface SlaterResult {
  Z: number;
  group: SlaterGroup;
  terms: SlaterTerm[];
  sigma: number;
  zeff: number;
  /** Slater's effective principal quantum number. */
  nStar: number;
}

/** Slater's effective principal quantum numbers. */
const N_STAR: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 3.7, 5: 4.0, 6: 4.2 };

function groupOf(name: string): SlaterGroup {
  const { n, l } = subshell(name);
  if (l <= 1) return { n, kind: "sp", label: n === 1 ? "1s" : `${n}s/${n}p` };
  return { n, kind: l === 2 ? "d" : "f", label: `${n}${l === 2 ? "d" : "f"}` };
}

/** Position of a group in Slater's left-to-right order. */
function rank(g: SlaterGroup): number {
  // (n, kind) → order; d and f of shell n come after (n)sp, and (n+1)sp after nd.
  const sub = g.kind === "sp" ? 0 : g.kind === "d" ? 1 : 2;
  return g.n * 3 + sub;
}

/** The outermost electron's group: the rightmost occupied group in Slater's order. */
export function outermostGroup(c: Configuration): SlaterGroup {
  const groups = Object.keys(c)
    .filter((s) => c[s] > 0)
    .map(groupOf);
  if (!groups.length) throw new RangeError("No electrons");
  return groups.reduce((a, b) => (rank(b) > rank(a) ? b : a));
}

/** Z_eff for an electron in the given group (default: the outermost electron), with the working. */
export function slater(Z: number, c: Configuration, target: SlaterGroup = outermostGroup(c)): SlaterResult {
  const counts = new Map<number, { g: SlaterGroup; count: number }>();
  for (const [s, k] of Object.entries(c)) {
    if (k <= 0) continue;
    const g = groupOf(s);
    const r = rank(g);
    counts.set(r, { g, count: (counts.get(r)?.count ?? 0) + k });
  }
  const own = counts.get(rank(target));
  if (!own) throw new RangeError(`No electron in ${target.label}`);

  const terms: SlaterTerm[] = [];
  if (own.count > 1) terms.push({ label: `other ${target.label} electrons`, count: own.count - 1, each: target.n === 1 ? 0.3 : 0.35 });

  if (target.kind === "sp") {
    let inner1 = 0;
    let inner2 = 0;
    for (const { g, count } of counts.values()) {
      if (rank(g) >= rank(target)) continue;
      if (g.n === target.n - 1) inner1 += count;
      else if (g.n <= target.n - 2) inner2 += count;
    }
    if (inner1) terms.push({ label: `shell n = ${target.n - 1}`, count: inner1, each: 0.85 });
    if (inner2) terms.push({ label: target.n - 2 === 1 ? "shell n = 1" : `shells n ≤ ${target.n - 2}`, count: inner2, each: 1.0 });
  } else {
    let left = 0;
    for (const { g, count } of counts.values()) if (rank(g) < rank(target)) left += count;
    if (left) terms.push({ label: `everything left of ${target.label}`, count: left, each: 1.0 });
  }

  const sigma = terms.reduce((a, t) => a + t.count * t.each, 0);
  return { Z, group: target, terms, sigma, zeff: Z - sigma, nStar: N_STAR[target.n] ?? target.n };
}

/** Slater's orbital-size proxy, n*²/Z_eff (in Bohr radii, up to a constant factor). Size only: never convert it to energy. */
export const slaterSize = (r: SlaterResult) => (r.nStar * r.nStar) / r.zeff;

/** "11 − (8 × 0.85 + 2 × 1.00) = 2.20" */
export function slaterWorking(r: SlaterResult): string {
  const parts = r.terms.map((t) => `${t.count} × ${t.each.toFixed(2)}`);
  if (!parts.length) return `${r.Z} − 0 = ${r.zeff.toFixed(2)}`;
  return `${r.Z} − (${parts.join(" + ")}) = ${r.zeff.toFixed(2)}`;
}
