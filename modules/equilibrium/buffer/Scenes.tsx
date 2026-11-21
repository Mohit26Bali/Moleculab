"use client";

import { universalIndicator } from "@/chem-engine/equilibrium/acidBase";
import { round3 } from "@/lib/round";

/** pH (0–14) against volume added, one line per beaker, drawn up to `upToMl`. */
export function AdditionChart({ curves, maxMl, upToMl, xLabel, band, marker }: { curves: { label: string; colour: string; points: { ml: number; pH: number }[] }[]; maxMl: number; upToMl: number; xLabel: string; band?: [number, number]; marker?: number }) {
  const W = 320;
  const H = 190;
  const L = 30;
  const R = 308;
  const T = 10;
  const B = 156;
  const X = (ml: number) => round3(L + (ml / maxMl) * (R - L));
  const Y = (p: number) => round3(B - (Math.min(14, Math.max(0, p)) / 14) * (B - T));
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => maxMl * f);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`pH against ${xLabel}: ${curves.map((c) => { const last = c.points.filter((p) => p.ml <= upToMl + 1e-9).pop(); return `${c.label} ${last ? last.pH.toFixed(2) : ""}`; }).join("; ")}`}>
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={L - 6} y={Y(i + 1)} width={4} height={round3(Y(i) - Y(i + 1))} fill={universalIndicator(i + 0.5).colour} />
        ))}
        {band && <rect x={L} y={Y(band[1])} width={R - L} height={round3(Y(band[0]) - Y(band[1]))} fill="#22c55e" fillOpacity={0.3} />}
        {[0, 2, 4, 6, 7, 8, 10, 12, 14].map((p) => (
          <g key={p}>
            <line x1={L} x2={R} y1={Y(p)} y2={Y(p)} stroke="#3a3c42" strokeWidth={0.5} />
            {p % 2 === 0 && (
              <text x={L - 9} y={Y(p) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
                {p}
              </text>
            )}
          </g>
        ))}
        {xTicks.map((ml) => (
          <text key={ml} x={X(ml)} y={B + 11} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {Number(ml.toPrecision(3))}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 8} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {xLabel}
        </text>
        {curves.map((c, k) => {
          const pts = c.points.filter((p) => p.ml <= upToMl + 1e-9);
          const last = marker === undefined ? pts[pts.length - 1] : pts.reduce((a, p) => (Math.abs(p.ml - marker) < Math.abs(a.ml - marker) ? p : a), pts[0]);
          return (
            <g key={c.label}>
              {pts.length > 1 && <path d={pts.map((p, i) => `${i ? "L" : "M"}${X(p.ml)} ${Y(p.pH)}`).join(" ")} fill="none" stroke={c.colour} strokeWidth={2} />}
              {last && <circle cx={X(last.ml)} cy={Y(last.pH)} r={3} fill={c.colour} />}
              <text x={R} y={T + 8 + k * 10} fontSize={8} textAnchor="end" fill={c.colour}>
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Moles of weak acid HA and its base A⁻ in the beaker, and what has been added. */
export function BufferBars({ acid, base, acidLabel, baseLabel, unit = "mmol", max }: { acid: number; base: number; acidLabel: string; baseLabel: string; unit?: string; max: number }) {
  const W = 320;
  const L = 74;
  const R = 270;
  const len = (v: number) => round3((Math.max(0, v) / max) * (R - L));
  const rows = [
    { label: acidLabel, v: acid, colour: "#f97316" },
    { label: baseLabel, v: base, colour: "#38bdf8" },
  ];
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 74`} className="w-full max-w-md" role="img" aria-label={rows.map((r) => `${r.label}: ${r.v.toFixed(2)} ${unit}`).join("; ")}>
        {rows.map((r, i) => (
          <g key={r.label}>
            <text x={L - 6} y={22 + i * 30} fontSize={9} textAnchor="end" fill="#ececec">
              {r.label}
            </text>
            <rect x={L} y={10 + i * 30} width={R - L} height={16} rx={3} fill="none" stroke="#3a3c42" />
            <rect x={L} y={10 + i * 30} width={len(r.v)} height={16} rx={3} fill={r.colour} fillOpacity={0.8} />
            <text x={len(r.v) > (R - L) * 0.7 ? round3(L + len(r.v) - 4) : round3(L + len(r.v) + 4)} y={22 + i * 30} fontSize={8.5} textAnchor={len(r.v) > (R - L) * 0.7 ? "end" : "start"} fill={len(r.v) > (R - L) * 0.7 ? "#0f0f10" : "#ececec"} fontWeight={len(r.v) > (R - L) * 0.7 ? 700 : 400}>
              {r.v.toFixed(2)} {unit}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
