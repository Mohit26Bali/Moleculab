"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "next/link";
import { LESSONS, gradeOf, type LessonEntry } from "@/lib/lessons";
import { readHomeUnit, readLastLesson, writeHomeUnit } from "@/lib/lastLesson";

type Grade = "XI" | "XII";

/** The units of each class in NCERT's (rationalised) order. */
const UNITS_BY_GRADE: Record<Grade, string[]> = {
  XI: [
    "Some Basic Concepts of Chemistry",
    "Structure of Atom",
    "Classification of Elements and Periodicity in Properties",
    "Chemical Bonding and Molecular Structure",
    "Thermodynamics",
    "Equilibrium",
    "Redox Reactions",
    "Organic Chemistry: Some Basic Principles and Techniques",
    "Hydrocarbons",
  ],
  XII: [
    "Solutions",
    "Electrochemistry",
    "Chemical Kinetics",
    "The d- and f-Block Elements",
    "Coordination Compounds",
    "Haloalkanes and Haloarenes",
    "Alcohols, Phenols and Ethers",
    "Aldehydes, Ketones and Carboxylic Acids",
    "Amines",
    "Biomolecules",
  ],
};
const GRADES: Grade[] = ["XI", "XII"];

/** One number per unit across both classes: XI units are 1–9, XII units 101–110 (so a stored Class XI tab still works). */
const keyOf = (grade: Grade, n: number) => (grade === "XII" ? 100 + n : n);
const gradeOfKey = (k: number): Grade => (k > 100 ? "XII" : "XI");
const numberOfKey = (k: number) => (k > 100 ? k - 100 : k);

const unitNumber = (l: LessonEntry) => Number(/^Unit (\d+)/.exec(l.unit)?.[1]);
const isToolbox = (l: LessonEntry) => l.href.endsWith("/toolbox");

const UNITS = (() => {
  const m = new Map<number, LessonEntry[]>();
  for (const l of LESSONS) {
    const k = keyOf(gradeOf(l), unitNumber(l));
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  return m;
})();
const builtIn = (grade: Grade) => UNITS_BY_GRADE[grade].map((_, i) => keyOf(grade, i + 1)).filter((k) => UNITS.has(k));

/** The unit to open on: the last lesson's unit, else the last tab chosen, else Class XI Unit 1. Read from the browser only. */
function storedUnit(): number | null {
  const last = readLastLesson();
  const lesson = last ? LESSONS.find((l) => l.href === last) : undefined;
  const unit = lesson ? keyOf(gradeOf(lesson), unitNumber(lesson)) : readHomeUnit();
  return unit && UNITS.has(unit) ? unit : null;
}
const noSubscribe = () => () => {};

/**
 * The lessons, one unit at a time: a Class XI / XII switch, a tab per unit of
 * that class (units not yet built are shown but disabled), and the chosen
 * unit's lessons below.
 */
export function LessonList() {
  const saved = useSyncExternalStore(noSubscribe, storedUnit, () => null);
  const [chosen, setChosen] = useState<number | null>(null);
  const active = chosen ?? saved ?? builtIn("XI")[0];
  const grade = gradeOfKey(active);
  const built = builtIn(grade);
  const tabs = useRef<Record<number, HTMLButtonElement | null>>({});

  const choose = (k: number) => {
    setChosen(k);
    writeHomeUnit(k);
  };

  const onKey = (ev: KeyboardEvent) => {
    const i = built.indexOf(active);
    const next = { ArrowRight: built[(i + 1) % built.length], ArrowLeft: built[(i - 1 + built.length) % built.length], Home: built[0], End: built[built.length - 1] }[ev.key];
    if (next === undefined) return;
    ev.preventDefault();
    choose(next);
    tabs.current[next]?.focus();
  };

  const lessons = UNITS.get(active) ?? [];
  const lessonCount = lessons.filter((l) => !isToolbox(l)).length;
  const names = UNITS_BY_GRADE[grade];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Class">
        {GRADES.map((g) => {
          const first = builtIn(g)[0];
          const count = LESSONS.filter((l) => gradeOf(l) === g && !isToolbox(l)).length;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={grade === g}
              disabled={first === undefined}
              onClick={() => first !== undefined && choose(first)}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition disabled:opacity-40 ${grade === g ? "border-accent bg-accent/15" : "border-panel-border hover:border-accent"}`}
            >
              Class {g}
              <span className="ml-2 text-xs font-normal text-foreground-muted">{count} lessons</span>
            </button>
          );
        })}
      </div>

      <div role="tablist" aria-label={`Class ${grade} units`} className={`grid grid-cols-3 gap-2 ${grade === "XII" ? "sm:grid-cols-5 lg:grid-cols-10" : "sm:grid-cols-9"}`} onKeyDown={onKey}>
        {names.map((name, i) => {
          const k = keyOf(grade, i + 1);
          const isBuilt = UNITS.has(k);
          const count = (UNITS.get(k) ?? []).filter((l) => !isToolbox(l)).length;
          const selected = k === active;
          return (
            <button
              key={k}
              ref={(el) => {
                tabs.current[k] = el;
              }}
              type="button"
              role="tab"
              id={`unit-tab-${k}`}
              aria-selected={selected}
              aria-controls="unit-panel"
              tabIndex={selected ? 0 : -1}
              disabled={!isBuilt}
              onClick={() => choose(k)}
              className={`flex h-full min-w-0 flex-col gap-1 rounded-lg border p-2 text-left transition ${selected ? "border-accent bg-accent/10" : isBuilt ? "border-panel-border bg-panel hover:border-accent" : "border-dashed border-panel-border opacity-50"}`}
            >
              <span className={`font-mono text-lg font-bold ${isBuilt ? "text-accent" : "text-foreground-muted"}`}>{i + 1}</span>
              <span className="line-clamp-2 text-[11px] leading-tight">{name}</span>
              <span className="mt-auto text-[10px] text-foreground-muted">{isBuilt ? `${count} lesson${count > 1 ? "s" : ""}` : "not yet"}</span>
            </button>
          );
        })}
      </div>

      <section id="unit-panel" role="tabpanel" aria-labelledby={`unit-tab-${active}`}>
        <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-panel-border pb-2">
          <span className="font-mono text-sm text-accent">
            Class {grade} · Unit {numberOfKey(active)}
          </span>
          <h3 className="text-xl font-semibold">{names[numberOfKey(active) - 1]}</h3>
          <span className="text-xs text-foreground-muted">
            {lessonCount} lesson{lessonCount === 1 ? "" : "s"}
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
