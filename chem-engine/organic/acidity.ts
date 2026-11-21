import { weakSolution } from "../equilibrium/acidBase";

/** pH and degree of ionisation of a weak acid HA of given pKa at concentration C (Unit 6's exact solver). */
export function acidPH(pKa: number, C: number) {
  const w = weakSolution("acid", 10 ** -pKa, C);
  return { pH: w.pH, alpha: w.alphaExact, Ka: 10 ** -pKa };
}

/** How many times stronger acid A is than B (ratio of Ka). */
export const strengthRatio = (pKaA: number, pKaB: number) => 10 ** (pKaB - pKaA);
