"use client";

import type { CSSProperties } from "react";
import { ELEMENTS, type Element } from "@/chem-engine/periodic/table";

export interface TableMapLegend {
  label: string;
  colour: string;
}

/**
 * The long-form periodic table (NCERT layout) for lessons: each element coloured by
 * `colourOf` (null = unlit), optionally ringed, dimmed or labelled, and selectable.
 * Colour changes fade, so the table can light up step by step.
 */
export function TableMap({
  colourOf,
  ring = [],
  onSelect,
  legend,
  caption,
  showF = true,
}: {
  colourOf: (e: Element) => string | null;
  ring?: string[];
  onSelect?: (symbol: string) => void;
  legend?: TableMapLegend[];
  caption?: string;
  showF?: boolean;
}) {
  const shown = ELEMENTS.filter((e) => showF || e.row <= 7);
  return (
    <figure className="flex w-full flex-col gap-2">
      <div role="group" aria-label={caption ?? "Periodic table"} className="grid gap-px" style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))" }}>
        {shown.map((e) => {
          const c = colourOf(e);
          const ringed = ring.includes(e.symbol);
          const style: CSSProperties = {
            gridRow: e.row,
            gridColumn: e.col,
            background: c ? `color-mix(in srgb, ${c} 55%, transparent)` : "transparent",
            borderColor: ringed ? "#ececec" : c ? `color-mix(in srgb, ${c} 80%, transparent)` : "#2a2d32",
            color: c ? "#ececec" : "#4b4e54",
            transition: "background-color 500ms ease, border-color 500ms ease",
          };
          const Tag = onSelect ? "button" : "div";
          return (
            <Tag
              key={e.Z}
              {...(onSelect ? { type: "button" as const, onClick: () => onSelect(e.symbol), "aria-pressed": ringed } : {})}
              aria-label={`${e.name}, Z = ${e.Z}${c ? "" : " (not lit)"}`}
              title={`${e.name} (Z = ${e.Z})`}
              className={`flex aspect-square min-w-0 items-center justify-center rounded-[2px] border text-[7px] leading-none font-semibold sm:text-[10px] ${ringed ? "z-10 scale-110" : ""}`}
              style={style}
            >
              {e.symbol}
            </Tag>
          );
        })}
        {showF && <div aria-hidden className="h-1.5" style={{ gridRow: 8, gridColumn: "1 / -1" }} />}
      </div>
      {(legend || caption) && (
        <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground-muted">
          {caption && <span>{caption}</span>}
          {legend?.map((l) => (
            <span key={l.label} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm" style={{ background: l.colour }} aria-hidden />
              {l.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
