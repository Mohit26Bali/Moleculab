"use client";

import { useId } from "react";
import { round3 } from "@/lib/round";

/**
 * A burette over a conical flask. The burette's level falls as titrant is
 * added (reading shown to 0.05 mL, as in the lab); the flask shows `flask`.
 */
export function TitrationRig({ addedMl, capacityMl = 50, titrantColour, flask, dripping, label }: { addedMl: number; capacityMl?: number; titrantColour: string; flask: { colour: string | null; opacity: number }; dripping: boolean; label: string }) {
  const clip = `rig-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const top = 10;
  const bottom = 110;
  const level = round3(top + (Math.min(capacityMl, addedMl) / capacityMl) * (bottom - top));
  const reading = (Math.round(addedMl * 20) / 20).toFixed(2);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 240 230" className="w-full max-w-[16rem]" role="img" aria-label={`${label}: burette reads ${reading} mL`}>
        <rect x={110} y={level} width={14} height={round3(bottom - level)} fill={titrantColour} fillOpacity={0.85} />
        <rect x={110} y={top} width={14} height={bottom - top} fill="none" stroke="#9a9ca3" strokeWidth={1.2} />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i}>
            <line x1={124} x2={i % 2 ? 128 : 131} y1={round3(top + (i / 10) * (bottom - top))} y2={round3(top + (i / 10) * (bottom - top))} stroke="#9a9ca3" strokeWidth={0.6} />
            {i % 2 === 0 && (
              <text x={134} y={round3(top + (i / 10) * (bottom - top) + 2.5)} fontSize={6} fill="#9a9ca3">
                {(capacityMl * i) / 10}
              </text>
            )}
          </g>
        ))}
        <path d={`M110 ${bottom} L115 ${bottom + 14} L119 ${bottom + 14} L124 ${bottom}`} fill="none" stroke="#9a9ca3" strokeWidth={1.2} />
        <rect x={108} y={bottom + 4} width={18} height={4} rx={1} fill="#6c6f76" />
        <line x1={117} x2={117} y1={bottom + 14} y2={bottom + 22} stroke="#9a9ca3" strokeWidth={1.2} />
        {dripping && <circle cx={117} cy={bottom + 30} r={2.4} fill={titrantColour} />}
        <defs>
          <clipPath id={clip}>
            <path d="M107 140 L107 160 L72 214 Q69 222 78 222 L156 222 Q165 222 162 214 L127 160 L127 140 Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect x={60} y={176} width={120} height={50} fill={flask.colour ?? "#cfe3ff"} fillOpacity={flask.colour ? flask.opacity : 0.12} style={{ transition: "fill 300ms ease" }} />
        </g>
        <path d="M107 140 L107 160 L72 214 Q69 222 78 222 L156 222 Q165 222 162 214 L127 160 L127 140" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={150} y={40} width={80} height={30} rx={5} fill="#1f2024" stroke="#6c6f76" />
        <text x={190} y={60} fontSize={13} textAnchor="middle" fill="#4ade80" fontFamily="monospace">
          {reading}
        </text>
        <text x={190} y={80} fontSize={7} textAnchor="middle" fill="#9a9ca3">
          mL added
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

/** Analyte left (falling to zero at the end point) and titrant in excess (rising after it), against volume added. */
export function EndpointChart({ maxMl, endpointMl, upToMl, excessM, titrantLabel, analyteLabel }: { maxMl: number; endpointMl: number; upToMl: number; excessM: (ml: number) => number; titrantLabel: string; analyteLabel: string }) {
  const W = 320;
  const H = 160;
  const L = 30;
  const R = 308;
  const T = 14;
  const B = 128;
  const X = (ml: number) => round3(L + (ml / maxMl) * (R - L));
  const maxEx = Math.max(1e-9, excessM(maxMl));
  const Y = (v: number) => round3(B - v * (B - T));
  const steps = 80;
  const pts = Array.from({ length: steps + 1 }, (_, i) => (maxMl * i) / steps).filter((ml) => ml <= upToMl + 1e-9);
  const left = pts.map((ml, i) => `${i ? "L" : "M"}${X(ml)} ${Y(Math.max(0, 1 - ml / endpointMl))}`).join(" ");
  const ex = pts.map((ml, i) => `${i ? "L" : "M"}${X(ml)} ${Y(excessM(ml) / maxEx)}`).join(" ");
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`End point at ${endpointMl.toFixed(2)} mL; ${upToMl >= endpointMl ? `${titrantLabel} now in excess` : `${analyteLabel} still being used up`}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        <line x1={X(endpointMl)} x2={X(endpointMl)} y1={T} y2={B} stroke="#ececec" strokeDasharray="4 3" strokeWidth={0.8} />
        <text x={X(endpointMl)} y={T - 3} fontSize={8} textAnchor="middle" fill="#ececec">
          end point {endpointMl.toFixed(2)} mL
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((fr) => (
          <text key={fr} x={X(maxMl * fr)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {Number((maxMl * fr).toFixed(1))}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          titrant added, mL
        </text>
        {pts.length > 1 && <path d={left} fill="none" stroke="#a3e635" strokeWidth={2} />}
        {pts.length > 1 && <path d={ex} fill="none" stroke="#db2777" strokeWidth={2} />}
        <text x={L + 6} y={B - 6} fontSize={8} fill="#a3e635">
          {analyteLabel} left
        </text>
        <text x={R} y={T + 10} fontSize={8} textAnchor="end" fill="#f472b6">
          {titrantLabel} in excess
        </text>
      </svg>
    </figure>
  );
}
