"use client";

import type { ReactNode } from "react";

/** Parses a typed number; accepts e-notation (6.6e-34). NaN for blank or junk. */
/** A typed number, or NaN for blanks and anything that isn't finite (e.g. 1e309). */
export const parseNum = (s: string) => {
  const x = s.trim() === "" ? NaN : Number(s);
  return Number.isFinite(x) ? x : NaN;
};

/** A typed minus sign (−) instead of a hyphen, for numbers shown to the learner. */
export const minus = (s: string) => s.replace(/^-/, "−");

/** A text field for a number, so e-notation can be typed; red outline when it isn't a number. */
export function NumField({ id, label, value, onChange, unit, width = "w-32" }: { id: string; label: string; value: string; onChange: (v: string) => void; unit?: string; width?: string }) {
  const bad = value.trim() !== "" && Number.isNaN(Number(value));
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-foreground-muted">
        {label}
      </label>
      <input
        id={id}
        value={value}
        inputMode="decimal"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={bad}
        className={`${width} rounded border bg-background px-2 py-1 font-mono text-sm ${bad ? "border-red-400" : "border-panel-border"}`}
      />
      {unit && <span className="text-sm text-foreground-muted">{unit}</span>}
    </div>
  );
}

/** A row of pill buttons choosing one option. */
export function Pills<T extends string | number>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full border px-2.5 py-1 text-xs ${value === o.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Worked lines in monospace; the strong one is the answer. */
export function Lines({ lines }: { lines: { text: ReactNode; strong?: boolean; muted?: boolean }[] }) {
  return (
    <ul className="space-y-1 font-mono text-sm" aria-live="polite">
      {lines.map((l, i) => (
        <li key={i} className={l.strong ? "font-semibold text-foreground" : l.muted ? "text-foreground-muted" : ""}>
          {l.text}
        </li>
      ))}
    </ul>
  );
}

export const Problem = ({ children }: { children: ReactNode }) => <p className="text-sm text-red-400">{children}</p>;
