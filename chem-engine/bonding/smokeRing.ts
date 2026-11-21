import { molarMass } from "../basic-concepts/formula";

/**
 * The ammonia + acid-gas smoke ring (lesson 4.2): two gases diffuse towards each
 * other along a tube and meet where the white salt forms. By Graham's law each
 * travels at a rate ∝ 1/√M, so the ring sits at a fraction √M_acid / (√M_NH₃ + √M_acid)
 * of the tube's length from the ammonia end. (An idealisation: real rings form a
 * little nearer the acid end still, because the gases also collide with air. FLAG.)
 */
export function ringFraction(base = "NH3", acid = "HCl"): number {
  const a = Math.sqrt(molarMass(base));
  const b = Math.sqrt(molarMass(acid));
  return b / (a + b);
}
