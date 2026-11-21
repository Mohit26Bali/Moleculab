"use client";

import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

const SCALE = 0.13;

/**
 * A halogen molecule X₂ meets two halide ions Y⁻. If X holds electrons more
 * strongly, each Y⁻ hands over one electron: X₂ + 2Y⁻ → 2X⁻ + Y₂. If not, the
 * electrons stay put. Atom and ion sizes are drawn from the radius tables (3.3).
 */
export function HalogenLens({ x, y, reacts, progress, xAtomPm, xIonPm, yAtomPm, yIonPm }: { x: string; y: string; reacts: boolean; progress: number; xAtomPm: number; xIonPm: number; yAtomPm: number; yIonPm: number }) {
  const W = 340;
  const H = 160;
  const travel = reacts ? Math.min(1, progress / 0.5) : 0;
  const formed = reacts && progress > 0.5 ? Math.min(1, (progress - 0.5) / 0.4) : 0;
  const lerp = (a: number, b: number) => round3(a + (b - a) * formed);
  // X₂ in the middle; it splits into two X⁻ that drift apart.
  const xr = lerp(xAtomPm * SCALE, xIonPm * SCALE);
  const xa = { x: lerp(170 - xAtomPm * SCALE, 150), y: lerp(80, 40) };
  const xb = { x: lerp(170 + xAtomPm * SCALE, 150), y: lerp(80, 120) };
  // Two Y⁻ at the sides; they become Y atoms that pair into Y₂ on the right.
  const yr = lerp(yIonPm * SCALE, yAtomPm * SCALE);
  const ya = { x: lerp(60, 280 - yAtomPm * SCALE), y: lerp(80, 80) };
  const yb = { x: lerp(300, 280 + yAtomPm * SCALE), y: lerp(80, 80) };
  const e1 = { x: round3(ya.x + (xa.x - ya.x) * travel), y: round3(80 - Math.sin(Math.PI * travel) * 26) };
  const e2 = { x: round3(yb.x + (xb.x - yb.x) * travel), y: round3(80 + Math.sin(Math.PI * travel) * 26) };
  const halogenFill = "#a3e635";
  const halideFill = "#38bdf8";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={reacts ? `${x}₂ takes one electron from each of two ${y}⁻ ions: ${formed > 0.99 ? `2 ${x}⁻ and ${y}₂ formed` : "electrons moving"}` : `${x}₂ cannot take electrons from ${y}⁻: no reaction`}>
        {[xa, xb].map((p, i) => (
          <g key={`x${i}`}>
            <circle cx={p.x} cy={p.y} r={xr} fill={halogenFill} fillOpacity={0.3} stroke={halogenFill} />
            <text x={p.x} y={p.y + 3.5} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
              {x}
              {formed > 0.5 ? "⁻" : ""}
            </text>
          </g>
        ))}
        {[ya, yb].map((p, i) => (
          <g key={`y${i}`}>
            <circle cx={p.x} cy={p.y} r={yr} fill={halideFill} fillOpacity={0.25} stroke={halideFill} />
            <text x={p.x} y={p.y + 3.5} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
              {y}
              {formed > 0.5 ? "" : "⁻"}
            </text>
          </g>
        ))}
        {reacts && progress > 0 && formed < 1 && [e1, e2].map((e, i) => <circle key={i} cx={e.x} cy={e.y} r={3.5} fill={QUANTITY_COLOR.electron} stroke="#0e0f11" strokeWidth={0.6} />)}
        {!reacts && progress > 0 && (
          <text x={170} y={30} fontSize={9} textAnchor="middle" fill="#f97316">
            ✗ no electron transfer
          </text>
        )}
        <text x={W / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {reacts ? (formed > 0.99 ? `${x}₂ + 2${y}⁻ → 2${x}⁻ + ${y}₂` : progress > 0 ? `each ${y}⁻ gives one electron to ${x}₂` : `${x}₂ beside two ${y}⁻ ions`) : `${y} holds its electron more tightly than ${x} can pull it away`}
        </text>
      </svg>
    </figure>
  );
}
