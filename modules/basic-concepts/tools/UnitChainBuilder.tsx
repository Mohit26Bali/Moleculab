"use client";

import { useState } from "react";
import { exact, formatMeasured, measured } from "@/chem-engine/basic-concepts/sigFigs";
import { FACTORS, UNITS, applyFactor, formatUnits, orientationFor, type ChainState, type ConversionFactor, type Orientation } from "@/chem-engine/basic-concepts/units";

interface Link {
  factor: ConversionFactor;
  orientation: Orientation;
}

/**
 * Dimensional analysis by unit factors: start with a quantity, then multiply
 * by fractions equal to 1 until only the wanted unit is left. The palette
 * only offers factors that cancel something, each already written the right
 * way up; cancelled units are struck through.
 */
export function UnitChainBuilder({ initialValue = "2", initialUnit = "day", initialExact = true }: { initialValue?: string; initialUnit?: string; initialExact?: boolean }) {
  const [valueText, setValueText] = useState(initialValue);
  const [unit, setUnit] = useState(initialUnit);
  const [isExact, setIsExact] = useState(initialExact);
  const [links, setLinks] = useState<Link[]>([]);

  let start: ChainState | null = null;
  try {
    start = { quantity: isExact ? exact(Number(valueText)) : measured(valueText), units: { [unit]: 1 } };
    if (!Number.isFinite(start.quantity.value)) start = null;
  } catch {
    start = null;
  }

  const states: ChainState[] = [];
  if (start) {
    let s = start;
    states.push(s);
    for (const l of links) {
      s = applyFactor(s, l.factor, l.orientation);
      states.push(s);
    }
  }
  const end = states.at(-1);
  const remaining = end ? new Set(Object.keys(end.units)) : new Set<string>();
  const available = end ? FACTORS.map((f) => ({ factor: f, orientation: orientationFor(end.units, f) })).filter((x): x is Link => x.orientation !== null) : [];

  const unitClass = (u: string) => (remaining.has(u) ? "" : "text-foreground-muted line-through decoration-red-400");
  const resetChain = () => setLinks([]);

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label htmlFor="chain-value" className="text-foreground-muted">
          Start with
        </label>
        <input
          id="chain-value"
          value={valueText}
          onChange={(e) => {
            setValueText(e.target.value);
            resetChain();
          }}
          className="w-20 rounded border border-panel-border bg-background px-2 py-1 font-mono"
        />
        <select
          aria-label="Starting unit"
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            resetChain();
          }}
          className="rounded border border-panel-border bg-background px-2 py-1"
        >
          {UNITS.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={isExact} onChange={(e) => setIsExact(e.target.checked)} />
          a count (exact)
        </label>
      </div>

      {!start ? (
        <p className="text-red-400">Enter a number to start from.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5 font-mono">
            <span>
              {valueText} <span className={unitClass(unit)}>{unit}</span>
            </span>
            {links.map((l, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span>×</span>
                <span className="inline-flex flex-col items-center text-xs leading-tight">
                  <span className="border-b border-foreground-muted px-1">
                    {l.orientation.top.value} <span className={unitClass(l.orientation.top.unit)}>{l.orientation.top.unit}</span>
                  </span>
                  <span className="px-1">
                    {l.orientation.bottom.value} <span className={unitClass(l.orientation.bottom.unit)}>{l.orientation.bottom.unit}</span>
                  </span>
                </span>
              </span>
            ))}
            <span>=</span>
            <strong>
              {end && formatMeasured(end.quantity)} {end && formatUnits(end.units)}
            </strong>
          </div>
          <p className="text-[10px] text-foreground-muted">
            {end?.quantity.exact
              ? "Everything here is exact (a count and defined conversions), so the answer has no rounding."
              : `The answer keeps the ${start.quantity.sigFigs} significant figure${start.quantity.sigFigs === 1 ? "" : "s"} of the starting measurement: defined conversion factors are exact and never limit it.`}
          </p>
          <div className="space-y-1">
            <p className="text-xs text-foreground-muted">Factors that cancel something (each is a fraction equal to 1):</p>
            <div className="flex flex-wrap gap-1.5">
              {available.map((x) => (
                <button
                  key={x.factor.id}
                  type="button"
                  onClick={() => setLinks((prev) => [...prev, x])}
                  className="rounded border border-panel-border px-2 py-1 font-mono text-xs hover:border-accent"
                  title={x.factor.note}
                >
                  × {x.orientation.top.value} {x.orientation.top.unit} / {x.orientation.bottom.value} {x.orientation.bottom.unit}
                </button>
              ))}
            </div>
            {links.length > 0 && (
              <button type="button" onClick={() => setLinks((prev) => prev.slice(0, -1))} className="text-xs text-foreground-muted underline">
                Undo last factor
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
