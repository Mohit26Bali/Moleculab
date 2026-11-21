"use client";

import { useState } from "react";
import { round3 } from "@/lib/round";

export interface TrendPoint {
  Z: number;
  symbol: string;
  value: number;
}

export interface TrendSeries {
  label: string;
  colour: string;
  points: TrendPoint[];
  dashed?: boolean;
}

const PERIOD_STARTS = [1, 3, 11, 19, 37, 55, 87];
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];

/**
 * A property against atomic number, with alternate periods banded so the
 * repeating pattern is visible. One y-axis only: series in different units
 * belong in separate charts stacked over the same Z range (small multiples).
 * Hovering (or focusing) a point reads out its value; `notes` label chosen
 * points directly.
 */
export function TrendChart({
  series,
  unit,
  title,
  notes = [],
  zRange,
  height = 170,
}: {
  series: TrendSeries[];
  unit: string;
  title: string;
  notes?: { Z: number; text: string }[];
  zRange?: [number, number];
  height?: number;
}) {
  const [hover, setHover] = useState<{ s: string; p: TrendPoint } | null>(null);
  const all = series.flatMap((s) => s.points);
  const [zLo, zHi] = zRange ?? [Math.min(...all.map((p) => p.Z)), Math.max(...all.map((p) => p.Z))];
  const vals = all.map((p) => p.value);
  const yMin = Math.min(0, ...vals);
  const yMax = Math.max(...vals) * 1.08;
  const W = 340;
  const L = 34;
  const R = 8;
  const T = 12;
  const B = height - 24;
  const X = (z: number) => round3(L + ((z - zLo) / Math.max(1, zHi - zLo)) * (W - L - R));
  const Y = (v: number) => round3(B - ((v - yMin) / (yMax - yMin)) * (B - T));
  const ticks = niceTicks(yMin, yMax);

  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full max-w-md" role="img" aria-label={`${title}: ${series.map((s) => `${s.label}, ${s.points.map((p) => `${p.symbol} ${fmt(p.value)}`).join(", ")}`).join("; ")}`}>
        {PERIOD_STARTS.map((start, i) => {
          const a = Math.max(start, zLo) - 0.5;
          const b = Math.min(PERIOD_ENDS[i], zHi) + 0.5;
          if (b <= a || i % 2 === 0) return null;
          return <rect key={start} x={X(a)} y={T} width={round3(X(b) - X(a))} height={round3(B - T)} fill="#ececec" opacity={0.04} />;
        })}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(t) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
              {fmt(t)}
            </text>
          </g>
        ))}
        <text x={4} y={T - 3} fontSize={7} fill="#9a9ca3">
          {unit}
        </text>
        {series.map((s) => (
          <g key={s.label}>
            <path d={s.points.map((p, i) => `${i ? "L" : "M"}${X(p.Z)} ${Y(p.value)}`).join(" ")} fill="none" stroke={s.colour} strokeWidth={2} strokeDasharray={s.dashed ? "4 3" : undefined} strokeLinejoin="round" />
            {s.points.map((p) => (
              <g key={p.Z}>
                <circle cx={X(p.Z)} cy={Y(p.value)} r={hover?.p.Z === p.Z && hover.s === s.label ? 4.5 : 2.6} fill={s.colour} stroke="#0e0f11" strokeWidth={1} />
                <circle
                  cx={X(p.Z)}
                  cy={Y(p.value)}
                  r={8}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`${p.symbol}: ${fmt(p.value)} ${unit}`}
                  onPointerEnter={() => setHover({ s: s.label, p })}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover({ s: s.label, p })}
                  onBlur={() => setHover(null)}
                />
              </g>
            ))}
          </g>
        ))}
        {notes.map((n) => {
          const p = series[0].points.find((q) => q.Z === n.Z);
          if (!p) return null;
          return (
            <text key={n.Z} x={X(p.Z)} y={Y(p.value) - 7} fontSize={7.5} textAnchor="middle" fill="#ececec">
              {n.text}
            </text>
          );
        })}
        {[zLo, ...PERIOD_STARTS.filter((z) => z > zLo && z <= zHi), zHi].filter((z, i, a) => a.indexOf(z) === i).map((z) => (
          <text key={z} x={X(z)} y={B + 10} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {z}
          </text>
        ))}
        <text x={round3((L + W - R) / 2)} y={height - 3} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          atomic number Z (shaded bands: alternate periods)
        </text>
        {hover && (
          <text x={W - R} y={T + 8} fontSize={8.5} textAnchor="end" fill="#ececec" fontWeight={600}>
            {hover.p.symbol} (Z = {hover.p.Z}): {fmt(hover.p.value)} {unit}
            {series.length > 1 ? ` · ${hover.s}` : ""}
          </text>
        )}
      </svg>
      <figcaption className="flex flex-wrap justify-center gap-x-3 text-[11px] text-foreground-muted">
        <span>{title}</span>
        {series.length > 1 &&
          series.map((s) => (
            <span key={s.label} className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-4" style={{ background: s.colour }} />
              {s.label}
            </span>
          ))}
      </figcaption>
    </figure>
  );
}

function fmt(v: number): string {
  return Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
}

function niceTicks(lo: number, hi: number): number[] {
  const span = hi - lo;
  const step0 = span / 4;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? mag * 10;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(round3(t));
  return out;
}
