"use client";

import { layout } from "@/chem-engine/organic/layout";
import { parseSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { round3 } from "@/lib/round";

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => (n > 1 ? String(n).replace(/\d/g, (d) => SUB[Number(d)]) : "");

/** Atom label: heteroatoms always (with their H), carbons only when asked (CH₃, CH₂, CH, C). */
function label(m: Molecule, i: number, labelCarbons: boolean) {
  const a = m.atoms[i];
  if (a.el === "C" && !labelCarbons) return null;
  return a.h ? `${a.el}H${sub(a.h)}` : a.el;
}

/**
 * A bond-line (skeletal) drawing from SMILES. `highlight` marks a set of atoms
 * (the parent chain) with an amber underlay; `locants` numbers them;
 * `labelCarbons` writes every carbon out (CH₃, CH₂…) for the condensed view.
 */
export function SkeletalDrawing({ smiles, molecule, spine, highlight = [], locants = {}, labelCarbons = false, scale = 42, caption, maxWidth = 360 }: { smiles?: string; molecule?: Molecule; spine?: number[]; highlight?: number[]; locants?: Record<number, number>; labelCarbons?: boolean; scale?: number; caption?: string; maxWidth?: number }) {
  let m: Molecule;
  try {
    m = molecule ?? parseSmiles(smiles ?? "");
  } catch {
    return <p className="text-sm text-amber-300">Can&apos;t draw this one.</p>;
  }
  const pos = layout(m, spine);
  const xs = pos.map((p) => p.x);
  const ys = pos.map((p) => p.y);
  const pad = 0.8;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const W = (Math.max(...xs) - minX + pad) * scale;
  const H = (Math.max(...ys) - minY + pad) * scale;
  const P = (i: number) => ({ x: round3((pos[i].x - minX) * scale), y: round3((pos[i].y - minY) * scale) });
  const labels = m.atoms.map((_, i) => label(m, i, labelCarbons));
  const hl = new Set(highlight);
  const trim = (i: number) => (labels[i] ? 0.32 * scale : 0);
  const seg = (a: number, b: number, off: number, shrink = 0) => {
    const A = P(a);
    const B = P(b);
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const ta = trim(a) + shrink * L;
    const tb = trim(b) + shrink * L;
    return { x1: round3(A.x + ux * ta - uy * off), y1: round3(A.y + uy * ta + ux * off), x2: round3(B.x - ux * tb - uy * off), y2: round3(B.y - uy * tb + ux * off) };
  };
  const name = smiles ?? "molecule";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${round3(W)} ${round3(H)}`} className="w-full" style={{ maxWidth: Math.min(maxWidth, W * 1.6) }} role="img" aria-label={`Skeletal drawing of ${name}${highlight.length ? `, parent chain of ${highlight.length} highlighted` : ""}`}>
        {m.bonds
          .filter((b) => hl.has(b.a) && hl.has(b.b))
          .map((b, k) => {
            const s = seg(b.a, b.b, 0);
            return <line key={`h${k}`} {...s} stroke="#f59e0b" strokeOpacity={0.35} strokeWidth={9} strokeLinecap="round" />;
          })}
        {m.bonds.map((b, k) => (
          <g key={k} stroke="#ececec" strokeWidth={1.8} strokeLinecap="round">
            <line {...seg(b.a, b.b, 0)} />
            {b.order >= 2 && <line {...seg(b.a, b.b, b.order === 2 ? 5 : 5, 0.12)} />}
            {b.order === 3 && <line {...seg(b.a, b.b, -5, 0.12)} />}
          </g>
        ))}
        {m.atoms.map((a, i) =>
          labels[i] ? (
            <text key={i} x={P(i).x} y={P(i).y + 4.5} fontSize={13} textAnchor="middle" fill={a.el === "O" ? "#f87171" : a.el === "N" ? "#60a5fa" : a.el === "C" ? "#ececec" : "#4ade80"} fontWeight={600}>
              {labels[i]}
            </text>
          ) : null,
        )}
        {Object.entries(locants).map(([atom, n]) => {
          const i = Number(atom);
          // Put the number in the widest gap between this atom's bonds.
          const angles = m.bonds.filter((b) => b.a === i || b.b === i).map((b) => {
            const j = b.a === i ? b.b : b.a;
            return Math.atan2(pos[j].y - pos[i].y, pos[j].x - pos[i].x);
          });
          const gap = (t: number) => (angles.length ? Math.min(...angles.map((a) => Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))))) : Math.PI);
          const tries = Array.from({ length: 24 }, (_, k) => (k * Math.PI) / 12);
          const best = tries.reduce((bt, t) => (gap(t) > gap(bt) + 1e-6 ? t : bt), Math.PI / 2);
          const dir = { x: Math.cos(best), y: Math.sin(best) };
          return (
            <text key={`l${i}`} x={round3(P(i).x + dir.x * 0.42 * scale)} y={round3(P(i).y + dir.y * 0.42 * scale + 3.5)} fontSize={10} textAnchor="middle" fill="#fbbf24" fontWeight={700}>
              {n}
            </text>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
