"use client";

import { crossover, dG, type SignCase } from "@/chem-engine/thermo/gibbs";
import { round3 } from "@/lib/round";

const minus = (x: number, d = 0) => (x < 0 ? `−${(-x).toFixed(d)}` : x.toFixed(d));

/** Ice in a room at +10 °C (it melts) and water in a freezer at −10 °C (it freezes). `t` 0–1. */
export function IceScene({ t }: { t: number }) {
  const W = 320;
  const H = 170;
  const melt = Math.min(1, t * 1.2);
  const freeze = Math.min(1, t * 1.2);
  const side = 34 * (1 - melt * 0.85);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`At +10 °C an ice cube ${melt > 0.5 ? "has mostly melted into a puddle" : "sits on a plate"}; at −10 °C a glass of water ${freeze > 0.5 ? "has frozen solid" : "is still liquid"}`}>
        <rect x={6} y={6} width={150} height={150} rx={6} fill="#f97316" fillOpacity={0.05} stroke="#4b4e54" />
        <text x={81} y={24} fontSize={12} textAnchor="middle" fill="#fb923c" fontWeight={700}>
          +10 °C
        </text>
        <ellipse cx={81} cy={128} rx={56} ry={7} fill="#9a9ca3" fillOpacity={0.3} />
        <ellipse cx={81} cy={126} rx={round3(10 + 38 * melt)} ry={round3(2 + 3 * melt)} fill="#7dd3fc" fillOpacity={0.6} />
        <rect x={round3(81 - side / 2)} y={round3(124 - side)} width={round3(side)} height={round3(side)} rx={3} fill="#e0f2fe" fillOpacity={0.85} />
        <rect x={164} y={6} width={150} height={150} rx={6} fill="#38bdf8" fillOpacity={0.06} stroke="#4b4e54" />
        <text x={239} y={24} fontSize={12} textAnchor="middle" fill="#7dd3fc" fontWeight={700}>
          −10 °C
        </text>
        <path d="M214 50 L218 130 L260 130 L264 50" fill="none" stroke="#d6d3d1" strokeWidth={1.5} />
        <path d="M215.5 70 L218.3 129 L259.7 129 L262.5 70 Z" fill="#7dd3fc" fillOpacity={0.45} />
        <path d={`M215.5 ${round3(129 - 59 * freeze)} L218.3 129 L259.7 129 L262.5 ${round3(129 - 59 * freeze)} Z`} fill="#e0f2fe" fillOpacity={0.85} />
      </svg>
    </figure>
  );
}

/**
 * A lime kiln: limestone lumps heated, a delivery tube into limewater. Above
 * the crossover (about 1110 K), CO₂ pours out and the limewater turns milky.
 * FLAG: the real decomposition temperature depends on the CO₂ pressure (about
 * 1110–1170 K quoted). VERIFY.
 */
export function KilnScene({ T, crossT, t }: { T: number; crossT: number; t: number }) {
  const W = 320;
  const H = 190;
  const going = T > crossT;
  const extent = going ? Math.min(1, ((T - crossT) / 150) * 0.6 + 0.4 * t) : 0;
  const glow = Math.min(1, Math.max(0, (T - 700) / 800));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Lime kiln at ${Math.round(T)} K (${Math.round(T - 273)} °C): ${going ? "limestone decomposing; carbon dioxide bubbles into the limewater, which turns milky" : "no gas given off; the limewater stays clear"}`}>
        <path d="M30 40 L60 160 L170 160 L200 40 Z" fill="#78350f" fillOpacity={0.4} stroke="#a16207" />
        <rect x={60} y={130} width={110} height={30} fill="#f97316" fillOpacity={round3(0.15 + 0.6 * glow)} />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={78 + (i % 5) * 20} cy={110 - Math.floor(i / 5) * 18} r={9} fill={going && i / 9 < extent ? "#f5f5f4" : "#a8a29e"} />
        ))}
        <path d="M200 50 L250 50 L250 120" fill="none" stroke="#9a9ca3" strokeWidth={2} />
        <path d="M236 80 L236 160 Q236 168 244 168 L256 168 Q264 168 264 160 L264 80" fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <rect x={237} y={110} width={26} height={57} fill="#f5f5f4" fillOpacity={round3(0.1 + 0.7 * extent)} />
        {going &&
          [0, 1, 2].map((i) => (
            <circle key={i} cx={250} cy={round3(162 - ((t * 120 + i * 16) % 50))} r={2.5} fill="#ececec" fillOpacity={0.8} />
          ))}
        <rect x={60} y={8} width={120} height={24} rx={3} fill="#111214" stroke="#4b4e54" />
        <text x={120} y={25} fontSize={12} textAnchor="middle" fill={going ? "#fb923c" : "#ececec"} fontFamily="monospace">
          {Math.round(T)} K ({Math.round(T - 273)} °C)
        </text>
        <text x={250} y={184} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          limewater
        </text>
        <text x={115} y={184} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          CaCO₃ → CaO + CO₂
        </text>
      </svg>
    </figure>
  );
}

export interface GibbsLine {
  label: string;
  dH: number;
  dS: number;
  colour: string;
}

/** ΔG against T for one or more reactions (straight lines), with crossovers marked and an optional current T. */
export function GibbsPlot({ lines, tMax = 1500, T, yRange }: { lines: GibbsLine[]; tMax?: number; T?: number; yRange?: [number, number] }) {
  const W = 340;
  const H = 210;
  const L = 44;
  const R = 330;
  const Tp = 14;
  const B = 180;
  const vals = lines.flatMap((l) => [dG(l.dH, l.dS, 0), dG(l.dH, l.dS, tMax)]);
  const [lo, hi] = yRange ?? [Math.min(-50, ...vals), Math.max(50, ...vals)];
  const X = (k: number) => round3(L + (k / tMax) * (R - L));
  const Y = (g: number) => round3(B - ((Math.min(hi, Math.max(lo, g)) - lo) / (hi - lo)) * (B - Tp));
  // Round tick steps (1, 2, 2.5 or 5 × a power of ten), always including zero.
  const raw = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? raw;
  const ticks: number[] = [];
  for (let g = Math.ceil(lo / step) * step; g <= hi + 1e-9; g += step) ticks.push(Math.round(g * 100) / 100);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`ΔG against temperature: ${lines.map((l) => `${l.label}: ΔG = ${l.dH} − T × ${(l.dS / 1000).toFixed(4)} kJ mol⁻¹${crossover(l.dH, l.dS) ? `, crossing zero at ${Math.round(crossover(l.dH, l.dS)!)} K` : ", never crossing zero"}`).join("; ")}${T !== undefined ? `. Marked: ${Math.round(T)} K` : ""}`}>
        <rect x={L} y={Y(0)} width={R - L} height={round3(B - Y(0))} fill="#4ade80" fillOpacity={0.05} />
        <text x={L + 4} y={B - 4} fontSize={7.5} fill="#4ade80">
          ΔG &lt; 0: spontaneous
        </text>
        {ticks.map((g) => (
          <g key={g}>
            <line x1={L} x2={R} y1={Y(g)} y2={Y(g)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(g) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {minus(g, Number.isInteger(g) ? 0 : 1)}
            </text>
          </g>
        ))}
        <line x1={L} x2={R} y1={Y(0)} y2={Y(0)} stroke="#9a9ca3" />
        {(tMax <= 500 ? [0, 100, 200, 300, 400, 500] : [0, 300, 600, 900, 1200, 1500]).filter((k) => k <= tMax).map((k) => (
          <text key={k} x={X(k)} y={B + 12} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {k}
          </text>
        ))}
        {lines.map((l) => {
          const c = crossover(l.dH, l.dS);
          return (
            <g key={l.label}>
              <line x1={X(0)} y1={Y(dG(l.dH, l.dS, 0))} x2={X(tMax)} y2={Y(dG(l.dH, l.dS, tMax))} stroke={l.colour} strokeWidth={2} />
              {c !== null && c <= tMax && (
                <g>
                  <circle cx={X(c)} cy={Y(0)} r={3.5} fill={l.colour} />
                  <text x={X(c)} y={Y(0) - 6} fontSize={8} textAnchor="middle" fill={l.colour}>
                    {Math.round(c)} K
                  </text>
                </g>
              )}
              <text x={R - 2} y={round3(Y(dG(l.dH, l.dS, tMax)) + (dG(l.dH, l.dS, tMax) > 0 ? -4 : 10))} fontSize={8} textAnchor="end" fill={l.colour}>
                {l.label}
              </text>
            </g>
          );
        })}
        {T !== undefined && (
          <g>
            <line x1={X(T)} x2={X(T)} y1={Tp} y2={B} stroke="#facc15" strokeDasharray="3 3" />
            {lines.length === 1 && <circle cx={X(T)} cy={Y(dG(lines[0].dH, lines[0].dS, T))} r={4} fill="#facc15" />}
          </g>
        )}
        <text x={(L + R) / 2} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          temperature, K · ΔG, kJ mol⁻¹ (ΔH and ΔS taken as constant)
        </text>
      </svg>
    </figure>
  );
}

const CELLS: { c: SignCase; dH: string; dS: string; text: string; example: string }[] = [
  { c: "always", dH: "ΔH < 0", dS: "ΔS > 0", text: "always spontaneous", example: "2O₃ → 3O₂" },
  { c: "cold", dH: "ΔH < 0", dS: "ΔS < 0", text: "spontaneous when cold", example: "N₂ + 3H₂ → 2NH₃" },
  { c: "hot", dH: "ΔH > 0", dS: "ΔS > 0", text: "spontaneous when hot", example: "CaCO₃ → CaO + CO₂; ice melting" },
  { c: "never", dH: "ΔH > 0", dS: "ΔS < 0", text: "never spontaneous", example: "3O₂ → 2O₃" },
];

/** The four sign combinations of ΔH and ΔS, revealing `shown` of them. */
export function SignTable({ shown = 4, highlight }: { shown?: number; highlight?: SignCase }) {
  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-2" role="table" aria-label="Spontaneity by the signs of ΔH and ΔS">
      {CELLS.map((cell, i) => (
        <div key={cell.c} role="cell" className={`rounded border p-2 text-xs ${highlight === cell.c ? "border-accent bg-accent/10" : "border-panel-border"} ${i < shown ? "" : "opacity-0"}`}>
          <p className="font-mono text-foreground-muted">
            {cell.dH}, {cell.dS}
          </p>
          <p className={`font-semibold ${cell.c === "always" ? "text-emerald-400" : cell.c === "never" ? "text-red-400" : "text-amber-300"}`}>{cell.text}</p>
          <p className="text-foreground-muted">{cell.example}</p>
        </div>
      ))}
    </div>
  );
}
