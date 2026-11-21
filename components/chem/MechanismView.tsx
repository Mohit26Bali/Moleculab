"use client";

import type { ArrowEnd, MechAtom, MechStep } from "@/chem-data/mechanisms";
import { round3 } from "@/lib/round";

const CHAR_W = 7.6;
const halfW = (a: MechAtom) => (a.label.replace(/[₀-₉⁺⁻]/g, "").length * CHAR_W + [...a.label].filter((c) => /[₀-₉⁺⁻]/.test(c)).length * 4) / 2;
const HALF_H = 9;

/** Distance from an atom's centre to the edge of its label box along (ux, uy). */
function edge(a: MechAtom, ux: number, uy: number) {
  // an unlabelled ring carbon: bonds meet at the vertex
  if (!a.label) return 0;
  const tx = Math.abs(ux) > 1e-6 ? halfW(a) / Math.abs(ux) : Infinity;
  const ty = Math.abs(uy) > 1e-6 ? HALF_H / Math.abs(uy) : Infinity;
  return Math.min(tx, ty) + 3;
}

const ARROW = "#f59e0b";

/**
 * One step of a reaction mechanism: species as labels (charges, radicals, lone
 * pairs), bonds as lines, and curved arrows (full-headed for a pair of
 * electrons, half-headed for one) drawn in as `t` goes 0 → 1.
 */
export function MechanismView({ step, t = 1, label }: { step: MechStep; t?: number; label?: string }) {
  const byId = new Map(step.atoms.map((a) => [a.id, a]));
  const pos = (e: ArrowEnd) => {
    if ("atom" in e) {
      const a = byId.get(e.atom)!;
      return { x: a.x, y: a.y };
    }
    const [p, q] = e.bond.map((id) => byId.get(id)!);
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  };

  const arrows = step.arrows.map((ar, k) => {
    let S = pos(ar.from);
    let E = pos(ar.to);
    const dx = E.x - S.x;
    const dy = E.y - S.y;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const bend = ar.bend ?? 1;
    // bow upwards on the page for bend 1 (rightwards for a vertical arrow), downwards for −1
    let [qx, qy] = [uy, -ux];
    if (qy > 1e-6 || (Math.abs(qy) <= 1e-6 && qx < 0)) [qx, qy] = [-qx, -qy];
    const px = qx * bend;
    const py = qy * bend;
    if ("atom" in ar.from) {
      const a = byId.get(ar.from.atom)!;
      // start from the lone pair: the label edge, angled towards the bow
      const sx = ux * 0.6 + px * 0.8;
      const sy = uy * 0.6 + py * 0.8;
      const sl = Math.hypot(sx, sy);
      const d = edge(a, sx / sl, sy / sl) + 4;
      S = { x: a.x + (sx / sl) * d, y: a.y + (sy / sl) * d };
    } else {
      S = { x: S.x + px * 3, y: S.y + py * 3 };
    }
    if ("atom" in ar.to) {
      const a = byId.get(ar.to.atom)!;
      const ex = -ux * 0.6 + px * 0.8;
      const ey = -uy * 0.6 + py * 0.8;
      const el = Math.hypot(ex, ey);
      const d = edge(a, ex / el, ey / el) + 2;
      E = { x: a.x + (ex / el) * d, y: a.y + (ey / el) * d };
    } else {
      E = { x: E.x + px * 4, y: E.y + py * 4 };
    }
    const mx = (S.x + E.x) / 2;
    const my = (S.y + E.y) / 2;
    const span = Math.hypot(E.x - S.x, E.y - S.y);
    const h = Math.max(16, span * 0.45);
    const C = { x: mx + px * h, y: my + py * h };
    // arrowhead along the tangent at the end
    const tx = E.x - C.x;
    const ty = E.y - C.y;
    const tl = Math.hypot(tx, ty) || 1;
    const bx = tx / tl;
    const by = ty / tl;
    const barb = (side: number) => ({ x: round3(E.x - bx * 7 + -by * 4 * side), y: round3(E.y - by * 7 + bx * 4 * side) });
    // the half-headed barb sits on the outside of the curve
    const outside = px * -by + py * bx > 0 ? 1 : -1;
    const head = ar.half ? [barb(outside)] : [barb(1), barb(-1)];
    const d = `M${round3(S.x)} ${round3(S.y)} Q${round3(C.x)} ${round3(C.y)} ${round3(E.x)} ${round3(E.y)}`;
    const local = Math.min(1, Math.max(0, t * (step.arrows.length + 0.5) - k * 0.6));
    return { d, head, E, local, half: ar.half, key: k };
  });

  const desc = `${label ?? "Mechanism step"}: ${step.atoms.map((a) => a.label + (a.charge ?? "") + (a.radical ? " radical" : "")).join(", ")}; ${step.arrows.length} curved arrow${step.arrows.length === 1 ? "" : "s"}${step.arrows.some((a) => a.half) ? " (half-headed)" : ""}`;

  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 300 160" className="w-full max-w-md" role="img" aria-label={desc}>
        {step.bonds.map((b, k) => {
          const A = byId.get(b.a)!;
          const B = byId.get(b.b)!;
          const L = Math.hypot(B.x - A.x, B.y - A.y);
          const ux = (B.x - A.x) / L;
          const uy = (B.y - A.y) / L;
          const ta = edge(A, ux, uy);
          const tb = edge(B, ux, uy);
          const offs = b.order === 2 ? [-2.5, 2.5] : [0];
          return offs.map((o) => <line key={`${k}${o}`} x1={round3(A.x + ux * ta - uy * o)} y1={round3(A.y + uy * ta + ux * o)} x2={round3(B.x - ux * tb - uy * o)} y2={round3(B.y - uy * tb + ux * o)} stroke="#c4c4c8" strokeWidth={1.4} />);
        })}
        {step.atoms.map((a) => {
          const w = halfW(a);
          return (
            <g key={a.id}>
              <text x={a.x} y={a.y + 5} fontSize={14} textAnchor="middle" fill="#ececec" fontWeight={600}>
                {a.label}
              </text>
              {a.charge && (
                <text x={round3(a.x + w + 4)} y={a.y - 6} fontSize={12} fontWeight={700} fill={a.charge === "+" ? "#f87171" : "#60a5fa"}>
                  {a.charge}
                </text>
              )}
              {a.radical && <circle cx={round3(a.x + w + 5)} cy={a.y - 6} r={2.3} fill="#facc15" />}
              {a.lonePairs?.map((deg) => {
                const r = (deg * Math.PI) / 180;
                const ux = Math.cos(r);
                const uy = -Math.sin(r);
                const d = edge(a, ux, uy) + 1;
                const cx = a.x + ux * d;
                const cy = a.y + uy * d;
                return [-1, 1].map((s) => <circle key={`${deg}${s}`} cx={round3(cx - uy * 2.6 * s)} cy={round3(cy + ux * 2.6 * s)} r={1.5} fill="#ececec" />);
              })}
            </g>
          );
        })}
        {arrows.map((a) => (
          <g key={a.key} opacity={a.local > 0 ? 1 : 0}>
            <path d={a.d} fill="none" stroke={ARROW} strokeWidth={1.6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={round3(1 - a.local)} />
            {a.local > 0.97 && a.head.map((p, i) => <line key={i} x1={round3(a.E.x)} y1={round3(a.E.y)} x2={p.x} y2={p.y} stroke={ARROW} strokeWidth={1.6} strokeLinecap="round" />)}
          </g>
        ))}
        {step.note && (
          <text x={8} y={152} fontSize={9.5} fill="#9a9ca3">
            {step.note}
          </text>
        )}
      </svg>
      <figcaption className="max-w-md text-center text-[11px] text-foreground-muted">{step.caption}</figcaption>
    </figure>
  );
}

/** Which step of a mechanism to show, and how far its arrows are drawn, for an overall progress p (0–1). */
export function stepAt(steps: number, p: number) {
  const x = Math.min(steps - 1e-6, p * steps);
  const i = Math.floor(x);
  return { index: i, t: x - i };
}
