"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

interface RevealCardProps {
  /** Shown before revealing — the question to think about first. */
  prompt: ReactNode;
  buttonLabel: string;
  revealed: boolean;
  onReveal: () => void;
  children: ReactNode;
}

/** "Find the pattern": think first, then reveal the principle. */
export function RevealCard({ prompt, buttonLabel, revealed, onReveal, children }: RevealCardProps) {
  if (!revealed) {
    return (
      <>
        <div className="text-foreground-muted">{prompt}</div>
        <button type="button" onClick={onReveal} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
          {buttonLabel}
        </button>
      </>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      {children}
    </motion.div>
  );
}

/** A highlighted statement block for a law or definition. */
export function Principle({ label, children }: { label: string; children: ReactNode }) {
  return (
    <blockquote className="rounded-lg border-l-4 border-accent bg-accent/10 px-3 py-2">
      <p className="text-[11px] font-bold uppercase tracking-wide text-accent">{label}</p>
      <div className="mt-1">{children}</div>
    </blockquote>
  );
}
