"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import type { Equation } from "@/chem-engine/basic-concepts/balance";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { pairingLayout } from "./pairingLayout";

const W = 320;
const H = 210;
const BOX = { x: 18, y: 18, w: W - 36, h: H - 36 };
const STEP_S = 0.55;

/**
 * Particle view of a limiting-reagent reaction: one copy of the balanced
 * equation at a time, the reactant molecules nearest each other combine,
 * until the limiting reagent is gone. The molecules left over (the excess)
 * stay put and get a ring.
 */
export function PairingLens({ eq, counts, phase }: { eq: Equation; counts: Record<string, number>; phase: "before" | "after" }) {
  const { paths, events, leftover } = useMemo(() => pairingLayout(eq, counts, BOX), [eq, counts]);
  const after = phase === "after";
  const allDone = events * STEP_S + 0.6;
  const before = eq.reactants.map((t) => `${counts[t.formula]} ${formatFormula(t.formula)}`).join(" + ");
  const formed = eq.products.map((t) => `${t.coefficient * events} ${formatFormula(t.formula)}`).join(" + ");
  const excess = Object.entries(leftover)
    .filter(([, n]) => n > 0)
    .map(([f, n]) => `${n} ${formatFormula(f)}`)
    .join(" + ");

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={after ? `After: ${formed}${excess ? `, with ${excess} left over` : ", nothing left over"}` : `Before: ${before}`}>
        {paths.map((p) => {
          const at = after ? p.to : p.from;
          const excessAtom = p.event === null;
          return (
            <g key={p.id}>
              {after && excessAtom && (
                <motion.circle cx={p.from.x} cy={p.from.y} r={p.r + 3.5} fill="none" stroke="#fbbf24" strokeWidth={1.2} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.7] }} transition={{ delay: allDone, duration: 0.8 }} />
              )}
              <motion.circle
                r={p.r}
                fill={elementColor(p.el)}
                stroke="#0e0f11"
                strokeWidth={0.6}
                initial={false}
                animate={{ cx: at.x, cy: at.y }}
                transition={{ duration: 0.5, ease: "easeInOut", delay: after && p.event !== null ? p.event * STEP_S : 0 }}
              />
            </g>
          );
        })}
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">
        {after ? (
          <>
            After {events} reaction{events === 1 ? "" : "s"}: <span className="text-foreground">{formed}</span>
            {excess ? (
              <>
                , and <span className="text-amber-400">{excess} left over (excess)</span>
              </>
            ) : (
              ", nothing left over"
            )}
          </>
        ) : (
          <>
            Before: <span className="text-foreground">{before}</span>, drawn in roughly the true proportions
          </>
        )}
      </p>
      <div className="flex flex-wrap justify-center gap-2 text-[10px] text-foreground-muted">
        {[...new Set(paths.map((p) => p.el))].map((el) => (
          <span key={el} className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: elementColor(el) }} />
            {el}
          </span>
        ))}
      </div>
    </div>
  );
}
