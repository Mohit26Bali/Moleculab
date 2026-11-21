"use client";

import { motion } from "motion/react";
import type { Box } from "@/chem-engine/structure/configuration";

const ARROW = { up: "#38bdf8", down: "#f97316" };

/**
 * Box-and-arrow orbital diagram: one row per subshell, lowest energy at the
 * bottom, one box per orbital, ↑/↓ for spin. Boxes become buttons when
 * `onTap` is given.
 */
export function OrbitalBoxes({
  order,
  boxes,
  onTap,
  highlight = [],
  flagged = [],
  title,
  note,
}: {
  /** Subshell names from lowest to highest energy. */
  order: string[];
  boxes: Record<string, Box[]>;
  onTap?: (subshell: string, index: number) => void;
  highlight?: string[];
  flagged?: string[];
  title?: string;
  note?: React.ReactNode;
}) {
  const lFor = (s: string) => "spdf".indexOf(s.slice(-1));
  return (
    <figure className="flex flex-col items-center gap-1">
      {title && <figcaption className="text-xs font-semibold">{title}</figcaption>}
      <div className="flex flex-col-reverse gap-1.5" role="group" aria-label={`${title ?? "Orbital boxes"}: ${order.map((s) => `${s} ${(boxes[s] ?? []).map((b) => "↑".repeat(b.up) + "↓".repeat(b.down) || "empty").join(" ")}`).join("; ")}`}>
        {order.map((s) => {
          const row = boxes[s] ?? Array.from({ length: 2 * lFor(s) + 1 }, () => ({ up: 0, down: 0 }));
          const lit = highlight.includes(s);
          const bad = flagged.includes(s);
          return (
            <div key={s} className="flex items-center gap-2">
              <span className={`w-7 text-right font-mono text-xs ${bad ? "text-red-400" : lit ? "text-amber-400" : "text-foreground-muted"}`}>{s}</span>
              <div className="flex">
                {row.map((b, i) => {
                  const content = (
                    <>
                      {Array.from({ length: b.up }, (_, k) => (
                        <motion.span key={`u${k}`} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ color: ARROW.up }}>
                          ↑
                        </motion.span>
                      ))}
                      {Array.from({ length: b.down }, (_, k) => (
                        <motion.span key={`d${k}`} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ color: ARROW.down }}>
                          ↓
                        </motion.span>
                      ))}
                    </>
                  );
                  const cls = `-ml-px flex h-7 w-7 items-center justify-center border text-sm font-bold leading-none ${bad ? "border-red-400 bg-red-400/10" : lit ? "border-amber-400 bg-amber-400/10" : "border-neutral-400"}`;
                  return onTap ? (
                    <button key={i} type="button" onClick={() => onTap(s, i)} aria-label={`${s} box ${i + 1}: ${"up ".repeat(b.up)}${"down ".repeat(b.down) || ""}${b.up + b.down ? "" : "empty"}`} className={`${cls} hover:bg-accent/20`}>
                      {content}
                    </button>
                  ) : (
                    <span key={i} className={cls}>
                      {content}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {note && <p className="text-center text-[11px] text-foreground-muted">{note}</p>}
    </figure>
  );
}
