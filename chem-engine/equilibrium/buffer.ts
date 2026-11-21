import { KW_298 } from "@/chem-data/acidBase";
import { solvePH } from "./acidBase";

/** Henderson equation: pH = pKa + log([A⁻]/[HA]). */
export const hendersonPH = (pKa: number, salt: number, acid: number) => pKa + Math.log10(salt / acid);

/** A beaker: volume (mL) and concentrations of a weak acid HA and its sodium salt (0 and 0 for plain water). */
export interface Beaker {
  volumeMl: number;
  Ka: number;
  acid: number;
  salt: number;
  Kw?: number;
}

export type Reagent = "HCl" | "NaOH";

/**
 * Exact pH after adding `addedMl` of a strong acid or base of concentration
 * `reagentM`. Everything is counted in moles and divided by the new total
 * volume, then solvePH does the rest (neutralisation included).
 */
export function afterAdding(b: Beaker, reagent: Reagent, reagentM: number, addedMl: number) {
  const V = (b.volumeMl + addedMl) / 1000;
  const nHA = (b.acid * b.volumeMl) / 1000;
  const nA = (b.salt * b.volumeMl) / 1000;
  const nAdded = (reagentM * addedMl) / 1000;
  const r = solvePH({
    weakAcids: nHA + nA > 0 ? [{ Ka: b.Ka, acid: nHA / V, salt: nA / V }] : [],
    strongAcid: reagent === "HCl" ? nAdded / V : 0,
    strongBase: reagent === "NaOH" ? nAdded / V : 0,
    Kw: b.Kw ?? KW_298,
  });
  // Henderson after the added acid/base has reacted completely (null once a component runs out).
  // Only as much reacts as there is A⁻ (for H⁺) or HA (for OH⁻); the rest is left over, free.
  const reacted = Math.min(nAdded, reagent === "HCl" ? nA : nHA);
  const HA = reagent === "HCl" ? nHA + reacted : nHA - reacted;
  const A = reagent === "HCl" ? nA - reacted : nA + reacted;
  const henderson = HA > 0 && A > 0 ? hendersonPH(-Math.log10(b.Ka), A, HA) : null;
  return { ...r, molHA: HA, molA: A, henderson };
}

/** pH against volume added, from 0 to maxMl in `steps` steps. */
export function additionCurve(b: Beaker, reagent: Reagent, reagentM: number, maxMl: number, steps = 80) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const ml = (maxMl * i) / steps;
    return { ml, pH: afterAdding(b, reagent, reagentM, ml).pH };
  });
}
