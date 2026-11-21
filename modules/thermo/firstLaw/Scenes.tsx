"use client";

import { useId } from "react";
import { R } from "@/chem-engine/thermo/gibbs";
import { workReversible, workSteps } from "@/chem-engine/thermo/firstLaw";
import { seededRng } from "@/chem-engine/structure/noise";
import { round3 } from "@/lib/round";

/**
 * Zinc in dilute acid, twice: in a flask with a gas syringe (constant pressure:
 * the plunger slides out) and in a sealed rigid flask (constant volume: the
 * pressure gauge climbs, and it ends a little warmer). `t` 0–1.
 */
export function SyringeScene({ t, volumeMl, dTp, dTv, show = "both", gas = "H₂" }: { t: number; volumeMl: number; dTp: number; dTv: number; show?: "both" | "syringe" | "sealed"; gas?: string }) {
  const W = show === "both" ? 340 : 190;
  const H = 200;
  const k = Math.min(1, t / 0.8);
  const bubbles = (cx: number) =>
    t > 0.02 && t < 0.95
      ? [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={cx - 10 + i * 5} cy={round3(168 - ((t * 200 + i * 13) % 50))} r={2} fill="#ececec" fillOpacity={0.7} />)
      : null;
  const flask = (x: number) => (
    <g>
      <path d={`M${x - 10} 90 L${x - 10} 120 L${x - 40} 175 Q${x - 42} 182 ${x - 34} 184 L${x + 34} 184 Q${x + 42} 182 ${x + 40} 175 L${x + 10} 120 L${x + 10} 90`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
      <path d={`M${x - 30} 158 L${x - 40} 175 Q${x - 42} 182 ${x - 34} 184 L${x + 34} 184 Q${x + 42} 182 ${x + 40} 175 L${x + 30} 158 Z`} fill="#7dd3fc" fillOpacity={0.35} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x - 12 + i * 12} cy={178} r={4} fill="#a8a29e" />
      ))}
      {bubbles(x)}
    </g>
  );
  const sx = 95;
  const vx = show === "both" ? 250 : 95;
  const plunger = 30 + 90 * k;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Zinc in dilute acid. ${show !== "sealed" ? `With a gas syringe: ${Math.round(volumeMl * k)} mL of ${gas} collected, temperature +${(dTp * k).toFixed(2)} °C. ` : ""}${show !== "syringe" ? `Sealed rigid flask: pressure rising, temperature +${(dTv * k).toFixed(2)} °C.` : ""}`}>
        {show !== "sealed" && (
          <g>
            {flask(sx)}
            <line x1={sx} x2={sx} y1={90} y2={66} stroke="#9a9ca3" strokeWidth={2} />
            <rect x={sx - 6} y={20} width={130} height={18} rx={2} fill="none" stroke="#d6d3d1" transform={`rotate(0)`} />
            <path d={`M${sx} 66 L${sx} 29 L${sx - 6} 29`} fill="none" stroke="#9a9ca3" strokeWidth={2} />
            <rect x={sx - 5} y={21} width={round3(plunger - 30 + 6)} height={16} fill="#e0f2fe" fillOpacity={0.25} />
            <rect x={round3(sx - 6 + plunger)} y={18} width={4} height={22} fill="#9a9ca3" />
            <line x1={round3(sx - 2 + plunger)} x2={round3(sx + 40 + plunger)} y1={29} y2={29} stroke="#9a9ca3" strokeWidth={2} />
            <text x={sx + 60} y={52} fontSize={9} textAnchor="middle" fill="#ececec">
              {Math.round(volumeMl * k)} mL {gas}
            </text>
            <text x={sx} y={H - 2} fontSize={8.5} textAnchor="middle" fill="#9a9ca3">
              syringe: constant p · ΔT +{(dTp * k).toFixed(2)} °C
            </text>
          </g>
        )}
        {show !== "syringe" && (
          <g>
            {flask(vx)}
            <rect x={vx - 12} y={82} width={24} height={10} rx={2} fill="#78716c" />
            <line x1={vx} x2={vx} y1={82} y2={62} stroke="#9a9ca3" strokeWidth={2} />
            <circle cx={vx} cy={46} r={16} fill="#111214" stroke="#9a9ca3" />
            <line x1={vx} y1={46} x2={round3(vx + 12 * Math.cos(Math.PI * (1.2 - 1.4 * k)))} y2={round3(46 - 12 * Math.sin(Math.PI * (1.2 - 1.4 * k)))} stroke="#facc15" strokeWidth={2} />
            <text x={vx} y={H - 2} fontSize={8.5} textAnchor="middle" fill="#9a9ca3">
              sealed: constant V · ΔT +{(dTv * k).toFixed(2)} °C
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}

/** Gas molecules under a piston; the piston rises (expansion) or falls (compression) with `t`. */
export function PistonScene({ t, compress = false, label }: { t: number; compress?: boolean; label?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 220;
  const H = 190;
  const k = Math.min(1, t);
  const top = compress ? 50 + 50 * k : 100 - 50 * k;
  const rng = seededRng(3);
  const pts = Array.from({ length: 22 }, () => ({ x: rng(), y: rng(), ph: rng() * 6 }));
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[14rem]" role="img" aria-label={`A gas under a piston, ${compress ? "being compressed: work is done on the gas" : "expanding: the gas does work pushing the piston and the air above it"}`}>
        <path d="M50 30 L50 170 L170 170 L170 30" fill="none" stroke="#9a9ca3" strokeWidth={2} />
        <rect x={52} y={round3(top - 10)} width={116} height={10} fill="#78716c" />
        <line x1={110} x2={110} y1={round3(top - 10)} y2={round3(top - 34)} stroke="#78716c" strokeWidth={4} />
        {pts.map((p, i) => (
          <circle key={i} cx={round3(58 + p.x * 104 + Math.sin(t * 40 + p.ph) * 3)} cy={round3(top + 6 + p.y * (164 - top - 6))} r={3} fill="#38bdf8" />
        ))}
        <defs>
          <marker id={`pa-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#facc15" />
          </marker>
        </defs>
        <line x1={185} x2={185} y1={compress ? 40 : 110} y2={compress ? 110 : 40} stroke="#facc15" strokeWidth={2} markerEnd={`url(#pa-${uid})`} />
        <text x={110} y={186} fontSize={8.5} textAnchor="middle" fill="#9a9ca3">
          {label ?? (compress ? "w > 0: work done on the gas" : "w < 0: the gas does work")}
        </text>
      </svg>
    </figure>
  );
}

/** The system with heat and work crossing its boundary, signed as IUPAC (and NCERT) do. */
export function SignDiagram({ q, w }: { q: number; w: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 300;
  const H = 170;
  const arrow = (x1: number, y1: number, x2: number, y2: number, c: string) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={2.5} markerEnd={`url(#sd-${c.slice(1)}-${uid})`} />;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Heat q = ${q} J ${q >= 0 ? "into" : "out of"} the system, work w = ${w} J ${w >= 0 ? "done on" : "done by"} it; ΔU = ${q + w} J`}>
        <defs>
          {["f97316", "38bdf8"].map((c) => (
            <marker key={c} id={`sd-${c}-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={`#${c}`} />
            </marker>
          ))}
        </defs>
        <rect x={100} y={45} width={100} height={70} rx={6} fill="#facc15" fillOpacity={0.08} stroke="#facc15" strokeDasharray="4 3" />
        <text x={150} y={84} fontSize={10} textAnchor="middle" fill="#ececec">
          system
        </text>
        {q >= 0 ? arrow(20, 80, 96, 80, "#f97316") : arrow(96, 80, 20, 80, "#f97316")}
        <text x={58} y={72} fontSize={10} textAnchor="middle" fill="#fb923c" fontWeight={700}>
          q = {q > 0 ? "+" : q < 0 ? "−" : ""}
          {Math.abs(q)}
        </text>
        {w >= 0 ? arrow(280, 80, 204, 80, "#38bdf8") : arrow(204, 80, 280, 80, "#38bdf8")}
        <text x={242} y={72} fontSize={10} textAnchor="middle" fill="#7dd3fc" fontWeight={700}>
          w = {w > 0 ? "+" : w < 0 ? "−" : ""}
          {Math.abs(w)}
        </text>
        <text x={150} y={140} fontSize={11} textAnchor="middle" fill="#ececec" fontWeight={700}>
          ΔU = q + w = {q + w > 0 ? "+" : q + w < 0 ? "−" : ""}
          {Math.abs(q + w)} J
        </text>
        <text x={150} y={160} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          into the system: positive · out of it: negative
        </text>
      </svg>
    </figure>
  );
}

export type ExpansionKind = "free" | 1 | 2 | 4 | "rev";

/**
 * p against V for an isothermal ideal-gas expansion from V1 to V2: the isotherm,
 * and the work as a shaded area (none for free expansion, rectangles for steps,
 * the area under the curve when reversible). Work values in the label.
 */
export function PVDiagram({ n, T, V1, V2, kind }: { n: number; T: number; V1: number; V2: number; kind: ExpansionKind }) {
  const W = 330;
  const H = 210;
  const L = 40;
  const Rt = 320;
  const Tp = 14;
  const B = 178;
  const vMax = V2 * 1.1;
  const p = (V: number) => (n * R * T) / (V * 100);
  const pMax = p(V1) * 1.1;
  const X = (V: number) => round3(L + (V / vMax) * (Rt - L));
  const Y = (P: number) => round3(B - (P / pMax) * (B - Tp));
  const curve = Array.from({ length: 60 }, (_, i) => V1 * 0.7 + (i / 59) * (vMax - V1 * 0.7)).map((V, i) => `${i ? "L" : "M"}${X(V)} ${Y(p(V))}`);
  let area = "";
  let w = 0;
  if (kind === "rev") {
    const pts = Array.from({ length: 40 }, (_, i) => V1 + (i / 39) * (V2 - V1));
    area = `M${X(V1)} ${Y(0)} ${pts.map((V) => `L${X(V)} ${Y(p(V))}`).join(" ")} L${X(V2)} ${Y(0)} Z`;
    w = workReversible(n, T, V1, V2);
  } else if (kind !== "free") {
    const dV = (V2 - V1) / kind;
    for (let i = 1; i <= kind; i++) {
      const a = V1 + (i - 1) * dV;
      const b = V1 + i * dV;
      area += `M${X(a)} ${Y(0)} L${X(a)} ${Y(p(b))} L${X(b)} ${Y(p(b))} L${X(b)} ${Y(0)} Z `;
    }
    w = workSteps(n, T, V1, V2, kind);
  }
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Pressure against volume for ${n} mol of gas expanding from ${V1} to ${V2} L at ${T} K: ${kind === "free" ? "into a vacuum, no work" : kind === "rev" ? "reversibly" : `in ${kind} step${kind === 1 ? "" : "s"}`}; work on the gas ${Math.round(w)} J`}>
        <line x1={L} x2={Rt} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={Tp} y2={B} stroke="#6c6f76" />
        {area && <path d={area} fill="#38bdf8" fillOpacity={0.3} stroke="#38bdf8" strokeOpacity={0.6} />}
        <path d={curve.join(" ")} fill="none" stroke="#facc15" strokeWidth={2} />
        {[V1, V2].map((V) => (
          <g key={V}>
            <line x1={X(V)} x2={X(V)} y1={B} y2={B + 4} stroke="#9a9ca3" />
            <text x={X(V)} y={B + 13} fontSize={8} textAnchor="middle" fill="#9a9ca3">
              {V} L
            </text>
          </g>
        ))}
        <text x={L - 4} y={Y(p(V1)) + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
          {p(V1).toFixed(2)}
        </text>
        <text x={L - 4} y={Y(p(V2)) + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
          {p(V2).toFixed(2)}
        </text>
        <text x={Rt - 4} y={Tp + 10} fontSize={9} textAnchor="end" fill="#ececec" fontWeight={700}>
          w = {w < 0 ? "−" : ""}
          {Math.abs(Math.round(w))} J
        </text>
        <text x={(L + Rt) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          V, L · p, bar · yellow: the isotherm · blue area: |work|
        </text>
      </svg>
    </figure>
  );
}
