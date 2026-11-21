"use client";

import type { Acid } from "@/chem-data/organic";
import { acidPH } from "@/chem-engine/organic/acidity";
import { round3 } from "@/lib/round";

/** Acid strength as bars: longer = stronger (lower pKa), with pKa and the pH of a 0.10 M solution. */
export function PKaBars({ acids, highlight, maxPKa = 5.2 }: { acids: Acid[]; highlight?: string; maxPKa?: number }) {
  const W = 340;
  const L = 150;
  const R = 270;
  const rowH = 24;
  const H = acids.length * rowH + 22;
  const len = (pKa: number) => round3(Math.max(4, ((maxPKa - pKa) / maxPKa) * (R - L)));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Acid strength: ${acids.map((a) => `${a.name} pKa ${a.pKa}`).join("; ")}`}>
        <text x={L} y={12} fontSize={8} fill="#9a9ca3">
          stronger acid →
        </text>
        <text x={W - 4} y={12} fontSize={8} textAnchor="end" fill="#9a9ca3">
          pKa · pH (0.10 M)
        </text>
        {acids.map((a, i) => {
          const y = 22 + i * rowH;
          const hi = a.id === highlight;
          return (
            <g key={a.id}>
              <text x={L - 6} y={y + 12} fontSize={9} textAnchor="end" fill={hi ? "#fbbf24" : "#ececec"} fontWeight={hi ? 700 : 400}>
                {a.name}
              </text>
              <rect x={L} y={y + 3} width={len(a.pKa)} height={13} rx={2} fill={hi ? "#f59e0b" : "#f97316"} fillOpacity={hi ? 0.95 : 0.6} />
              <text x={W - 4} y={y + 12} fontSize={8.5} textAnchor="end" fill="#ececec" fontFamily="monospace">
                {a.pKa.toFixed(2)} · {acidPH(a.pKa, 0.1).pH.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Kekulé benzene ring vertices (0 at the top), radius r, centre (cx, cy). */
const ringPts = (cx: number, cy: number, r: number) => Array.from({ length: 6 }, (_, k) => ({ x: round3(cx + r * Math.sin((k * Math.PI) / 3)), y: round3(cy - r * Math.cos((k * Math.PI) / 3)) }));

const PHENOXIDE = [
  { doubles: [[0, 1], [2, 3], [4, 5]], co: 1, charge: -1 },
  { doubles: [[2, 3], [4, 5]], co: 2, charge: 1 },
  { doubles: [[1, 2], [4, 5]], co: 2, charge: 3 },
  { doubles: [[1, 2], [3, 4]], co: 2, charge: 5 },
];

/**
 * The phenoxide ion's resonance structures: the negative charge on O, then
 * on the two ortho carbons and the para carbon. `upTo` (1–4) shows them in turn.
 */
export function PhenoxideResonance({ upTo = 4 }: { upTo?: number }) {
  const shown = PHENOXIDE.slice(0, Math.max(1, upTo));
  const W = 80 * shown.length + 20;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 120`} className="w-full" style={{ maxWidth: Math.min(420, W * 1.3) }} role="img" aria-label={`Phenoxide resonance structures: charge on ${shown.map((s) => (s.charge < 0 ? "oxygen" : s.charge === 3 ? "para carbon" : "ortho carbon")).join(", ")}`}>
        {shown.map((s, i) => {
          const cx = 50 + i * 80;
          const cy = 72;
          const p = ringPts(cx, cy, 22);
          const isDouble = (a: number, b: number) => s.doubles.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
          const inner = (a: number, b: number) => {
            const ax = p[a].x + (cx - p[a].x) * 0.18;
            const ay = p[a].y + (cy - p[a].y) * 0.18;
            const bx = p[b].x + (cx - p[b].x) * 0.18;
            const by = p[b].y + (cy - p[b].y) * 0.18;
            return <line x1={round3(ax)} y1={round3(ay)} x2={round3(bx)} y2={round3(by)} stroke="#ececec" strokeWidth={1.3} />;
          };
          return (
            <g key={i}>
              {p.map((v, k) => {
                const w = p[(k + 1) % 6];
                return (
                  <g key={k}>
                    <line x1={v.x} y1={v.y} x2={w.x} y2={w.y} stroke="#ececec" strokeWidth={1.4} />
                    {isDouble(k, (k + 1) % 6) && inner(k, (k + 1) % 6)}
                  </g>
                );
              })}
              <line x1={p[0].x} y1={p[0].y} x2={p[0].x} y2={p[0].y - 20} stroke="#ececec" strokeWidth={1.4} />
              {s.co === 2 && <line x1={p[0].x + 4} y1={p[0].y - 2} x2={p[0].x + 4} y2={p[0].y - 18} stroke="#ececec" strokeWidth={1.4} />}
              <text x={p[0].x} y={p[0].y - 24} fontSize={11} textAnchor="middle" fill="#f87171" fontWeight={700}>
                O{s.charge < 0 ? "⁻" : ""}
              </text>
              {s.charge >= 0 && (
                <text x={round3(p[s.charge].x + (p[s.charge].x - cx) * 0.45)} y={round3(p[s.charge].y + (p[s.charge].y - cy) * 0.45 + 4)} fontSize={13} textAnchor="middle" fill="#38bdf8" fontWeight={700}>
                  −
                </text>
              )}
              {i < shown.length - 1 && (
                <text x={cx + 40} y={cy + 4} fontSize={12} textAnchor="middle" fill="#9a9ca3">
                  ↔
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Phenoxide: the charge is shared by O and three ring carbons. Ethoxide (CH₃CH₂O⁻) has no such structures: its charge stays on O.</figcaption>
    </figure>
  );
}

/** Carbocation stability against the number of C–H bonds next to the positive carbon. */
export function CarbocationBars({ items, upTo = Infinity }: { items: { id: string; label: string; name: string; alphaH: number; rank: number }[]; upTo?: number }) {
  const shown = items.slice(0, Math.max(0, Math.min(items.length, upTo)));
  const W = 340;
  const L = 96;
  const R = 300;
  const rowH = 28;
  const H = items.length * rowH + 20;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Carbocation stability: ${shown.map((c) => `${c.label} with ${c.alphaH} α-hydrogens`).join("; ")}`}>
        <text x={L} y={12} fontSize={8} fill="#9a9ca3">
          more stable (more hyperconjugation, more +I) →
        </text>
        {shown.map((c, i) => {
          const y = 20 + i * rowH;
          return (
            <g key={c.id}>
              <text x={L - 6} y={y + 13} fontSize={10} textAnchor="end" fill="#ececec" fontWeight={600}>
                {c.label}
              </text>
              <rect x={L} y={y + 3} width={round3((c.rank / 4) * (R - L - 50))} height={14} rx={2} fill="#a78bfa" fillOpacity={0.7} />
              <text x={round3(L + (c.rank / 4) * (R - L - 50) + 4)} y={y + 13} fontSize={8.5} fill="#ececec">
                {c.alphaH} α-H
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
