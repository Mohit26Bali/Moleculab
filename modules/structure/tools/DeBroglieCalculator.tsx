"use client";

import { useState } from "react";
import { deBroglie, electronWavelength, minSpeedSpread } from "@/chem-engine/structure/waves";
import { sci } from "@/lib/formatScientific";
import { PRESETS } from "../waves/lessonScript";
import { Lines, NumField, Problem, parseNum } from "./fields";

/** A preset value as typed by hand: 4 significant figures, e-notation when large or small. */
const short = (x: number) => (x >= 0.01 && x < 1e5 ? String(Number(x.toPrecision(4))) : x.toExponential(3).replace(/\.?0+e/, "e").replace("e+", "e"));

const percent = (p: number) => (p >= 0.01 && p < 1e4 ? `${p.toPrecision(3)} %` : `${sci(p, 2)} %`);

/** λ = h/mv for any mass and speed (or an electron through V volts), and Heisenberg's minimum Δv for a given Δx. */
export function DeBroglieCalculator() {
  const [preset, setPreset] = useState<string | null>(PRESETS[0].id);
  const [mass, setMass] = useState(short(PRESETS[0].mass));
  const [speed, setSpeed] = useState(short(PRESETS[0].speed));
  const [volts, setVolts] = useState("54");
  const [dx, setDx] = useState("1e-10");
  const m = parseNum(mass);
  const v = parseNum(speed);
  const V = parseNum(volts);
  const x = parseNum(dx);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setPreset(p.id);
              setMass(short(p.mass));
              setSpeed(short(p.speed));
            }}
            aria-pressed={preset === p.id}
            className={`rounded-full border px-2.5 py-1 text-xs ${preset === p.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <NumField
          id="db-m"
          label="Mass m"
          value={mass}
          onChange={(x) => {
            setMass(x);
            setPreset(null);
          }}
          unit="kg"
        />
        <NumField
          id="db-v"
          label="Speed v"
          value={speed}
          onChange={(x) => {
            setSpeed(x);
            setPreset(null);
          }}
          unit="m s⁻¹"
        />
      </div>
      {m > 0 && v > 0 ? (
        <Lines lines={[{ text: `λ = h/mv = 6.626 × 10⁻³⁴ / (${sci(m, 3)} × ${sci(v, 3)}) = ${sci(deBroglie(m, v), 3)} m`, strong: true }]} />
      ) : (
        <Problem>Mass and speed must be positive.</Problem>
      )}

      <div className="space-y-2 border-t border-panel-border pt-3">
        <NumField id="db-volts" label="Or an electron accelerated through" value={volts} onChange={setVolts} unit="V" width="w-20" />
        {V > 0 ? <Lines lines={[{ text: `λ = h/√(2meV) = ${sci(electronWavelength(V), 3)} m = ${(electronWavelength(V) * 1e12).toPrecision(4)} pm`, strong: true }]} /> : <Problem>Enter a positive voltage.</Problem>}
      </div>

      <div className="space-y-2 border-t border-panel-border pt-3">
        <NumField id="db-dx" label="Uncertainty principle: pin it down to Δx =" value={dx} onChange={setDx} unit="m" />
        {m > 0 && x > 0 ? (
          <Lines
            lines={[
              { text: `Δv ≥ h/(4π m Δx) = ${sci(minSpeedSpread(m, x), 3)} m s⁻¹ (for the mass above)`, strong: true },
              ...(v > 0 ? [{ text: `that is ${percent((minSpeedSpread(m, x) / v) * 100)} of its speed`, muted: true }] : []),
            ]}
          />
        ) : (
          <Problem>Needs a positive mass and Δx.</Problem>
        )}
      </div>
    </div>
  );
}
