import { ELEMENT_NAMES } from "@/chem-data/periodicTable";

/**
 * IUPAC systematic names for elements with Z > 100 (NCERT XI Tables 3.4 and 3.5):
 * one root per digit, then "-ium"; the symbol is the roots' first letters.
 * Two spelling rules: a final "i" of bi/tri drops before "ium" (bium, trium), and
 * "enn" followed by "nil" drops one n (ennil).
 *
 * Every element up to 118 now also has a permanent name; only Z ≥ 119 still uses
 * a systematic one.
 */
const ROOTS = ["nil", "un", "bi", "tri", "quad", "pent", "hex", "sept", "oct", "enn"];

export function systematicName(Z: number): string {
  if (!Number.isInteger(Z) || Z < 100) throw new RangeError("Systematic names are for Z ≥ 100");
  let name = String(Z)
    .split("")
    .map((d) => ROOTS[Number(d)])
    .join("")
    .replace(/nnn/g, "nn");
  name = name.endsWith("i") ? `${name}um` : `${name}ium`;
  return name[0].toUpperCase() + name.slice(1);
}

export function systematicSymbol(Z: number): string {
  if (!Number.isInteger(Z) || Z < 100) throw new RangeError("Systematic symbols are for Z ≥ 100");
  const s = String(Z)
    .split("")
    .map((d) => ROOTS[Number(d)][0])
    .join("");
  return s[0].toUpperCase() + s.slice(1);
}

/** The permanent name and symbol, where IUPAC has approved one (Z ≤ 118). */
export function permanentName(Z: number): { name: string; symbol: string } | null {
  const e = ELEMENT_NAMES[Z - 1];
  return e ? { symbol: e[0], name: e[1] } : null;
}
