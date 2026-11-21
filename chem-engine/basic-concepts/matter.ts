import { parseFormula } from "./formula";
import { gasVolumeL } from "./mole";

/**
 * Nature of matter (NCERT XI Ch. 1, §1.2): classifying samples, heating
 * curves, and how much room a gas takes up.
 */

// ── Classification ──

export type MatterClass = "element" | "compound" | "homogeneous mixture" | "heterogeneous mixture";

export interface Component {
  formula: string;
  /** Share of the particles (any units; only ratios matter). */
  share: number;
}

/**
 * Classifies a sample from what its particles are:
 * - one kind of particle made of one kind of atom → element (Cu, O₂ and O₃ alike)
 * - one kind of particle made of several kinds of atom → compound
 * - more than one kind of particle → a mixture, homogeneous if it is the same throughout.
 */
export function classify(components: Component[], uniform: boolean): MatterClass {
  if (components.length === 0) throw new Error("A sample needs at least one component");
  const kinds = new Set(components.map((c) => c.formula));
  if (kinds.size > 1) return uniform ? "homogeneous mixture" : "heterogeneous mixture";
  const elements = Object.keys(parseFormula(components[0].formula).elements);
  return elements.length === 1 ? "element" : "compound";
}

// ── Heating curves ──

export interface HeatingData {
  name: string;
  formula: string;
  meltC: number;
  boilC: number;
  /** Specific heat capacities, J g⁻¹ K⁻¹. */
  cSolid: number;
  cLiquid: number;
  cGas: number;
  /** Enthalpies of fusion and vaporisation, J g⁻¹. */
  fusion: number;
  vaporisation: number;
}

/** FLAG (verify and cite): textbook values for water at 1 atm. */
export const WATER_HEATING: HeatingData = { name: "Water", formula: "H2O", meltC: 0, boilC: 100, cSolid: 2.09, cLiquid: 4.18, cGas: 2.01, fusion: 334, vaporisation: 2257 };

/** FLAG (verify and cite): ethanol at 1 atm; the solid's heat capacity is an approximation. */
export const ETHANOL_HEATING: HeatingData = { name: "Ethanol", formula: "C2H6O", meltC: -114.1, boilC: 78.4, cSolid: 2.0, cLiquid: 2.44, cGas: 1.42, fusion: 107, vaporisation: 837 };

export type HeatingPhase = "solid" | "melting" | "liquid" | "boiling" | "gas";

export interface HeatingSegment {
  phase: HeatingPhase;
  /** Heat added at the start and end of this segment, J. */
  q0: number;
  q1: number;
  t0: number;
  t1: number;
}

/** The heating curve of `massG` of a substance from `fromC` to `toC` (fromC below the melting point, toC above boiling). */
export function heatingCurve(d: HeatingData, massG: number, fromC: number, toC: number): HeatingSegment[] {
  if (!(fromC < d.meltC && toC > d.boilC)) throw new RangeError("The curve must start below the melting point and end above the boiling point");
  const parts: [HeatingPhase, number, number, number][] = [
    ["solid", massG * d.cSolid * (d.meltC - fromC), fromC, d.meltC],
    ["melting", massG * d.fusion, d.meltC, d.meltC],
    ["liquid", massG * d.cLiquid * (d.boilC - d.meltC), d.meltC, d.boilC],
    ["boiling", massG * d.vaporisation, d.boilC, d.boilC],
    ["gas", massG * d.cGas * (toC - d.boilC), d.boilC, toC],
  ];
  let q = 0;
  return parts.map(([phase, dq, t0, t1]) => {
    const seg = { phase, q0: q, q1: q + dq, t0, t1 };
    q += dq;
    return seg;
  });
}

export interface HeatingState {
  tempC: number;
  phase: HeatingPhase;
  /** During melting or boiling, the fraction that has changed state so far (0–1). */
  fraction: number;
}

/** Where on the curve the sample is after `q` joules have been added. */
export function stateAtHeat(curve: HeatingSegment[], q: number): HeatingState {
  const seg = curve.find((s) => q <= s.q1) ?? curve[curve.length - 1];
  const f = seg.q1 === seg.q0 ? 1 : Math.min(1, Math.max(0, (q - seg.q0) / (seg.q1 - seg.q0)));
  return { tempC: seg.t0 + (seg.t1 - seg.t0) * f, phase: seg.phase, fraction: seg.phase === "melting" || seg.phase === "boiling" ? f : seg.phase === "solid" ? 0 : 1 };
}

// ── Densities and gas volumes ──

/** FLAG (verify and cite): g cm⁻³ at 1 atm. */
export const DENSITY = { ice0C: 0.9167, water0C: 0.99984, water100C: 0.9584 } as const;

export const ATM_PA = 101325;

/** Volume of `massG` of water as an ideal gas at 100 °C and 1 atm, litres. */
export function steamVolumeL(massG: number, molarMassGPerMol: number): number {
  return gasVolumeL(massG / molarMassGPerMol, 373.15, ATM_PA);
}
