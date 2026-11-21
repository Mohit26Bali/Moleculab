"use client";

import { sci } from "@/lib/formatScientific";
import { round3 } from "@/lib/round";

/**
 * Each row's ionic product on a log axis, against the Ksp line: rows to the
 * right of the line precipitate.
 */
export function IonProductLadder({ rows, Ksp, lo = -14, hi = -4 }: { rows: { label: string; Q: number }[]; Ksp: number; lo?: number; hi?: number }) {
  const W = 320;
  const L = 70;
  const R = 306;
  const rowH = 26;
  const H = 34 + rows.length * rowH + 16;
  const X = (v: number) => round3(L + ((Math.min(hi, Math.max(lo, Math.log10(v))) - lo) / (hi - lo)) * (R - L));
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((e) => e % 2 === 0);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Ionic product against Ksp = ${sci(Ksp, 1)}: ${rows.map((r) => `${r.label}: ${sci(r.Q, 1)}, ${r.Q > Ksp ? "precipitates" : "stays clear"}`).join("; ")}`}>
        <rect x={X(Ksp)} y={18} width={round3(R - X(Ksp))} height={rows.length * rowH + 8} fill="#f97316" fillOpacity={0.08} />
        <line x1={X(Ksp)} x2={X(Ksp)} y1={14} y2={26 + rows.length * rowH} stroke="#ececec" strokeDasharray="4 3" />
        <text x={X(Ksp)} y={10} fontSize={8.5} textAnchor="middle" fill="#ececec">
          Ksp = {sci(Ksp, 1)}
        </text>
        <text x={R} y={10} fontSize={7.5} textAnchor="end" fill="#fb923c">
          precipitate →
        </text>
        {rows.map((r, i) => {
          const y = 34 + i * rowH;
          const over = r.Q > Ksp;
          return (
            <g key={r.label}>
              <text x={L - 6} y={y + 3} fontSize={8} textAnchor="end" fill="#ececec">
                {r.label}
              </text>
              <line x1={L} x2={R} y1={y} y2={y} stroke="#3a3c42" />
              <circle cx={X(r.Q)} cy={y} r={4.5} fill={over ? "#f97316" : "#38bdf8"} />
              <text x={round3(X(r.Q) + 7)} y={y - 6} fontSize={7.5} fill={over ? "#fb923c" : "#7dd3fc"}>
                {sci(r.Q, 1)}
              </text>
            </g>
          );
        })}
        {ticks.map((e) => (
          <text key={e} x={X(10 ** e)} y={H - 4} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            10{String(e).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}
          </text>
        ))}
      </svg>
    </figure>
  );
}

/** Horizontal bars, linear or log, each with its value printed. */
export function ValueBars({ bars, log = false, unit, caption }: { bars: { label: string; value: number; colour?: string; note?: string }[]; log?: boolean; unit: string; caption?: string }) {
  const W = 320;
  const L = 82;
  const R = 250;
  const rowH = 30;
  const H = bars.length * rowH + 8;
  const vals = bars.map((b) => b.value).filter((v) => v > 0);
  if (!vals.length) vals.push(1);
  const max = Math.max(...vals);
  const minLog = Math.floor(Math.log10(Math.min(...vals))) - 1;
  const maxLog = Math.ceil(Math.log10(max));
  const len = (v: number) => (v <= 0 ? 0 : log ? ((Math.log10(v) - minLog) / (maxLog - minLog)) * (R - L) : (v / max) * (R - L));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${caption ?? "Values"}: ${bars.map((b) => `${b.label} ${sci(b.value, 2)} ${unit}`).join("; ")}`}>
        {bars.map((b, i) => {
          const y = 6 + i * rowH;
          return (
            <g key={b.label}>
              <text x={L - 6} y={y + 12} fontSize={8.5} textAnchor="end" fill="#ececec">
                {b.label}
              </text>
              <rect x={L} y={y + 2} width={round3(Math.max(2, len(b.value)))} height={14} rx={2} fill={b.colour ?? "#38bdf8"} fillOpacity={0.85} />
              <text x={round3(L + Math.max(2, len(b.value)) + 4)} y={y + 12} fontSize={8} fill="#ececec">
                {sci(b.value, 2)} {unit}
              </text>
              {b.note && (
                <text x={L} y={y + 26} fontSize={7} fill="#9a9ca3">
                  {b.note}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}{log ? " (log scale)" : ""}</figcaption>}
    </figure>
  );
}

/** Saturated brine with HCl gas bubbling in; white NaCl crystals settle as t rises. */
export function BrineBeaker({ t, crystals }: { t: number; crystals: number }) {
  const n = Math.round(40 * crystals * Math.min(1, t * 1.4));
  const bubbles = t > 0 && t < 1 ? 14 : 0;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-xs" role="img" aria-label={`Saturated brine${t > 0 ? " with hydrogen chloride bubbled in" : ""}: ${n > 0 ? "white salt crystals settling" : "clear"}`}>
        <rect x={80} y={50} width={140} height={98} fill="#cfe3ff" fillOpacity={0.16} />
        <path d="M76 24 L80 148 Q80 154 86 154 L214 154 Q220 154 220 148 L224 24" fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <path d="M250 6 L250 20 L180 20 L180 130" fill="none" stroke="#d6d3d1" strokeWidth={3} />
        <text x={252} y={16} fontSize={8} fill="#9a9ca3">
          HCl(g)
        </text>
        {Array.from({ length: bubbles }, (_, i) => {
          const f = (t * 5 + i / bubbles) % 1;
          return <circle key={i} cx={round3(176 + ((i * 7) % 10))} cy={round3(128 - f * 76)} r={2} fill="none" stroke="#ececec" strokeWidth={0.8} />;
        })}
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={round3(88 + ((i * 29) % 120))} y={round3(146 - 4 * Math.floor(i / 14) - ((i * 13) % 3))} width={4} height={4} fill="#fafaf9" transform={`rotate(${(i * 37) % 45} ${round3(90 + ((i * 29) % 120))} ${round3(148 - 4 * Math.floor(i / 14))})`} />
        ))}
        <text x={150} y={168} fontSize={9} textAnchor="middle" fill="#ececec">
          saturated NaCl solution
        </text>
      </svg>
    </figure>
  );
}
