"use client";

import type { CSSProperties } from "react";
import { ELEMENTS } from "@/chem-engine/periodic/table";

/** One-hue sequential ramp for a dark surface: small values recede towards the background, large ones are light. */
const RAMP = ["#0d366b", "#104281", "#184f95", "#1c5cab", "#256abf", "#2a78d6", "#3987e5", "#5598e7", "#6da7ec", "#86b6ef", "#9ec5f4", "#b7d3f6", "#cde2fb"];

function rampColour(t: number): string {
  return RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(t * (RAMP.length - 1))))];
}

/**
 * The periodic table coloured by any numeric property. Elements without a value
 * are honest blanks (grey, "no data"), never interpolated. Tap an element to
 * select it. Rows 1–7 only, plus the f rows when any f-element has data.
 */
export function PeriodicHeatMap({
  values,
  unit,
  label,
  selected,
  onSelect,
}: {
  values: Readonly<Record<string, number>>;
  unit: string;
  label: string;
  selected?: string;
  onSelect?: (symbol: string) => void;
}) {
  const nums = Object.values(values);
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const showF = ELEMENTS.some((e) => e.row >= 9 && values[e.symbol] !== undefined);
  const shown = ELEMENTS.filter((e) => showF || e.row <= 7);
  return (
    <figure className="flex w-full flex-col gap-2">
      <div role="group" aria-label={`${label}: periodic table heat map`} className="grid gap-px" style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))" }}>
        {shown.map((e) => {
          const v = values[e.symbol];
          const has = v !== undefined;
          const t = has ? (v - lo) / Math.max(1e-9, hi - lo) : 0;
          const style: CSSProperties = {
            gridRow: e.row,
            gridColumn: e.col,
            background: has ? rampColour(t) : "transparent",
            color: has && t > 0.55 ? "#111214" : has ? "#ececec" : "#4b4e54",
            borderColor: e.symbol === selected ? "#ececec" : has ? "transparent" : "#2a2d32",
          };
          return (
            <button
              key={e.Z}
              type="button"
              onClick={() => onSelect?.(e.symbol)}
              aria-pressed={e.symbol === selected}
              aria-label={`${e.name}: ${has ? `${v} ${unit}` : "no data"}`}
              title={`${e.name}: ${has ? `${v} ${unit}` : "no data"}`}
              className="flex aspect-square min-w-0 items-center justify-center rounded-[2px] border text-[7px] leading-none font-semibold sm:text-[10px]"
              style={style}
            >
              {e.symbol}
            </button>
          );
        })}
      </div>
      <figcaption className="flex flex-wrap items-center gap-2 text-[11px] text-foreground-muted">
        <span>{label}</span>
        <span className="font-mono">{lo.toFixed(0)}</span>
        <span className="h-2 w-28 rounded-sm" style={{ background: `linear-gradient(to right, ${RAMP.join(", ")})` }} aria-hidden />
        <span className="font-mono">
          {hi.toFixed(0)} {unit}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm border border-panel-border" aria-hidden /> no data
        </span>
      </figcaption>
    </figure>
  );
}
