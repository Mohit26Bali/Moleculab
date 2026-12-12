"use client";

import { sci } from "@/lib/formatScientific";
import { KNO3_SOLUBILITY } from "@/chem-data/solutions";
import { round3 } from "@/lib/round";

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Four tubes: salt and naphthalene, each in water and in benzene. `t` 0 → 1 dissolves what will dissolve. */
export function TubeRack({ t }: { t: number }) {
  const W = 320;
  const H = 190;
  const tubes = [
    { solvent: "water", solute: "salt", dissolves: true, liquid: "#60a5fa" },
    { solvent: "benzene", solute: "salt", dissolves: false, liquid: "#e9d5ff" },
    { solvent: "water", solute: "naphthalene", dissolves: false, liquid: "#60a5fa" },
    { solvent: "benzene", solute: "naphthalene", dissolves: true, liquid: "#e9d5ff" },
  ];
  const left = Math.max(0, 1 - t * 1.3);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label="Salt dissolves in water but not benzene; naphthalene dissolves in benzene but not water">
        {tubes.map((tb, i) => {
          const x = 30 + i * 75;
          const solid = tb.dissolves ? left : 1;
          return (
            <g key={i}>
              <path d={`M${x} 30 L${x} 140 Q${x + 18} 160 ${x + 36} 140 L${x + 36} 30`} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
              <path d={`M${x + 1} 70 L${x + 1} 140 Q${x + 18} 158 ${x + 35} 140 L${x + 35} 70 Z`} fill={tb.liquid} fillOpacity={0.35} />
              {solid > 0 &&
                (tb.solute === "salt" ? (
                  Array.from({ length: 9 }, (_, k) => <rect key={k} x={round3(x + 7 + (k % 3) * 8)} y={round3(140 - Math.floor(k / 3) * 6 - 4)} width={5} height={5} fill="#f8fafc" opacity={solid} />)
                ) : (
                  <circle cx={x + 18} cy={136} r={round3(9 * Math.sqrt(solid))} fill="#e7e5e4" />
                ))}
              {tb.dissolves &&
                t > 0 &&
                Array.from({ length: 10 }, (_, k) => <circle key={k} cx={round3(x + 5 + hash(k, i) * 26)} cy={round3(76 + hash(k, i + 9) * 60)} r={1.3} fill={tb.solute === "salt" ? "#f8fafc" : "#d6d3d1"} opacity={Math.min(1, t * 1.5)} />)}
              <text x={x + 18} y={172} fontSize={8} textAnchor="middle" fill="#9a9ca3">
                {tb.solute}
              </text>
              <text x={x + 18} y={183} fontSize={8} textAnchor="middle" fill={tb.solvent === "water" ? "#93c5fd" : "#d8b4fe"}>
                in {tb.solvent}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** KNO₃ solubility against temperature, with a marker at T (°C). */
export function SolubilityCurve({ T, marks = [] }: { T?: number; marks?: number[] }) {
  const W = 320;
  const H = 180;
  const L = 40;
  const R = 306;
  const Tp = 14;
  const B = 150;
  const X = (t: number) => round3(L + (t / 100) * (R - L));
  const Y = (g: number) => round3(B - (g / 260) * (B - Tp));
  const path = KNO3_SOLUBILITY.map((p, i) => `${i ? "L" : "M"}${X(p.T)} ${Y(p.g)}`).join(" ");
  const at = (t: number) => {
    const i = Math.max(0, KNO3_SOLUBILITY.findIndex((p) => p.T >= t) - 1);
    const a = KNO3_SOLUBILITY[i];
    const b = KNO3_SOLUBILITY[i + 1] ?? a;
    return b.T === a.T ? a.g : a.g + ((b.g - a.g) * (t - a.T)) / (b.T - a.T);
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Solubility of potassium nitrate rising with temperature${T !== undefined ? `: ${at(T).toFixed(0)} g per 100 g water at ${T.toFixed(0)} °C` : ""}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={Tp} y2={B} stroke="#6c6f76" />
        {[0, 20, 40, 60, 80, 100].map((t) => (
          <text key={t} x={X(t)} y={B + 12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        {[0, 100, 200].map((g) => (
          <text key={g} x={L - 4} y={Y(g) + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
            {g}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 2} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          temperature, °C
        </text>
        <text x={8} y={(Tp + B) / 2} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform={`rotate(-90 8 ${(Tp + B) / 2})`}>
          g KNO₃ per 100 g water
        </text>
        <path d={path} fill="none" stroke="#f97316" strokeWidth={2} />
        {marks.map((m) => (
          <circle key={m} cx={X(m)} cy={Y(at(m))} r={3.5} fill="#f97316" />
        ))}
        {T !== undefined && (
          <g>
            <line x1={X(T)} x2={X(T)} y1={B} y2={Y(at(T))} stroke="#fbbf24" strokeDasharray="3 2" />
            <circle cx={X(T)} cy={Y(at(T))} r={4} fill="#fbbf24" />
            <text x={X(T) + 6} y={Y(at(T)) - 4} fontSize={9} fill="#fbbf24">
              {at(T).toFixed(0)} g
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}

/**
 * NCERT Fig. 1.1: gas above a solution under a piston. `p` is the pressure
 * relative to the start (1 or 2); `dissolved` the number of dissolved dots.
 */
export function GasPiston({ p, dissolved, frame, label }: { p: number; dissolved: number; frame: number; label: string }) {
  const W = 260;
  const H = 210;
  const x0 = 50;
  const x1 = 210;
  const bottom = 190;
  const surface = 130;
  const gasTop = round3(surface - 100 / p);
  const nGas = Math.max(0, 40 - Math.round(dissolved / 2));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs" role="img" aria-label={`Gas above water under a piston at ${label}; ${dissolved} dissolved molecules shown`}>
        <rect x={x0} y={surface} width={x1 - x0} height={bottom - surface} fill="#3b82f6" fillOpacity={0.35} />
        <path d={`M${x0} 10 L${x0} ${bottom} L${x1} ${bottom} L${x1} 10`} fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <rect x={x0 + 2} y={gasTop - 10} width={x1 - x0 - 4} height={10} fill="#6c6f76" />
        <rect x={(x0 + x1) / 2 - 4} y={0} width={8} height={gasTop - 10} fill="#6c6f76" />
        {Array.from({ length: nGas }, (_, i) => (
          <circle key={i} cx={round3(x0 + 6 + hash(i, 1) * (x1 - x0 - 12) + Math.sin(frame * 0.3 + i) * 2)} cy={round3(gasTop + 4 + hash(i, 2) * (surface - gasTop - 8))} r={2.4} fill="#e5e7eb" />
        ))}
        {Array.from({ length: dissolved }, (_, i) => (
          <circle key={`d${i}`} cx={round3(x0 + 6 + hash(i, 3) * (x1 - x0 - 12))} cy={round3(surface + 5 + hash(i, 4) * (bottom - surface - 10))} r={2.2} fill="#e5e7eb" opacity={0.85} />
        ))}
        <text x={x1 + 4} y={gasTop + 12} fontSize={9} fill="#e5e7eb">
          {label}
        </text>
        <text x={x1 + 4} y={surface + 14} fontSize={8} fill="#93c5fd">
          water
        </text>
      </svg>
    </figure>
  );
}

/** Henry's law lines p = K_H x (NCERT Fig. 1.2), one per gas, with an optional marker. */
export function HenryLines({ lines, point }: { lines: { label: string; kbar: number; colour: string }[]; point?: { p: number; kbar: number } }) {
  const W = 320;
  const H = 170;
  const L = 40;
  const R = 306;
  const T = 14;
  const B = 140;
  const pMax = 4;
  const xMax = pMax / (Math.min(...lines.map((l) => l.kbar)) * 1000);
  const X = (x: number) => round3(L + (x / xMax) * (R - L));
  const Y = (p: number) => round3(B - (p / pMax) * (B - T));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Partial pressure against mole fraction dissolved: straight lines for ${lines.map((l) => l.label).join(", ")}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          mole fraction dissolved, x (up to {sci(xMax, 1)})
        </text>
        <text x={10} y={(T + B) / 2} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform={`rotate(-90 10 ${(T + B) / 2})`}>
          p, bar (0–{pMax})
        </text>
        {lines.map((l, i) => {
          const xEnd = Math.min(xMax, pMax / (l.kbar * 1000));
          return (
            <g key={i}>
              <line x1={X(0)} y1={Y(0)} x2={X(xEnd)} y2={Y(xEnd * l.kbar * 1000)} stroke={l.colour} strokeWidth={2} />
              <text x={X(xEnd) - 4} y={Y(xEnd * l.kbar * 1000) + 12 + i * 2} fontSize={8} textAnchor="end" fill={l.colour}>
                {l.label}
              </text>
            </g>
          );
        })}
        {point && <circle cx={X(point.p / (point.kbar * 1000))} cy={Y(point.p)} r={4} fill="#fbbf24" />}
      </svg>
    </figure>
  );
}

/** A pond with a thermometer: dissolved oxygen dots fade as it warms; fish rise to the surface when it is low. */
export function Pond({ T, o2mg, maxMg = 12 }: { T: number; o2mg: number; maxMg?: number }) {
  const W = 300;
  const H = 180;
  const n = Math.round((o2mg / maxMg) * 40);
  const low = o2mg < 9;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Pond at ${T.toFixed(0)} °C holding ${o2mg.toFixed(1)} mg of oxygen per litre`}>
        <rect x={0} y={0} width={W} height={50} fill={T > 25 ? "#7c2d12" : "#1e3a8a"} fillOpacity={0.25} />
        <circle cx={260} cy={22} r={12} fill="#fbbf24" opacity={Math.min(1, Math.max(0.2, (T - 15) / 15))} />
        <path d={`M0 50 Q75 44 150 50 T300 50 L300 170 L0 170 Z`} fill="#0e7490" fillOpacity={0.5} />
        {Array.from({ length: n }, (_, i) => (
          <circle key={i} cx={round3(10 + hash(i, 5) * 280)} cy={round3(58 + hash(i, 6) * 105)} r={1.8} fill="#bae6fd" />
        ))}
        {[0, 1, 2].map((k) => {
          const y = low ? 60 + k * 6 : 100 + k * 22;
          const x = 60 + k * 80;
          return <path key={k} d={`M${x} ${y} q10 -6 20 0 q-10 6 -20 0 l-6 -4 l0 8 z`} fill="#fb923c" />;
        })}
        <text x={6} y={H - 2} fontSize={9} fill="#9a9ca3">
          {T.toFixed(0)} °C · {o2mg.toFixed(1)} mg O₂ per litre · dots: dissolved O₂ (a model)
        </text>
      </svg>
    </figure>
  );
}
