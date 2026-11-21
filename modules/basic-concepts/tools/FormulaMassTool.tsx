"use client";

import { FormulaError, atomsPerUnit, molarMassWorking, parseFormula } from "@/chem-engine/basic-concepts/formula";
import { formatFormula } from "@/lib/formatFormula";

/**
 * Type a formula; see the formula mass worked out atom by atom, or a clear
 * error pointing at the problem. Controlled, so a page can reuse the formula.
 */
export function FormulaMassTool({ value, onChange, inputId = "formula" }: { value: string; onChange: (v: string) => void; inputId?: string }) {
  let result: { working: ReturnType<typeof molarMassWorking>; atoms: number; charge: number } | null = null;
  let error: FormulaError | null = null;
  try {
    const parsed = parseFormula(value);
    result = { working: molarMassWorking(parsed), atoms: atomsPerUnit(parsed), charge: parsed.charge };
  } catch (e) {
    if (e instanceof FormulaError) error = e;
    else throw e;
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs text-foreground-muted" htmlFor={inputId}>
        Formula: brackets, hydrates (· or .), and charges (SO4^2-) all work.
      </label>
      <input
        id={inputId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className="w-full rounded border border-panel-border bg-background px-3 py-2 font-mono"
        aria-invalid={Boolean(error)}
        aria-describedby={`${inputId}-feedback`}
      />
      <div id={`${inputId}-feedback`} aria-live="polite">
        {error && (
          <p className="text-sm text-red-400">
            {error.message}
            <span className="ml-2 font-mono text-xs text-foreground-muted">
              {value.slice(0, error.position)}
              {error.position < value.length ? (
                <span className="bg-red-400/30">{value.slice(error.position, error.position + 1)}</span>
              ) : (
                <span className="text-red-400" aria-hidden="true">
                  ▮
                </span>
              )}
              {value.slice(error.position + 1)}
            </span>
          </p>
        )}
        {result && (
          <div className="space-y-1 font-mono text-sm">
            <p className="text-lg">{formatFormula(value)}</p>
            <p className="text-foreground-muted">
              {result.working.terms.map((t, i) => (
                <span key={t.element}>
                  {i > 0 && " + "}
                  {t.count > 1 ? `${t.count} × ${t.mass}` : t.mass}
                  <span className="text-[10px]"> ({t.element})</span>
                </span>
              ))}
            </p>
            <p>
              = <strong>{result.working.total.toFixed(3)}</strong> u per formula unit, so M = {result.working.total.toFixed(3)} g mol⁻¹
            </p>
            <p className="text-xs text-foreground-muted">
              {result.atoms} atoms per formula unit{result.charge !== 0 && ` · charge ${result.charge > 0 ? "+" : ""}${result.charge}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
