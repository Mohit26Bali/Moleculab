"use client";

import { weakSolution, type WeakKind } from "@/chem-engine/equilibrium/acidBase";
import { round3 } from "@/lib/round";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const pow10 = (e: number) => `10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).replace(/\d/g, (d) => SUP[Number(d)])}`;

/**
 * Ostwald's dilution law: degree of ionisation α against log C. The exact α
 * (solid) and the shortcut √(K/C) (dashed), which runs past 100 % when the
 * solution is very dilute. `fromLog`/`toLog` limit the drawn stretch (for
 * animating a dilution); `point` marks the current solution.
 */
export function OstwaldChart({ kind, K, fromLog = 0, toLog = -6, point }: { kind: WeakKind; K: number; fromLog?: number; toLog?: number; point?: { C: number } }) {
  const W = 320;
  const H = 190;
  const L = 36;
  const R = 308;
  const T = 14;
  const B = 156;
  const YMAX = 1.2;
  const X = (lg: number) => round3(L + ((0 - lg) / 6) * (R - L));
  const Y = (a: number) => round3(B - (Math.min(YMAX, a) / YMAX) * (B - T));
  const n = 60;
  const pts = Array.from({ length: n + 1 }, (_, i) => fromLog + ((toLog - fromLog) * i) / n).map((lg) => {
    const w = weakSolution(kind, K, 10 ** lg);
    return { lg, exact: w.alphaExact, approx: w.alphaApprox };
  });
  const path = (k: "exact" | "approx") => pts.map((p, i) => `${i ? "L" : "M"}${X(p.lg)} ${Y(p[k])}`).join(" ");
  const cur = point ? weakSolution(kind, K, point.C) : null;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Degree of ionisation against concentration${cur && point ? `: at ${point.C.toExponential(1)} M, exact ${(cur.alphaExact * 100).toFixed(2)} %, shortcut ${(cur.alphaApprox * 100).toFixed(2)} %` : ""}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((a) => (
          <g key={a}>
            <line x1={L} x2={R} y1={Y(a)} y2={Y(a)} stroke={a === 1 ? "#ececec" : "#3a3c42"} strokeDasharray={a === 1 ? "4 3" : undefined} strokeWidth={a === 1 ? 0.8 : 0.6} />
            <text x={L - 4} y={Y(a) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {a * 100}%
            </text>
          </g>
        ))}
        <text x={L + 4} y={Y(1) + 9} fontSize={7} fill="#ececec">
          100 % ionised: the most possible
        </text>
        {[0, -1, -2, -3, -4, -5, -6].map((e) => (
          <text key={e} x={X(e)} y={B + 12} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {e === 0 ? "1" : pow10(e)}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          concentration C, mol L⁻¹ (more dilute →)
        </text>
        <path d={path("approx")} fill="none" stroke="#f97316" strokeWidth={1.4} strokeDasharray="5 3" />
        <path d={path("exact")} fill="none" stroke="#38bdf8" strokeWidth={2} />
        {cur && point && (
          <g>
            <circle cx={X(Math.log10(point.C))} cy={Y(cur.alphaExact)} r={4} fill="#38bdf8" />
            <circle cx={X(Math.log10(point.C))} cy={Y(cur.alphaApprox)} r={3} fill="none" stroke="#f97316" strokeWidth={1.4} />
          </g>
        )}
        <text x={L + 4} y={T + 4} fontSize={8} fill="#38bdf8">
          exact α
        </text>
        <text x={L + 4} y={T + 14} fontSize={8} fill="#f97316">
          shortcut √({kind === "acid" ? "Ka" : "Kb"}/C)
        </text>
      </svg>
    </figure>
  );
}
