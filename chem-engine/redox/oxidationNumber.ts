import { PAULING } from "@/chem-data/electronegativity";
import { parseFormula } from "../basic-concepts/formula";

/**
 * Oxidation numbers from NCERT's rules (Class XI, 7.3), applied in priority
 * order, with the last element found from the overall charge. Where atoms of
 * one element are in different states (Fe₃O₄, S₄O₆²⁻) the rules give the
 * average, as an exact fraction. An oxidation number is bookkeeping, not a
 * real charge.
 */

export interface Frac {
  n: number;
  d: number;
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const frac = (n: number, d = 1): Frac => {
  const s = d < 0 ? -1 : 1;
  const g = gcd(n, d) || 1;
  return { n: (s * n) / g, d: (s * d) / g };
};
export const fracValue = (f: Frac) => f.n / f.d;
export const fracEq = (a: Frac, b: Frac) => a.n * b.d === b.n * a.d;

/** "+7", "−2", "0", "+8/3", "−1/2" (true minus sign). */
export function formatON(f: Frac): string {
  if (f.n === 0) return "0";
  const sign = f.n > 0 ? "+" : "−";
  return `${sign}${Math.abs(f.n)}${f.d === 1 ? "" : `/${f.d}`}`;
}

export interface ElementON {
  element: string;
  count: number;
  on: Frac;
  rule: string;
}

export interface ONResult {
  formula: string;
  charge: number;
  elements: ElementON[];
  /** The equation solved for the last element, e.g. "x + 4(−2) = −1". */
  working: string | null;
  /** False when the rules can't decide (more than one unknown left). */
  determined: boolean;
  note?: string;
}

const ALKALI = ["Li", "Na", "K", "Rb", "Cs"];
const ALKALINE_EARTH = ["Be", "Mg", "Ca", "Sr", "Ba"];
const HALOGENS = ["Cl", "Br", "I"];
/** The usual lowest (negative) oxidation number, for the last-resort rule. */
const TYPICAL_NEGATIVE: Record<string, number> = { N: -3, P: -3, As: -3, S: -2, Se: -2, C: -4 };

const en = (el: string) => PAULING[el] ?? 0;
const isFixedMetal = (el: string) => ALKALI.includes(el) || ALKALINE_EARTH.includes(el) || el === "Al";

/**
 * Compounds whose structure the rules can't see (peroxide bonds). The rules
 * would give Cr +10 in CrO₅ and S +8 in H₂SO₅; both are really +6.
 */
const STRUCTURAL: Record<string, { on: Record<string, Frac>; note: string }> = {
  CrO5: { on: { Cr: frac(6), O: frac(-6, 5) }, note: "CrO₅ has two peroxide (O–O) groups: Cr is +6, one O is −2 and four are −1 (average −6/5). The rules alone would give +10." },
  H2SO5: { on: { H: frac(1), S: frac(6), O: frac(-8, 5) }, note: "H₂SO₅ (Caro's acid) has one peroxide group: S is +6, three O are −2 and two are −1. The rules alone would give +8." },
};

const NOTES: Record<string, string> = {
  Fe3O4: "Fe₃O₄ is FeO·Fe₂O₃: one Fe²⁺ and two Fe³⁺. +8/3 is their average.",
  "S4O6^2-": "In S₄O₆²⁻ the two middle S atoms are 0 and the two outer ones +5: average +5/2.",
  "S2O3^2-": "In S₂O₃²⁻ the two S atoms differ (central +4 and terminal 0, or +5 and −1 by another count): average +2.",
  NH4NO3: "NH₄NO₃ has N at −3 (in NH₄⁺) and +5 (in NO₃⁻): average +1. Treat the two ions separately.",
};

export function oxidationNumbers(formula: string): ONResult {
  const key = formula.replace(/\s+/g, "");
  const p = parseFormula(formula);
  const els = Object.keys(p.elements);
  const count = (el: string) => p.elements[el];
  const fixed = new Map<string, { on: Frac; rule: string }>();

  const s = STRUCTURAL[key];
  if (s) {
    return { formula, charge: p.charge, elements: els.map((el) => ({ element: el, count: count(el), on: s.on[el], rule: "from the structure" })), working: null, determined: true, note: s.note };
  }

  const done = (working: string | null, determined = true): ONResult => ({
    formula,
    charge: p.charge,
    elements: els.map((el) => ({ element: el, count: count(el), on: fixed.get(el)?.on ?? frac(0), rule: fixed.get(el)?.rule ?? "undetermined" })),
    working,
    determined,
    note: NOTES[key],
  });

  if (els.length === 1) {
    const el = els[0];
    fixed.set(el, { on: frac(p.charge, count(el)), rule: p.charge === 0 ? "an element on its own is 0" : "a single-element ion: its charge, shared out" });
    return done(null);
  }

  for (const el of els) {
    if (el === "F") fixed.set(el, { on: frac(-1), rule: "F is always −1" });
    else if (ALKALI.includes(el)) fixed.set(el, { on: frac(1), rule: "group 1 metals are +1" });
    else if (ALKALINE_EARTH.includes(el)) fixed.set(el, { on: frac(2), rule: "group 2 metals are +2" });
    else if (el === "Al") fixed.set(el, { on: frac(3), rule: "Al is +3" });
    else if (el === "H") {
      const metalHydride = els.every((e) => e === "H" || isFixedMetal(e));
      fixed.set(el, metalHydride ? { on: frac(-1), rule: "H with a metal (a hydride) is −1" } : { on: frac(1), rule: "H is +1 with non-metals" });
    }
  }
  if (!els.includes("O") && !els.includes("F")) {
    const hal = els.filter((e) => HALOGENS.includes(e)).sort((a, b) => en(b) - en(a));
    if (hal.length) fixed.set(hal[0], { on: frac(-1), rule: `${hal[0]} is −1 when not bonded to O or F` });
  }

  let unknown = els.filter((e) => !fixed.has(e) && e !== "O");
  if (els.includes("O")) {
    if (unknown.length === 0) {
      // Peroxides, superoxides, OF₂: everything else is set, so O takes what is left.
      const rest = els.filter((e) => e !== "O").reduce((t, e) => t + fracValue(fixed.get(e)!.on) * count(e), 0);
      const total = p.charge - rest;
      const on = frac(Math.round(total * 6), count("O") * 6);
      const rule = fracEq(on, frac(-2)) ? "O is −2" : fracEq(on, frac(-1)) ? "O is −1 here: a peroxide (O–O bond)" : fracEq(on, frac(-1, 2)) ? "O is −1/2 here: a superoxide" : "O takes what the others leave (bonded to F)";
      fixed.set("O", { on, rule });
      return done(null);
    }
    fixed.set("O", { on: frac(-2), rule: "O is −2 (in most compounds)" });
  }

  // Cyanide: C and N together, no O and no H: count each CN as −1 (C +2, N −3).
  if (unknown.includes("C") && unknown.includes("N") && count("C") === count("N") && unknown.length > 2) {
    fixed.set("C", { on: frac(2), rule: "in CN⁻, C is +2" });
    fixed.set("N", { on: frac(-3), rule: "in CN⁻, N is −3" });
    unknown = unknown.filter((e) => e !== "C" && e !== "N");
  }
  while (unknown.length > 1) {
    const pick = [...unknown].filter((e) => TYPICAL_NEGATIVE[e] !== undefined).sort((a, b) => en(b) - en(a))[0];
    if (!pick) return done(null, false);
    fixed.set(pick, { on: frac(TYPICAL_NEGATIVE[pick]), rule: `${pick}, the more electronegative, takes its usual ${formatON(frac(TYPICAL_NEGATIVE[pick]))}` });
    unknown = unknown.filter((e) => e !== pick);
  }
  if (unknown.length === 0) return done(null);

  const x = unknown[0];
  const others = els.filter((e) => e !== x);
  const rest = others.reduce((t, e) => t + fracValue(fixed.get(e)!.on) * count(e), 0);
  const totalNum = Math.round((p.charge - rest) * 60);
  fixed.set(x, { on: frac(totalNum, count(x) * 60), rule: "from the overall charge" });
  const term = (e: string) => `${count(e) === 1 ? "" : count(e)}(${formatON(fixed.get(e)!.on)})`;
  const lhs = els.map((e) => (e === x ? `${count(x) === 1 ? "" : count(x)}x` : term(e))).join(" + ");
  const charge = p.charge === 0 ? "0" : formatON(frac(p.charge));
  return done(`${lhs} = ${charge} ⇒ x = ${formatON(fixed.get(x)!.on)}`);
}

/** The oxidation number of one element in a formula. */
export function onOf(formula: string, element: string): Frac {
  const e = oxidationNumbers(formula).elements.find((x) => x.element === element);
  if (!e) throw new Error(`${element} is not in ${formula}`);
  return e.on;
}
