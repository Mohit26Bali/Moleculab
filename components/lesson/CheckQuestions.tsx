"use client";

import { motion } from "motion/react";
import type { CheckQuestion } from "./types";

interface CheckQuestionsProps {
  questions: CheckQuestion[];
  answers: Record<string, string>;
  onAnswer: (questionId: string, optionId: string) => void;
}

/** CBSE-format check questions; the first answer locks, then the explanation shows. */
export function CheckQuestions({ questions, answers, onAnswer }: CheckQuestionsProps) {
  return (
    <div className="space-y-5">
      {questions.map((q, i) => {
        const answer = answers[q.id];
        return (
          <div key={q.id} className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-foreground-muted">
              Q{i + 1} · {q.format}
            </p>
            {q.prompt.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <div className="grid gap-1.5">
              {q.options.map((o) => {
                let cls = "border-panel-border hover:border-accent";
                if (answer) {
                  if (o.id === q.correct) cls = "border-emerald-400 bg-emerald-400/10";
                  else if (o.id === answer) cls = "border-red-400 bg-red-400/10";
                  else cls = "border-panel-border opacity-60";
                }
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={Boolean(answer)}
                    onClick={() => onAnswer(q.id, o.id)}
                    className={`rounded-lg border px-3 py-1.5 text-left text-[13px] transition ${cls}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {answer && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-foreground-muted">
                <span className={answer === q.correct ? "font-semibold text-emerald-400" : "font-semibold text-red-400"}>
                  {answer === q.correct ? "Correct. " : "Not quite. "}
                </span>
                {q.explanation}
              </motion.p>
            )}
          </div>
        );
      })}
    </div>
  );
}
