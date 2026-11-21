"use client";

import { LIME_CROSSOVER, kpLime } from "@/chem-engine/equilibrium/limestone";
import { round3 } from "@/lib/round";

const P_MAX = 3;

/** A pressure dial reading p bar (0–3). */
function Dial({ cx, cy, p }: { cx: number; cy: number; p: number }) {
  const a = Math.PI * (1 - Math.min(P_MAX, Math.max(0, p)) / P_MAX);
  const r = 22;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 4} fill="#1f2024" stroke="#9a9ca3" />
      {[0, 1, 2, 3].map((v) => {
        const b = Math.PI * (1 - v / P_MAX);
        return (
          <text key={v} x={round3(cx + (r - 6) * Math.cos(b))} y={round3(cy - (r - 6) * Math.sin(b) + 3)} fontSize={6} textAnchor="middle" fill="#9a9ca3">
            {v}
          </text>
        );
      })}
      <line x1={cx} y1={cy} x2={round3(cx + r * Math.cos(a))} y2={round3(cy - r * Math.sin(a))} stroke="#f97316" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={2} fill="#f97316" />
      <text x={cx} y={cy + 14} fontSize={7.5} textAnchor="middle" fill="#ececec">
        {p.toFixed(2)} bar
      </text>
    </g>
  );
}

/**
 * A sealed steel vessel (width ∝ volume) in a furnace, with limestone (white)
 * and lime (grey) at the bottom, CO₂ dots in the space, and a pressure dial.
 */
export function Vessel({ caco3, cao, p, T, V, maxMol = 0.12, label }: { caco3: number; cao: number; p: number; T: number; V: number; maxMol?: number; label?: string }) {
  const W = 240;
  const H = 170;
  const w = round3(60 + (Math.min(5, V) / 5) * 120);
  const x0 = round3(20 + (180 - w) / 2);
  const top = 50;
  const bottom = 140;
  const hS = round3((Math.min(maxMol, caco3) / maxMol) * 40);
  const hO = round3((Math.min(maxMol, cao) / maxMol) * 40);
  const glow = Math.min(1, Math.max(0, (T - 900) / 400));
  const dots = Math.min(60, Math.round(p * 20));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs" role="img" aria-label={`${label ?? "Sealed vessel"} at ${Math.round(T)} K, ${V} L: ${caco3.toFixed(3)} mol CaCO₃, ${cao.toFixed(3)} mol CaO, gauge ${p.toFixed(2)} bar`}>
        <rect x={10} y={top - 6} width={200} height={bottom - top + 22} rx={8} fill="#f97316" fillOpacity={0.06 + 0.22 * glow} />
        <rect x={x0} y={top} width={w} height={bottom - top} rx={4} fill="#111214" stroke="#9a9ca3" strokeWidth={2} />
        {Array.from({ length: dots }, (_, i) => (
          <circle key={i} cx={round3(x0 + 6 + ((i * 37) % 100) / 100 * (w - 12))} cy={round3(top + 6 + ((i * 53) % 100) / 100 * (bottom - top - 50))} r={1.6} fill="#a3a3a3" />
        ))}
        <rect x={x0 + 4} y={round3(bottom - 4 - hS - hO)} width={round3(w - 8)} height={hO} fill="#9ca3af" />
        <rect x={x0 + 4} y={round3(bottom - 4 - hS)} width={round3(w - 8)} height={hS} fill="#f5f5f4" />
        <line x1={x0 + w / 2} x2={x0 + w / 2} y1={top} y2={top - 16} stroke="#9a9ca3" strokeWidth={2} />
        <Dial cx={round3(x0 + w / 2)} cy={top - 24} p={p} />
        <text x={x0 + w + 6} y={bottom - 6} fontSize={7} fill="#f5f5f4">
          CaCO₃
        </text>
        <text x={x0 + w + 6} y={round3(bottom - 6 - hS)} fontSize={7} fill="#9ca3af">
          {cao > 0.0005 ? "CaO" : ""}
        </text>
        <text x={110} y={H - 4} fontSize={8} textAnchor="middle" fill="#ececec">
          {label ? `${label} · ` : ""}
          {Math.round(T)} K · {V} L
        </text>
      </svg>
    </figure>
  );
}

/** Gauge reading against time. */
export function PressureTrace({ series, upTo, Kp }: { series: { label: string; colour: string; values: number[] }[]; upTo: number; Kp: number }) {
  const W = 320;
  const H = 150;
  const L = 30;
  const R = 308;
  const T = 12;
  const B = 124;
  const n = series[0].values.length - 1;
  const max = Math.max(Kp * 1.2, ...series.flatMap((s) => s.values)) * 1.1;
  const X = (i: number) => round3(L + (i / n) * (R - L));
  const Y = (p: number) => round3(B - (p / max) * (B - T));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Pressure against time: ${series.map((s) => `${s.label} ${s.values[Math.min(upTo, n)].toFixed(2)} bar`).join("; ")}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={R} y1={Y(Kp)} y2={Y(Kp)} stroke="#ececec" strokeDasharray="4 3" strokeWidth={0.8} />
        <text x={R - 4} y={Y(Kp) + 11} fontSize={7.5} textAnchor="end" fill="#ececec">
          Kp = {Kp.toFixed(2)} bar
        </text>
        <text x={(L + R) / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          time →
        </text>
        <text x={10} y={(T + B) / 2} fontSize={8} fill="#9a9ca3" textAnchor="middle" transform={`rotate(-90 10 ${(T + B) / 2})`}>
          p(CO₂), bar
        </text>
        {series.map((s, k) => (
          <g key={s.label}>
            {upTo > 0 && <path d={s.values.slice(0, upTo + 1).map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join(" ")} fill="none" stroke={s.colour} strokeWidth={k ? 1.6 : 2.2} strokeDasharray={k ? "5 3" : undefined} />}
            <text x={R} y={T + 6 + k * 10} fontSize={8} textAnchor="end" fill={s.colour}>
              {s.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** p(CO₂) = Kp against temperature (Unit 5's ΔH° and ΔS°), with marked points and the 1 bar line. */
export function KpCurve({ marks, lo = 973, hi = 1223 }: { marks: number[]; lo?: number; hi?: number }) {
  const W = 320;
  const H = 160;
  const L = 32;
  const R = 308;
  const T = 12;
  const B = 130;
  const pMax = kpLime(hi) * 1.05;
  const X = (t: number) => round3(L + ((t - lo) / (hi - lo)) * (R - L));
  const Y = (p: number) => round3(B - (Math.min(pMax, p) / pMax) * (B - T));
  const pts = Array.from({ length: 61 }, (_, i) => lo + ((hi - lo) * i) / 60).map((t) => `${X(t)} ${Y(kpLime(t))}`);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Kp = p(CO₂) against temperature: ${marks.map((t) => `${t} K ${kpLime(t).toFixed(2)} bar`).join("; ")}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        {[lo, (lo + hi) / 2, hi].map((t) => (
          <text key={t} x={X(t)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {Math.round(t)}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          temperature, K
        </text>
        <line x1={L} x2={R} y1={Y(1)} y2={Y(1)} stroke="#f97316" strokeDasharray="4 3" strokeWidth={0.8} />
        <text x={L + 4} y={Y(1) - 3} fontSize={7.5} fill="#fb923c">
          1 bar: ΔG° = 0 at {Math.round(LIME_CROSSOVER)} K (5.7&apos;s lime kiln)
        </text>
        <path d={`M${pts.join(" L")}`} fill="none" stroke="#38bdf8" strokeWidth={2} />
        {marks.map((t) => (
          <g key={t}>
            <circle cx={X(t)} cy={Y(kpLime(t))} r={3.5} fill="#38bdf8" />
            <text x={X(t) - 5} y={Y(kpLime(t)) - 5} fontSize={8} textAnchor="end" fill="#ececec">
              {kpLime(t).toFixed(2)}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** Heterogeneous equilibria and their K: the pure solids and liquids crossed out. */
export function KTable({ rows }: { rows: { eq: string; K: string; note: string }[] }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2">equilibrium</th>
          <th className="pr-2">K</th>
          <th>left out</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.eq} className="border-t border-panel-border">
            <td className="py-1 pr-2">{r.eq}</td>
            <td className="pr-2 font-mono text-amber-300">{r.K}</td>
            <td className="text-foreground-muted">{r.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
