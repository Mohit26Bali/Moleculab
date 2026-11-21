"use client";

import { motion } from "motion/react";
import { round3 } from "@/lib/round";
import { sci } from "@/lib/formatScientific";

export interface LadderLevel {
  id: string;
  /** Energy, J (negative for bound levels; 0 for the ionisation limit). */
  energy: number;
  label: string;
}

export interface LadderArrow {
  key: string;
  from: string;
  to: string;
  /** Colour of the photon (null: invisible light, drawn grey). */
  colour?: string | null;
  label?: string;
}

const W = 300;
const H = 260;
const TOP = 26;
const BOT = 236;
const LX0 = 70;
const LX1 = 220;

/**
 * Energy levels drawn to scale (zero at the top, the lowest level at the
 * bottom), with jumps as arrows: down for emission (a photon leaves), up for
 * absorption. Tap a level to pick it when `onPick` is given.
 */
export function EnergyLadder({
  levels,
  axisMin,
  arrows = [],
  electron,
  onPick,
  picked,
  title,
  unit = "J",
}: {
  levels: LadderLevel[];
  /** The energy at the bottom of the drawing, J (negative). */
  axisMin: number;
  arrows?: LadderArrow[];
  /** The level the electron sits on. */
  electron?: string;
  onPick?: (id: string) => void;
  picked?: string;
  title?: string;
  unit?: "J" | "eV";
}) {
  const y = (e: number) => round3(TOP + (e / axisMin) * (BOT - TOP));
  const byId = Object.fromEntries(levels.map((l) => [l.id, l]));
  // Label from the top down (the limit first), skipping levels that crowd the one above.
  const sorted = [...levels].sort((a, b) => b.energy - a.energy);
  const showLabel = new Set<string>();
  let lastY = -Infinity;
  for (const l of sorted) {
    const ly = y(l.energy);
    if (ly - lastY >= 11) {
      showLabel.add(l.id);
      lastY = ly;
    }
  }
  const fmt = (e: number) => (e === 0 ? "0" : unit === "eV" ? `${(e / 1.602176634e-19).toFixed(2)} eV` : `${sci(e, 2)} J`);

  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${title ?? "Energy levels"}${arrows.length ? `: ${arrows.map((a) => `${byId[a.from]?.label} to ${byId[a.to]?.label}`).join(", ")}` : ""}`}>
        {title && (
          <text x={W / 2} y={14} fontSize={10} textAnchor="middle" fill="#d0d1d4">
            {title}
          </text>
        )}
        {levels.map((l) => {
          const ly = y(l.energy);
          const isPicked = picked === l.id;
          return (
            <g key={l.id}>
              <line x1={LX0} x2={LX1} y1={ly} y2={ly} stroke={isPicked ? "#fbbf24" : l.energy === 0 ? "#6c6f76" : "#e5e5e7"} strokeWidth={isPicked ? 2.2 : 1.4} strokeDasharray={l.energy === 0 ? "4 3" : undefined} />
              {showLabel.has(l.id) && (
                <>
                  <text x={LX0 - 6} y={ly + 3} fontSize={9} textAnchor="end" fill="#d0d1d4">
                    {l.label}
                  </text>
                  <text x={LX1 + 6} y={ly + 3} fontSize={8} fill="#9a9ca3">
                    {fmt(l.energy)}
                  </text>
                </>
              )}
              {onPick && l.energy < 0 && (
                <rect
                  x={LX0}
                  y={ly - 5}
                  width={LX1 - LX0}
                  height={10}
                  fill="transparent"
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Pick level ${l.label}`}
                  onClick={() => onPick(l.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPick(l.id)}
                />
              )}
            </g>
          );
        })}
        {arrows.map((a, i) => {
          const from = byId[a.from];
          const to = byId[a.to];
          if (!from || !to) return null;
          const ax = LX0 + 24 + ((i * 30) % (LX1 - LX0 - 34));
          const y0 = y(from.energy);
          const y1 = y(to.energy);
          const down = y1 > y0;
          const colour = a.colour ?? "#9a9ca3";
          const tip = down ? y1 - 1 : y1 + 1;
          return (
            <motion.g key={a.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.12 }}>
              <motion.line x1={ax} x2={ax} y1={y0} y2={tip} stroke={colour} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay: i * 0.12 }} />
              <path d={down ? `M${ax - 4} ${tip - 7} L${ax} ${tip} L${ax + 4} ${tip - 7}` : `M${ax - 4} ${tip + 7} L${ax} ${tip} L${ax + 4} ${tip + 7}`} fill="none" stroke={colour} strokeWidth={2} />
              {down && <path d={`M${ax + 4} ${round3((y0 + y1) / 2)} q3 -4 6 0 t6 0 t6 0`} fill="none" stroke={colour} strokeWidth={1.4} />}
            </motion.g>
          );
        })}
        {electron && byId[electron] && <motion.circle cx={LX0 + 8} cy={y(byId[electron].energy)} r={4.5} fill="#3b82f6" stroke="#bfdbfe" initial={false} animate={{ cy: y(byId[electron].energy) }} transition={{ duration: 0.7 }} />}
      </svg>
      {arrows.some((a) => a.label) && (
        <ul className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[11px]">
          {arrows
            .filter((a) => a.label)
            .map((a) => (
              <li key={a.key} style={{ color: a.colour ?? "#9a9ca3" }}>
                {y(byId[a.to]?.energy ?? 0) > y(byId[a.from]?.energy ?? 0) ? "↓" : "↑"} {byId[a.from]?.label} → {byId[a.to]?.label}: {a.label}
              </li>
            ))}
        </ul>
      )}
    </figure>
  );
}
