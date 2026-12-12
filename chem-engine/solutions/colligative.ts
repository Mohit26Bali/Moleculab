/**
 * Colligative properties (NCERT XII 1.6) and the van 't Hoff factor (1.7).
 *
 * All four depend only on how many solute particles there are, not what they
 * are. Each comes with its inverse, the molar mass of an unknown solute, as
 * NCERT uses them (eq. 1.28, 1.33, 1.36, 1.42).
 *
 * Units: masses in g, temperatures in K, Kb and Kf in K kg mol⁻¹, volume in L,
 * R in L bar mol⁻¹ K⁻¹ (osmotic pressure in bar).
 */

function positive(name: string, x: number) {
  if (!(x > 0) || !Number.isFinite(x)) throw new RangeError(`${name} must be a positive number`);
}
function nonNegative(name: string, x: number) {
  if (!(x >= 0) || !Number.isFinite(x)) throw new RangeError(`${name} can't be negative`);
}

export const R_L_BAR = 0.08314;

// ── Relative lowering of vapour pressure (1.6.1) ──

/** Vapour pressure of the solvent over a solution with a non-volatile solute: p₁ = x₁p₁° (eq. 1.22). */
export function solutionVapourPressure(p1o: number, n1: number, n2: number, i = 1): number {
  positive("p₁°", p1o);
  positive("Solvent moles", n1);
  nonNegative("Solute moles", n2);
  positive("i", i);
  return p1o * (n1 / (n1 + i * n2));
}

/** Relative lowering (p₁° − p₁)/p₁° = x₂ (eq. 1.25), with i particles per formula unit. */
export function relativeLowering(n1: number, n2: number, i = 1): number {
  positive("Solvent moles", n1);
  nonNegative("Solute moles", n2);
  return (i * n2) / (n1 + i * n2);
}

/**
 * Molar mass of a solute from the vapour-pressure lowering, dilute form (eq. 1.28):
 * (p₁° − p₁)/p₁° = (w₂ M₁)/(M₂ w₁).
 */
export function molarMassFromVapour(p1o: number, p1: number, w2: number, w1: number, M1: number): number {
  positive("p₁°", p1o);
  positive("Solute mass", w2);
  positive("Solvent mass", w1);
  positive("Solvent molar mass", M1);
  if (!(p1 < p1o)) throw new RangeError("The solution's vapour pressure must be below the pure solvent's");
  if (!(p1 > 0)) throw new RangeError("The solution's vapour pressure must be positive");
  return (w2 * M1 * p1o) / (w1 * (p1o - p1));
}

// ── Boiling point and freezing point (1.6.2–1.6.3) ──

/** Molality from masses: m = 1000 w₂ / (M₂ w₁) (eq. 1.31). */
export function molalityOf(w2: number, M2: number, w1: number): number {
  nonNegative("Solute mass", w2);
  positive("Solute molar mass", M2);
  positive("Solvent mass", w1);
  return (1000 * w2) / (M2 * w1);
}

/** ΔTb = i Kb m (eq. 1.30, with i from 1.7). */
export function boilingElevation(Kb: number, m: number, i = 1): number {
  positive("Kb", Kb);
  nonNegative("Molality", m);
  positive("i", i);
  return i * Kb * m;
}

/** ΔTf = i Kf m (eq. 1.34). */
export function freezingDepression(Kf: number, m: number, i = 1): number {
  positive("Kf", Kf);
  nonNegative("Molality", m);
  positive("i", i);
  return i * Kf * m;
}

/** Molar mass from a boiling-point elevation or freezing-point depression (eq. 1.33, 1.36): M₂ = 1000 K w₂ / (ΔT w₁). */
export function molarMassFromDeltaT(K: number, w2: number, deltaT: number, w1: number): number {
  positive("K", K);
  positive("Solute mass", w2);
  positive("ΔT", deltaT);
  positive("Solvent mass", w1);
  return (1000 * K * w2) / (deltaT * w1);
}

/**
 * Kb or Kf from the solvent's properties (eq. 1.37–1.38): K = R M₁ T² / (1000 ΔH),
 * with R in J K⁻¹ mol⁻¹, M₁ in g mol⁻¹, T in K and ΔH in J mol⁻¹.
 */
export function constantFromEnthalpy(M1: number, T: number, dHJ: number): number {
  positive("Molar mass", M1);
  positive("Temperature", T);
  positive("Enthalpy", dHJ);
  return (8.314 * M1 * T * T) / (1000 * dHJ);
}

// ── Osmotic pressure (1.6.4) ──

/** Π = i C R T (eq. 1.39), C in mol L⁻¹, in bar for R in L bar mol⁻¹ K⁻¹. */
export function osmoticPressure(C: number, T: number, i = 1, R = R_L_BAR): number {
  nonNegative("Concentration", C);
  positive("Temperature", T);
  positive("i", i);
  positive("R", R);
  return i * C * R * T;
}

/** Molar mass from osmotic pressure (eq. 1.42): M₂ = w₂ R T / (Π V). */
export function molarMassFromOsmotic(w2: number, piBar: number, VL: number, T: number, R = R_L_BAR): number {
  positive("Solute mass", w2);
  positive("Osmotic pressure", piBar);
  positive("Volume", VL);
  positive("Temperature", T);
  return (w2 * R * T) / (piBar * VL);
}

/** Which way water moves across a semipermeable membrane between two solutions (by particle concentration). */
export function osmosisDirection(insideC: number, outsideC: number): "in" | "out" | "none" {
  nonNegative("Inside concentration", insideC);
  nonNegative("Outside concentration", outsideC);
  const d = outsideC - insideC;
  if (Math.abs(d) < 1e-9 * Math.max(insideC, outsideC, 1)) return "none";
  return d < 0 ? "in" : "out";
}

// ── van 't Hoff factor (1.7) ──

/**
 * i for a solute that dissociates into ν particles with degree α:
 * i = 1 + α(ν − 1). KCl (ν = 2) fully dissociated: 2.
 */
export function iDissociation(alpha: number, nu: number): number {
  if (!(alpha >= 0 && alpha <= 1)) throw new RangeError("The degree of dissociation must be between 0 and 1");
  if (!(Number.isInteger(nu) && nu >= 1)) throw new RangeError("Particles per formula unit must be a whole number ≥ 1");
  return 1 + alpha * (nu - 1);
}

/** i for a solute that associates n molecules into one with degree x: i = 1 − x(1 − 1/n). Ethanoic acid dimers: n = 2. */
export function iAssociation(x: number, n: number): number {
  if (!(x >= 0 && x <= 1)) throw new RangeError("The degree of association must be between 0 and 1");
  if (!(Number.isInteger(n) && n >= 2)) throw new RangeError("Molecules per cluster must be a whole number ≥ 2");
  return 1 - x * (1 - 1 / n);
}

/** Degree of dissociation from i (inverse of iDissociation). */
export function alphaFromI(i: number, nu: number): number {
  if (!(nu >= 2)) throw new RangeError("Dissociation needs at least two particles");
  return (i - 1) / (nu - 1);
}

/** Degree of association from i (inverse of iAssociation). */
export function associationFromI(i: number, n: number): number {
  if (!(n >= 2)) throw new RangeError("Association needs at least two molecules");
  return (1 - i) / (1 - 1 / n);
}

/** i = normal molar mass ÷ observed (abnormal) molar mass. */
export function iFromMolarMasses(normal: number, observed: number): number {
  positive("Normal molar mass", normal);
  positive("Observed molar mass", observed);
  return normal / observed;
}

/** Ka of a weak acid HA from its concentration and degree of dissociation (NCERT Example 1.13). */
export const kaFromAlpha = (c: number, alpha: number) => (c * alpha * c * alpha) / (c * (1 - alpha));
