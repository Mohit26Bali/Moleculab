import type { SparinglySoluble } from "@/chem-data/solubility";

/**
 * Solubility equilibria: MpXq(s) ⇌ p M + q X, Ksp = [M]^p [X]^q.
 * Concentrations stand in for activities (dilute solutions only).
 */

/** Ionic product [M]^p [X]^q for given ion concentrations. */
export const ionicProduct = (s: SparinglySoluble, cation: number, anion: number) => cation ** s.p * anion ** s.q;

/** Molar solubility in pure water: Ksp = (ps)^p (qs)^q. */
export function molarSolubility(s: SparinglySoluble): number {
  return (s.Ksp / (s.p ** s.p * s.q ** s.q)) ** (1 / (s.p + s.q));
}

/** Ksp from a measured molar solubility. */
export const kspFromSolubility = (s: Pick<SparinglySoluble, "p" | "q">, sol: number) => (s.p * sol) ** s.p * (s.q * sol) ** s.q;

/** Molar solubility with a common ion already present (exact, by bisection). */
export function solubilityWithCommonIon(s: SparinglySoluble, common: { ion: "cation" | "anion"; C: number }): number {
  const f = (x: number) => (common.ion === "cation" ? ionicProduct(s, common.C + s.p * x, s.q * x) : ionicProduct(s, s.p * x, common.C + s.q * x)) - s.Ksp;
  let lo = 0;
  let hi = molarSolubility(s);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export const willPrecipitate = (s: SparinglySoluble, cation: number, anion: number) => ionicProduct(s, cation, anion) > s.Ksp;

/**
 * Mix the ions (concentrations already after mixing). If Q > Ksp, solid forms
 * until Q = Ksp: returns the formula units precipitated per litre and the ions left.
 */
export function afterMixing(s: SparinglySoluble, cation: number, anion: number) {
  const Q = ionicProduct(s, cation, anion);
  if (Q <= s.Ksp) return { Q, precipitates: false, solid: 0, cation, anion };
  let lo = 0;
  let hi = Math.min(cation / s.p, anion / s.q);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (ionicProduct(s, cation - s.p * mid, anion - s.q * mid) > s.Ksp) lo = mid;
    else hi = mid;
  }
  const solid = (lo + hi) / 2;
  return { Q, precipitates: true, solid, cation: cation - s.p * solid, anion: anion - s.q * solid };
}
