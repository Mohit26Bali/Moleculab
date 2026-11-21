"use client";

import { motion } from "motion/react";
import { STUDENTS, TRUE_MASS, cellFor, type Cell } from "./lessonScript";

const STUDENT_COLOUR: Record<string, string> = { A: "#f472b6", B: "#facc15", C: "#4ade80", D: "#38bdf8" };
const JITTER_Y = [-9, 7, -1];

/** One dartboard per student: horizontal offset = error, so a tight group is precise and a centred group is accurate. */
export function StudentsSee() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {STUDENTS.map((s) => (
        <div key={s.id} className="flex flex-col items-center">
          <svg viewBox="-60 -60 120 120" className="w-full max-w-36" role="img" aria-label={`Student ${s.id}'s dartboard`}>
            {[55, 40, 25, 10].map((r, i) => (
              <circle key={r} r={r} fill={i % 2 === 0 ? "#17191c" : "#33363b"} stroke="#4b4e54" />
            ))}
            <circle r={3} fill="#e5e5e7" />
            {s.readings.map((reading, i) => (
              <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.15 }}>
                <circle cx={(reading - TRUE_MASS) * 280} cy={JITTER_Y[i]} r={4.5} fill={STUDENT_COLOUR[s.id]} stroke="#0e0f11" />
              </motion.g>
            ))}
          </svg>
          <p className="text-xs">
            <strong style={{ color: STUDENT_COLOUR[s.id] }}>Student {s.id}</strong>{" "}
            <span className="font-mono text-foreground-muted">{s.readings.map((r) => r.toFixed(2)).join(", ")} g</span>
          </p>
        </div>
      ))}
      <p className="col-span-2 text-center text-[10px] text-foreground-muted">Bullseye = the true 2.00 g. Left of centre = reading too low; right = too high.</p>
    </div>
  );
}

/** Number line: each student's readings, their mean, and the true value. */
export function StudentsUpClose() {
  const lo = 1.78;
  const hi = 2.08;
  const x = (v: number) => 30 + ((v - lo) / (hi - lo)) * 300;
  return (
    <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label="Each student's readings on a number line">
      <line x1={x(TRUE_MASS)} x2={x(TRUE_MASS)} y1={10} y2={175} stroke="#4ade80" strokeDasharray="4 3" />
      <text x={x(TRUE_MASS)} y={192} fontSize={10} fill="#4ade80" textAnchor="middle">
        true 2.00 g
      </text>
      {[1.8, 1.9, 2.0].map((v) => (
        <text key={v} x={x(v)} y={180} fontSize={9} fill="#6c6f76" textAnchor="middle">
          {v.toFixed(2)}
        </text>
      ))}
      {STUDENTS.map((s, row) => {
        const yy = 30 + row * 38;
        return (
          <g key={s.id}>
            <text x={8} y={yy + 4} fontSize={11} fill={STUDENT_COLOUR[s.id]} fontWeight={700}>
              {s.id}
            </text>
            <line x1={x(Math.min(...s.readings))} x2={x(Math.max(...s.readings))} y1={yy} y2={yy} stroke={STUDENT_COLOUR[s.id]} strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" />
            {s.readings.map((r, i) => (
              <circle key={i} cx={x(r)} cy={yy} r={4} fill={STUDENT_COLOUR[s.id]} />
            ))}
            <line x1={x(s.summary.mean)} x2={x(s.summary.mean)} y1={yy - 10} y2={yy + 10} stroke="#f8fafc" strokeWidth={2} />
          </g>
        );
      })}
      <text x={350} y={14} fontSize={9} fill="#9a9ca3" textAnchor="end">
        bar = spread · white tick = mean
      </text>
    </svg>
  );
}

export function StudentsSymbols({ revealed }: { revealed: boolean }) {
  return (
    <table className="w-full text-left text-xs">
      <thead className="text-foreground-muted">
        <tr>
          <th className="py-1 pr-2">Student</th>
          <th className="pr-2">Readings (g)</th>
          <th className="pr-2">Mean</th>
          <th className="pr-2">Spread</th>
          <th className="pr-2">Precise?</th>
          <th>Accurate?</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {STUDENTS.map((s) => (
          <tr key={s.id} className="border-t border-panel-border/50">
            <td className="py-1 pr-2 font-sans font-bold" style={{ color: STUDENT_COLOUR[s.id] }}>
              {s.id}
            </td>
            <td className="pr-2">{s.readings.map((r) => r.toFixed(2)).join(", ")}</td>
            <td className="pr-2">{s.summary.mean.toFixed(3)}</td>
            <td className="pr-2">{s.summary.spread.toFixed(2)}</td>
            <td className="pr-2 font-sans">{revealed ? (s.summary.precise ? "yes" : "no") : "?"}</td>
            <td className="font-sans">{revealed ? (s.summary.accurate ? "yes" : "no") : "?"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const CELLS: { id: Cell; label: string }[] = [
  { id: "precise-accurate", label: "Precise and accurate" },
  { id: "precise-off", label: "Precise, not accurate" },
  { id: "scattered-accurate", label: "Not precise, accurate" },
  { id: "scattered-off", label: "Neither" },
];

/** The prediction: tap a student, then tap the cell they belong in. */
export function StudentGrid({
  placements,
  selected,
  onSelect,
  onPlace,
  locked,
  revealed,
}: {
  placements: Record<string, Cell | undefined>;
  selected: string | null;
  onSelect: (id: string) => void;
  onPlace: (cell: Cell) => void;
  locked: boolean;
  revealed: boolean;
}) {
  const unplaced = STUDENTS.filter((s) => !placements[s.id]);
  return (
    <div className="space-y-2">
      <div className="flex min-h-8 flex-wrap gap-1.5">
        {unplaced.map((s) => (
          <Chip key={s.id} id={s.id} selected={selected === s.id} onClick={() => !locked && onSelect(s.id)} />
        ))}
        {unplaced.length > 0 && <span className="self-center text-xs text-foreground-muted">tap a student, then a box</span>}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {CELLS.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={locked || !selected}
            onClick={() => onPlace(c.id)}
            className={`min-h-16 rounded-lg border p-1.5 text-left transition ${selected && !locked ? "border-accent/70 hover:bg-accent/10" : "border-panel-border"}`}
            aria-label={`Place in: ${c.label}`}
          >
            <span className="block text-[10px] uppercase tracking-wide text-foreground-muted">{c.label}</span>
            <span className="mt-1 flex flex-wrap gap-1">
              {STUDENTS.filter((s) => placements[s.id] === c.id).map((s) => {
                const right = cellFor(s.summary) === c.id;
                return (
                  <span key={s.id} className="inline-flex items-center gap-0.5">
                    <Chip id={s.id} selected={selected === s.id} onClick={(e) => {
                      e.stopPropagation();
                      if (!locked) onSelect(s.id);
                    }} />
                    {revealed && <span className={right ? "text-emerald-400" : "text-red-400"}>{right ? "✓" : "✗"}</span>}
                  </span>
                );
              })}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Chip({ id, selected, onClick }: { id: string; selected: boolean; onClick: (e: React.MouseEvent) => void }) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick(e as unknown as React.MouseEvent);
      }}
      aria-pressed={selected}
      aria-label={`Student ${id}`}
      className={`inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full border-2 px-2 text-xs font-bold ${selected ? "ring-2 ring-accent" : ""}`}
      style={{ borderColor: STUDENT_COLOUR[id], color: STUDENT_COLOUR[id] }}
    >
      {id}
    </span>
  );
}

