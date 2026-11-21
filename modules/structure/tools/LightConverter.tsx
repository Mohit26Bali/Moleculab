"use client";

import { useState } from "react";
import { AVOGADRO, EV } from "@/chem-engine/structure/constants";
import { nmFromEv } from "@/chem-engine/structure/bohr";
import { emRegion, frequencyFromNm, molarPhotonEnergyKJ, nmFromFrequency, nmFromPhotonEnergy, nmFromWavenumber, photonEnergyJ, visibleColour, wavenumberFromNm } from "@/chem-engine/structure/light";
import { sci } from "@/lib/formatScientific";
import { Lines, NumField, Pills, Problem, parseNum } from "./fields";

type Unit = "nm" | "Hz" | "cm" | "J" | "kJ" | "eV";

const UNITS: { id: Unit; label: string; unit: string }[] = [
  { id: "nm", label: "λ (nm)", unit: "nm" },
  { id: "Hz", label: "ν (Hz)", unit: "Hz" },
  { id: "cm", label: "ṽ (cm⁻¹)", unit: "cm⁻¹" },
  { id: "J", label: "E per photon (J)", unit: "J" },
  { id: "kJ", label: "E per mole (kJ mol⁻¹)", unit: "kJ mol⁻¹" },
  { id: "eV", label: "E (eV)", unit: "eV" },
];

const TO_NM: Record<Unit, (v: number) => number> = {
  nm: (v) => v,
  Hz: nmFromFrequency,
  cm: nmFromWavenumber,
  J: nmFromPhotonEnergy,
  kJ: (v) => nmFromPhotonEnergy((v * 1000) / AVOGADRO),
  eV: nmFromEv,
};

/** Type any one of λ, ν, ṽ or E; get all the others, and where the light sits in the spectrum. */
export function LightConverter() {
  const [unit, setUnit] = useState<Unit>("nm");
  const [value, setValue] = useState("580");
  const v = parseNum(value);
  const nm = v > 0 ? TO_NM[unit](v) : NaN;
  const colour = Number.isFinite(nm) ? visibleColour(nm) : null;

  return (
    <div className="space-y-3">
      <Pills label="Start from" options={UNITS.map((u) => ({ id: u.id, label: u.label }))} value={unit} onChange={setUnit} />
      <NumField id="light-value" label="Value" value={value} onChange={setValue} unit={UNITS.find((u) => u.id === unit)!.unit} />
      {Number.isFinite(nm) ? (
        <div className="flex flex-wrap items-start gap-4">
          <Lines
            lines={[
              { text: `λ = ${nm >= 0.1 && nm < 1e5 ? nm.toPrecision(4) : sci(nm, 3)} nm = ${sci(nm * 1e-9, 3)} m`, strong: unit !== "nm" },
              { text: `ν = c/λ = ${sci(frequencyFromNm(nm), 3)} Hz`, strong: unit !== "Hz" },
              { text: `ṽ = 1/λ = ${sci(wavenumberFromNm(nm), 3)} cm⁻¹`, strong: unit !== "cm" },
              { text: `E = hν = ${sci(photonEnergyJ(nm), 3)} J per photon = ${(photonEnergyJ(nm) / EV).toPrecision(3)} eV`, strong: unit !== "J" && unit !== "eV" },
              { text: `× Nₐ = ${molarPhotonEnergyKJ(nm).toPrecision(4)} kJ mol⁻¹`, strong: unit !== "kJ" },
            ]}
          />
          <div className="flex items-center gap-2 text-sm">
            <span className="h-8 w-8 rounded border border-panel-border" style={{ background: colour ?? "repeating-linear-gradient(45deg, #2a2d32 0 4px, transparent 4px 8px)" }} aria-hidden />
            <span>{colour ? "visible" : `invisible: ${emRegion(nm)}`}</span>
          </div>
        </div>
      ) : (
        <Problem>Enter a positive number.</Problem>
      )}
    </div>
  );
}
