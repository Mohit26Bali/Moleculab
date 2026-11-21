"use client";

import { useState } from "react";
import { METALS } from "@/chem-data/workFunctions";
import { ELECTRON_MASS, EV } from "@/chem-engine/structure/constants";
import { photonEnergyJ } from "@/chem-engine/structure/light";
import { maxKineticEnergyJ, stoppingPotential, thresholdFrequency, thresholdNm } from "@/chem-engine/structure/photo";
import { sci } from "@/lib/formatScientific";
import { Lines, NumField, Pills, Problem, parseNum } from "./fields";

/** Metal (or any work function) and wavelength → threshold, KE_max, stopping potential, top speed. */
export function PhotoelectricCalculator() {
  const [metal, setMetal] = useState<string>("Na");
  const [custom, setCustom] = useState("2.3");
  const [wavelength, setWavelength] = useState("300");
  const W = metal === "custom" ? parseNum(custom) : METALS.find((m) => m.symbol === metal)!.workFunctionEv;
  const nm = parseNum(wavelength);

  let body;
  if (!(W > 0)) body = <Problem>The work function must be a positive number of eV.</Problem>;
  else if (!(nm > 0)) body = <Problem>Enter a positive wavelength.</Problem>;
  else {
    const ke = maxKineticEnergyJ(nm, W);
    const photonEv = photonEnergyJ(nm) / EV;
    const lines = [
      { text: `W = ${W} eV → ν₀ = W/h = ${sci(thresholdFrequency(W), 3)} Hz, λ₀ = ${thresholdNm(W).toFixed(0)} nm` },
      { text: `photon: E = hc/λ = ${sci(photonEnergyJ(nm), 3)} J = ${photonEv.toFixed(3)} eV` },
    ];
    if (ke === null)
      body = (
        <Lines
          lines={[...lines, { text: `${photonEv.toFixed(2)} eV < ${W} eV: no electrons come out, however bright the light`, strong: true }]}
        />
      );
    else
      body = (
        <Lines
          lines={[
            ...lines,
            { text: `KE_max = hν − W = ${sci(ke, 3)} J = ${(ke / EV).toFixed(3)} eV`, strong: true },
            { text: `stopping potential V₀ = KE_max/e = ${stoppingPotential(nm, W)!.toFixed(3)} V`, strong: true },
            { text: `fastest electron: v = √(2KE/m) = ${sci(Math.sqrt((2 * ke) / ELECTRON_MASS), 3)} m s⁻¹`, muted: true },
          ]}
        />
      );
  }

  return (
    <div className="space-y-3">
      <Pills
        label="Metal"
        options={[...METALS.map((m) => ({ id: m.symbol, label: `${m.name} (${m.workFunctionEv} eV)` })), { id: "custom", label: "Other…" }]}
        value={metal}
        onChange={setMetal}
      />
      <div className="flex flex-wrap gap-4">
        {metal === "custom" && <NumField id="pe-w" label="Work function W" value={custom} onChange={setCustom} unit="eV" width="w-20" />}
        <NumField id="pe-nm" label="Wavelength λ" value={wavelength} onChange={setWavelength} unit="nm" width="w-24" />
      </div>
      {body}
    </div>
  );
}
