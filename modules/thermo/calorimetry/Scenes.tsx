"use client";

import { useId } from "react";
import { seededRng } from "@/chem-engine/structure/noise";
import { round3 } from "@/lib/round";

/**
 * Heat crossing the boundary between the reaction (the system, centre) and the
 * water around it (the surroundings). Exothermic: arrows out, the water's
 * molecules jiggle faster. Endothermic: arrows in, they slow. `dT` is the
 * temperature change so far, °C.
 */
export function HeatFlowScene({ dT, t }: { dT: number; t: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 300;
  const H = 180;
  const cx = W / 2;
  const cy = H / 2;
  const rng = seededRng(11);
  const dots = Array.from({ length: 46 }, () => {
    const a = rng() * Math.PI * 2;
    const r = 48 + rng() * 80;
    return { x: cx + Math.cos(a) * r * 1.1, y: cy + Math.sin(a) * r * 0.6, ph: rng() * 6 };
  });
  const amp = Math.max(0.4, 2 + dT * 0.35);
  const exo = dT > 0.05;
  const endo = dT < -0.05;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${exo ? "Heat flows out of the reaction into the water: its molecules move faster" : endo ? "Heat flows from the water into the reaction: the water's molecules slow down" : "Reaction and surrounding water"} (ΔT ${dT.toFixed(1)} °C)`}>
        {dots.map((d, i) => (
          <circle key={i} cx={round3(d.x + Math.sin(t * 60 + d.ph) * amp)} cy={round3(d.y + Math.cos(t * 53 + d.ph) * amp)} r={3} fill={exo ? "#fb923c" : endo ? "#7dd3fc" : "#9a9ca3"} fillOpacity={0.7} />
        ))}
        <circle cx={cx} cy={cy} r={34} fill="#facc15" fillOpacity={0.12} stroke="#facc15" strokeDasharray="4 3" />
        <text x={cx} y={cy + 3} fontSize={9} textAnchor="middle" fill="#ececec">
          reaction
        </text>
        {(exo || endo) &&
          [0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * Math.PI * 2;
            const r1 = exo ? 38 : 64;
            const r2 = exo ? 62 : 40;
            return <line key={k} x1={round3(cx + Math.cos(a) * r1)} y1={round3(cy + Math.sin(a) * r1 * 0.8)} x2={round3(cx + Math.cos(a) * r2)} y2={round3(cy + Math.sin(a) * r2 * 0.8)} stroke={exo ? "#f97316" : "#38bdf8"} strokeWidth={2} markerEnd={`url(#hf-${exo ? "out" : "in"}-${uid})`} />;
          })}
        <defs>
          <marker id={`hf-out-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#f97316" />
          </marker>
          <marker id={`hf-in-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#38bdf8" />
          </marker>
        </defs>
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          system: the reaction · surroundings: the water · {exo ? "heat out: exothermic" : endo ? "heat in: endothermic" : ""}
        </text>
      </svg>
    </figure>
  );
}
