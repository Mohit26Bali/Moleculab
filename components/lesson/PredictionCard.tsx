"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { LevelLines, type LevelLabels } from "./LevelLines";
import type { Option, RoundPhase, ThreeLevels } from "./types";

interface PredictionCardProps {
  question: ReactNode;
  phase: RoundPhase;
  /** The action that unlocks once a prediction is made (a button, or an instruction to drag something). */
  action: ReactNode;
  /** Shown while the experiment runs. */
  watching?: ReactNode;
  explanation: ThreeLevels;
  /** Overrides the "See / Particles / Symbols" tags, for lessons without a particle level. */
  levelLabels?: LevelLabels;
  /** Extra content after the explanation (swatches, a callout, …). */
  after?: ReactNode;

  /** Multiple-choice prediction… */
  options?: Option[];
  correct?: string;
  chosen?: string;
  onChoose?: (optionId: string) => void;

  /**
   * …or a custom prediction input (sorting into a grid, tapping digits). It
   * must lock itself once `phase` is "watching" or "revealed", and the lesson
   * passes `isCorrect` for the verdict.
   */
  chooser?: ReactNode;
  isCorrect?: boolean;
}

/**
 * Predict → observe → explain. The prediction locks once the experiment
 * starts; the verdict and the three-level explanation appear only after it
 * settles.
 */
export function PredictionCard(props: PredictionCardProps) {
  const { question, phase, action, watching, explanation, levelLabels, after, options, correct, chosen, onChoose, chooser } = props;
  const revealed = phase === "revealed";
  const locked = phase === "watching" || revealed;
  const isCorrect = props.isCorrect ?? (chosen !== undefined && chosen === correct);

  return (
    <>
      <p className="font-semibold">{question}</p>
      {chooser ?? (
        <div className="grid gap-1.5" role="radiogroup" aria-label="Your prediction">
          {options?.map((o) => {
            const isChosen = chosen === o.id;
            let cls = "border-panel-border hover:border-accent";
            if (isChosen) cls = "border-accent bg-accent/15";
            if (revealed && o.id === correct) cls = "border-emerald-400 bg-emerald-400/10";
            else if (revealed && isChosen) cls = "border-red-400 bg-red-400/10";
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={isChosen}
                disabled={locked}
                onClick={() => onChoose?.(o.id)}
                className={`rounded-lg border px-3 py-2 text-left transition ${cls} disabled:cursor-default`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      )}

      {phase === "choosing" && <p className="text-xs text-foreground-muted">Make a prediction to unlock the experiment.</p>}
      {phase === "ready" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg bg-accent/10 px-3 py-2">
          <p className="mb-2 text-xs font-semibold text-accent">Prediction locked in.</p>
          {action}
        </motion.div>
      )}
      {phase === "watching" && <p className="text-foreground-muted">{watching ?? "Watching…"}</p>}

      {revealed && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <p className={`font-semibold ${isCorrect ? "text-emerald-400" : "text-red-400"}`}>
            {isCorrect ? "✓ Your prediction was right." : "✗ Not what happened. Here's why:"}
          </p>
          <LevelLines levels={explanation} labels={levelLabels} />
          {after}
        </motion.div>
      )}
    </>
  );
}
