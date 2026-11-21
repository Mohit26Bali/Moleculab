import { combine, exact, type Measured } from "./sigFigs";

/**
 * Dimensional analysis by unit factors: multiply by fractions worth exactly 1
 * (100 cm / 1 m) until the unwanted units cancel. Units are plain tokens
 * (cm³ is its own token, not cm to the third), which is enough for the
 * conversions Unit 1 and later units use.
 */

export type UnitPowers = Record<string, number>;

export interface ConversionFactor {
  id: string;
  /** "1 m = 100 cm" is stored as big = { 1, "m" }, small = { 100, "cm" }. */
  a: { value: number; unit: string };
  b: { value: number; unit: string };
  /** Defined conversions are exact and never limit significant figures. */
  exact: boolean;
  note?: string;
}

export const FACTORS: ConversionFactor[] = [
  { id: "m-cm", a: { value: 1, unit: "m" }, b: { value: 100, unit: "cm" }, exact: true },
  { id: "m-mm", a: { value: 1, unit: "m" }, b: { value: 1000, unit: "mm" }, exact: true },
  { id: "km-m", a: { value: 1, unit: "km" }, b: { value: 1000, unit: "m" }, exact: true },
  { id: "in-cm", a: { value: 1, unit: "in" }, b: { value: 2.54, unit: "cm" }, exact: true, note: "exact by definition" },
  { id: "kg-g", a: { value: 1, unit: "kg" }, b: { value: 1000, unit: "g" }, exact: true },
  { id: "g-mg", a: { value: 1, unit: "g" }, b: { value: 1000, unit: "mg" }, exact: true },
  { id: "lb-g", a: { value: 1, unit: "lb" }, b: { value: 453.59237, unit: "g" }, exact: true, note: "exact by definition" },
  { id: "L-mL", a: { value: 1, unit: "L" }, b: { value: 1000, unit: "mL" }, exact: true },
  { id: "mL-cm3", a: { value: 1, unit: "mL" }, b: { value: 1, unit: "cm³" }, exact: true },
  { id: "dm3-L", a: { value: 1, unit: "dm³" }, b: { value: 1, unit: "L" }, exact: true },
  { id: "d-h", a: { value: 1, unit: "day" }, b: { value: 24, unit: "h" }, exact: true },
  { id: "h-min", a: { value: 1, unit: "h" }, b: { value: 60, unit: "min" }, exact: true },
  { id: "min-s", a: { value: 1, unit: "min" }, b: { value: 60, unit: "s" }, exact: true },
  { id: "atm-Pa", a: { value: 1, unit: "atm" }, b: { value: 101325, unit: "Pa" }, exact: true, note: "exact by definition" },
  { id: "bar-Pa", a: { value: 1, unit: "bar" }, b: { value: 100000, unit: "Pa" }, exact: true },
  { id: "atm-mmHg", a: { value: 1, unit: "atm" }, b: { value: 760, unit: "mmHg" }, exact: true },
  { id: "cal-J", a: { value: 1, unit: "cal" }, b: { value: 4.184, unit: "J" }, exact: true, note: "thermochemical calorie, exact by definition" },
];

export const UNITS = [...new Set(FACTORS.flatMap((f) => [f.a.unit, f.b.unit]))];

export interface ChainState {
  quantity: Measured;
  units: UnitPowers;
}

export interface Orientation {
  /** The fraction as written: top over bottom. */
  top: { value: number; unit: string };
  bottom: { value: number; unit: string };
}

function addUnit(units: UnitPowers, unit: string, power: number): UnitPowers {
  const next = { ...units, [unit]: (units[unit] ?? 0) + power };
  if (next[unit] === 0) delete next[unit];
  return next;
}

/** Which way up a factor must be written to cancel a unit already present, or null if it cancels nothing. */
export function orientationFor(units: UnitPowers, f: ConversionFactor): Orientation | null {
  if ((units[f.a.unit] ?? 0) > 0) return { top: f.b, bottom: f.a };
  if ((units[f.b.unit] ?? 0) > 0) return { top: f.a, bottom: f.b };
  if ((units[f.a.unit] ?? 0) < 0) return { top: f.a, bottom: f.b };
  if ((units[f.b.unit] ?? 0) < 0) return { top: f.b, bottom: f.a };
  return null;
}

export function applyFactor(state: ChainState, f: ConversionFactor, o: Orientation): ChainState {
  const ratio = o.top.value / o.bottom.value;
  const factor: Measured = f.exact ? exact(ratio) : { value: ratio, sigFigs: 4, lsd: -Infinity, exact: false };
  let units = addUnit(state.units, o.top.unit, 1);
  units = addUnit(units, o.bottom.unit, -1);
  return { quantity: combine(state.quantity, "×", factor), units };
}

export function formatUnits(units: UnitPowers): string {
  const top = Object.entries(units).filter(([, p]) => p > 0);
  const bottom = Object.entries(units).filter(([, p]) => p < 0);
  const write = (list: [string, number][]) => list.map(([u, p]) => (Math.abs(p) === 1 ? u : `${u}^${Math.abs(p)}`)).join(" ");
  if (top.length === 0 && bottom.length === 0) return "(no units)";
  if (bottom.length === 0) return write(top);
  return `${top.length ? write(top) : "1"} / ${write(bottom)}`;
}
