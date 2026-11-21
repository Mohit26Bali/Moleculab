"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { layoutReaction, type LensSpecies } from "./reactionLayout";

const W = 320;
const H = 220;
const BOX = { x: 14, y: 14, w: W - 28, h: H - 28 };

interface ReactionLensProps {
  reactants: LensSpecies[];
  products: LensSpecies[];
  /** "before": atoms sit in the reactants; "after": each has moved into its product. */
  phase: "before" | "after";
  /** Short caption under the lens, e.g. "open crucible: O₂ comes in from the air". */
  caption?: string;
  /** Allow drawing molecules up to this many times natural size when few fit easily (default 1). */
  maxScale?: number;
}

/**
 * Particle view of a reaction: every atom travels from its place in a
 * reactant to its place in a product. Atoms that come from outside the
 * system drift in from above; products that escape an open system drift out.
 */
export function ReactionLens({ reactants, products, phase, caption, maxScale = 1 }: ReactionLensProps) {
  const { paths } = useMemo(() => layoutReaction(reactants, products, BOX, maxScale), [reactants, products, maxScale]);
  const after = phase === "after";

  const describe = (list: LensSpecies[]) => list.map((s) => `${s.count} ${formatFormula(s.formula)}`).join(" + ");

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={`${after ? "After" : "Before"}: ${after ? describe(products) : describe(reactants)}`}>
        <defs>
          <clipPath id="reaction-lens-clip">
            <rect x={2} y={2} width={W - 4} height={H - 4} rx={10} />
          </clipPath>
        </defs>
        <g clipPath="url(#reaction-lens-clip)">
          {paths.map((p) => {
            const at = after ? p.to : p.from;
            return (
              <motion.circle
                key={p.id}
                r={p.r}
                fill={elementColor(p.el)}
                stroke="#0e0f11"
                strokeWidth={0.6}
                initial={false}
                animate={{ cx: at.x, cy: at.y, opacity: at.inView ? 1 : 0 }}
                transition={{ duration: 1.6, ease: "easeInOut", delay: after ? (p.id % 40) * 0.012 : 0 }}
              />
            );
          })}
        </g>
        <rect x={2} y={2} width={W - 4} height={H - 4} rx={10} fill="none" stroke="#4b4e54" />
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">
        {after ? "After" : "Before"}: <span className="font-mono text-foreground">{after ? describe(products.filter((s) => !s.leaves)) || "nothing left in view" : describe(reactants.filter((s) => !s.enters))}</span>
        {caption && <span className="block">{caption}</span>}
      </p>
      <ElementKey elements={[...new Set(paths.map((p) => p.el))]} />
    </div>
  );
}

function ElementKey({ elements }: { elements: string[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-2 text-[10px] text-foreground-muted">
      {elements.map((el) => (
        <span key={el} className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: elementColor(el) }} />
          {el}
        </span>
      ))}
    </div>
  );
}
