"use client";

import { useId } from "react";
import { universalIndicator } from "@/chem-engine/equilibrium/acidBase";
import { round3 } from "@/lib/round";

const fmtPH = (p: number) => (p < 0 ? `−${(-p).toFixed(2)}` : p.toFixed(2));

/** The pH scale 0–14 in universal-indicator colours, with labelled markers and an optional pointer. */
export function PHScale({ markers = [], pointer, pointerLabel }: { markers?: { label: string; pH: number }[]; pointer?: number; pointerLabel?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 340;
  const L = 14;
  const R = 326;
  const X = (p: number) => round3(L + (Math.min(14, Math.max(0, p)) / 14) * (R - L));
  const stops = Array.from({ length: 15 }, (_, i) => i);
  const sorted = [...markers].sort((a, b) => a.pH - b.pH);
  const H = 70 + (sorted.length ? 28 : 0);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`pH scale${pointer !== undefined ? `, pointer at pH ${fmtPH(pointer)}` : ""}${sorted.length ? `: ${sorted.map((m) => `${m.label} ${m.pH.toFixed(1)}`).join(", ")}` : ""}`}>
        <defs>
          <linearGradient id={`ph-${uid}`} x1="0" x2="1" y1="0" y2="0">
            {stops.map((p) => (
              <stop key={p} offset={p / 14} stopColor={universalIndicator(p).colour} />
            ))}
          </linearGradient>
        </defs>
        <text x={L} y={12} fontSize={8} fill="#9a9ca3">
          acidic
        </text>
        <text x={W / 2} y={12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          neutral
        </text>
        <text x={R} y={12} fontSize={8} textAnchor="end" fill="#9a9ca3">
          alkaline
        </text>
        <rect x={L} y={22} width={R - L} height={18} rx={4} fill={`url(#ph-${uid})`} />
        {stops.map((p) => (
          <text key={p} x={X(p)} y={52} fontSize={7.5} textAnchor="middle" fill="#ececec">
            {p}
          </text>
        ))}
        {sorted.map((m, i) => (
          <g key={m.label}>
            <line x1={X(m.pH)} x2={X(m.pH)} y1={40} y2={i % 2 ? 76 : 64} stroke="#ececec" strokeOpacity={0.5} strokeWidth={0.8} />
            <text x={X(m.pH)} y={i % 2 ? 85 : 73} fontSize={7} textAnchor="middle" fill="#ececec">
              {m.label}
            </text>
          </g>
        ))}
        {pointer !== undefined && (
          <g>
            <path d={`M${X(pointer)} 21 l-5 -7 h10 z`} fill="#ececec" />
            <text x={X(pointer)} y={H - 4} fontSize={8.5} textAnchor="middle" fill="#facc15" fontWeight={700}>
              {pointerLabel ?? `pH ${fmtPH(pointer)}`}
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}

/**
 * Test tubes of acid, each with a strip of magnesium fizzing. `rate` (0–1)
 * sets how many bubbles rise; `ribbon` (0–1) is how much metal is left.
 * Bubble positions are a pure function of t, so the picture is deterministic.
 */
export function MgTubes({ tubes, t }: { tubes: { label: string; sub?: string; rate: number; ribbon: number; colour?: string }[]; t: number }) {
  const W = 320;
  const H = 180;
  const cell = W / tubes.length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Magnesium in acid: ${tubes.map((tb) => `${tb.label}: ${tb.rate > 0.5 ? "fizzing hard" : tb.rate > 0.05 ? "a few bubbles" : "hardly any bubbles"}`).join("; ")}`}>
        {tubes.map((tb, k) => {
          const cx = cell * k + cell / 2;
          const x0 = cx - 18;
          const top = 20;
          const bottom = 140;
          const n = Math.round(30 * tb.rate);
          const bubbles = Array.from({ length: n }, (_, i) => {
            const phase = (i * 0.618034) % 1;
            const f = (t * (2 + (i % 3)) + phase) % 1;
            return { x: round3(cx - 10 + ((i * 37) % 20)), y: round3(bottom - 12 - f * (bottom - top - 30)), r: 1.2 + (i % 3) * 0.6 };
          });
          return (
            <g key={tb.label}>
              <rect x={x0} y={top + 24} width={36} height={bottom - top - 24} fill={tb.colour ?? "#cfe3ff"} fillOpacity={tb.colour ? 0.55 : 0.14} />
              <path d={`M${x0} ${top} L${x0} ${bottom} Q${cx} ${bottom + 14} ${x0 + 36} ${bottom} L${x0 + 36} ${top}`} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
              <rect x={cx - 3} y={round3(bottom - 4 - 26 * tb.ribbon)} width={6} height={round3(26 * tb.ribbon)} fill="#d4d4d8" />
              {bubbles.map((b, i) => (
                <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="none" stroke="#ececec" strokeWidth={0.8} />
              ))}
              <text x={cx} y={bottom + 22} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={600}>
                {tb.label}
              </text>
              {tb.sub && (
                <text x={cx} y={bottom + 31} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                  {tb.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** 100 acid molecules: how many have given up their H⁺ (filled) and how many are still whole (hollow). */
export function IonGrid({ groups, legend = "● gave its H⁺ to water (H₃O⁺ formed) · ○ still a whole molecule" }: { groups: { label: string; ionised: number }[]; legend?: string }) {
  const W = 320;
  const cell = W / groups.length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 150`} className="w-full max-w-sm" role="img" aria-label={groups.map((g) => `${g.label}: ${Math.round(g.ionised * 100)} in 100 ionised`).join("; ")}>
        {groups.map((g, k) => {
          const n = Math.round(g.ionised * 100);
          const x0 = cell * k + cell / 2 - 55;
          return (
            <g key={g.label}>
              {Array.from({ length: 100 }, (_, i) => (
                <circle key={i} cx={x0 + (i % 10) * 11 + 5} cy={14 + Math.floor(i / 10) * 11} r={3.6} fill={i < n ? "#f97316" : "none"} stroke={i < n ? "#f97316" : "#6c6f76"} strokeWidth={1} />
              ))}
              <text x={cell * k + cell / 2} y={136} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={600}>
                {g.label}
              </text>
              <text x={cell * k + cell / 2} y={147} fontSize={8} textAnchor="middle" fill="#fb923c">
                {g.ionised >= 0.995 ? "100" : g.ionised < 0.1 ? Number((g.ionised * 100).toPrecision(2)) : Math.round(g.ionised * 100)} in 100 ionised
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{legend}</figcaption>
    </figure>
  );
}

/** pH against dilution step: the shortcut −log C (dashed) and the exact answer (solid), which levels off at 7. */
export function DilutionChart({ points, upTo }: { points: { C: number; exact: number; naive: number }[]; upTo: number }) {
  const W = 320;
  const H = 180;
  const L = 34;
  const R = 310;
  const T = 12;
  const B = 150;
  const X = (i: number) => round3(L + (i / (points.length - 1)) * (R - L));
  const Y = (p: number) => round3(T + (Math.min(12, Math.max(0, p)) / 12) * (B - T));
  const shown = points.slice(0, upTo + 1);
  const path = (k: "exact" | "naive") => shown.map((p, i) => `${i ? "L" : "M"}${X(i)} ${Y(p[k])}`).join(" ");
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`pH on dilution: ${shown.map((p) => `${p.C.toExponential(0)} M, exact ${p.exact.toFixed(2)}`).join("; ")}`}>
        {[0, 2, 4, 7, 10, 12].map((p) => (
          <g key={p}>
            <line x1={L} x2={R} y1={Y(p)} y2={Y(p)} stroke={p === 7 ? "#22c55e" : "#3a3c42"} strokeDasharray={p === 7 ? "4 3" : undefined} strokeWidth={p === 7 ? 1 : 0.6} />
            <text x={L - 4} y={Y(p) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {p}
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={i} x={X(i)} y={B + 12} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            10{["⁻¹", "⁻²", "⁻³", "⁻⁴", "⁻⁵", "⁻⁶", "⁻⁷", "⁻⁸", "⁻⁹", "⁻¹⁰"][Math.round(-Math.log10(p.C)) - 1] ?? ""}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          [HCl] added, mol L⁻¹
        </text>
        <text x={8} y={(T + B) / 2} fontSize={8} fill="#9a9ca3" transform={`rotate(-90 8 ${(T + B) / 2})`} textAnchor="middle">
          pH
        </text>
        {shown.length > 1 && <path d={path("naive")} fill="none" stroke="#f97316" strokeWidth={1.4} strokeDasharray="5 3" />}
        {shown.length > 1 && <path d={path("exact")} fill="none" stroke="#38bdf8" strokeWidth={2} />}
        {shown.map((p, i) => (
          <circle key={i} cx={X(i)} cy={Y(p.exact)} r={2.4} fill="#38bdf8" />
        ))}
        <text x={R} y={T + 8} fontSize={8} textAnchor="end" fill="#f97316">
          shortcut −log C
        </text>
        <text x={R} y={T + 18} fontSize={8} textAnchor="end" fill="#38bdf8">
          exact (water counted)
        </text>
      </svg>
    </figure>
  );
}

/** pH and pOH as two bars that always add up to pKw (14 at 298 K). */
export function KwBars({ pH, pOH }: { pH: number; pOH: number }) {
  const W = 320;
  const L = 20;
  const R = 300;
  const total = pH + pOH;
  const split = round3(L + (pH / total) * (R - L));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 70`} className="w-full max-w-sm" role="img" aria-label={`pH ${pH.toFixed(2)} plus pOH ${pOH.toFixed(2)} = ${total.toFixed(2)}`}>
        <rect x={L} y={20} width={split - L} height={22} fill="#f97316" fillOpacity={0.75} />
        <rect x={split} y={20} width={R - split} height={22} fill="#3b82f6" fillOpacity={0.75} />

        <text x={W / 2} y={12} fontSize={9} textAnchor="middle" fill="#ececec">
          pH + pOH = {total.toFixed(2)}
        </text>
        <text x={L} y={58} fontSize={8.5} fill="#fb923c" fontWeight={700}>
          pH {pH.toFixed(2)} = −log[H₃O⁺]
        </text>
        <text x={R} y={58} fontSize={8.5} textAnchor="end" fill="#60a5fa" fontWeight={700}>
          pOH {pOH.toFixed(2)} = −log[OH⁻]
        </text>
      </svg>
    </figure>
  );
}

/** A beaker with universal indicator and a pH meter dipped in. */
export function IndicatorBeaker({ pH, label }: { pH: number; label: string }) {
  const { colour, name } = universalIndicator(pH);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 160" className="w-full max-w-xs" role="img" aria-label={`${label} with universal indicator: ${name}; pH meter reads ${fmtPH(pH)}`}>
        <rect x={70} y={60} width={110} height={80} fill={colour} fillOpacity={0.8} style={{ transition: "fill 600ms ease" }} />
        <path d="M66 30 L70 140 Q70 146 76 146 L174 146 Q180 146 180 140 L184 30" fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <line x1={150} x2={150} y1={20} y2={128} stroke="#d6d3d1" strokeWidth={4} />
        <circle cx={150} cy={130} r={5} fill="#d6d3d1" />
        <path d="M150 20 Q150 8 200 8 L220 8" fill="none" stroke="#6c6f76" strokeWidth={1.4} />
        <rect x={220} y={2} width={92} height={50} rx={6} fill="#1f2024" stroke="#6c6f76" />
        <text x={266} y={34} fontSize={20} textAnchor="middle" fill="#4ade80" fontFamily="monospace">
          {fmtPH(pH)}
        </text>
        <text x={266} y={46} fontSize={7} textAnchor="middle" fill="#9a9ca3">
          pH meter
        </text>
        <text x={125} y={158} fontSize={9} textAnchor="middle" fill="#ececec">
          {label} · {name}
        </text>
      </svg>
    </figure>
  );
}
