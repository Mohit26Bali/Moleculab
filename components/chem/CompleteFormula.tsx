"use client";

import { completeLayout } from "@/chem-engine/organic/representations";
import { parseSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { round3 } from "@/lib/round";

const EL_COLOUR: Record<string, string> = { C: "#ececec", H: "#9a9ca3", O: "#f87171", N: "#60a5fa", S: "#facc15", F: "#86efac", Cl: "#4ade80", Br: "#fb923c", I: "#c084fc" };

/**
 * A complete structural formula: every atom written and every bond drawn as a
 * line, on a grid. `highlight` picks out bonds by the elements they join, e.g.
 * ["O", "H"] for the O–H bond. `showH = false` hides the hydrogens.
 */
export function CompleteFormula({ smiles, molecule, highlight, showH = true, caption, maxWidth = 360 }: { smiles?: string; molecule?: Molecule; highlight?: [string, string]; showH?: boolean; caption?: string; maxWidth?: number }) {
  let m: Molecule;
  try {
    m = molecule ?? parseSmiles(smiles ?? "");
  } catch {
    return <p className="text-sm text-amber-300">Can&apos;t draw this one.</p>;
  }
  const g = completeLayout(m);
  if (!g) return <p className="text-sm text-foreground-muted">Too crowded (or a ring) to write out every bond on a grid: use the condensed or bond-line formula.</p>;
  const S = 30;
  const shown = g.atoms.map((a) => showH || a.el !== "H");
  const xs = g.atoms.map((a) => a.x);
  const ys = g.atoms.map((a) => a.y);
  const minX = Math.min(...xs) - 0.6;
  const minY = Math.min(...ys) - 0.6;
  const W = (Math.max(...xs) - minX + 0.6) * S;
  const H = (Math.max(...ys) - minY + 0.6) * S;
  const P = (i: number) => ({ x: (g.atoms[i].x - minX) * S, y: (g.atoms[i].y - minY) * S });
  const isHl = (a: number, b: number) => !!highlight && ((g.atoms[a].el === highlight[0] && g.atoms[b].el === highlight[1]) || (g.atoms[a].el === highlight[1] && g.atoms[b].el === highlight[0]));
  const nH = g.atoms.filter((a) => a.el === "H").length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${round3(W)} ${round3(H)}`} className="w-full" style={{ maxWidth: Math.min(maxWidth, W * 1.5) }} role="img" aria-label={`Complete structural formula${smiles ? ` of ${smiles}` : ""}: ${g.atoms.length - nH} heavy atoms, ${nH} hydrogens, ${g.bonds.length} bonds${highlight ? `, ${highlight.join("–")} bond highlighted` : ""}`}>
        {g.bonds.map((b, k) => {
          if (!shown[b.a] || !shown[b.b]) return null;
          const A = P(b.a);
          const B = P(b.b);
          const L = Math.hypot(B.x - A.x, B.y - A.y);
          const ux = (B.x - A.x) / L;
          const uy = (B.y - A.y) / L;
          const t = 7.5;
          const hl = isHl(b.a, b.b);
          const offs = b.order === 1 ? [0] : b.order === 2 ? [-2.2, 2.2] : [-3.2, 0, 3.2];
          return (
            <g key={k}>
              {hl && <line x1={round3(A.x + ux * t)} y1={round3(A.y + uy * t)} x2={round3(B.x - ux * t)} y2={round3(B.y - uy * t)} stroke="#f59e0b" strokeOpacity={0.45} strokeWidth={7} strokeLinecap="round" />}
              {offs.map((o) => (
                <line key={o} x1={round3(A.x + ux * t - uy * o)} y1={round3(A.y + uy * t + ux * o)} x2={round3(B.x - ux * t - uy * o)} y2={round3(B.y - uy * t + ux * o)} stroke="#c4c4c8" strokeWidth={1.2} />
              ))}
            </g>
          );
        })}
        {g.atoms.map((a, i) =>
          shown[i] ? (
            <text key={i} x={round3(P(i).x)} y={round3(P(i).y + 4.5)} fontSize={a.el === "H" ? 11 : 13} fontWeight={a.el === "H" ? 400 : 700} textAnchor="middle" fill={EL_COLOUR[a.el] ?? "#ececec"}>
              {a.el}
            </text>
          ) : null,
        )}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
