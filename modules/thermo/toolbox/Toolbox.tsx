"use client";

import { useState } from "react";
import { C_WATER, species } from "@/chem-data/thermo";
import { dHFromReading, heat } from "@/chem-engine/thermo/calorimetry";
import { dSFromStandard } from "@/chem-engine/thermo/entropy";
import { dHfromdU, dUfromdH, deltaNg } from "@/chem-engine/thermo/firstLaw";
import { SIGN_CASE_TEXT, crossover, dG, signCase } from "@/chem-engine/thermo/gibbs";
import { combine, dHFromFormation, formatThermo, isBalancedThermo, parseThermo, solveHess, type Given } from "@/chem-engine/thermo/hess";
import { FORMATION_REACTIONS, HESS_PROBLEMS } from "@/chem-engine/thermo/hessProblems";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass, num } from "@/components/toolbox/ToolboxPage";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { GibbsPlot } from "../gibbs/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="thermo" {...props} />;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** Format each species before its state: "Zn^2+(aq)" → "Zn²⁺(aq)", "CO2(g)" → "CO₂(g)". */
const pretty = (s: string) => s.replace(/->/g, "→").replace(/([A-Za-z][A-Za-z0-9·^+\-]*)(\((?:s|l|g|aq|graphite|diamond|rhombic)\))/g, (_, f: string, st: string) => formatFormula(f) + st);
const signed = (x: number, d = 1) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(d)}`;

function Calorimetry() {
  const [m, setM] = useState("100");
  const [c, setC] = useState(String(C_WATER));
  const [dT, setDT] = useState("6.8");
  const [n, setN] = useState("0.05");
  const M = num(m);
  const cc = num(c);
  const t = num(dT);
  const mol = num(n);
  const ok = M > 0 && cc > 0 && Number.isFinite(t);
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="mass of solution / g" value={m} onChange={setM} width="w-40" />
        <Field label="c / J g⁻¹ K⁻¹" value={c} onChange={setC} width="w-40" />
        <Field label="ΔT (rise +, fall −) / K" value={dT} onChange={setDT} width="w-40" />
        <Field label="moles reacting" value={n} onChange={setN} width="w-40" />
      </div>
      {ok ? (
        <WorkingLines
          lines={[
            { text: `q(solution) = m c ΔT = ${M} × ${cc} × ${t} = ${heat(M, t, cc).toFixed(0)} J` },
            ...(mol > 0
              ? [
                  { text: `ΔH = −q / n = −${heat(M, t, cc).toFixed(0)} / ${mol} J = ${signed(dHFromReading(t, M, mol, cc))} kJ mol⁻¹`, strong: true },
                  { text: t > 0 ? "temperature rose: exothermic, ΔH negative" : t < 0 ? "temperature fell: endothermic, ΔH positive" : "no change", muted: true },
                ]
              : [{ text: "give the moles reacting for ΔH per mole", muted: true }]),
            { text: "the cup's own heat capacity is ignored; dilute solutions treated as water (1 g mL⁻¹)", muted: true },
          ]}
        />
      ) : (
        <Refusal>Mass and c must be above zero.</Refusal>
      )}
    </>
  );
}

function FormationTool() {
  const [text, setText] = useState<string>(FORMATION_REACTIONS[0]);
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    const eq = parseThermo(text);
    if (!isBalancedThermo(eq)) throw new Error("The equation doesn't balance.");
    const row = (ts: typeof eq.reactants) => ts.map((x) => `${x.n === 1 ? "" : x.n + " × "}${species(x.id).dfH}`).join(" + ") || "0";
    const dH = dHFromFormation(eq);
    lines = [
      ...[...eq.reactants, ...eq.products].map((x) => ({ text: `ΔfH°(${pretty(x.id)}) = ${species(x.id).dfH} kJ mol⁻¹`, muted: species(x.id).dfH === 0 })),
      { text: `ΔrH° = [${row(eq.products)}] − [${row(eq.reactants)}]` },
      { text: `ΔrH° = ${signed(dH)} kJ mol⁻¹ (${dH < 0 ? "exothermic" : dH > 0 ? "endothermic" : "thermoneutral"})`, strong: true },
    ];
  } catch (e) {
    error = message(e);
  }
  return (
    <>
      <Field label="Equation" value={text} onChange={setText} mono width="w-20" />
      <Pills label="Reactions in the table" options={FORMATION_REACTIONS.map((r) => ({ id: r as string, label: pretty(r) }))} value={text} onChange={setText} />
      {error ? <Refusal>{error} Every species needs a state, e.g. CO2(g), H2O(l), C(graphite).</Refusal> : <WorkingLines lines={lines} />}
    </>
  );
}

const asText = (gs: Given[]) => gs.map((g) => `${formatThermo(g.eq).replace(" → ", " -> ")} | ${g.dH}`).join("\n");

function HessSolver() {
  const [pid, setPid] = useState("ch4");
  const p0 = HESS_PROBLEMS.find((p) => p.id === pid)!;
  const [target, setTarget] = useState(formatThermo(p0.target).replace(" → ", " -> "));
  const [givens, setGivens] = useState(asText(p0.givens));
  const choose = (id: string) => {
    const p = HESS_PROBLEMS.find((x) => x.id === id)!;
    setPid(id);
    setTarget(formatThermo(p.target).replace(" → ", " -> "));
    setGivens(asText(p.givens));
  };
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    const tgt = parseThermo(target);
    const gs: Given[] = givens
      .split("\n")
      .filter((l) => l.trim())
      .map((l, i) => {
        const [eq, dH] = l.split("|");
        if (dH === undefined || !Number.isFinite(Number(dH))) throw new Error(`Line ${i + 1}: write the equation, then | and its ΔH in kJ.`);
        return { eq: parseThermo(eq), dH: Number(dH) };
      });
    const ks = solveHess(tgt, gs);
    if (!ks) throw new Error("No combination of these equations gives the target.");
    const sum = combine(gs, ks);
    lines = [
      ...gs.map((g, i) => ({ text: `${ks[i] === 0 ? "skip" : `${ks[i] < 0 ? "reverse, " : ""}× ${+Math.abs(ks[i]).toFixed(3)}`}: ${pretty(formatThermo(g.eq))}  (${signed(g.dH)} kJ)`, muted: ks[i] === 0 })),
      { text: `ΔH = ${ks.map((k, i) => (k ? `(${+k.toFixed(3)})(${g1(gs[i].dH)})` : "")).filter(Boolean).join(" + ")}` },
      { text: `${pretty(formatThermo(tgt))}: ΔH = ${signed(sum.dH)} kJ mol⁻¹`, strong: true },
    ];
  } catch (e) {
    error = message(e);
  }
  return (
    <>
      <Pills label="Problem" options={HESS_PROBLEMS.map((p) => ({ id: p.id, label: p.title }))} value={pid} onChange={choose} />
      <Field label="Target" value={target} onChange={setTarget} mono />
      <label className="block text-sm">
        <span className="text-foreground-muted">Given equations, one per line: equation | ΔH (kJ)</span>
        <textarea value={givens} onChange={(e) => setGivens(e.target.value)} rows={4} spellCheck={false} className={`${inputClass} mt-1 font-mono text-xs`} aria-label="Given equations" />
      </label>
      {error ? <Refusal>{error}</Refusal> : <WorkingLines lines={lines} />}
    </>
  );
}
const g1 = (x: number) => (x < 0 ? `−${Math.abs(x)}` : String(x));

function DUdH() {
  const [text, setText] = useState("CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)");
  const [value, setValue] = useState("-885.4");
  const [from, setFrom] = useState<"dU" | "dH">("dU");
  const [t, setT] = useState("298");
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    const eq = parseThermo(text);
    const dng = deltaNg(eq);
    const TK = num(t);
    const v = num(value);
    if (!(TK > 0) || !Number.isFinite(v)) throw new Error("Give a value and a temperature above zero.");
    const RT = (8.314 * TK) / 1000;
    const out = from === "dU" ? dHfromdU(v, dng, TK) : dUfromdH(v, dng, TK);
    lines = [
      { text: `Δn(gas) = ${dng} (gases only: liquids and solids barely change volume)` },
      { text: `Δn RT = ${dng} × ${RT.toFixed(3)} = ${signed(dng * RT, 2)} kJ mol⁻¹` },
      { text: from === "dU" ? `ΔH = ΔU + Δn RT = ${signed(out, 2)} kJ mol⁻¹` : `ΔU = ΔH − Δn RT = ${signed(out, 2)} kJ mol⁻¹`, strong: true },
    ];
  } catch (e) {
    error = message(e);
  }
  return (
    <>
      <Field label="Equation" value={text} onChange={setText} mono width="w-20" />
      <Pills
        label="Given"
        options={[
          { id: "dU", label: "I know ΔU (bomb calorimeter)" },
          { id: "dH", label: "I know ΔH" },
        ]}
        value={from}
        onChange={setFrom}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={from === "dU" ? "ΔU / kJ mol⁻¹" : "ΔH / kJ mol⁻¹"} value={value} onChange={setValue} width="w-28" />
        <Field label="T / K" value={t} onChange={setT} width="w-28" />
      </div>
      {error ? <Refusal>{error}</Refusal> : <WorkingLines lines={lines} />}
    </>
  );
}

function GibbsTool() {
  const [mode, setMode] = useState<"table" | "own">("table");
  const [text, setText] = useState("CaCO3(s) -> CaO(s) + CO2(g)");
  const [h, setH] = useState("-92");
  const [s, setS] = useState("-199");
  const [t, setT] = useState("298");
  let dH = NaN;
  let dS = NaN;
  let error = "";
  if (mode === "table") {
    try {
      const eq = parseThermo(text);
      dH = dHFromFormation(eq);
      dS = Math.round(dSFromStandard(eq) * 10) / 10;
    } catch (e) {
      error = message(e);
    }
  } else {
    dH = num(h);
    dS = num(s);
    if (!Number.isFinite(dH) || !Number.isFinite(dS)) error = "Give ΔH and ΔS as numbers.";
  }
  const TK = num(t) > 0 ? num(t) : 298;
  const x = error ? null : crossover(dH, dS);
  const tMax = x && x < 2500 ? Math.max(1000, Math.ceil((x * 1.6) / 500) * 500) : 1500;
  return (
    <>
      <Pills
        label="Data"
        options={[
          { id: "table", label: "From the data table" },
          { id: "own", label: "My own ΔH and ΔS" },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === "table" ? (
        <>
          <Field label="Equation" value={text} onChange={setText} mono width="w-20" />
          <Pills label="Reactions in the table" options={FORMATION_REACTIONS.map((r) => ({ id: r as string, label: pretty(r) }))} value={text} onChange={setText} />
        </>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="ΔH / kJ mol⁻¹" value={h} onChange={setH} width="w-28" />
          <Field label="ΔS / J K⁻¹ mol⁻¹" value={s} onChange={setS} width="w-28" />
        </div>
      )}
      <Field label="T / K" value={t} onChange={setT} width="w-16" />
      {error ? (
        <Refusal>{error}</Refusal>
      ) : (
        <>
          <GibbsPlot lines={[{ label: "ΔG", dH, dS, colour: "#f59e0b" }]} tMax={tMax} T={Math.min(TK, tMax)} />
          <WorkingLines
            lines={[
              { text: `ΔH = ${signed(dH)} kJ mol⁻¹, ΔS = ${signed(dS)} J K⁻¹ mol⁻¹` },
              { text: `ΔG = ΔH − TΔS = ${signed(dH)} − ${TK} × (${signed(dS / 1000, 4)}) = ${signed(dG(dH, dS, TK))} kJ mol⁻¹ at ${TK} K`, strong: true },
              { text: x !== null ? `crossover (ΔG = 0) at T = ΔH / ΔS = ${x.toFixed(0)} K` : "no crossover: ΔH and ΔS have opposite signs" },
              { text: SIGN_CASE_TEXT[signCase(dH, dS)] },
              { text: "ΔH and ΔS taken as independent of temperature", muted: true },
            ]}
          />
        </>
      )}
    </>
  );
}

/** Unit 5 Toolbox: the lessons' calculators on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={5} note="Equations need a state on every species: CO2(g), H2O(l), C(graphite), Zn^2+(aq). Fractions like 1/2 O2(g) are fine. Standard data at 298 K, the same table every lesson uses.">
      <T title="Calorimetry: q = mcΔT, per mole" lesson="5.3">
        <Calorimetry />
      </T>
      <T title="ΔrH° from enthalpies of formation" lesson="5.4">
        <FormationTool />
      </T>
      <T title="Hess's-law solver" lesson="5.4">
        <HessSolver />
      </T>
      <T title="ΔU ↔ ΔH" lesson="5.2">
        <DUdH />
      </T>
      <T title="ΔG against T, with the crossover" lesson="5.7">
        <GibbsTool />
      </T>
    </ToolboxPage>
  );
}
