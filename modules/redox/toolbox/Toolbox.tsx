"use client";

import { useState } from "react";
import { HALF_COUPLES, METAL_COUPLES, TYPED_REACTIONS, halfCouple } from "@/chem-data/redox";
import { couple, galvanicCell, willDisplace } from "@/chem-engine/redox/electrode";
import { combine, type Medium } from "@/chem-engine/redox/halfReactions";
import { formatON, oxidationNumbers } from "@/chem-engine/redox/oxidationNumber";
import { analyse } from "@/chem-engine/redox/redoxEquation";
import { massFromTitre, titrate } from "@/chem-engine/redox/titration";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass, num } from "@/components/toolbox/ToolboxPage";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { BalanceCheck, HalfSteps, ONMethod, prettyEq } from "../balancing/Scenes";
import { ActivityLadder } from "../displacement/Scenes";
import { FormulaON } from "../oxidation-number/Scenes";
import { ONEquation } from "../types/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="redox" {...props} />;
const f = formatFormula;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function OxidationNumbers() {
  const [formula, setFormula] = useState("K2Cr2O7");
  let r: ReturnType<typeof oxidationNumbers> | null = null;
  try {
    r = oxidationNumbers(formula);
  } catch {
    r = null;
  }
  return (
    <>
      <Field label="Formula" value={formula} onChange={setFormula} mono />
      <Pills label="Examples" options={["K2Cr2O7", "KMnO4", "MnO4^2-", "Fe3O4", "H2O2", "KO2", "OF2", "NaH", "S4O6^2-", "K4Fe(CN)6", "CrO5", "NH4NO3"].map((x) => ({ id: x, label: f(x) }))} value={formula} onChange={setFormula} />
      <FormulaON formula={formula} />
      {r && <WorkingLines lines={[...(r.working ? [{ text: r.working, strong: true }] : []), ...(r.determined ? [] : [{ text: "The rules can't decide this one on their own: it needs the structure.", muted: true }]), ...(r.note ? [{ text: r.note }] : [])]} />}
    </>
  );
}

function RedoxAnalyser() {
  const [text, setText] = useState("Cl2 + 2NaOH -> NaCl + NaOCl + H2O");
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    const a = analyse(text);
    lines = a.isRedox
      ? [
          ...a.changes.map((c) => ({ text: `${c.element}: ${formatON(c.from)} in ${f(c.fromSpecies)} → ${formatON(c.to)} in ${f(c.toSpecies)} (${c.kind})` })),
          { text: `oxidising agent ${a.oxidisingAgent ? f(a.oxidisingAgent) : "—"}; reducing agent ${a.reducingAgent ? f(a.reducingAgent) : "—"}` },
          { text: `type: ${a.type}${a.disproportionation ? " (one element both oxidised and reduced)" : ""}`, strong: true },
        ]
      : [{ text: "No oxidation number changes: not a redox reaction.", strong: true }];
  } catch (e) {
    error = message(e);
  }
  return (
    <>
      <Field label="Equation" value={text} onChange={setText} mono width="w-20" />
      <Pills label="Examples" options={TYPED_REACTIONS.map((r) => ({ id: r.equation, label: r.label }))} value={text} onChange={setText} />
      {error ? (
        <Refusal>{error}</Refusal>
      ) : (
        <>
          <ONEquation equation={text} />
          <WorkingLines lines={lines} />
        </>
      )}
    </>
  );
}

function HalfReactionBalancer() {
  const [oxId, setOxId] = useState("Cr2O7");
  const [redId, setRedId] = useState("Fe");
  const [medium, setMedium] = useState<Medium>("acid");
  const ox = halfCouple(oxId);
  const red = halfCouple(redId);
  let r: ReturnType<typeof combine> | null = null;
  let error = "";
  try {
    if (oxId === redId) throw new Error("Pick two different couples.");
    r = combine({ from: ox.oxidised, to: ox.reduced }, { from: red.reduced, to: red.oxidised }, medium);
  } catch (e) {
    error = message(e);
  }
  const select = (label: string, value: string, set: (v: string) => void, list: typeof HALF_COUPLES, show: (c: (typeof HALF_COUPLES)[number]) => string) => (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-32 shrink-0 text-foreground-muted">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className={inputClass} aria-label={label}>
        {list.map((c) => (
          <option key={c.id} value={c.id}>
            {show(c)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      {select(
        "Oxidising agent",
        oxId,
        (v) => {
          setOxId(v);
          const m = halfCouple(v).medium;
          if (m !== "any") setMedium(m);
        },
        HALF_COUPLES,
        (c) => `${f(c.oxidised)} → ${f(c.reduced)}${c.medium !== "any" ? ` (${c.medium})` : ""}`,
      )}
      {select("Reducing agent", redId, setRedId, HALF_COUPLES.filter((c) => c.medium === "any"), (c) => `${f(c.reduced)} → ${f(c.oxidised)}`)}
      <Pills
        label="Medium"
        options={[
          { id: "acid", label: "In acid (H⁺)" },
          { id: "base", label: "In base (OH⁻)" },
        ]}
        value={medium}
        onChange={setMedium}
      />
      {r ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <HalfSteps title={`${f(ox.oxidised)} → ${f(ox.reduced)}`} result={r.reduction} />
            <HalfSteps title={`${f(red.reduced)} → ${f(red.oxidised)}`} result={r.oxidation} />
          </div>
          <ONMethod {...r} />
          <BalanceCheck equation={r.equation} />
          <WorkingLines lines={[{ text: `×${r.times.reduction} and ×${r.times.oxidation} to match electrons`, muted: true }, { text: prettyEq(r.equation), strong: true }]} />
          {ox.medium !== "any" && ox.medium !== medium && <Refusal>{`${f(ox.oxidised)} → ${f(ox.reduced)} is the ${ox.medium} couple: in ${medium} the products differ (metal ions come out as hydroxides), so this balances on paper only.`}</Refusal>}
        </>
      ) : (
        <Refusal>{error}</Refusal>
      )}
    </>
  );
}

const METALS = METAL_COUPLES.map((c) => c.id);

function ElectrodePotentials() {
  const [a, setA] = useState("Zn");
  const [b, setB] = useState("Cu");
  const cell = galvanicCell(a, b);
  const pick = (label: string, value: string, set: (v: string) => void) => <Pills label={label} options={METALS.map((m) => ({ id: m, label: m === "H" ? "H₂" : m }))} value={value} onChange={set} />;
  const metal = (id: string) => (id === "H" ? "H₂" : couple(id).name);
  return (
    <>
      <p className="text-xs text-foreground-muted">Metal (or electrode) A</p>
      {pick("Metal A", a, setA)}
      <p className="text-xs text-foreground-muted">Metal B</p>
      {pick("Metal B", b, setB)}
      <ActivityLadder ids={METALS} showE highlight={[a, b]} />
      {cell ? (
        <WorkingLines
          lines={[
            { text: `${metal(a)} in ${f(couple(b).ion)}: ${willDisplace(a, b) ? "displaces it" : "no reaction"}; ${metal(b)} in ${f(couple(a).ion)}: ${willDisplace(b, a) ? "displaces it" : "no reaction"}` },
            { text: `cell: ${f(cell.notation.anode)} | ${f(cell.notation.anodeIon)} ‖ ${f(cell.notation.cathodeIon)} | ${f(cell.notation.cathode)}` },
            { text: `E°cell = E°(${cell.cathode}) − E°(${cell.anode}) = ${couple(cell.cathode).E0.toFixed(2)} − (${couple(cell.anode).E0.toFixed(2)}) = ${cell.emf.toFixed(2)} V`, strong: true },
            { text: `${prettyEq(cell.equation)}; n = ${cell.n}` },
            { text: `ΔG° = −nFE° = ${cell.dG.toFixed(0)} kJ (Class XII)`, muted: true },
          ]}
        />
      ) : (
        <Refusal>Pick two different electrodes.</Refusal>
      )}
    </>
  );
}

const ANALYTES = {
  Fe: { label: "iron(II)", reductant: { from: "Fe^2+", to: "Fe^3+" }, molarMass: 55.85, species: "Fe²⁺" },
  C2O4: { label: "oxalate", reductant: { from: "C2O4^2-", to: "CO2" }, molarMass: 90.03, species: "H₂C₂O₄" },
  H2O2: { label: "hydrogen peroxide", reductant: { from: "H2O2", to: "O2" }, molarMass: 34.01, species: "H₂O₂" },
} as const;
type Analyte = keyof typeof ANALYTES;

function TitrationCalculator() {
  const [titrant, setTitrant] = useState<"KMnO4" | "K2Cr2O7">("KMnO4");
  const [analyte, setAnalyte] = useState<Analyte>("Fe");
  const [v, setV] = useState({ titrantM: "0.02", analyteM: "0.1", analyteMl: "25", titre: "24.6" });
  const set = (k: keyof typeof v) => (s: string) => setV((o) => ({ ...o, [k]: s }));
  const a = ANALYTES[analyte];
  const oxidant = titrant === "KMnO4" ? { from: "MnO4^-", to: "Mn^2+" } : { from: "Cr2O7^2-", to: "Cr^3+" };
  const n = { titrantM: num(v.titrantM), analyteM: num(v.analyteM), analyteMl: num(v.analyteMl), titre: num(v.titre) };
  const ok = n.titrantM > 0 && n.analyteM > 0 && n.analyteMl > 0;
  const r = ok ? titrate({ oxidant, reductant: a.reductant, medium: "acid", ...n }) : null;
  return (
    <>
      <Pills
        label="Titrant"
        options={[
          { id: "KMnO4", label: "KMnO₄ (burette)" },
          { id: "K2Cr2O7", label: "K₂Cr₂O₇ (burette)" },
        ]}
        value={titrant}
        onChange={(x) => {
          setTitrant(x);
          if (x === "K2Cr2O7") setAnalyte("Fe");
        }}
      />
      <Pills label="Analyte" options={(Object.keys(ANALYTES) as Analyte[]).filter((x) => titrant === "KMnO4" || x === "Fe").map((x) => ({ id: x, label: ANALYTES[x].label }))} value={analyte} onChange={setAnalyte} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Titrant / M" value={v.titrantM} onChange={set("titrantM")} width="w-28" />
        <Field label="Analyte / M" value={v.analyteM} onChange={set("analyteM")} width="w-28" />
        <Field label="Analyte / mL" value={v.analyteMl} onChange={set("analyteMl")} width="w-28" />
        <Field label="Your titre / mL" value={v.titre} onChange={set("titre")} width="w-28" />
      </div>
      {r ? (
        <WorkingLines
          lines={[
            { text: prettyEq(r.balanced.equation) },
            { text: `titrant : analyte = ${r.ratio.titrant} : ${r.ratio.analyte}` },
            { text: `end point expected at ${r.endpointMl.toFixed(2)} mL${r.endpointMl > 50 ? " (more than a burette-full)" : ""}`, strong: true },
            ...(n.titre > 0
              ? [
                  { text: `from your titre: analyte = ${sci(((n.titre / 1000) * n.titrantM * r.ratio.analyte) / r.ratio.titrant, 3)} mol = ${(massFromTitre(n.titre, n.titrantM, r.ratio, a.molarMass) * 1000).toFixed(1)} mg of ${a.species}` },
                  { text: `→ ${(((n.titre * n.titrantM * r.ratio.analyte) / r.ratio.titrant / n.analyteMl)).toFixed(4)} M in the flask` },
                ]
              : []),
            { text: titrant === "KMnO4" ? "indicator: KMnO₄ itself (first lasting pink)" : "indicator: diphenylamine (violet)", muted: true },
          ]}
        />
      ) : (
        <Refusal>Give concentrations and volume above zero.</Refusal>
      )}
    </>
  );
}

/** Unit 7 Toolbox: the lessons' calculators on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={7} note="Formulas use plain text with charges after a caret: MnO4^-, Cr2O7^2-, Fe^3+. Equations use -> between the sides.">
      <T title="Oxidation numbers" lesson="7.3">
        <OxidationNumbers />
      </T>
      <T title="Redox analyser" lesson="7.4">
        <RedoxAnalyser />
      </T>
      <T title="Half-reaction balancer" lesson="7.5">
        <HalfReactionBalancer />
      </T>
      <T title="E° table: displacement and cells" lesson="7.7">
        <ElectrodePotentials />
      </T>
      <T title="Redox titration" lesson="7.6">
        <TitrationCalculator />
      </T>
    </ToolboxPage>
  );
}
