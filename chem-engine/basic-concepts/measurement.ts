/**
 * Measuring matter (lesson 1.2: density, temperature scales, displacement)
 * and reading instruments and judging repeated measurements (lesson 1.3).
 */

/**
 * Parallax on a measuring cylinder, seen from the side. The scale is printed
 * on the near wall; the bottom of the meniscus sits on the cylinder's axis, a
 * distance `depth` behind the scale. The eye is `eyeDistance` in front of the
 * scale. The line of sight from eye to meniscus crosses the scale at:
 *
 *   apparent = true + (eye − true) × depth / (eyeDistance + depth)
 *
 * so an eye above the meniscus reads high, and below reads low. All heights
 * are in scale units (mL on the cylinder).
 */
export function apparentReading(trueLevel: number, eyeLevel: number, eyeDistance: number, depth: number): number {
  return trueLevel + ((eyeLevel - trueLevel) * depth) / (eyeDistance + depth);
}

export interface TrialSummary {
  mean: number;
  /** Largest minus smallest reading. */
  spread: number;
  precise: boolean;
  accurate: boolean;
}

/**
 * Precise = the readings agree with each other (small spread);
 * accurate = their mean is close to the true value. The tolerances are the
 * lesson's stated thresholds, not universal constants.
 */
export function summariseTrials(readings: number[], trueValue: number, tolerances: { spread: number; meanError: number }): TrialSummary {
  const mean = readings.reduce((a, b) => a + b, 0) / readings.length;
  const spread = Math.max(...readings) - Math.min(...readings);
  return {
    mean,
    spread,
    precise: spread <= tolerances.spread + 1e-9,
    accurate: Math.abs(mean - trueValue) <= tolerances.meanError + 1e-9,
  };
}

/**
 * Range of a product when each factor is uncertain by ± its last digit
 * (e.g. 2.5 cm read on a 1 cm scale is 2.5 ± 0.1). Shows why the product
 * can't carry more significant figures than its least precise factor.
 */
export function productBounds(a: number, da: number, b: number, db: number): { min: number; max: number } {
  return { min: (a - da) * (b - db), max: (a + da) * (b + db) };
}

// ── Lesson 1.2 ──

/** Density = mass ÷ volume (g cm⁻³ when given g and cm³). */
export function density(massG: number, volumeCm3: number): number {
  if (!(volumeCm3 > 0)) throw new RangeError("Volume must be positive");
  return massG / volumeCm3;
}

/** Volume of a sinking solid from the cylinder readings before and after it goes in. */
export function displacementVolume(beforeML: number, afterML: number): number {
  if (afterML < beforeML) throw new RangeError("The level can't fall when a solid is added");
  return afterML - beforeML;
}

export const ABSOLUTE_ZERO_C = -273.15;

export const celsiusToKelvin = (c: number) => c - ABSOLUTE_ZERO_C;
export const kelvinToCelsius = (k: number) => k + ABSOLUTE_ZERO_C;
export const celsiusToFahrenheit = (c: number) => (9 / 5) * c + 32;
export const fahrenheitToCelsius = (f: number) => (5 / 9) * (f - 32);

/** The material whose density is nearest the measured one, if within `tolerance` (fractional). */
export function identifyByDensity<T extends { density: number }>(measuredDensity: number, materials: T[], tolerance = 0.05): T | null {
  let best: T | null = null;
  for (const m of materials) if (!best || Math.abs(m.density - measuredDensity) < Math.abs(best.density - measuredDensity)) best = m;
  return best && Math.abs(best.density - measuredDensity) / best.density <= tolerance ? best : null;
}
