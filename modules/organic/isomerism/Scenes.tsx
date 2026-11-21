"use client";

import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
import { round3 } from "@/lib/round";

export interface IsomerCard {
  smiles: string;
  name: string;
  bp?: number;
  /** A tag under the name: "alcohol", "ether", "★ stereocentre"… */
  tag?: string;
}

/**
 * Isomers as cards: a bond-line drawing, the name, the boiling point.
 * Only the first `upTo` are shown. With `onPick`, cards are buttons and
 * `picked` ones are outlined.
 */
export function IsomerGrid({ cards, upTo = cards.length, picked = [], onPick, cols = 3 }: { cards: IsomerCard[]; upTo?: number; picked?: string[]; onPick?: (smiles: string) => void; cols?: number }) {
  return (
    <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {cards.map((c, i) => {
        const body = (
          <>
            <SkeletalDrawing smiles={c.smiles} scale={30} maxWidth={150} />
            <span className="block text-center text-[11px] font-semibold">{c.name}</span>
            {c.bp !== undefined && <span className="block text-center font-mono text-[10px] text-foreground-muted">bp {c.bp.toFixed(1)} °C</span>}
            {c.tag && <span className="block text-center text-[10px] text-amber-300">{c.tag}</span>}
          </>
        );
        const cls = `rounded-lg border p-1.5 transition-opacity duration-500 ${picked.includes(c.smiles) ? "border-accent bg-accent/10" : "border-panel-border"} ${i < upTo ? "opacity-100" : "pointer-events-none opacity-0"}`;
        return onPick ? (
          <button key={c.smiles} type="button" aria-pressed={picked.includes(c.smiles)} aria-label={c.name} onClick={() => onPick(c.smiles)} className={`${cls} hover:border-accent`}>
            {body}
          </button>
        ) : (
          <div key={c.smiles} className={cls} aria-hidden={i >= upTo}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal boiling-point bars on a shared temperature axis. */
export function BpBars({ items, highlight }: { items: { name: string; bp: number }[]; highlight?: string }) {
  const lo = Math.min(-30, ...items.map((i) => i.bp)) - 10;
  const hi = Math.max(40, ...items.map((i) => i.bp)) + 10;
  const W = 320;
  const L = 112;
  const R = 300;
  const rowH = 18;
  const H = items.length * rowH + 24;
  const X = (t: number) => round3(L + ((t - lo) / (hi - lo)) * (R - L));
  const ticks = [-200, -150, -100, -50, 0, 50, 100, 150].filter((t) => t >= lo && t <= hi);
  return (
    <figure className="flex w-full flex-col items-center">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Boiling points: ${items.map((i) => `${i.name} ${i.bp} °C`).join(", ")}`}>
        <line x1={X(0)} x2={X(0)} y1={4} y2={H - 18} stroke="#6c6f76" strokeDasharray="2 2" />
        {ticks.map((t) => (
          <text key={t} x={X(t)} y={H - 6} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        {items.map((it, k) => {
          const y = 6 + k * rowH;
          const x0 = X(Math.min(0, it.bp));
          const x1 = X(Math.max(0, it.bp));
          return (
            <g key={it.name}>
              <text x={L - 4} y={y + 10} fontSize={8} textAnchor="end" fill={highlight === it.name ? "#fbbf24" : "#ececec"}>
                {it.name}
              </text>
              <rect x={x0} y={y + 2} width={round3(Math.max(1, x1 - x0))} height={11} rx={2} fill={it.bp >= 25 ? "#38bdf8" : "#a78bfa"} opacity={0.8} />
              <text x={round3(x1 + 3)} y={y + 10} fontSize={7.5} fill="#9a9ca3">
                {it.bp}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[10px] text-foreground-muted">boiling point, °C (blue: liquid at 25 °C; violet: gas)</figcaption>
    </figure>
  );
}
