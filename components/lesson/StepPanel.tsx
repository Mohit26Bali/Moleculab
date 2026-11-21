"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

interface StepPanelProps {
  stepIndex: number;
  totalSteps: number;
  title: string;
  children: ReactNode;
  /** Title of the next step, or undefined on the last step. */
  nextTitle?: string;
  canNext: boolean;
  onNext: () => void;
  onRestart: () => void;
  /** Rendered under the Next button (e.g. a running results table). */
  footer?: ReactNode;
}

/** The narration column: the current step's card, the Next button, and a restart link. */
export function StepPanel({ stepIndex, totalSteps, title, children, nextTitle, canNext, onNext, onRestart, footer }: StepPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence mode="wait">
        <motion.section
          key={stepIndex}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="rounded-xl border border-panel-border bg-panel p-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-muted">
            Step {stepIndex + 1} of {totalSteps}
          </p>
          <h2 className="mb-3 text-lg font-bold">{title}</h2>
          <div className="space-y-3 text-sm">{children}</div>
        </motion.section>
      </AnimatePresence>

      {nextTitle && (
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition disabled:cursor-not-allowed disabled:bg-panel disabled:text-foreground-muted"
        >
          {canNext ? `Next: ${nextTitle} →` : "Finish this step to continue"}
        </button>
      )}

      {footer}

      <button type="button" onClick={onRestart} className="self-start text-xs text-foreground-muted underline-offset-2 hover:underline">
        Restart lesson
      </button>
    </div>
  );
}
