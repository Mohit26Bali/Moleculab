"use client";

import { useState } from "react";
import { ELEMENTS_1_36 } from "@/chem-data/elements";
import { AUFBAU_ORDER, boxDiagram, configureIon, coreNotation, electronCount, fullNotation, unpairedElectrons, type Configuration } from "@/chem-engine/structure/configuration";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { Lines, Pills, Problem } from "./fields";

const CHARGES = [-3, -2, -1, 0, 1, 2, 3].map((q) => ({ id: q, label: q === 0 ? "atom" : `${q > 0 ? "+" : "−"}${Math.abs(q)}` }));
const SUP = (q: number) => (q === 0 ? "" : `${Math.abs(q) > 1 ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.abs(q)] : ""}${q > 0 ? "⁺" : "⁻"}`);

/** Occupied subshells in Aufbau (energy) order: the rows of the box diagram, lowest first. */
const rowsOf = (c: Configuration) => AUFBAU_ORDER.map((s) => s.name).filter((s) => (c[s] ?? 0) > 0);

/** Any atom or ion up to Z = 36: full and noble-gas-core notation, orbital boxes, unpaired electrons. */
export function ConfigurationWriter() {
  const [Z, setZ] = useState(26);
  const [q, setQ] = useState(0);
  const [symbol, name] = ELEMENTS_1_36[Z - 1];
  let c: Configuration | null = null;
  let err = "";
  try {
    c = configureIon(Z, q);
    if (electronCount(c) > 36) throw new RangeError("That would need more than 36 electrons; this writer stops at krypton.");
  } catch (e) {
    err = e instanceof Error ? e.message : String(e);
    c = null;
  }
  const label = `${symbol}${SUP(q)}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="cfg-z" className="text-sm text-foreground-muted">
          Element
        </label>
        <select id="cfg-z" value={Z} onChange={(e) => setZ(Number(e.target.value))} className="rounded border border-panel-border bg-background px-2 py-1 text-sm">
          {ELEMENTS_1_36.map(([s, n], i) => (
            <option key={s} value={i + 1}>
              {i + 1} · {s} · {n}
            </option>
          ))}
        </select>
        <Pills label="Charge" options={CHARGES} value={q} onChange={setQ} />
      </div>
      {c ? (
        <div className="flex flex-wrap items-end gap-6">
          <OrbitalBoxes order={rowsOf(c)} boxes={boxDiagram(c)} title={label} />
          <Lines
            lines={[
              { text: `${label} (${name}${q ? `, charge ${q > 0 ? "+" : ""}${q}` : ""}): ${electronCount(c)} electrons` },
              { text: fullNotation(c) },
              { text: coreNotation(c), strong: true },
              { text: `${unpairedElectrons(c)} unpaired → ${unpairedElectrons(c) ? "paramagnetic" : "diamagnetic"}` },
              ...(q > 0 && Z > 20 ? [{ text: "Cations lose their highest-n electrons first: 4s empties before 3d.", muted: true }] : []),
            ]}
          />
        </div>
      ) : (
        <Problem>{err}</Problem>
      )}
    </div>
  );
}
