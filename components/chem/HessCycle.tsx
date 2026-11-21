"use client";

import { useId } from "react";
import { round3 } from "@/lib/round";

export interface CycleEdge {
  label: string;
  /** Not yet known: drawn dashed, in yellow. */
  unknown?: boolean;
  hidden?: boolean;
}

/**
 * A Hess triangle: start A (top left) → end B (top right) directly, or by way
 * of C (bottom). The edges are A→B, A→C and C→B.
 */
export function HessTriangle({ a, b, c, ab, ac, cb, caption }: { a: string; b: string; c: string; ab: CycleEdge; ac: CycleEdge; cb: CycleEdge; caption?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 380;
  const H = 200;
  const A = { x: 72, y: 40 };
  const B = { x: 308, y: 40 };
  const C = { x: 190, y: 160 };
  const edge = (p: { x: number; y: number }, q: { x: number; y: number }, e: CycleEdge, lx: number, ly: number, anchor: "start" | "middle" | "end") => {
    if (e.hidden) return null;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const l = Math.hypot(dx, dy);
    // Stop short of each label: trim along an ellipse 62 × 16 around the node.
    const k = 1 / Math.hypot(dx / l / 62, dy / l / 16);
    const s = { x: p.x + (dx / l) * k, y: p.y + (dy / l) * k };
    const t = { x: q.x - (dx / l) * k, y: q.y - (dy / l) * k };
    const colour = e.unknown ? "#facc15" : "#ececec";
    return (
      <g>
        <line x1={round3(s.x)} y1={round3(s.y)} x2={round3(t.x)} y2={round3(t.y)} stroke={colour} strokeWidth={1.8} strokeDasharray={e.unknown ? "5 4" : undefined} markerEnd={`url(#hc-${e.unknown ? "u" : "k"}-${uid})`} />
        <text x={lx} y={ly} fontSize={9} textAnchor={anchor} fill={colour} fontWeight={700}>
          {e.label}
        </text>
      </g>
    );
  };
  const node = (p: { x: number; y: number }, label: string) => (
    <text x={p.x} y={p.y + 4} fontSize={10} textAnchor="middle" fill="#ececec">
      {label}
    </text>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Hess cycle: ${a} to ${b} directly (${ab.label}), or through ${c} (${ac.label}, then ${cb.label})`}>
        <defs>
          {(["k", "u"] as const).map((k) => (
            <marker key={k} id={`hc-${k}-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={k === "u" ? "#facc15" : "#ececec"} />
            </marker>
          ))}
        </defs>
        {node(A, a)}
        {node(B, b)}
        {node(C, c)}
        {edge(A, B, ab, 190, 30, "middle")}
        {edge(A, C, ac, 122, 112, "end")}
        {edge(C, B, cb, 258, 112, "start")}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}

export interface StairLevel {
  id: string;
  label: string;
  /** Enthalpy, kJ mol⁻¹, relative to any zero. */
  value: number;
  /** Column (0 = left); levels in the same column stack. */
  col: number;
}

export interface StairArrow {
  from: string;
  to: string;
  label: string;
  unknown?: boolean;
}

/**
 * An enthalpy staircase: levels drawn to scale, arrows between them (down:
 * energy out, orange; up: energy in, blue; unknown: dashed yellow).
 */
export function EnthalpyStairs({ levels, arrows, shown = arrows.length, height = 210 }: { levels: StairLevel[]; arrows: StairArrow[]; shown?: number; height?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 340;
  const T = 18;
  const B = height - 14;
  const vals = levels.map((l) => l.value);
  const hi = Math.max(...vals);
  const lo = Math.min(...vals);
  const Y = (v: number) => round3(T + ((hi - v) / (hi - lo || 1)) * (B - T));
  const cols = Math.max(...levels.map((l) => l.col)) + 1;
  const colW = (W - 30) / cols;
  const X0 = (c: number) => 20 + c * colW;
  const by = (id: string) => levels.find((l) => l.id === id)!;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full max-w-md" role="img" aria-label={`Enthalpy diagram: ${levels.map((l) => `${l.label} at ${l.value}`).join("; ")}. ${arrows.slice(0, shown).map((a) => `${by(a.from).label} to ${by(a.to).label}: ${a.label}`).join("; ")}`}>
        <defs>
          {(["d", "u", "q"] as const).map((k) => (
            <marker key={k} id={`es-${k}-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={k === "d" ? "#f97316" : k === "u" ? "#38bdf8" : "#facc15"} />
            </marker>
          ))}
        </defs>
        <line x1={10} x2={10} y1={T - 8} y2={B + 6} stroke="#6c6f76" />
        <text x={14} y={T - 8} fontSize={7.5} fill="#9a9ca3">
          H
        </text>
        {levels.map((l) => (
          <g key={l.id}>
            <line x1={round3(X0(l.col) + 8)} x2={round3(X0(l.col) + colW - 8)} y1={Y(l.value)} y2={Y(l.value)} stroke="#ececec" strokeWidth={2} />
            <text x={round3(X0(l.col) + colW / 2)} y={Y(l.value) - 5} fontSize={8.5} textAnchor="middle" fill="#ececec">
              {l.label}
            </text>
          </g>
        ))}
        {arrows.slice(0, shown).map((a, i) => {
          const f = by(a.from);
          const t = by(a.to);
          // Same column: beside the levels. Neighbouring columns: in the gap between them.
          // Two or more apart: in the gap before the first column it passes, label on the left.
          const lo = Math.min(f.col, t.col);
          const hi = Math.max(f.col, t.col);
          const long = hi - lo > 1;
          const x = round3(f.col === t.col ? X0(f.col) + colW / 2 + 18 + i * 4 : long ? X0(lo + 1) - 2 : X0(hi) + 4);
          const down = t.value < f.value;
          // A short arrow's label would sit on the next level's name: put it on the left.
          const short = Math.abs(Y(f.value) - Y(t.value)) < 26;
          const k = a.unknown ? "q" : down ? "d" : "u";
          const c = a.unknown ? "#facc15" : down ? "#f97316" : "#38bdf8";
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={round3(Y(f.value) + (down ? 2 : -2))} y2={round3(Y(t.value) + (down ? -3 : 3))} stroke={c} strokeWidth={1.8} strokeDasharray={a.unknown ? "4 3" : undefined} markerEnd={`url(#es-${k}-${uid})`} />
              <text x={long || short ? x - 4 : x + 4} y={round3((Y(f.value) + Y(t.value)) / 2 + 3)} fontSize={8.5} textAnchor={long || short ? "end" : "start"} fill={c} fontWeight={700}>
                {a.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
