import type { ReactNode } from "react";

export interface Option {
  id: string;
  label: string;
}

/** One explanation line per level of representation (Johnstone's triangle). */
export interface ThreeLevels {
  see: ReactNode;
  particles: ReactNode;
  symbols: ReactNode;
}

export interface CheckQuestion {
  id: string;
  /** "MCQ", "Assertion–Reason", "Numerical", … — the CBSE question format. */
  format: string;
  prompt: string[];
  options: Option[];
  correct: string;
  explanation: string;
}

export interface LessonChip {
  label: string;
  /** Accent colour; omit for a neutral chip. */
  colour?: string;
}

export interface Crumb {
  label: string;
  href?: string;
}

/** Where a predict round is in its life: choosing → acting → watching it happen → explained. */
export type RoundPhase = "choosing" | "ready" | "watching" | "revealed";

/** The standard lesson assertion–reason options, in CBSE's fixed order. */
export const ASSERTION_REASON_OPTIONS: Option[] = [
  { id: "a", label: "Both A and R are true, and R is the correct explanation of A." },
  { id: "b", label: "Both A and R are true, but R is not the correct explanation of A." },
  { id: "c", label: "A is true, but R is false." },
  { id: "d", label: "A is false, but R is true." },
];
