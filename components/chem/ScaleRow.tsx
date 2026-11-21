"use client";

import { motion } from "motion/react";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

export type ScaleKind = "metallic" | "covalent" | "ionic" | "vanDerWaals";

export interface ScaleItem {
  label: string;
  pm: number;
  kind: ScaleKind;
  /** +1, −2…; 0 or undefined for an atom. */
  charge?: number;
  /** Not shown yet (for step-by-step reveals): drawn as an empty slot. */
  hidden?: boolean;
}

const KIND_TAG: Record<ScaleKind, string> = { metallic: "metallic", covalent: "covalent", ionic: "ionic", vanDerWaals: "van der Waals" };

function fillFor(item: ScaleItem): string {
  if (item.charge && item.charge > 0) return QUANTITY_COLOR.positive;
  if (item.charge && item.charge < 0) return QUANTITY_COLOR.electron;
  return QUANTITY_COLOR.particle;
}

/** Places circles left to right with a gap between them; returns where the row ends. */
function layout(items: ScaleItem[], scale: number, gap: number) {
  const placed: { it: ScaleItem; r: number; cx: number }[] = [];
  let x = gap;
  for (const it of items) {
    const r = it.pm * scale;
    placed.push({ it, r: round3(r), cx: round3(x + r) });
    x += 2 * r + gap;
  }
  return { placed, end: x };
}

/**
 * Atoms or ions drawn as circles to one scale, side by side on a common baseline,
 * each tagged with the kind of radius it is (lesson 3.3 never lets kinds blur).
 */
export function ScaleRow({ items, caption, maxPm }: { items: ScaleItem[]; caption?: string; maxPm?: number }) {
  const W = 340;
  const H = 150;
  const gap = 8;
  const biggest = maxPm ?? Math.max(...items.map((i) => i.pm));
  // Fit the row: the sum of diameters plus gaps must fit the width, and the largest circle the height.
  const scale = Math.min((H - 50) / (2 * biggest), (W - gap * (items.length + 1)) / items.reduce((a, i) => a + 2 * i.pm, 0));
  const { placed, end } = layout(items, scale, gap);
  const offset = round3((W - end) / 2);
  const base = H - 34;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${caption ?? "To scale"}: ${items.filter((i) => !i.hidden).map((i) => `${i.label} ${i.pm} pm (${KIND_TAG[i.kind]})`).join(", ")}`}>
        <line x1={4} x2={W - 4} y1={base} y2={base} stroke="#4b4e54" strokeWidth={0.6} />
        {placed.map(({ it, r, cx }, i) => (
          <g key={`${i}-${it.label}`} transform={`translate(${offset} 0)`}>
            {it.hidden ? (
              <circle cx={cx} cy={round3(base - r)} r={r} fill="none" stroke="#4b4e54" strokeDasharray="2 3" />
            ) : (
              <motion.circle
                cx={cx}
                cy={round3(base - r)}
                r={r}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                fill={fillFor(it)}
                fillOpacity={it.kind === "vanDerWaals" ? 0.12 : 0.35}
                stroke={fillFor(it)}
                strokeDasharray={it.kind === "vanDerWaals" ? "3 2" : undefined}
                strokeWidth={1.2}
              />
            )}
            <text x={cx} y={base + 11} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={600}>
              {it.label}
            </text>
            <text x={cx} y={base + 21} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
              {it.hidden ? "?" : `${it.pm} pm`}
            </text>
            {!it.hidden && (
              <text x={cx} y={base + 30} fontSize={6.5} textAnchor="middle" fill="#6c6f76">
                {KIND_TAG[it.kind]}
              </text>
            )}
          </g>
        ))}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
