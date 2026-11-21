"use client";

import type { ReactNode } from "react";
import Link from "next/link";

/** Toggle-button style shared by the toolbox tools. */
export const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

/** A typed number, or NaN for anything that isn't a finite number (so "> 0" checks refuse 1e309 and blanks). */
export const num = (s: string) => {
  const x = s.trim() === "" ? NaN : Number(s);
  return Number.isFinite(x) ? x : NaN;
};

export const inputClass = "w-full rounded border border-panel-border bg-panel px-2 py-1";

/** A labelled text input on one row. */
export function Field({ label, value, onChange, mono = false, width = "w-16", placeholder }: { label: string; value: string; onChange: (v: string) => void; mono?: boolean; width?: string; placeholder?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className={`${width} shrink-0 text-foreground-muted`}>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputClass} ${mono ? "font-mono" : ""}`} aria-label={label} />
    </label>
  );
}

/** A row of pills choosing one of `options`. */
export function Pills<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={pill(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** One tool on a toolbox page, linked back to the lesson it comes from. */
export function Tool({ title, lesson, base, children }: { title: string; lesson: string; base: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-panel-border bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <Link href={`/modules/${base}/${lesson.replace(".", "-")}`} className="text-xs text-foreground-muted hover:text-foreground">
          from lesson {lesson} →
        </Link>
      </div>
      {children}
    </section>
  );
}

/** A unit's toolbox: the lessons' calculators on one page, for revision. */
export function ToolboxPage({ unit, note, children }: { unit: number; note: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <div>
        <nav className="text-xs text-foreground-muted">
          <Link href="/" className="hover:text-foreground">
            Chemistry
          </Link>{" "}
          › Unit {unit} › Toolbox
        </nav>
        <h1 className="mt-1 text-2xl font-bold">Unit {unit} Toolbox</h1>
        <p className="text-sm text-foreground-muted">{note}</p>
      </div>
      {children}
    </main>
  );
}

/** A red-amber message for input the engine refuses. */
export const Refusal = ({ children }: { children: ReactNode }) => <p className="text-sm text-amber-300">{children}</p>;
