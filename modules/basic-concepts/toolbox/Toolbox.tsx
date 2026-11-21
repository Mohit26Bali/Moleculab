"use client";

import { useState } from "react";
import Link from "next/link";
import { FormulaError, atomsPerUnit, molarMassWorking, parseFormula } from "@/chem-engine/basic-concepts/formula";
import { AVOGADRO, gasVolumeL, molesFromMass } from "@/chem-engine/basic-concepts/mole";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import { empiricalFromPercent, molecularFromEmpirical, type PercentRow } from "@/chem-engine/basic-concepts/composition";
import { EmpiricalTable } from "../formulas/Scenes";
import { ConcentrationTool, ConcentrationWorking, DEFAULT_CONCENTRATION } from "../tools/ConcentrationTool";
import { EMPIRICAL_PRESETS, EmpiricalTool } from "../tools/EmpiricalTool";
import { FormulaMassTool } from "../tools/FormulaMassTool";
import { SigFigCalculator } from "../tools/SigFigCalculator";
import { UnitChainBuilder } from "../tools/UnitChainBuilder";

/**
 * Unit 1 Toolbox — the lessons' calculators on one page, for revision.
 * Grows as Unit 1 lessons are built.
 */
export function Toolbox() {
  const [formula, setFormula] = useState("CuSO4·5H2O");
  const [mass, setMass] = useState("10");
  const [empRows, setEmpRows] = useState<PercentRow[]>(EMPIRICAL_PRESETS[0].rows);
  const [empMolar, setEmpMolar] = useState(String(EMPIRICAL_PRESETS[0].molarMass ?? ""));
  const [solution, setSolution] = useState(DEFAULT_CONCENTRATION);

  // The mass section reuses the formula typed into the formula-mass tool.
  let result: { working: ReturnType<typeof molarMassWorking>; atoms: number } | null = null;
  try {
    const parsed = parseFormula(formula);
    result = { working: molarMassWorking(parsed), atoms: atomsPerUnit(parsed) };
  } catch (e) {
    if (!(e instanceof FormulaError)) throw e;
  }

  const massG = Number(mass);
  const moles = result && massG > 0 ? molesFromMass(massG, result.working.total) : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <nav className="text-xs text-foreground-muted">
          <Link href="/" className="hover:text-foreground">
            Chemistry
          </Link>{" "}
          › Unit 1 › Toolbox
        </nav>
        <h1 className="mt-1 text-2xl font-bold">Unit 1 Toolbox</h1>
        <p className="text-sm text-foreground-muted">Atomic masses are the IUPAC abridged values, the same table every lesson uses.</p>
      </div>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Formula mass</h2>
        <FormulaMassTool value={formula} onChange={setFormula} />
      </section>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Mass → moles → particles → volume</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="mass" className="text-sm text-foreground-muted">
            Mass of {result ? formatFormula(formula) : "…"} (g)
          </label>
          <input id="mass" type="number" min={0} step="any" value={mass} onChange={(e) => setMass(e.target.value)} className="w-28 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
        </div>
        {moles !== null && result ? (
          <ul className="space-y-1 font-mono text-sm">
            <li>n = m / M = {massG} ÷ {result.working.total.toFixed(3)} = {moles < 0.01 ? sci(moles, 3) : moles.toFixed(4)} mol</li>
            <li>N = n × Nₐ = {sci(moles * AVOGADRO, 4)} formula units</li>
            <li>atoms = N × {result.atoms} = {sci(moles * AVOGADRO * result.atoms, 4)}</li>
            <li className="text-foreground-muted">if it is a gas: V = n × Vₘ = {gasVolumeL(moles).toFixed(3)} L at STP (273.15 K, 1 bar)</li>
          </ul>
        ) : (
          <p className="text-sm text-foreground-muted">Enter a valid formula and a positive mass.</p>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Significant figures</h2>
        <SigFigCalculator />
      </section>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Unit-factor chain</h2>
        <UnitChainBuilder />
      </section>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Percentages → formula</h2>
        <EmpiricalTool rows={empRows} onRows={setEmpRows} molarMass={empMolar} onMolarMass={setEmpMolar} />
        <EmpiricalWorking rows={empRows} molarMass={empMolar} />
      </section>

      <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
        <h2 className="font-semibold">Standard solutions and dilution</h2>
        <ConcentrationTool value={solution} onChange={setSolution} />
        <ConcentrationWorking value={solution} />
      </section>

      <p className="text-xs text-foreground-muted">
        The limiting-reagent calculator is the free bench of{" "}
        <Link href="/modules/basic-concepts/1-8" className="underline hover:text-foreground">
          lesson 1.8
        </Link>
        .
      </p>
    </main>
  );
}

type Working =
  | { error: string }
  | { result: ReturnType<typeof empiricalFromPercent>; molecular?: { n: number; empiricalMass: number; formula: string; molarMass: number }; note: string | null };

/** Works out the formula (or the reason it can't), without rendering anything. */
function solve(rows: PercentRow[], molarMass: string): Working {
  try {
    const result = empiricalFromPercent(rows);
    const M = Number(molarMass);
    if (!result.ok || molarMass === "" || !(M > 0)) return { result, note: null };
    try {
      return { result, molecular: { ...molecularFromEmpirical(result.formula, M), molarMass: M }, note: null };
    } catch (e) {
      return { result, note: e instanceof Error ? e.message : String(e) };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

function EmpiricalWorking({ rows, molarMass }: { rows: PercentRow[]; molarMass: string }) {
  const w = solve(rows, molarMass);
  if ("error" in w) return <p className="text-sm text-red-400">{w.error}</p>;
  return (
    <>
      <EmpiricalTable result={w.result} phase={w.molecular ? "molecules" : "units"} molecular={w.molecular} />
      {w.note && <p className="text-sm text-red-400">{w.note}</p>}
    </>
  );
}
