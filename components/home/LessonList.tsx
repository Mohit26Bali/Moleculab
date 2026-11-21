"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "next/link";
import { LESSONS, type LessonEntry } from "@/lib/lessons";
import { readHomeUnit, readLastLesson, writeHomeUnit } from "@/lib/lastLesson";

/** The Class XI units in NCERT's (rationalised) order. */
const CLASS_XI_UNITS = [
  "Some Basic Concepts of Chemistry",
  "Structure of Atom",
  "Classification of Elements and Periodicity in Properties",
  "Chemical Bonding and Molecular Structure",
  "Thermodynamics",
  "Equilibrium",
  "Redox Reactions",
  "Organic Chemistry: Some Basic Principles and Techniques",
  "Hydrocarbons",
];

const unitNumber = (l: LessonEntry) => Number(/^Unit (\d+)/.exec(l.unit)?.[1]);
const isToolbox = (l: LessonEntry) => l.href.endsWith("/toolbox");

const UNITS = (() => {
  const m = new Map<number, LessonEntry[]>();
  for (const l of LESSONS) m.set(unitNumber(l), [...(m.get(unitNumber(l)) ?? []), l]);
  return m;
})();
const BUILT = CLASS_XI_UNITS.map((_, i) => i + 1).filter((n) => UNITS.has(n));

/** The unit to open on: the last lesson's unit, else the last tab chosen, else Unit 1. Read from the browser only. */
function storedUnit(): number | null {
  const last = readLastLesson();
  const lesson = last ? LESSONS.find((l) => l.href === last) : undefined;
  const unit = lesson ? unitNumber(lesson) : readHomeUnit();
  return unit && UNITS.has(unit) ? unit : null;
}
const noSubscribe = () => () => {};

/**
 * The lessons, one unit at a time: a tab per Class XI unit (units not yet built
 * are shown but disabled), and the chosen unit's lessons below.
 */
export function LessonList() {
  const saved = useSyncExternalStore(noSubscribe, storedUnit, () => null);
  const [chosen, setChosen] = useState<number | null>(null);
  const active = chosen ?? saved ?? BUILT[0];
  const tabs = useRef<Record<number, HTMLButtonElement | null>>({});

  const choose = (n: number) => {
    setChosen(n);
    writeHomeUnit(n);
  };

  const onKey = (ev: KeyboardEvent) => {
    const i = BUILT.indexOf(active);
    const next = { ArrowRight: BUILT[(i + 1) % BUILT.length], ArrowLeft: BUILT[(i - 1 + BUILT.length) % BUILT.length], Home: BUILT[0], End: BUILT[BUILT.length - 1] }[ev.key];
    if (next === undefined) return;
    ev.preventDefault();
    choose(next);
    tabs.current[next]?.focus();
  };

  const lessons = UNITS.get(active) ?? [];
  const lessonCount = lessons.filter((l) => !isToolbox(l)).length;

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Class XI units" className="grid grid-cols-3 gap-2 sm:grid-cols-9" onKeyDown={onKey}>
        {CLASS_XI_UNITS.map((name, i) => {
          const n = i + 1;
          const built = UNITS.has(n);
          const count = (UNITS.get(n) ?? []).filter((l) => !isToolbox(l)).length;
          const selected = n === active;
          return (
            <button
              key={n}
              ref={(el) => {
                tabs.current[n] = el;
              }}
              type="button"
              role="tab"
              id={`unit-tab-${n}`}
              aria-selected={selected}
              aria-controls="unit-panel"
              tabIndex={selected ? 0 : -1}
              disabled={!built}
              onClick={() => choose(n)}
              className={`flex h-full min-w-0 flex-col gap-1 rounded-lg border p-2 text-left transition ${selected ? "border-accent bg-accent/10" : built ? "border-panel-border bg-panel hover:border-accent" : "border-dashed border-panel-border opacity-50"}`}
            >
              <span className={`font-mono text-lg font-bold ${built ? "text-accent" : "text-foreground-muted"}`}>{n}</span>
              <span className="line-clamp-2 text-[11px] leading-tight">{name}</span>
              <span className="mt-auto text-[10px] text-foreground-muted">{built ? `${count} lesson${count > 1 ? "s" : ""}` : "not yet"}</span>
            </button>
          );
        })}
      </div>

      <section id="unit-panel" role="tabpanel" aria-labelledby={`unit-tab-${active}`}>
        <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-panel-border pb-2">
          <span className="font-mono text-sm text-accent">Unit {active}</span>
          <h3 className="text-xl font-semibold">{CLASS_XI_UNITS[active - 1]}</h3>
          <span className="text-xs text-foreground-muted">
            {lessonCount} lesson{lessonCount > 1 ? "s" : ""}
            {lessons.some(isToolbox) ? " + Toolbox" : ""}
          </span>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((l) => (
            <li key={l.href} className="min-w-0">
              <Link
                href={l.href}
                className={`group flex h-full flex-col rounded-xl border p-4 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg hover:shadow-accent/10 ${isToolbox(l) ? "border-dashed border-practical/50 bg-panel/50" : "border-panel-border bg-panel"}`}
              >
                <span className={`font-mono text-sm font-semibold ${isToolbox(l) ? "text-practical" : "text-accent"}`}>{isToolbox(l) ? "Toolbox" : l.number}</span>
                <h4 className="mt-1 font-semibold">{l.title}</h4>
                <p className="mt-1 text-sm text-foreground-muted">{l.blurb}</p>
                <span className="mt-auto hidden pt-3 text-xs text-accent opacity-0 transition group-hover:opacity-100 sm:block">Open →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
