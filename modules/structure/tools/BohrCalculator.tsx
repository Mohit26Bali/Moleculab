"use client";

import { useState } from "react";
import { EV } from "@/chem-engine/structure/constants";
import { ionisationEnergy, levelEnergyJ, orbitRadiusPm, transition } from "@/chem-engine/structure/bohr";
import { sci } from "@/lib/formatScientific";
import { Lines, NumField, Pills, Problem, minus, parseNum } from "./fields";

const IONS = [
  { id: 1, label: "H (Z = 1)" },
  { id: 2, label: "He⁺ (Z = 2)" },
  { id: 3, label: "Li²⁺ (Z = 3)" },
  { id: 4, label: "Be³⁺ (Z = 4)" },
];

/** Levels 1 to 1000: far past any real level, and n² stays a finite number. */
const isLevel = (n: number) => Number.isInteger(n) && n >= 1 && n <= 1000;

/** One level (Eₙ, rₙ, energy to ionise from it) and any jump between two levels, for H and H-like ions. */
export function BohrCalculator() {
  const [Z, setZ] = useState(1);
  const [n, setN] = useState("2");
  const [from, setFrom] = useState("3");
  const [to, setTo] = useState("2");
  const level = parseNum(n);
  const a = parseNum(from);
  const b = parseNum(to);

  return (
    <div className="space-y-4">
      <Pills label="Atom or ion" options={IONS} value={Z} onChange={setZ} />
      <div className="space-y-2">
        <NumField id="bohr-n" label="Level n" value={n} onChange={setN} width="w-16" />
        {isLevel(level) ? (
          <Lines
            lines={[
              { text: `Eₙ = −2.18 × 10⁻¹⁸ × Z²/n² = ${minus(sci(levelEnergyJ(level, Z), 3))} J = ${minus((levelEnergyJ(level, Z) / EV).toFixed(3))} eV`, strong: true },
              { text: `rₙ = 52.9 × n²/Z = ${orbitRadiusPm(level, Z).toPrecision(4)} pm` },
              { text: `to ionise from n = ${level}: ${ionisationEnergy(level, Z).kJPerMol.toPrecision(4)} kJ mol⁻¹`, muted: true },
            ]}
          />
        ) : (
          <Problem>n must be a whole number from 1 to 1000.</Problem>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-4">
          <NumField id="bohr-from" label="Jump from n =" value={from} onChange={setFrom} width="w-16" />
          <NumField id="bohr-to" label="to n =" value={to} onChange={setTo} width="w-16" />
        </div>
        {!isLevel(a) || !isLevel(b) ? (
          <Problem>Both levels must be whole numbers from 1 to 1000.</Problem>
        ) : a === b ? (
          <Problem>A jump needs two different levels.</Problem>
        ) : (
          <JumpLines t={transition(a, b, Z)} />
        )}
      </div>
      {Z > 1 && <p className="text-xs text-foreground-muted">For ions, R_H (hydrogen&apos;s value) is used, so answers are good to 3 significant figures.</p>}
    </div>
  );
}

function JumpLines({ t }: { t: ReturnType<typeof transition> }) {
  return (
    <Lines
      lines={[
        { text: `${t.emission ? "Emission: a photon is given out" : "Absorption: a photon is taken in"} (${t.series} series, ${t.region})` },
        { text: `ṽ = R_H Z² (1/n₁² − 1/n₂²) = ${t.wavenumberCm.toFixed(0)} cm⁻¹` },
        { text: `λ = ${t.wavelengthNm.toPrecision(4)} nm`, strong: true },
        { text: `ν = ${sci(t.frequencyHz, 3)} Hz; ΔE = ${sci(t.energyJ, 3)} J` },
      ]}
    />
  );
}
