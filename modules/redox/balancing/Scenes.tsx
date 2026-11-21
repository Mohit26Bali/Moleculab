"use client";

import { atomTally, type Equation, type Term } from "@/chem-engine/basic-concepts/balance";
import type { HalfEq, HalfResult } from "@/chem-engine/redox/halfReactions";
import { formatFormula } from "@/lib/formatFormula";

const f = formatFormula;
const side = (ts: Term[]) => ts.map((t) => `${t.coefficient === 1 ? "" : t.coefficient}${f(t.formula)}`).join(" + ");
export const prettyHalf = (eq: HalfEq) => `${side(eq.left)} → ${side(eq.right)}`;
export const prettyEq = (eq: Equation) => `${side(eq.reactants)} → ${side(eq.products)}`;

/** The half-reaction method, one step per line, up to `upTo` steps shown. */
export function HalfSteps({ title, result, upTo = Infinity }: { title: string; result: HalfResult; upTo?: number }) {
  const shown = result.steps.slice(0, Math.max(1, Math.min(result.steps.length, upTo)));
  return (
    <figure className="w-full text-sm" aria-label={`${title}: ${shown.map((s) => `${s.label}: ${prettyHalf(s.eq)}`).join("; ")}`}>
      <figcaption className="mb-1 text-xs font-semibold text-foreground-muted">
        {title} ({result.kind}, {result.electrons} e⁻)
      </figcaption>
      <ol className="space-y-1">
        {shown.map((s, i) => (
          <li key={s.label} className={`rounded border px-2 py-1 ${i === shown.length - 1 ? "border-amber-400/60 bg-amber-400/5" : "border-panel-border"}`}>
            <div className="text-[11px] text-foreground-muted">
              {i + 1}. {s.label}
            </div>
            <div className="font-mono">{prettyHalf(s.eq)}</div>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** The oxidation-number method: each change per atom and per formula, and the multipliers that equalise them. */
export function ONMethod({ reduction, oxidation, times }: { reduction: HalfResult; oxidation: HalfResult; times: { reduction: number; oxidation: number } }) {
  const row = (h: HalfResult, k: number, verb: string, colour: string) => {
    const from = h.steps[0].eq.left[0];
    const per = Math.abs(h.key.to - h.key.from);
    const atoms = h.electrons / per;
    const sign = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
    return (
      <div className={`rounded-lg border px-3 py-2 ${colour}`}>
        <div className="font-mono text-base">
          {h.key.element} {sign(h.key.from)} → {sign(h.key.to)}
        </div>
        <div className="text-xs">
          {verb} {per} e⁻ per {h.key.element} atom{atoms > 1 ? ` × ${atoms} atoms in ${from.coefficient === 1 ? "" : from.coefficient}${f(from.formula)}` : ""} = {h.electrons} e⁻
        </div>
        <div className="text-xs font-semibold">× {k} → {h.electrons * k} e⁻</div>
      </div>
    );
  };
  return (
    <figure className="grid w-full gap-2 text-sm sm:grid-cols-2" aria-label={`Oxidation-number method: reduction gains ${reduction.electrons} electrons, times ${times.reduction}; oxidation loses ${oxidation.electrons}, times ${times.oxidation}`}>
      {row(reduction, times.reduction, "gains", "border-sky-400/50 bg-sky-400/5")}
      {row(oxidation, times.oxidation, "loses", "border-orange-400/50 bg-orange-400/5")}
      <figcaption className="text-center text-xs text-foreground-muted sm:col-span-2">Electrons lost = electrons gained</figcaption>
    </figure>
  );
}

/** Atoms of each element and the total charge on each side. */
export function BalanceCheck({ equation }: { equation: Equation }) {
  const rows = atomTally(equation);
  return (
    <table className="w-full text-xs" aria-label={`Balance check: ${rows.map((r) => `${r.element} ${r.left} and ${r.right}`).join("; ")}`}>
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2" />
          <th className="pr-2">left</th>
          <th className="pr-2">right</th>
          <th />
        </tr>
      </thead>
      <tbody className="font-mono">
        {rows.map((r) => (
          <tr key={r.element} className="border-t border-panel-border">
            <td className="py-0.5 pr-2 font-sans">{r.element === "charge" ? "charge" : r.element}</td>
            <td className="pr-2">{r.left}</td>
            <td className="pr-2">{r.right}</td>
            <td className={r.left === r.right ? "text-green-400" : "text-red-400"}>{r.left === r.right ? "✓" : "✗"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
