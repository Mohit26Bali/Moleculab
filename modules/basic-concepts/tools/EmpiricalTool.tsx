"use client";

import type { PercentRow } from "@/chem-engine/basic-concepts/composition";

const ELEMENTS = ["C", "H", "O", "N", "S", "P", "Cl", "Br", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu"];

export const EMPIRICAL_PRESETS: { label: string; rows: PercentRow[]; molarMass?: number }[] = [
  {
    label: "NCERT example",
    rows: [
      { element: "H", percent: 4.07 },
      { element: "C", percent: 24.27 },
      { element: "Cl", percent: 71.65 },
    ],
    molarMass: 98.95,
  },
  {
    label: "Magnetite",
    rows: [
      { element: "Fe", percent: 72.36 },
      { element: "O", percent: 27.64 },
    ],
  },
  {
    label: "Glucose",
    rows: [
      { element: "C", percent: 40.0 },
      { element: "H", percent: 6.71 },
      { element: "O", percent: 53.3 },
    ],
    molarMass: 180.16,
  },
  {
    label: "Ethylbenzene",
    rows: [
      { element: "C", percent: 90.51 },
      { element: "H", percent: 9.49 },
    ],
    molarMass: 106.17,
  },
  {
    label: "Bad data",
    rows: [
      { element: "N", percent: 37.97 },
      { element: "O", percent: 62.03 },
    ],
  },
];

/**
 * Editor for "percentages → formula": up to four element rows and an optional
 * measured molar mass. Controlled, so a page can show the working wherever it
 * likes.
 */
export function EmpiricalTool({
  rows,
  onRows,
  molarMass,
  onMolarMass,
}: {
  rows: PercentRow[];
  onRows: (rows: PercentRow[]) => void;
  molarMass: string;
  onMolarMass: (v: string) => void;
}) {
  const update = (i: number, patch: Partial<PercentRow>) => onRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {EMPIRICAL_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              onRows(p.rows);
              onMolarMass(p.molarMass ? String(p.molarMass) : "");
            }}
            className="rounded-full border border-panel-border px-2.5 py-1 text-xs hover:border-accent"
          >
            {p.label}
          </button>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <select aria-label={`Element ${i + 1}`} value={r.element} onChange={(e) => update(i, { element: e.target.value })} className="rounded border border-panel-border bg-background px-2 py-1">
            {ELEMENTS.map((el) => (
              <option key={el}>{el}</option>
            ))}
          </select>
          <input
            aria-label={`Mass percent of element ${i + 1}`}
            type="number"
            min={0}
            step="any"
            value={r.percent}
            onChange={(e) => update(i, { percent: Number(e.target.value) })}
            className="w-24 rounded border border-panel-border bg-background px-2 py-1 font-mono"
          />
          <span className="text-foreground-muted">%</span>
          {rows.length > 2 && (
            <button type="button" onClick={() => onRows(rows.filter((_, j) => j !== i))} className="text-xs text-foreground-muted underline">
              remove
            </button>
          )}
        </div>
      ))}
      {rows.length < 4 && (
        <button type="button" onClick={() => onRows([...rows, { element: ELEMENTS.find((e) => !rows.some((r) => r.element === e)) ?? "O", percent: 10 }])} className="text-xs text-foreground-muted underline">
          + add an element
        </button>
      )}
      <div className="flex items-center gap-2">
        <label htmlFor="emp-molar" className="text-xs text-foreground-muted">
          Molar mass, if known (g mol⁻¹)
        </label>
        <input id="emp-molar" type="number" min={0} step="any" value={molarMass} onChange={(e) => onMolarMass(e.target.value)} className="w-24 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
      </div>
    </div>
  );
}
