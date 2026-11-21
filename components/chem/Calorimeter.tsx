"use client";

import { round3 } from "@/lib/round";

/**
 * A coffee-cup calorimeter: two nested polystyrene cups, a lid, a stirrer and a
 * thermometer whose column shows `temp` (°C) on a 0–40 °C scale, with a digital
 * readout. `liquid` tints the solution.
 */
export function Calorimeter({ temp, label, liquid = "#7dd3fc", size = "md", startTemp }: { temp: number; label: string; liquid?: string; size?: "sm" | "md"; startTemp?: number }) {
  const W = 200;
  const H = 230;
  const lo = 0;
  const hi = 40;
  const tTop = 26;
  const tBot = 196;
  const Y = (v: number) => round3(tBot - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (tBot - tTop));
  const shown = Math.round(temp * 10) / 10;
  const warm = startTemp !== undefined && temp > startTemp + 0.05;
  const cool = startTemp !== undefined && temp < startTemp - 0.05;
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className={size === "sm" ? "w-36" : "w-full max-w-[13rem]"} role="img" aria-label={`Coffee-cup calorimeter, ${label}: thermometer reads ${shown.toFixed(1)} °C${startTemp !== undefined ? ` (started at ${startTemp.toFixed(1)} °C)` : ""}`}>
        {/* cups */}
        <path d="M30 90 L44 214 L126 214 L140 90 Z" fill="#f5f5f4" fillOpacity={0.12} stroke="#d6d3d1" strokeWidth={1.5} />
        <path d="M38 98 L50 206 L120 206 L132 98 Z" fill="#f5f5f4" fillOpacity={0.08} stroke="#d6d3d1" strokeWidth={1} />
        <path d="M42 130 L50 206 L120 206 L128 130 Z" fill={liquid} fillOpacity={0.35} />
        {warm && <path d="M42 130 L50 206 L120 206 L128 130 Z" fill="#f97316" fillOpacity={round3(Math.min(0.3, (temp - (startTemp ?? temp)) * 0.04))} />}
        {cool && <path d="M42 130 L50 206 L120 206 L128 130 Z" fill="#38bdf8" fillOpacity={round3(Math.min(0.35, ((startTemp ?? temp) - temp) * 0.05))} />}
        {/* lid */}
        <rect x={26} y={84} width={118} height={8} rx={2} fill="#a8a29e" />
        {/* stirrer */}
        <line x1={110} y1={50} x2={110} y2={196} stroke="#9a9ca3" strokeWidth={2} />
        <line x1={100} y1={196} x2={120} y2={196} stroke="#9a9ca3" strokeWidth={2} />
        {/* thermometer */}
        <rect x={80} y={tTop - 6} width={12} height={tBot - tTop + 14} rx={6} fill="#1f2125" stroke="#9a9ca3" />
        <circle cx={86} cy={tBot + 8} r={8} fill="#ef4444" />
        <rect x={84} y={Y(temp)} width={4} height={round3(tBot + 4 - Y(temp))} fill="#ef4444" />
        {[0, 10, 20, 30, 40].map((v) => (
          <g key={v}>
            <line x1={92} x2={97} y1={Y(v)} y2={Y(v)} stroke="#9a9ca3" />
            <text x={99} y={Y(v) + 3} fontSize={7} fill="#9a9ca3">
              {v}
            </text>
          </g>
        ))}
        {startTemp !== undefined && <line x1={76} x2={80} y1={Y(startTemp)} y2={Y(startTemp)} stroke="#facc15" strokeWidth={2} />}
        {/* readout */}
        <rect x={146} y={30} width={50} height={22} rx={3} fill="#111214" stroke="#4b4e54" />
        <text x={171} y={45} fontSize={11} textAnchor="middle" fill={warm ? "#fb923c" : cool ? "#7dd3fc" : "#ececec"} fontFamily="monospace">
          {shown.toFixed(1)}°C
        </text>
        <text x={85} y={H - 2} fontSize={9} textAnchor="middle" fill="#ececec">
          {label}
        </text>
      </svg>
    </figure>
  );
}

/**
 * An energy-level diagram for one reaction: reactants and products as levels,
 * ΔH as the arrow between them (down: exothermic, heat out; up: endothermic).
 */
export function LevelDiagram({ reactants, products, dH, unit = "kJ mol⁻¹" }: { reactants: string; products: string; dH: number; unit?: string }) {
  const W = 260;
  const H = 150;
  const exo = dH < 0;
  const yR = exo ? 40 : 110;
  const yP = exo ? 110 : 40;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs" role="img" aria-label={`Energy-level diagram: ${reactants} → ${products}, ΔH = ${dH} ${unit} (${exo ? "exothermic: products lower" : "endothermic: products higher"})`}>
        <line x1={20} y1={10} x2={20} y2={140} stroke="#6c6f76" />
        <text x={24} y={14} fontSize={8} fill="#9a9ca3">
          enthalpy
        </text>
        <line x1={40} x2={130} y1={yR} y2={yR} stroke="#ececec" strokeWidth={2} />
        <text x={85} y={yR - 6} fontSize={9} textAnchor="middle" fill="#ececec">
          {reactants}
        </text>
        <line x1={130} x2={230} y1={yP} y2={yP} stroke="#ececec" strokeWidth={2} />
        <text x={180} y={yP + (exo ? 14 : -6)} fontSize={9} textAnchor="middle" fill="#ececec">
          {products}
        </text>
        <line x1={150} x2={150} y1={yR} y2={exo ? yP - 6 : yP + 6} stroke={exo ? "#f97316" : "#38bdf8"} strokeWidth={2} />
        <path d={exo ? `M144 ${yP - 8} L150 ${yP} L156 ${yP - 8} Z` : `M144 ${yP + 8} L150 ${yP} L156 ${yP + 8} Z`} fill={exo ? "#f97316" : "#38bdf8"} />
        <text x={158} y={(yR + yP) / 2 + 3} fontSize={9} fill={exo ? "#fb923c" : "#7dd3fc"} fontWeight={700}>
          ΔH = {dH > 0 ? "+" : "−"}
          {Math.abs(dH)} {unit}
        </text>
      </svg>
    </figure>
  );
}
