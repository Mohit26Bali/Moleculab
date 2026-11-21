"use client";

import { motion } from "motion/react";
import { orbitalName, radial, radialNodes, radialProbability, toPm } from "@/chem-engine/structure/orbitals";
import { round3 } from "@/lib/round";

export interface RadialCurve {
  n: number;
  l: number;
  colour: string;
  /** "P": radial probability r²R² (chance per unit distance); "density": ψ² along a line from the nucleus. */
  kind?: "P" | "density";
  showNodes?: boolean;
  showPeak?: boolean;
}

const W = 320;
const H = 180;
const X0 = 34;
const X1 = W - 10;
const Y0 = 150;
const Y1 = 14;

/** Curves against distance from the nucleus (in pm), each scaled to its own peak. */
export function RadialChart({ curves, rMaxA0, markers = [], caption }: { curves: RadialCurve[]; rMaxA0: number; markers?: { a0: number; label: string; colour?: string }[]; caption?: React.ReactNode }) {
  const X = (a0: number) => round3(X0 + (a0 / rMaxA0) * (X1 - X0));
  const N = 240;
  const paths = curves.map((c) => {
    const f = (r: number) => (c.kind === "density" ? radial(c.n, c.l, r) ** 2 : radialProbability(c.n, c.l, r));
    const pts = Array.from({ length: N + 1 }, (_, i) => (i / N) * rMaxA0);
    const ys = pts.map((r) => f(Math.max(r, 1e-6)));
    const max = Math.max(...ys);
    const peakIdx = ys.indexOf(max);
    const d = pts.map((r, i) => `${i ? "L" : "M"}${X(r)} ${round3(Y0 - (ys[i] / max) * (Y0 - Y1))}`).join(" ");
    return { c, d, peak: pts[peakIdx], nodes: c.showNodes ? radialNodes(c.n, c.l).filter((r) => r < rMaxA0) : [] };
  });
  const tickStep = toPm(rMaxA0) > 1200 ? 500 : toPm(rMaxA0) > 500 ? 200 : 100;
  const ticks = Array.from({ length: Math.floor(toPm(rMaxA0) / tickStep) + 1 }, (_, i) => i * tickStep);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H + 10}`} className="w-full max-w-md" role="img" aria-label={`Radial graph: ${curves.map((c) => `${orbitalName(c.n, c.l)} ${c.kind === "density" ? "ψ²" : "radial probability"}`).join(", ")}`}>
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke="#6c6f76" />
        <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke="#6c6f76" />
        {ticks.map((t) => (
          <text key={t} x={X(t / 52.9)} y={Y0 + 12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        <text x={(X0 + X1) / 2} y={Y0 + 25} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          distance from the nucleus (pm)
        </text>
        {paths.map((p) => (
          <g key={`${p.c.n}${p.c.l}${p.c.kind}`}>
            <motion.path d={p.d} fill="none" stroke={p.c.colour} strokeWidth={2} strokeDasharray={p.c.kind === "density" ? "5 3" : undefined} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
            {p.c.showPeak && (
              <>
                <line x1={X(p.peak)} x2={X(p.peak)} y1={Y1} y2={Y0} stroke={p.c.colour} strokeDasharray="2 3" />
                <text x={X(p.peak) + 3} y={Y1 + 8} fontSize={8} fill={p.c.colour}>
                  peak {toPm(p.peak).toFixed(1)} pm
                </text>
              </>
            )}
            {p.nodes.map((r) => (
              <g key={r}>
                <circle cx={X(r)} cy={Y0} r={3.5} fill="none" stroke="#f472b6" strokeWidth={1.5} />
                <text x={X(r)} y={Y0 - 7} fontSize={8} textAnchor="middle" fill="#f472b6">
                  node {toPm(r).toFixed(0)} pm
                </text>
              </g>
            ))}
          </g>
        ))}
        {markers.map((m) => (
          <g key={m.label}>
            <line x1={X(m.a0)} x2={X(m.a0)} y1={Y1} y2={Y0} stroke={m.colour ?? "#fbbf24"} strokeDasharray="3 3" />
            <text x={X(m.a0) + 3} y={Y1 + 18} fontSize={8} fill={m.colour ?? "#fbbf24"}>
              {m.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px] text-foreground-muted">
        {curves.map((c) => (
          <span key={`${c.n}${c.l}${c.kind}`} style={{ color: c.colour }}>
            {c.kind === "density" ? "- - " : "— "}
            {orbitalName(c.n, c.l)} {c.kind === "density" ? "ψ² (per unit volume)" : "radial probability r²R² (per unit distance)"}
          </span>
        ))}
      </div>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
