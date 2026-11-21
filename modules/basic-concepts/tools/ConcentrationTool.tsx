"use client";

import { dilutedMolarity, massForMolarity } from "@/chem-engine/basic-concepts/concentration";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { SOLUTES, solute } from "@/chem-data/solutes";
import { formatFormula } from "@/lib/formatFormula";

export interface ConcentrationState {
  formula: string;
  molarity: string;
  flaskML: number;
  pipetteML: number;
  dilutedFlaskML: number;
}

export const DEFAULT_CONCENTRATION: ConcentrationState = { formula: "CuSO4·5H2O", molarity: "0.1", flaskML: 250, pipetteML: 10, dilutedFlaskML: 100 };

const FLASKS = [50, 100, 250, 500, 1000];
const PIPETTES = [5, 10, 20, 25, 50];

export type ConcentrationResult =
  | { ok: true; molarMass: number; molarity: number; massG: number; moles: number; diluted: number }
  | { ok: false; message: string };

/** The numbers for a standard solution and one dilution of it (or why not). */
export function solveConcentration(s: ConcentrationState): ConcentrationResult {
  const M = Number(s.molarity);
  if (!(M > 0)) return { ok: false, message: "Give a molarity above zero." };
  if (s.pipetteML > s.flaskML) return { ok: false, message: "The pipette can't take more than the flask holds." };
  if (s.pipetteML > s.dilutedFlaskML) return { ok: false, message: "Dilute into a flask bigger than the pipette." };
  const mm = molarMass(s.formula);
  return { ok: true, molarMass: mm, molarity: M, massG: massForMolarity(M, s.flaskML, mm), moles: M * (s.flaskML / 1000), diluted: dilutedMolarity(M, s.pipetteML, s.dilutedFlaskML) };
}

const select = "max-w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1 font-mono text-sm";

/** Inputs: a solute, a molarity and a flask; then a pipette into a second flask. */
export function ConcentrationTool({ value, onChange }: { value: ConcentrationState; onChange: (s: ConcentrationState) => void }) {
  const set = (patch: Partial<ConcentrationState>) => onChange({ ...value, ...patch });
  const note = solute(value.formula).note;
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="ct-solute" className="text-foreground-muted">
          Solute
        </label>
        <select id="ct-solute" value={value.formula} onChange={(e) => set({ formula: e.target.value })} className={`${select} w-full`}>
          {SOLUTES.map((s) => (
            <option key={s.formula} value={s.formula}>
              {formatFormula(s.formula)} ({s.name})
            </option>
          ))}
        </select>
      </div>
      {note && <p className="text-xs text-foreground-muted">{note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-foreground-muted">Make</span>
        <select id="ct-flask" aria-label="Flask volume in mL" value={value.flaskML} onChange={(e) => set({ flaskML: Number(e.target.value) })} className={select}>
          {FLASKS.map((v) => (
            <option key={v} value={v}>
              {v} mL
            </option>
          ))}
        </select>
        <span className="text-foreground-muted">of</span>
        <input id="ct-m" aria-label="Molarity in mol per litre" type="number" min={0} step="any" value={value.molarity} onChange={(e) => set({ molarity: e.target.value })} className="w-20 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
        <span className="text-foreground-muted">M</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-foreground-muted">Then pipette</span>
        <select aria-label="Pipette volume in mL" value={value.pipetteML} onChange={(e) => set({ pipetteML: Number(e.target.value) })} className={select}>
          {PIPETTES.map((v) => (
            <option key={v} value={v}>
              {v} mL
            </option>
          ))}
        </select>
        <span className="text-foreground-muted">into a</span>
        <select aria-label="Second flask volume in mL" value={value.dilutedFlaskML} onChange={(e) => set({ dilutedFlaskML: Number(e.target.value) })} className={select}>
          {FLASKS.map((v) => (
            <option key={v} value={v}>
              {v} mL
            </option>
          ))}
        </select>
        <span className="text-foreground-muted">flask</span>
      </div>
    </div>
  );
}

/** The working for the tool's current inputs. */
export function ConcentrationWorking({ value }: { value: ConcentrationState }) {
  const r = solveConcentration(value);
  if (!r.ok) return <p className="text-sm text-red-400">{r.message}</p>;
  const f = formatFormula(value.formula);
  return (
    <ul className="space-y-1 font-mono text-sm">
      <li>
        moles = M × V = {r.molarity} × {(value.flaskML / 1000).toFixed(3)} L = {r.moles.toPrecision(4)} mol
      </li>
      <li>
        mass = n × M({f}) = {r.moles.toPrecision(4)} × {r.molarMass.toFixed(2)} = <strong>{r.massG.toFixed(3)} g</strong>
      </li>
      <li className="text-foreground-muted">Weigh it, dissolve it, make up to the {value.flaskML} mL mark, stopper and invert.</li>
      <li>
        dilute: M₂ = M₁V₁ ÷ V₂ = {r.molarity} × {value.pipetteML} ÷ {value.dilutedFlaskML} = <strong>{r.diluted.toPrecision(3)} M</strong>
      </li>
    </ul>
  );
}
