"use client";

import { formalCharges, type LewisStructure } from "@/chem-engine/bonding/lewis";
import { round3 } from "@/lib/round";

const L = 46;
const DEG = Math.PI / 180;

/** Angles (degrees) for the bonds around the root atom, textbook-style. */
function rootAngles(n: number): number[] {
  if (n === 1) return [0];
  if (n === 2) return [180, 0];
  if (n === 3) return [-90, 30, 150];
  if (n === 4) return [-90, 0, 90, 180];
  return Array.from({ length: n }, (_, i) => -90 + (360 / n) * i);
}

/** 2D positions: the centre in the middle, neighbours around it; atoms further out continue outwards. */
function layout(s: LewisStructure): { x: number; y: number }[] {
  const pos: ({ x: number; y: number } | null)[] = s.atoms.map(() => null);
  const nbrs = (i: number) => s.bonds.filter((b) => b.a === i || b.b === i).map((b) => (b.a === i ? b.b : b.a));
  pos[s.centre] = { x: 0, y: 0 };
  const queue: { i: number; from: number | null; dir: number }[] = [{ i: s.centre, from: null, dir: 0 }];
  while (queue.length) {
    const { i, from, dir } = queue.shift()!;
    const kids = nbrs(i).filter((k) => k !== from && pos[k] === null);
    let angles: number[];
    if (from === null) {
      // A second heavy (central) atom goes to the right; the rest spread around.
      const heavy = kids.filter((k) => !s.atoms[k].terminal);
      if (heavy.length === 1) {
        const rest = kids.filter((k) => k !== heavy[0]);
        const spread = rest.length === 1 ? [180] : rest.length === 2 ? [120, 240] : rest.length === 3 ? [90, 180, 270] : rest.map((_, j) => 90 + (180 / Math.max(1, rest.length - 1)) * j);
        angles = kids.map((k) => (k === heavy[0] ? 0 : spread[rest.indexOf(k)]));
      } else angles = rootAngles(kids.length);
    } else {
      const n = kids.length;
      angles = n === 1 ? [dir] : n === 2 ? [dir - 60, dir + 60] : kids.map((_, j) => dir - 90 + (180 / (n - 1)) * j);
    }
    kids.forEach((k, j) => {
      const a = angles[j] * DEG;
      pos[k] = { x: round3(pos[i]!.x + L * Math.cos(a)), y: round3(pos[i]!.y + L * Math.sin(a)) };
      queue.push({ i: k, from: i, dir: angles[j] });
    });
  }
  return pos.map((p) => p ?? { x: 0, y: 0 });
}

/** Angles for an atom's lone pairs: the free directions furthest from its bonds (and each other). */
function lonePairAngles(bondAngles: number[], count: number): number[] {
  const out: number[] = [];
  const taken = [...bondAngles];
  const gap = (a: number, b: number) => {
    const d = Math.abs(((a - b + 540) % 360) - 180);
    return d;
  };
  for (let k = 0; k < count; k++) {
    let best = 0;
    let bestScore = -1;
    for (let a = 0; a < 360; a += 15) {
      const score = taken.length ? Math.min(...taken.map((t) => gap(a, t))) : 180 - Math.abs(gap(a, -90) - 0);
      if (score > bestScore + 1e-6) {
        bestScore = score;
        best = a;
      }
    }
    out.push(best);
    taken.push(best);
  }
  return out;
}

/**
 * A Lewis structure: element symbols, bond lines (1–3), lone pairs as dot pairs
 * (a single dot for an odd electron) and formal charges in small circles.
 * `dative` draws one bond as an arrow from the donor (a coordinate bond).
 */
export function LewisDiagram({ s, caption, highlight = [], dative, showCharges = true, size = "md" }: { s: LewisStructure; caption?: string; highlight?: number[]; dative?: { from: number; to: number }; showCharges?: boolean; size?: "sm" | "md" }) {
  const pos = layout(s);
  const q = formalCharges(s);
  const xs = pos.map((p) => p.x);
  const ys = pos.map((p) => p.y);
  const pad = 26;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) - Math.min(...xs) + 2 * pad;
  const h = Math.max(...ys) - Math.min(...ys) + 2 * pad;
  const label = `${caption ?? s.formula}: ${s.atoms.map((a, i) => `${a.el}${a.lone ? ` with ${Math.floor(a.lone / 2)} lone pair${a.lone >= 4 ? "s" : ""}${a.lone % 2 ? " and an unpaired electron" : ""}` : ""}${showCharges && q[i] ? ` (formal charge ${q[i] > 0 ? "+" : "−"}${Math.abs(q[i])})` : ""}`).join(", ")}; bonds: ${s.bonds.map((b) => `${s.atoms[b.a].el}${["", "–", "=", "≡"][b.order]}${s.atoms[b.b].el}`).join(", ")}`;
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`${round3(minX)} ${round3(minY)} ${round3(w)} ${round3(h)}`} className={size === "sm" ? "h-28 w-auto max-w-full" : "h-44 w-auto max-w-full"} role="img" aria-label={label}>
        <defs>
          <marker id="lewis-dative" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#ececec" />
          </marker>
        </defs>
        {s.bonds.map((b, k) => {
          const p = pos[b.a];
          const r = pos[b.b];
          const dx = r.x - p.x;
          const dy = r.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const trim = 10;
          const x1 = p.x + ux * trim;
          const y1 = p.y + uy * trim;
          const x2 = r.x - ux * trim;
          const y2 = r.y - uy * trim;
          const isDative = dative && ((dative.from === b.a && dative.to === b.b) || (dative.from === b.b && dative.to === b.a));
          if (isDative) {
            const [fx, fy, tx, ty] = dative!.from === b.a ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
            return <line key={k} x1={round3(fx)} y1={round3(fy)} x2={round3(tx)} y2={round3(ty)} stroke="#ececec" strokeWidth={1.4} markerEnd="url(#lewis-dative)" />;
          }
          const offsets = b.order === 1 ? [0] : b.order === 2 ? [-2.6, 2.6] : [-4, 0, 4];
          return (
            <g key={k}>
              {offsets.map((o) => (
                <line key={o} x1={round3(x1 - uy * o)} y1={round3(y1 + ux * o)} x2={round3(x2 - uy * o)} y2={round3(y2 + ux * o)} stroke="#ececec" strokeWidth={1.4} />
              ))}
            </g>
          );
        })}
        {s.atoms.map((a, i) => {
          const p = pos[i];
          const bondAngles = s.bonds.filter((b) => b.a === i || b.b === i).map((b) => {
            const o = pos[b.a === i ? b.b : b.a];
            return (Math.atan2(o.y - p.y, o.x - p.x) / DEG + 360) % 360;
          });
          const pairs = Math.floor(a.lone / 2);
          const single = a.lone % 2;
          const angles = lonePairAngles(bondAngles, pairs + single);
          return (
            <g key={i}>
              {highlight.includes(i) && <circle cx={p.x} cy={p.y} r={12} fill="#facc15" opacity={0.18} />}
              <text x={p.x} y={round3(p.y + 4)} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {a.el}
              </text>
              {angles.map((ang, k) => {
                const rad = ang * DEG;
                const cx = p.x + 13 * Math.cos(rad);
                const cy = p.y + 13 * Math.sin(rad);
                const px = -Math.sin(rad) * 2.6;
                const py = Math.cos(rad) * 2.6;
                const isSingle = single && k === angles.length - 1;
                return isSingle ? (
                  <circle key={k} cx={round3(cx)} cy={round3(cy)} r={1.6} fill="#f97316" />
                ) : (
                  <g key={k}>
                    <circle cx={round3(cx + px)} cy={round3(cy + py)} r={1.5} fill="#38bdf8" />
                    <circle cx={round3(cx - px)} cy={round3(cy - py)} r={1.5} fill="#38bdf8" />
                  </g>
                );
              })}
              {showCharges && q[i] !== 0 && (
                <g>
                  <circle cx={round3(p.x + 14)} cy={round3(p.y - 14)} r={5.5} fill="none" stroke={q[i] > 0 ? "#f87171" : "#60a5fa"} strokeWidth={0.8} />
                  <text x={round3(p.x + 14)} y={round3(p.y - 11.6)} fontSize={7} textAnchor="middle" fill={q[i] > 0 ? "#f87171" : "#60a5fa"} fontWeight={700}>
                    {Math.abs(q[i]) > 1 ? Math.abs(q[i]) : ""}
                    {q[i] > 0 ? "+" : "−"}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
