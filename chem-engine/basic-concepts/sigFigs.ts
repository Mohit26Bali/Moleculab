/**
 * Significant figures, following NCERT Class XI Ch. 1 conventions:
 * - leading zeros are never significant (0.0025 → 2)
 * - zeros at the end are significant only if there is a decimal point
 *   (100 → 1, 100. → 3, 2.500 → 4)
 * - rounding: if the part removed is exactly 5, the preceding digit is kept
 *   if even and raised if odd (6.25 → 6.2, 6.35 → 6.4); otherwise round
 *   normally. VERIFY against the current NCERT edition.
 *
 * The app's calculation policy (see the Unit 1 spec):
 * - exact numbers (counts, defined conversions) have unlimited significant figures
 * - each operation's precision is tracked (× ÷ → fewest significant figures;
 *   + − → fewest decimal places, i.e. the coarsest last significant digit)
 * - values are rounded once, at the end. A "step" mode that rounds after
 *   every operation exists to show why that is worse.
 */

const NUMBER_RE = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

export interface Measured {
  value: number;
  /** Infinity for exact numbers. */
  sigFigs: number;
  /** Power of ten of the last significant digit (−2 for hundredths); −Infinity for exact numbers. */
  lsd: number;
  exact: boolean;
}

function splitNumber(text: string): { mantissa: string; exponent: number } {
  const t = text.trim().replace(/^[+-]/, "");
  if (!NUMBER_RE.test(t)) throw new Error(`'${text}' is not a number.`);
  const [mantissa, exp] = t.toLowerCase().split("e");
  return { mantissa, exponent: exp === undefined ? 0 : Number(exp) };
}

export function countSigFigs(text: string): number {
  const { mantissa } = splitNumber(text);
  const hasPoint = mantissa.includes(".");
  const digits = mantissa.replace(".", "");
  const first = digits.search(/[1-9]/);
  if (first === -1) return 1;
  let significant = digits.slice(first);
  if (!hasPoint) significant = significant.replace(/0+$/, "");
  return significant.length;
}

/**
 * For each character of a written number, whether it is a significant digit
 * (null for non-digits such as "." or the exponent part). Drives the digit
 * highlighter in lesson 1.3.
 */
export function significantDigitMask(text: string): (boolean | null)[] {
  const { mantissa } = splitNumber(text);
  const hasPoint = mantissa.includes(".");
  const chars = text.trim().split("");
  const mask: (boolean | null)[] = chars.map(() => null);
  const mantStart = text.trim().search(/[\d.]/);
  const digitIdx: number[] = [];
  for (let i = mantStart; i < mantStart + mantissa.length; i++) if (/\d/.test(chars[i])) digitIdx.push(i);
  const firstNonZero = digitIdx.findIndex((i) => chars[i] !== "0");
  let lastSig = digitIdx.length - 1;
  if (!hasPoint) while (lastSig > firstNonZero && chars[digitIdx[lastSig]] === "0") lastSig--;
  digitIdx.forEach((ci, k) => {
    mask[ci] = firstNonZero !== -1 && k >= firstNonZero && k <= lastSig;
  });
  return mask;
}

/** A measured value as written, e.g. measured("18.0") → 3 s.f., last significant digit at 10⁻¹. */
export function measured(text: string): Measured {
  const { mantissa, exponent } = splitNumber(text);
  const point = mantissa.indexOf(".");
  const decimals = point === -1 ? -(mantissa.match(/0+$/)?.[0].length ?? 0) : mantissa.length - point - 1;
  const value = Number(text);
  // "0" or "0.00": no non-zero digit, so the last written digit is the precision.
  return { value, sigFigs: countSigFigs(text), lsd: exponent - decimals, exact: false };
}

export function exact(value: number): Measured {
  return { value, sigFigs: Infinity, lsd: -Infinity, exact: true };
}

function magnitude(value: number): number {
  return value === 0 ? 0 : Math.floor(Math.log10(Math.abs(Number(Math.abs(value).toPrecision(12)))));
}

function lsdFromSigFigs(value: number, sigFigs: number): number {
  return magnitude(value) - sigFigs + 1;
}

function sigFigsFromLsd(value: number, lsd: number): number {
  return magnitude(value) - lsd + 1;
}

export type Operator = "+" | "-" | "×" | "÷";

export function combine(a: Measured, op: Operator, b: Measured): Measured {
  const value = op === "+" ? a.value + b.value : op === "-" ? a.value - b.value : op === "×" ? a.value * b.value : a.value / b.value;
  if (a.exact && b.exact) return exact(value);
  if (op === "×" || op === "÷") {
    const sigFigs = Math.min(a.sigFigs, b.sigFigs);
    return { value, sigFigs, lsd: lsdFromSigFigs(value, sigFigs), exact: false };
  }
  const lsd = Math.max(a.lsd, b.lsd);
  return { value, sigFigs: Math.max(0, sigFigsFromLsd(value, lsd)), lsd, exact: false };
}

/**
 * Rounds |value| at the 10^place digit using NCERT's rule. Works on a
 * 12-digit decimal string so binary artefacts (1.25 × 1.1 = 1.3750000000000002)
 * don't decide a tie.
 */
export function roundAtPlace(value: number, place: number): number {
  if (!Number.isFinite(place) || value === 0) return value;
  const sign = value < 0 ? -1 : 1;
  const [mant, expPart] = Math.abs(value).toPrecision(12).split("e");
  const point = mant.indexOf(".");
  const digits = BigInt(mant.replace(".", ""));
  const exponent = (expPart ? Number(expPart) : 0) - (point === -1 ? 0 : mant.length - point - 1);
  const drop = place - exponent;
  if (drop <= 0) return value;
  const two = BigInt(2);
  const divisor = BigInt(10) ** BigInt(drop);
  let q = digits / divisor;
  const r = digits % divisor;
  const half = divisor / two;
  if (r > half || (r === half && q % two === BigInt(1))) q += BigInt(1);
  return sign * Number(`${q}e${place}`);
}

export function roundMeasured(m: Measured): Measured {
  if (m.exact) return m;
  const value = roundAtPlace(m.value, m.lsd);
  return { ...m, value, sigFigs: Math.max(0, sigFigsFromLsd(value, m.lsd)) };
}

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

/**
 * Writes a measured value with exactly its significant figures, using the
 * NCERT conventions: 3.1, 31.1, 10. (point shows the zero is significant),
 * and scientific notation whenever plain digits would be ambiguous (3.0 × 10²).
 */
export function formatMeasured(m: Measured): string {
  if (m.exact) return String(Number(m.value.toPrecision(12)));
  const r = roundMeasured(m);
  if (r.sigFigs <= 0) return `0 (no significant figures left at 10${[...String(m.lsd)].map((c) => SUP[c]).join("")})`;
  if (m.lsd < 0) return r.value.toFixed(-m.lsd);
  if (m.lsd === 0) {
    const s = Math.round(r.value).toString();
    return s.endsWith("0") ? `${s}.` : s;
  }
  const exp = magnitude(r.value);
  const mantissa = (r.value / 10 ** exp).toFixed(Math.max(0, r.sigFigs - 1));
  return `${mantissa} × 10${[...String(exp)].map((c) => SUP[c]).join("")}`;
}

// ── Expression evaluator ────────────────────────────────────────────────

type Node = { kind: "num"; index: number; text: string } | { kind: "op"; op: Operator; left: Node; right: Node } | { kind: "neg"; arg: Node };

export interface NumberToken {
  index: number;
  text: string;
}

export interface CalcStep {
  /** e.g. "1.25 × 1.1" — written with the operands as they entered this step. */
  description: string;
  op: Operator;
  /** The unrounded result, with guard digits. */
  raw: number;
  tracked: Measured;
  /** The value carried into the next step (rounded only in "step" mode). */
  carried: Measured;
}

export interface CalcResult {
  numbers: NumberToken[];
  steps: CalcStep[];
  result: Measured;
  /** The final answer, written with its significant figures. */
  answer: string;
}

export function parseExpression(expr: string): { ast: Node; numbers: NumberToken[] } {
  const src = expr.replace(/\*/g, "×").replace(/\//g, "÷").replace(/−/g, "-");
  const tokens = src.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[+\-×÷()]|\S/gi) ?? [];
  const numbers: NumberToken[] = [];
  let pos = 0;

  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const expectToken = (t: string) => {
    if (take() !== t) throw new Error(`Expected '${t}'.`);
  };

  function primary(): Node {
    const t = take();
    if (t === undefined) throw new Error("The expression ends too early.");
    if (t === "(") {
      const inner = sum();
      expectToken(")");
      return inner;
    }
    if (t === "-") return { kind: "neg", arg: primary() };
    if (/^(\d|\.\d)/.test(t)) {
      const node: Node = { kind: "num", index: numbers.length, text: t };
      numbers.push({ index: numbers.length, text: t });
      return node;
    }
    throw new Error(`Unexpected '${t}'.`);
  }
  function product(): Node {
    let left = primary();
    while (peek() === "×" || peek() === "÷") left = { kind: "op", op: take() as Operator, left, right: primary() };
    return left;
  }
  function sum(): Node {
    let left = product();
    while (peek() === "+" || peek() === "-") left = { kind: "op", op: take() as Operator, left, right: product() };
    return left;
  }

  if (tokens.length === 0) throw new Error("Type a calculation, e.g. 2.5 × 1.25");
  const ast = sum();
  if (pos < tokens.length) throw new Error(`Unexpected '${tokens[pos]}'.`);
  return { ast, numbers };
}

/**
 * Evaluates with tracked precision. `exactIndices` marks numbers (by order of
 * appearance) that are exact. mode "end" rounds once at the end (the app's
 * policy); "step" rounds after every operation, for comparison.
 */
export function evaluate(expr: string, options: { exactIndices?: ReadonlySet<number>; mode?: "end" | "step" } = {}): CalcResult {
  const { exactIndices = new Set<number>(), mode = "end" } = options;
  const { ast, numbers } = parseExpression(expr);
  const steps: CalcStep[] = [];

  const show = (m: Measured, text?: string) => text ?? (m.exact ? formatMeasured(m) : String(Number(m.value.toPrecision(10))));

  function walk(node: Node): { m: Measured; text: string } {
    if (node.kind === "num") {
      const m = exactIndices.has(node.index) ? exact(Number(node.text)) : measured(node.text);
      return { m, text: node.text };
    }
    if (node.kind === "neg") {
      const inner = walk(node.arg);
      return { m: { ...inner.m, value: -inner.m.value }, text: `−${inner.text}` };
    }
    const a = walk(node.left);
    const b = walk(node.right);
    const tracked = combine(a.m, node.op, b.m);
    const carried = mode === "step" ? roundMeasured(tracked) : tracked;
    steps.push({ description: `${a.text} ${node.op === "-" ? "−" : node.op} ${b.text}`, op: node.op, raw: tracked.value, tracked, carried });
    return { m: carried, text: show(carried, mode === "step" ? formatMeasured(carried) : undefined) };
  }

  const { m } = walk(ast);
  if (!Number.isFinite(m.value) || steps.some((s) => !Number.isFinite(s.raw))) throw new Error("The answer isn't a finite number: check for division by zero or a number too large to handle.");
  const result = roundMeasured(m);
  return { numbers, steps, result, answer: formatMeasured(m) };
}
