import { ATOMIC_MASS, isElement } from "@/chem-data/atomicMasses";

/**
 * Chemical formula parser.
 *
 * Accepts:
 * - nested round and square brackets: Ca3(PO4)2, K4[Fe(CN)6]
 * - multi-digit subscripts: C12H22O11
 * - hydrates joined by "·", "." or "*", with an optional leading count: CuSO4·5H2O
 * - a charge written "^2-", " 2-" (after a space), or a bare trailing "+" / "-"
 *   for a single charge: SO4^2-, Fe 3+, Na+, Cl-
 * - Unicode subscripts and superscripts (H₂O, SO₄²⁻), normalised first
 *
 * Digits directly before a bare sign are read as a subscript, so "Fe3+" means
 * Fe₃ with charge +1. Write "Fe^3+" or "Fe 3+" for the 3+ ion.
 */

export interface ParsedFormula {
  /** Element → number of atoms, in order of first appearance. */
  elements: Record<string, number>;
  charge: number;
}

export class FormulaError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
    this.name = "FormulaError";
  }
}

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

function normalise(input: string): string {
  let s = input.trim();
  s = s.replace(/[₀-₉]/g, (c) => String(SUBSCRIPTS.indexOf(c)));
  // A trailing run of superscript digits plus a superscript sign is a charge.
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/, (_, digits: string, sign: string) => {
    const d = [...digits].map((c) => String(SUPERSCRIPTS.indexOf(c))).join("");
    return `^${d}${sign === "⁺" ? "+" : "-"}`;
  });
  return s.replace(/[•.*]/g, "·");
}

function splitCharge(s: string): { body: string; charge: number } {
  const explicit = s.match(/^(.*?)(?:\^|\s+)(\d*)([+-])$/);
  if (explicit) {
    const magnitude = explicit[2] === "" ? 1 : Number(explicit[2]);
    return { body: explicit[1].trim(), charge: explicit[3] === "+" ? magnitude : -magnitude };
  }
  const bare = s.match(/^(.*[A-Za-z0-9)\]])([+-])$/);
  if (bare) return { body: bare[1], charge: bare[2] === "+" ? 1 : -1 };
  return { body: s, charge: 0 };
}

export function parseFormula(input: string): ParsedFormula {
  const normalised = normalise(input);
  if (normalised === "") throw new FormulaError("Enter a formula.", 0);
  const { body, charge } = splitCharge(normalised);
  if (body === "") throw new FormulaError("A charge needs a formula in front of it.", 0);
  if (/\s/.test(body)) throw new FormulaError("Unexpected space in the formula.", body.search(/\s/));

  const elements: Record<string, number> = {};
  let offset = 0;
  body.split("·").forEach((part, partIndex) => {
    if (part === "") throw new FormulaError("Empty part around '·'.", offset);
    let multiplier = 1;
    let start = 0;
    if (partIndex > 0) {
      const lead = part.match(/^\d+/);
      if (lead) {
        multiplier = Number(lead[0]);
        start = lead[0].length;
        if (multiplier === 0) throw new FormulaError("A hydrate count can't be 0.", offset);
      }
    }
    const parser = new GroupParser(part, start, offset);
    const counts = parser.parseSequence(null);
    for (const [el, n] of Object.entries(counts)) elements[el] = (elements[el] ?? 0) + n * multiplier;
    offset += part.length + 1;
  });

  return { elements, charge };
}

class GroupParser {
  pos: number;

  constructor(
    private readonly s: string,
    start: number,
    private readonly offset: number,
  ) {
    this.pos = start;
  }

  private error(message: string): never {
    throw new FormulaError(message, this.offset + this.pos);
  }

  private readCount(): number {
    const m = this.s.slice(this.pos).match(/^\d+/);
    if (!m) return 1;
    this.pos += m[0].length;
    const n = Number(m[0]);
    if (n === 0) this.error("A subscript can't be 0.");
    return n;
  }

  /** Parses until the matching closer (or the end, for the top level). Leaves pos on the closer. */
  parseSequence(closer: ")" | "]" | null): Record<string, number> {
    const counts: Record<string, number> = {};
    const add = (el: string, n: number) => (counts[el] = (counts[el] ?? 0) + n);
    let sawSomething = false;

    while (this.pos < this.s.length) {
      const ch = this.s[this.pos];
      if (ch === ")" || ch === "]") {
        if (closer === null) this.error(`Unmatched '${ch}'.`);
        if (ch !== closer) this.error(`Expected '${closer}' but found '${ch}'.`);
        if (!sawSomething) this.error("Empty brackets.");
        return counts;
      }
      if (ch === "(" || ch === "[") {
        this.pos += 1;
        const inner = this.parseSequence(ch === "(" ? ")" : "]");
        this.pos += 1;
        const n = this.readCount();
        for (const [el, c] of Object.entries(inner)) add(el, c * n);
        sawSomething = true;
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        const symbol = this.s.slice(this.pos).match(/^[A-Z][a-z]?/)![0];
        if (!isElement(symbol)) this.error(`Unknown element '${symbol}'.`);
        this.pos += symbol.length;
        add(symbol, this.readCount());
        sawSomething = true;
        continue;
      }
      if (/\d/.test(ch)) this.error("A number must follow an element or a bracket.");
      this.error(/[a-z]/.test(ch) ? `Element symbols start with a capital letter ('${ch}').` : `Unexpected '${ch}'.`);
    }

    if (closer !== null) this.error(`Missing '${closer}'.`);
    if (!sawSomething) this.error("Empty formula.");
    return counts;
  }
}

function asParsed(formula: string | ParsedFormula): ParsedFormula {
  return typeof formula === "string" ? parseFormula(formula) : formula;
}

export function molarMass(formula: string | ParsedFormula): number {
  return Object.entries(asParsed(formula).elements).reduce((sum, [el, n]) => sum + ATOMIC_MASS[el] * n, 0);
}

/** Total atoms in one formula unit (H₂O → 3). */
export function atomsPerUnit(formula: string | ParsedFormula): number {
  return Object.values(asParsed(formula).elements).reduce((a, b) => a + b, 0);
}

/** The atom-by-atom sum a student would write: 2 × 1.008 + 1 × 15.999 = 18.015. */
export function molarMassWorking(formula: string | ParsedFormula) {
  const parsed = asParsed(formula);
  const terms = Object.entries(parsed.elements).map(([element, count]) => ({ element, count, mass: ATOMIC_MASS[element] }));
  return { terms, total: molarMass(parsed) };
}
