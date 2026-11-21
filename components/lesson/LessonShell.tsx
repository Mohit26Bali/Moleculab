"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { writeLastLesson } from "@/lib/lastLesson";
import { motion } from "motion/react";
import type { Crumb, LessonChip } from "./types";

interface LessonShellProps {
  breadcrumb: Crumb[];
  title: string;
  chips: LessonChip[];
  steps: { title: string }[];
  stepIndex: number;
  narration: ReactNode;
  see: ReactNode;
  particles: ReactNode;
  symbols: ReactNode;
  /** Optional subtitles under each pane title. */
  subtitles?: Partial<Record<"see" | "particles" | "symbols", string>>;
  /**
   * Optional pane titles. The middle pane is "What the particles do" by default; a lesson with no
   * particle level (e.g. measurement) retitles it honestly, e.g. "Up close".
   */
  titles?: Partial<Record<"see" | "particles" | "symbols", string>>;
  /** Bump this on every event; all three panes pulse together. */
  pulseKey: number;
}

const DEFAULT_SUBTITLES = {
  see: "On the bench — the macroscopic level",
  particles: "Zoomed in — the particle level",
  symbols: "Equations and numbers — the symbolic level",
};

/**
 * The standard lesson page: header (breadcrumb, syllabus chips, step bar),
 * the narration column, and the three linked views of one experiment —
 * what you see, what the particles do, how we write it.
 */
const DEFAULT_TITLES = { see: "What you see", particles: "What the particles do", symbols: "How we write it" };

export function LessonShell({ breadcrumb, title, chips, steps, stepIndex, narration, see, particles, symbols, subtitles, titles, pulseKey }: LessonShellProps) {
  const sub = { ...DEFAULT_SUBTITLES, ...subtitles };
  const heading = { ...DEFAULT_TITLES, ...titles };
  const pathname = usePathname();
  // Remember this lesson, so the home page can open on its unit.
  useEffect(() => writeLastLesson(pathname), [pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-panel-border px-4 py-3 lg:px-6">
        <nav className="text-xs text-foreground-muted">
          {breadcrumb.map((c, i) => (
            <span key={c.label}>
              {i > 0 && " › "}
              {c.href ? (
                <Link href={c.href} className="hover:text-foreground">
                  {c.label}
                </Link>
              ) : (
                <span className={i === breadcrumb.length - 1 ? "text-foreground" : ""}>{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-xl font-bold">{title}</h1>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {chips.map((chip) => (
              <Chip key={chip.label} colour={chip.colour}>
                {chip.label}
              </Chip>
            ))}
          </div>
        </div>
        <ol className="mt-3 flex gap-1 overflow-x-auto pb-1" aria-label="Lesson steps">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] ${
                i === stepIndex ? "bg-accent text-accent-foreground" : i < stepIndex ? "bg-panel text-foreground" : "text-foreground-muted"
              }`}
              aria-current={i === stepIndex ? "step" : undefined}
            >
              <span className="font-mono">{i < stepIndex ? "✓" : i + 1}</span>
              {s.title}
            </li>
          ))}
        </ol>
      </header>

      <main className="grid flex-1 gap-4 px-4 py-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:px-6">
        <div>{narration}</div>
        <div className="grid min-w-0 content-start gap-4 xl:grid-cols-2">
          <Pane title={heading.see} subtitle={sub.see} pulseKey={pulseKey}>
            {see}
          </Pane>
          <Pane title={heading.particles} subtitle={sub.particles} pulseKey={pulseKey}>
            {particles}
          </Pane>
          <Pane title={heading.symbols} subtitle={sub.symbols} pulseKey={pulseKey} className="xl:col-span-2">
            {symbols}
          </Pane>
        </div>
      </main>
    </div>
  );
}

export function Chip({ children, colour }: { children: ReactNode; colour?: string }) {
  return (
    <span
      className="rounded-full border px-2 py-0.5"
      style={colour ? { borderColor: `${colour}80`, color: colour, background: `${colour}14` } : { borderColor: "var(--panel-border)", color: "var(--foreground-muted)" }}
    >
      {children}
    </span>
  );
}

/** A labelled view panel; all three pulse together on every event, tying the levels to one happening. */
export function Pane({ title, subtitle, pulseKey, className = "", children }: { title: string; subtitle: string; pulseKey: number; className?: string; children: ReactNode }) {
  return (
    <section className={`relative flex min-w-0 flex-col rounded-xl border border-panel-border bg-panel p-3 ${className}`}>
      {pulseKey > 0 && (
        <motion.div
          key={pulseKey}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl border-2 border-accent"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2 }}
        />
      )}
      <div className="mb-2">
        <h3 className="text-sm font-bold uppercase tracking-wide">{title}</h3>
        <p className="text-[11px] text-foreground-muted">{subtitle}</p>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}
