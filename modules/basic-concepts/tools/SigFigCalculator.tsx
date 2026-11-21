"use client";

import { useState } from "react";
import { evaluate, measured, type CalcResult, type Measured } from "@/chem-engine/basic-concepts/sigFigs";

const PLACE_NAMES: Record<number, string> = { [-3]: "thousandths", [-2]: "hundredths", [-1]: "tenths", 0: "units", 1: "tens", 2: "hundreds", 3: "thousands" };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function placeName(lsd: number): string {
  return PLACE_NAMES[lsd] ?? `10${String(lsd).replace("-", "⁻").replace(/\d/g, (d) => SUP[Number(d)])}`;
}

/** Splits an unrounded value into the digits that are significant and the guard digits beyond them. */
function splitAtLsd(m: Measured): [string, string] {
  if (m.exact) return [String(Number(m.value.toPrecision(12))), ""];
  const full = m.value.toFixed(Math.max(0, -m.lsd) + 3);
  const point = full.indexOf(".");
  const intEnd = point === -1 ? full.length : point;
  const cut = m.lsd < 0 ? intEnd + 1 + -m.lsd : Math.max(intEnd - m.lsd, full.startsWith("-") ? 2 : 1);
  return [full.slice(0, cut), full.slice(cut)];
}

interface SigFigCalculatorProps {
  initial?: string;
}

/**
 * Type a calculation; see the precision tracked through every step, with
 * guard digits greyed out, and the answer rounded once at the end. Numbers
 * can be marked exact (counts, defined conversions), and a "round every step"
 * mode shows why rounding early is worse.
 */
export function SigFigCalculator({ initial = "1.25 × 1.1 + 2.468" }: SigFigCalculatorProps) {
  const [expr, setExpr] = useState(initial);
  const [exactIdx, setExactIdx] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<"end" | "step">("end");

  let result: CalcResult | null = null;
  let error: string | null = null;
  try {
    result = evaluate(expr, { exactIndices: exactIdx, mode });
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const toggleExact = (i: number) =>
    setExactIdx((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="space-y-3 text-sm">
      <label className="block text-xs text-foreground-muted" htmlFor="sigfig-expr">
        Calculation: use × ÷ + − (or * /) and brackets
      </label>
      <input
        id="sigfig-expr"
        value={expr}
        onChange={(e) => {
          setExpr(e.target.value);
          setExactIdx(new Set());
        }}
        spellCheck={false}
        className="w-full rounded border border-panel-border bg-background px-3 py-2 font-mono"
      />
      {error && <p className="text-red-400">{error}</p>}
      {result && (
        <>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-foreground-muted">Numbers (tap to mark exact):</span>
            {result.numbers.map((n) => {
              const isExact = exactIdx.has(n.index);
              const sf = measured(n.text).sigFigs;
              return (
                <button
                  key={n.index}
                  type="button"
                  aria-pressed={isExact}
                  onClick={() => toggleExact(n.index)}
                  className={`rounded-full border px-2 py-0.5 font-mono ${isExact ? "border-emerald-400 bg-emerald-400/15" : "border-panel-border"}`}
                  title={isExact ? "Exact: unlimited significant figures" : "Measured: tap if this is a count or a defined conversion"}
                >
                  {n.text} <span className="text-foreground-muted">{isExact ? "exact" : `${sf} s.f.`}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-1.5 text-xs" role="radiogroup" aria-label="When to round">
            {(
              [
                ["end", "Round once at the end (this app's rule)"],
                ["step", "Round after every step (to compare)"],
              ] as const
            ).map(([m, label]) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`rounded-full border px-2.5 py-0.5 ${mode === m ? "border-accent bg-accent/20" : "border-panel-border"}`}>
                {label}
              </button>
            ))}
          </div>
          <ol className="space-y-1 font-mono text-xs">
            {result.steps.map((s, i) => {
              const [sig, guard] = splitAtLsd(s.tracked);
              return (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-foreground-muted">{s.description} =</span>
                  <span>
                    {sig}
                    <span className="text-foreground-muted/50">{guard}</span>
                  </span>
                  <span className="font-sans text-[10px] text-foreground-muted">
                    {s.tracked.exact ? "exact" : s.op === "×" || s.op === "÷" ? `fewest s.f. → ${s.tracked.sigFigs} s.f.` : `fewest decimal places → last digit in the ${placeName(s.tracked.lsd)} place`}
                    {mode === "step" && !s.tracked.exact && ` · rounded to ${String(s.carried.value)}`}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="text-base">
            Answer: <strong className="font-mono">{result.answer}</strong>
            {!result.result.exact && <span className="ml-2 text-xs text-foreground-muted">({result.result.sigFigs} significant figures)</span>}
          </p>
          <p className="text-[10px] text-foreground-muted">Grey digits are guard digits: carried through the working, but not significant. Rounding uses NCERT&apos;s rule (an exact 5 rounds to the even digit).</p>
        </>
      )}
    </div>
  );
}
