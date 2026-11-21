"use client";

import { motion } from "motion/react";
import { round3 } from "@/lib/round";

export interface SubshellLevel {
  /** e.g. "2p" */
  name: string;
  l: number;
  /** Energy on any consistent scale (more negative = lower). */
  energy: number;
  /** Electrons per orbital box, left to right; each entry is 0, 1 (↑) or 2 (↑↓), or "down" for a single ↓. */
  boxes?: (0 | 1 | 2 | "down")[];
}

const W = 320;
const H = 230;
const TOP = 44;
const BOT = 206;
const COL_X = [40, 110, 185, 265];
const BOX = 13;

/**
 * Orbital boxes for each subshell, placed at their energies in columns by l
 * (s, p, d, f). In hydrogen every subshell of a shell sits at the same height;
 * in many-electron atoms they spread out.
 */
export function SubshellDiagram({ levels, caption, title, highlight = [] }: { levels: SubshellLevel[]; caption?: React.ReactNode; title?: string; highlight?: string[] }) {
  const lo = Math.min(...levels.map((l) => l.energy));
  const hi = Math.max(...levels.map((l) => l.energy));
  const y = (e: number) => round3(BOT - ((e - lo) / (hi - lo || 1)) * (BOT - TOP));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${title ?? "Orbital energies"}: ${[...levels].sort((a, b) => a.energy - b.energy).map((l) => l.name).join(" < ")}`}>
        {title && (
          <text x={W / 2} y={12} fontSize={10} textAnchor="middle" fill="#d0d1d4">
            {title}
          </text>
        )}
        {["s", "p", "d", "f"].map((s, i) => (
          <text key={s} x={COL_X[i]} y={H - 4} fontSize={9} textAnchor="middle" fill="#6c6f76">
            {s}
          </text>
        ))}
        <line x1={6} x2={6} y1={24} y2={BOT} stroke="#4b4e54" />
        <path d="M2 30 L6 22 L10 30" fill="none" stroke="#4b4e54" />
        <text x={12} y={30} fontSize={8} fill="#6c6f76">
          higher energy
        </text>
        {levels.map((lv) => {
          const count = 2 * lv.l + 1;
          const w = count * BOX;
          const x0 = COL_X[lv.l] - w / 2;
          const ly = y(lv.energy);
          const lit = highlight.includes(lv.name);
          return (
            <motion.g key={lv.name} initial={false} animate={{ y: ly }} transition={{ duration: 0.8 }}>
              {Array.from({ length: count }, (_, i) => {
                const b = lv.boxes?.[i] ?? 0;
                return (
                  <g key={i}>
                    <rect x={round3(x0 + i * BOX)} y={-BOX / 2} width={BOX} height={BOX} fill={lit ? "rgba(251,191,36,0.15)" : "none"} stroke={lit ? "#fbbf24" : "#d0d1d4"} strokeWidth={1} />
                    {(b === 1 || b === 2) && (
                      <text x={round3(x0 + i * BOX + (b === 2 ? 4 : 6.5))} y={4} fontSize={10} textAnchor="middle" fill="#38bdf8">
                        ↑
                      </text>
                    )}
                    {(b === 2 || b === "down") && (
                      <text x={round3(x0 + i * BOX + (b === 2 ? 9 : 6.5))} y={4} fontSize={10} textAnchor="middle" fill="#f97316">
                        ↓
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={round3(x0 - 4)} y={3} fontSize={9} textAnchor="end" fill={lit ? "#fbbf24" : "#e5e5e7"}>
                {lv.name}
              </text>
            </motion.g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
