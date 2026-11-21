"use client";

import { round3 } from "@/lib/round";

const CHLORINE = "#bef264";

/**
 * Methane + chlorine in two gas jars: one kept dark, one in sunlight. In the
 * light jar the yellow-green fades with `t`, oily drops form, and damp blue
 * litmus at the mouth turns red (HCl).
 */
export function GasJars({ t }: { t: number }) {
  const jar = (x: number, lit: boolean) => {
    const fade = lit ? Math.min(1, t * 1.3) : 0;
    const litmus = lit && t > 0.5 ? "#ef4444" : "#3b82f6";
    return (
      <g>
        <rect x={x} y={40} width={80} height={110} rx={6} fill={CHLORINE} fillOpacity={round3(0.45 * (1 - fade) + 0.03)} stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={x - 4} y={34} width={88} height={7} rx={2} fill="#6c6f76" />
        <rect x={x + 34} y={12} width={12} height={22} rx={2} fill={litmus} opacity={0.85} />
        {lit &&
          fade > 0.4 &&
          [0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={x + 14 + k * 13} cy={round3(144 - (k % 2) * 3)} rx={3} ry={2} fill="#e7e5e4" opacity={round3(Math.min(1, (fade - 0.4) * 2))} />)}
        <text x={x + 40} y={168} fontSize={9} textAnchor="middle" fill="#ececec">
          {lit ? "in sunlight" : "in the dark"}
        </text>
      </g>
    );
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 300 180" className="w-full max-w-md" role="img" aria-label={`Methane and chlorine: dark jar stays yellow-green; light jar ${t > 0.4 ? "has faded, with oily drops, and the litmus is red" : "is starting to react"}`}>
        {jar(30, false)}
        {jar(180, true)}
        {t > 0 && [0, 1, 2].map((k) => <line key={k} x1={290 - k * 12} y1={4} x2={round3(268 - k * 12)} y2={30} stroke="#facc15" strokeWidth={1.4} opacity={0.8} />)}
        <text x={150} y={10} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          damp blue litmus at each mouth
        </text>
      </svg>
    </figure>
  );
}

/** Products of a monohalogenation: the share if every H reacted alike, against the real share. */
export function ShareBars({ rows, t = 1 }: { rows: { name: string; statistical: number; percent: number }[]; t?: number }) {
  const L = 118;
  const W = 300 - L - 30;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 300 ${rows.length * 34 + 24}`} className="w-full max-w-md" role="img" aria-label={rows.map((r) => `${r.name}: ${r.statistical.toFixed(0)} % by counting H, ${r.percent.toFixed(0)} % actually`).join("; ")}>
        {rows.map((r, i) => {
          const y = 8 + i * 34;
          return (
            <g key={r.name}>
              <text x={L - 4} y={y + 14} fontSize={8.5} textAnchor="end" fill="#ececec">
                {r.name}
              </text>
              <rect x={L} y={y} width={round3((W * r.statistical) / 100)} height={10} rx={2} fill="#9a9ca3" opacity={0.55} />
              <rect x={L} y={y + 13} width={round3((W * r.percent * t) / 100)} height={10} rx={2} fill="#4ade80" opacity={0.85} />
              <text x={round3(L + (W * r.statistical) / 100 + 3)} y={y + 8} fontSize={7} fill="#9a9ca3">
                {r.statistical.toFixed(0)}%
              </text>
              {t > 0.9 && (
                <text x={round3(L + (W * r.percent) / 100 + 3)} y={y + 21} fontSize={7.5} fill="#4ade80">
                  {r.percent.toFixed(0)}%
                </text>
              )}
            </g>
          );
        })}
        <text x={L} y={rows.length * 34 + 18} fontSize={7.5} fill="#9a9ca3">
          grey: counting H only · green: with reactivity
        </text>
      </svg>
    </figure>
  );
}

/** Enthalpy of combustion against the number of carbons. */
export function CombustionChart({ data, upTo = 8, highlight }: { data: Record<number, number>; upTo?: number; highlight?: number }) {
  const ns = Object.keys(data).map(Number).filter((n) => n <= upTo);
  const L = 40;
  const B = 130;
  const X = (n: number) => L + (n - 0.5) * 30;
  const Y = (h: number) => round3(B - (-h / 5600) * 110);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 300 160" className="w-full max-w-md" role="img" aria-label={`Enthalpy of combustion: ${ns.map((n) => `C${n} ${data[n]} kJ/mol`).join(", ")}`}>
        <line x1={L} x2={290} y1={B} y2={B} stroke="#6c6f76" />
        {ns.map((n) => (
          <g key={n}>
            <rect x={X(n) - 9} y={Y(data[n])} width={18} height={round3(B - Y(data[n]))} rx={2} fill={highlight === n ? "#f59e0b" : "#f97316"} opacity={highlight === n ? 1 : 0.7} />
            <text x={X(n)} y={B + 11} fontSize={8} textAnchor="middle" fill="#9a9ca3">
              C{n}
            </text>
            <text x={X(n)} y={Y(data[n]) - 3} fontSize={6.5} textAnchor="middle" fill="#ececec">
              {-data[n]}
            </text>
          </g>
        ))}
        <text x={L} y={12} fontSize={8} fill="#9a9ca3">
          −ΔcH°, kJ mol⁻¹ (straight-chain alkanes)
        </text>
      </svg>
    </figure>
  );
}
