"use client";

import { motion } from "motion/react";
import { atomRadius, spriteFor } from "@/components/chem/molecules";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";

const W = 320;
const H = 230;

/** Five gas "volumes": three going in (H, H, O), two of steam coming out. Each holds the same number of particles. */
const IN_BOXES = [
  { x: 10, label: "1 vol hydrogen" },
  { x: 115, label: "1 vol hydrogen" },
  { x: 220, label: "1 vol oxygen" },
];
const OUT_BOXES = [
  { x: 55, label: "1 vol steam" },
  { x: 175, label: "1 vol steam" },
];
const BOX_W = 90;
const IN_Y = 22;
const OUT_Y = 140;
const BOX_H = 66;

export type DaltonMode = "idle" | "atoms" | "molecules";

/** Particle slots: two per volume (equal volumes, equal numbers of particles). */
const slot = (boxX: number, boxY: number, k: number) => ({ x: boxX + BOX_W * (k === 0 ? 0.3 : 0.7), y: boxY + BOX_H / 2 });

/**
 * Dalton's puzzle, animated. "atoms": hydrogen and oxygen as single atoms —
 * 2 O atoms must supply 4 steam particles, so each O visibly has to split
 * (which atoms can't). "molecules": Avogadro's H₂ and O₂ — the 4 O atoms in
 * 2 O₂ give one to each of the 4 H₂O, and it works.
 */
export function DaltonLens({ mode }: { mode: DaltonMode }) {
  const outSlots = OUT_BOXES.flatMap((b) => [slot(b.x, OUT_Y, 0), slot(b.x, OUT_Y, 1)]);
  const reacted = mode !== "idle";
  const molecules = mode === "molecules";

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={molecules ? "With diatomic molecules, the volumes work out" : "With single atoms, oxygen atoms would have to split"}>
        {[...IN_BOXES.map((b) => ({ ...b, y: IN_Y })), ...OUT_BOXES.map((b) => ({ ...b, y: OUT_Y }))].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.y} width={BOX_W} height={BOX_H} rx={6} fill="none" stroke="#4b4e54" strokeDasharray="4 3" />
            <text x={b.x + BOX_W / 2} y={b.y - 5} fontSize={9} fill="#9a9ca3" textAnchor="middle">
              {b.label}
            </text>
          </g>
        ))}
        <text x={W / 2} y={124} fontSize={14} fill="#6c6f76" textAnchor="middle">
          ↓
        </text>

        {/* Hydrogen: 4 particles in, one going to each steam slot */}
        {[0, 1, 2, 3].map((i) => {
          const from = slot(IN_BOXES[i < 2 ? 0 : 1].x, IN_Y, i % 2);
          const to = outSlots[i];
          const at = reacted ? to : from;
          return molecules ? (
            <motion.g key={`h2-${i}`} initial={false} animate={{ x: at.x + (reacted ? -7 : 0), y: at.y + (reacted ? 5 : 0) }} transition={{ duration: 1.5, ease: "easeInOut" }}>
              {spriteFor("H2").map((a, k) => (
                <circle key={k} cx={a.x} cy={a.y} r={atomRadius("H")} fill={elementColor("H")} />
              ))}
            </motion.g>
          ) : (
            <motion.circle key={`h-${i}`} r={atomRadius("H") + 1} fill={elementColor("H")} initial={false} animate={{ cx: at.x - (reacted ? 7 : 0), cy: at.y + (reacted ? 5 : 0) }} transition={{ duration: 1.5, ease: "easeInOut" }} />
          );
        })}

        {/* Oxygen: 2 particles in, 4 steam slots to fill */}
        {[0, 1].map((i) => {
          const from = slot(IN_BOXES[2].x, IN_Y, i);
          if (molecules) {
            // Each O₂ splits into two O atoms, one per steam molecule — atoms stay whole.
            return [0, 1].map((k) => {
              const to = outSlots[i * 2 + k];
              const at = reacted ? { x: to.x + 4, y: to.y - 3 } : { x: from.x + (k === 0 ? -4.5 : 4.5), y: from.y };
              return <motion.circle key={`o-${i}-${k}`} r={atomRadius("O")} fill={elementColor("O")} initial={false} animate={{ cx: at.x, cy: at.y }} transition={{ duration: 1.5, ease: "easeInOut" }} />;
            });
          }
          // Single O atom: to reach two steam particles it would have to split in half.
          return [0, 1].map((k) => {
            const to = outSlots[i * 2 + k];
            const at = reacted ? { x: to.x + 4, y: to.y - 3 } : from;
            return (
              <motion.path
                key={`half-${i}-${k}`}
                d={k === 0 ? "M0 -5.5 A5.5 5.5 0 0 0 0 5.5 Z" : "M0 -5.5 A5.5 5.5 0 0 1 0 5.5 Z"}
                fill={elementColor("O")}
                stroke={reacted ? "#f87171" : "none"}
                strokeWidth={1.2}
                initial={false}
                animate={{ x: at.x, y: at.y }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
              />
            );
          });
        })}

        {reacted && (
          <motion.text x={W / 2} y={H - 8} fontSize={11} textAnchor="middle" fill={molecules ? "#4ade80" : "#f87171"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
            {molecules ? "✓ 2 O₂ = 4 O atoms: one whole O for each H₂O" : "✗ each O atom had to split in half, and atoms can't"}
          </motion.text>
        )}
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">{molecules ? "Avogadro: hydrogen and oxygen are diatomic molecules." : "Dalton's assumption: hydrogen and oxygen are single atoms."}</p>
    </div>
  );
}

/** Water and hydrogen peroxide side by side, with their oxygen atoms counted against the same hydrogen. */
export function PairLens({ done }: { done: boolean }) {
  const columns = ["H2O", "H2O2"];
  return (
    <div className="grid grid-cols-2 gap-3">
      {columns.map((formula) => {
        const sprite = spriteFor(formula);
        const oCount = sprite.filter((a) => a.el === "O").length * 2;
        return (
          <figure key={formula} className="flex flex-col items-center gap-1 rounded-lg bg-background/70 p-2">
            <svg viewBox="-45 -40 90 80" className="w-full max-w-40" aria-hidden="true">
              {[-18, 18].map((dy) =>
                sprite.map((a, k) => (
                  <motion.circle
                    key={`${dy}-${k}`}
                    cx={a.x * 2.2}
                    cy={dy + a.y * 2.2}
                    r={atomRadius(a.el) * 1.8}
                    fill={elementColor(a.el)}
                    stroke={done && a.el === "O" ? "#fbbf24" : "#0e0f11"}
                    strokeWidth={done && a.el === "O" ? 2 : 0.8}
                  />
                )),
              )}
            </svg>
            <figcaption className="text-center text-xs">
              2 × {formatFormula(formula)} = <strong>4 H</strong> : <strong style={{ color: done ? "#fbbf24" : undefined }}>{oCount} O</strong>
            </figcaption>
          </figure>
        );
      })}
      <p className="col-span-2 text-center text-[11px] text-foreground-muted">Same number of hydrogen atoms in each; count the oxygen.</p>
    </div>
  );
}
