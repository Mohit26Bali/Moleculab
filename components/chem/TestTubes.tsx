"use client";

import { useId } from "react";
import { round3 } from "@/lib/round";

export interface Tube {
  label: string;
  sub?: string;
  /** Colour of the water layer; null = colourless. */
  water: string | null;
  /** Colour of a hexane layer on top (omit for no layer; null = colourless layer). */
  hexane?: string | null;
  /** Colour of a precipitate at the bottom. */
  precipitate?: string;
  /** How much precipitate (0–1). */
  precipitateAmount?: number;
  demoOnly?: boolean;
  dim?: boolean;
}

/** A dark precipitate (black PbS, Ag₂S) needs an outline to show against the dark page. */
const isDark = (hex: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 70;
};

const FADE = { transition: "fill 700ms ease, opacity 700ms ease" } as const;

/**
 * Test tubes in a rack, in a grid of `cols` columns: an aqueous layer, an optional
 * organic (hexane) layer floating on top, and an optional precipitate. Colours
 * fade as they change, so a reaction is seen happening.
 */
export function TestTubes({ tubes, cols, caption, rowLabels, colLabels }: { tubes: Tube[]; cols: number; caption?: string; rowLabels?: string[]; colLabels?: string[] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rows = Math.ceil(tubes.length / cols);
  const left = rowLabels ? 46 : 6;
  const topPad = colLabels ? 18 : 4;
  const cellW = (340 - left - 6) / cols;
  const cellH = 92;
  const W = 340;
  const H = topPad + rows * cellH + 4;
  const tw = Math.min(26, cellW * 0.4);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${caption ?? "Test tubes"}: ${tubes.map((t) => `${t.label}${t.sub ? ` ${t.sub}` : ""}: ${t.hexane !== undefined ? `top layer ${t.hexane ? "coloured" : "colourless"}, ` : ""}${t.precipitate && (t.precipitateAmount ?? 1) > 0 ? "precipitate" : "no precipitate"}`).join("; ")}`}>
        {colLabels?.map((c, i) => (
          <text key={i} x={round3(left + cellW * i + cellW / 2)} y={12} fontSize={8.5} textAnchor="middle" fill="#ececec" fontWeight={700}>
            {c}
          </text>
        ))}
        {rowLabels?.map((r, i) => (
          <text key={r} x={4} y={round3(topPad + cellH * i + cellH / 2)} fontSize={8.5} fill="#ececec" fontWeight={700}>
            {r}
          </text>
        ))}
        {tubes.map((t, i) => {
          const cx = round3(left + cellW * (i % cols) + cellW / 2);
          const y0 = round3(topPad + cellH * Math.floor(i / cols) + 6);
          const x0 = round3(cx - tw / 2);
          const hTube = 64;
          const bottom = y0 + hTube;
          const aqTop = y0 + 30;
          const hexTop = y0 + 18;
          const pAmt = t.precipitateAmount ?? 1;
          const tubePath = `M${x0} ${y0} L${x0} ${bottom - tw / 2} A${tw / 2} ${tw / 2} 0 0 0 ${round3(x0 + tw)} ${bottom - tw / 2} L${round3(x0 + tw)} ${y0}`;
          const clip = `tube-${uid}-${i}`;
          return (
            <g key={i} opacity={t.dim ? 0.35 : 1}>
              <defs>
                <clipPath id={clip}>
                  <path d={`${tubePath} Z`} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clip})`}>
                <rect x={x0} y={aqTop} width={tw} height={bottom - aqTop + 2} fill={t.water ?? "#cfe3ff"} opacity={t.water ? 0.85 : 0.14} style={FADE} />
                {t.hexane !== undefined && <rect x={x0} y={hexTop} width={tw} height={aqTop - hexTop} fill={t.hexane ?? "#ffffff"} opacity={t.hexane ? 0.9 : 0.08} style={FADE} />}
                {t.precipitate && pAmt > 0 && <rect x={x0} y={round3(bottom + 2 - 14 * pAmt)} width={tw} height={round3(14 * pAmt)} fill={t.precipitate} opacity={0.95} stroke={isDark(t.precipitate) ? "#d6d3d1" : undefined} strokeWidth={1.2} style={FADE} />}
              </g>
              {t.hexane !== undefined && <line x1={x0} x2={round3(x0 + tw)} y1={aqTop} y2={aqTop} stroke="#ececec" strokeOpacity={0.35} strokeWidth={0.6} />}
              <path d={tubePath} fill="none" stroke="#9a9ca3" strokeWidth={1.2} />
              <text x={cx} y={bottom + 12} fontSize={7.5} textAnchor="middle" fill="#ececec">
                {t.label}
              </text>
              {t.sub && (
                <text x={cx} y={bottom + 20} fontSize={6.5} textAnchor="middle" fill="#9a9ca3">
                  {t.sub}
                </text>
              )}
              {t.demoOnly && (
                <text x={cx} y={y0 - 1} fontSize={6} textAnchor="middle" fill="#f97316">
                  never in a school lab
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
