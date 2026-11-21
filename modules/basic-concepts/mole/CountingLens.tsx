"use client";

import { AnimatePresence, motion } from "motion/react";
import { QUANTITY_COLOR, elementColor } from "@/constants/theme";
import { atomRadius, spriteFor } from "@/components/chem/molecules";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import type { CountMode, SampleReading } from "./useMoleBench";

/** Counting-grid dot for "particles" mode: a bright neutral, distinct from the sky-blue "atoms" dots. */
const PARTICLE_DOT = "#e5e5e7";

const UNIT_WORD = { atom: "atoms", molecule: "molecules", "formula unit": "formula units" } as const;

interface CountingLensProps {
  readings: SampleReading[];
  counts: number[];
  countMode: CountMode;
  displayedK: number;
}

/**
 * Particle view. Top: a close-up of a few real particles of each substance —
 * in "atoms" mode every molecule visibly comes apart into its atoms. Bottom:
 * the counting grid, where each dot stands for 10^k particles; when the count
 * grows, the grid zooms out one power of ten at a time.
 */
export function CountingLens({ readings, counts, countMode, displayedK }: CountingLensProps) {
  // Pull molecules apart to show their atoms; big molecules (sucrose) get less spread so they stay in frame.
  const spreadFor = (atomCount: number) => (countMode !== "atoms" ? 1 : atomCount > 8 ? 1.25 : 2.1);

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Close-up */}
      <div className={`grid gap-2 ${readings.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {readings.map((r, ri) => {
          const sprite = spriteFor(r.substance.formula);
          const spread = spreadFor(sprite.length);
          const radius = Math.max(16, ...sprite.map((a) => Math.hypot(a.x, a.y) + 6)) * spread;
          return (
            <div key={`${r.substance.id}-${ri}`} className="rounded-lg bg-background/60 p-1">
              <svg viewBox="0 0 240 70" className="w-full" role="img" aria-label={`Close-up of ${r.substance.name} particles`}>
                {[0, 1, 2].map((slot) => {
                  const cx = 40 + slot * 80;
                  return (
                    <motion.g key={slot} animate={{ y: [0, -2.5, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: slot * 0.5 }}>
                      {countMode === "atoms" && sprite.length > 1 && <circle cx={cx} cy={35} r={Math.min(34, radius)} fill="none" stroke="#4b4e54" strokeDasharray="3 3" />}
                      {sprite.map((a, ai) => (
                        <motion.circle
                          key={ai}
                          initial={false}
                          animate={{ cx: cx + a.x * spread, cy: 35 + a.y * spread }}
                          transition={{ type: "spring", stiffness: 120, damping: 14 }}
                          r={atomRadius(a.el)}
                          fill={elementColor(a.el)}
                          stroke="#0e0f11"
                          strokeWidth={0.8}
                        />
                      ))}
                    </motion.g>
                  );
                })}
              </svg>
              <p className="text-center text-[11px] text-foreground-muted">
                one {r.substance.particle} of {formatFormula(r.substance.formula)}
                {r.atomsPerUnit > 1 && ` = ${r.atomsPerUnit} atoms`}
              </p>
            </div>
          );
        })}
      </div>

      {/* Counting grid */}
      <div className="rounded-lg bg-background/60 p-2">
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-semibold">Counting {countMode === "atoms" ? "atoms" : "particles"}</span>
          <motion.span key={displayedK} initial={{ scale: 1.25, color: "#a5b4fc" }} animate={{ scale: 1, color: "#9a9ca3" }} className="font-mono">
            each dot = {displayedK === 0 ? "1" : `10${superscript(displayedK)}`} {countMode === "atoms" ? "atoms" : "particles"}
          </motion.span>
        </div>
        <div className={`grid gap-3 ${readings.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {readings.map((r, ri) => {
            const dots = Math.min(99, Math.round(counts[ri] / 10 ** displayedK));
            return (
              <div key={`${r.substance.id}-${ri}`} className="flex flex-col items-center">
                <div className="relative h-[122px] w-[122px] overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.div
                      key={displayedK}
                      className="absolute inset-0 grid grid-cols-10 content-start gap-[3px] p-[3px]"
                      initial={{ scale: 2.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.3, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      {Array.from({ length: dots }, (_, i) => (
                        <motion.span
                          key={i}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: Math.min(0.4, i * 0.004) }}
                          className="block h-[8.6px] w-[8.6px] rounded-full"
                          style={{ background: countMode === "atoms" ? QUANTITY_COLOR.particle : PARTICLE_DOT }}
                        />
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <p className="mt-1 text-center font-mono text-xs">
                  {sci(counts[ri], 3)} {countMode === "atoms" ? "atoms" : UNIT_WORD[r.substance.particle]}
                </p>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] leading-snug text-foreground-muted">
          Nobody can see 10²³ particles, so the lens zooms out by powers of ten: every time the count grows ten-fold,
          ten dots merge into one. The close-up above is drawn to show shape, not to scale.
        </p>
      </div>
    </div>
  );
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function superscript(n: number): string {
  return String(n)
    .split("")
    .map((d) => (d === "-" ? "⁻" : SUP[Number(d)]))
    .join("");
}
