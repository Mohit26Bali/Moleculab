/**
 * Fe³⁺(aq) + SCN⁻(aq) ⇌ [Fe(SCN)]²⁺(aq)
 *
 * The iron(III)–thiocyanate equilibrium from the Class XI practical
 * "Study the shift in equilibrium between ferric ions and thiocyanate ions
 * by increasing/decreasing the concentration of either of the ions."
 *
 * All concentrations are in mol L⁻¹. State is held as the two *total*
 * (analytical) concentrations plus the complex concentration, so mass
 * balance is enforced by construction: free [Fe³⁺] = feTotal − complex.
 */

/**
 * Formation constant, M⁻¹, near 298 K. Order-of-magnitude literature value:
 * reported values range roughly 10²–10³ depending on ionic strength.
 * Verify against a cited source before treating this as data. The lesson's
 * claims (direction of every shift, K unchanged by concentration changes)
 * hold for any positive K.
 */
export const K_FESCN = 140;

/**
 * Forward rate constant in *animation* time (M⁻¹ s⁻¹). The real reaction
 * reaches equilibrium in milliseconds; this is slowed so a learner can
 * watch Q travel back to K. Only kf/kr = K is physically meaningful here.
 */
export const KF_ANIMATION = 300;

export interface ThiocyanateState {
  feTotal: number;
  scnTotal: number;
  complex: number;
}

export interface Species {
  fe: number;
  scn: number;
  complex: number;
}

export type Shift = "forward" | "backward" | "none";

export function speciesOf(state: ThiocyanateState): Species {
  return {
    fe: Math.max(0, state.feTotal - state.complex),
    scn: Math.max(0, state.scnTotal - state.complex),
    complex: state.complex,
  };
}

/**
 * Exact equilibrium [complex] for given totals: x = K(F − x)(S − x), the
 * smaller root of Kx² − (K(F + S) + 1)x + KFS = 0. Written as
 * 2c / (b + √(b² − 4ac)) to avoid cancellation when K·F·S is small. The
 * discriminant K²(F − S)² + 2K(F + S) + 1 is always positive.
 */
export function equilibriumComplex(feTotal: number, scnTotal: number, K = K_FESCN): number {
  if (feTotal <= 0 || scnTotal <= 0) return 0;
  const a = K;
  const b = K * (feTotal + scnTotal) + 1;
  const c = K * feTotal * scnTotal;
  return (2 * c) / (b + Math.sqrt(b * b - 4 * a * c));
}

export function equilibriumState(feTotal: number, scnTotal: number, K = K_FESCN): ThiocyanateState {
  return { feTotal, scnTotal, complex: equilibriumComplex(feTotal, scnTotal, K) };
}

/** Q = [Fe(SCN)²⁺] / ([Fe³⁺][SCN⁻]). 0 before any complex exists; ∞ if a reactant is fully used up. */
export function reactionQuotient({ fe, scn, complex }: Species): number {
  if (complex <= 0) return 0;
  if (fe <= 0 || scn <= 0) return Infinity;
  return complex / (fe * scn);
}

/** Direction the system must move to restore Q = K. `tolerance` is on |ln(Q/K)|. */
export function predictedShift(Q: number, K = K_FESCN, tolerance = 0.02): Shift {
  if (Q === 0) return "forward";
  if (!Number.isFinite(Q)) return "backward";
  const lnRatio = Math.log(Q / K);
  if (Math.abs(lnRatio) <= tolerance) return "none";
  return lnRatio < 0 ? "forward" : "backward";
}

export function rates(state: ThiocyanateState, kf = KF_ANIMATION, K = K_FESCN): { forward: number; reverse: number } {
  const { fe, scn, complex } = speciesOf(state);
  return { forward: kf * fe * scn, reverse: (kf / K) * complex };
}

/**
 * Advances the elementary-step rate law d[complex]/dt = kf[Fe³⁺][SCN⁻] − kr[complex]
 * (kr = kf/K) by one RK4 step. Totals are untouched, so mass balance holds.
 */
export function relax(state: ThiocyanateState, dt: number, kf = KF_ANIMATION, K = K_FESCN): ThiocyanateState {
  const { feTotal: F, scnTotal: S } = state;
  const kr = kf / K;
  const maxComplex = Math.min(F, S);
  const dxdt = (x: number) => kf * (F - x) * (S - x) - kr * x;

  const x0 = state.complex;
  const k1 = dxdt(x0);
  const k2 = dxdt(x0 + (dt / 2) * k1);
  const k3 = dxdt(x0 + (dt / 2) * k2);
  const k4 = dxdt(x0 + dt * k3);
  const x = x0 + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);

  return { ...state, complex: Math.min(maxComplex, Math.max(0, x)) };
}

// ── Disturbances (each returns the state immediately after the change, before any shift) ──

export function addFe(state: ThiocyanateState, concentration: number): ThiocyanateState {
  return { ...state, feTotal: state.feTotal + concentration };
}

export function addScn(state: ThiocyanateState, concentration: number): ThiocyanateState {
  return { ...state, scnTotal: state.scnTotal + concentration };
}

/**
 * Oxalate binds free Fe³⁺ as a far more stable, nearly colourless oxalato
 * complex, so it is modelled as removing a fraction of the *free* Fe³⁺
 * outright. The [Fe(SCN)]²⁺ already formed is untouched at that instant —
 * the loss of colour that follows is the equilibrium shifting, not the
 * oxalate attacking the red complex directly.
 */
export function removeFreeFe(state: ThiocyanateState, fraction: number): ThiocyanateState {
  const { fe } = speciesOf(state);
  return { ...state, feTotal: state.feTotal - fe * Math.min(1, Math.max(0, fraction)) };
}

/** Dilution from oldVolume to newVolume scales every concentration by oldVolume/newVolume. */
export function dilute(state: ThiocyanateState, oldVolume: number, newVolume: number): ThiocyanateState {
  const f = oldVolume / newVolume;
  return { feTotal: state.feTotal * f, scnTotal: state.scnTotal * f, complex: state.complex * f };
}

// ── Colour (approximate) ──

/**
 * Effective molar absorptivities (M⁻¹ cm⁻¹) for three broad bands standing in
 * for the red, green and blue channels. [Fe(SCN)]²⁺ absorbs strongly near
 * 450–480 nm (≈4700 M⁻¹ cm⁻¹ at its maximum), so it transmits red; aqueous
 * Fe³⁺ absorbs weakly in the blue, so it looks pale yellow. This is a
 * deliberately simple Beer–Lambert model for an on-screen swatch, not a
 * colour-science calculation.
 */
const EPSILON_RGB = {
  complex: [60, 1900, 4700],
  fe: [0, 5, 120],
} as const;

export type RGB = [number, number, number];

/**
 * Effective optical path for the on-screen swatch. Deliberately short: the
 * demo's concentrations (≈0.3–2 mM complex) would all saturate to the same
 * red over a 1 cm path, hiding exactly the shade changes the lesson is
 * about. (The real practical gets the same effect by using more dilute
 * solutions.)
 */
export const SWATCH_PATH_CM = 0.25;

export function solutionColor(species: Species, pathCm = SWATCH_PATH_CM): RGB {
  const channel = (i: 0 | 1 | 2) => {
    const absorbance = (EPSILON_RGB.complex[i] * species.complex + EPSILON_RGB.fe[i] * species.fe) * pathCm;
    return Math.round(255 * Math.pow(10, -absorbance));
  };
  return [channel(0), channel(1), channel(2)];
}
