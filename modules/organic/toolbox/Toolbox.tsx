"use client";

import { useState } from "react";
import { ACIDS, NAMING_PRESETS } from "@/chem-data/organic";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import { acidPH, strengthRatio } from "@/chem-engine/organic/acidity";
import { HALOGENS, type Halogen } from "@/chem-engine/organic/analysis";
import { IsomerError, chiralCentres, isomerKind, isomerSmiles } from "@/chem-engine/organic/isomers";
import { NamingError, iupacName } from "@/chem-engine/organic/iupac";
import { SmilesError, degreeOfUnsaturation, molecularFormula, parseSmiles } from "@/chem-engine/organic/molecule";
import { rf } from "@/chem-engine/organic/purification";
import { cariusHalogen, cariusSulfur, dumasN, empiricalFromCombustion, fromCombustion, kjeldahlN } from "@/chem-engine/organic/quantitative";
import { condensedFormula } from "@/chem-engine/organic/representations";
import { CompleteFormula } from "@/components/chem/CompleteFormula";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
import { Field, Pills, Refusal, Tool, ToolboxPage, num } from "@/components/toolbox/ToolboxPage";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { PKaBars } from "../effects/Scenes";
import { IsomerGrid } from "../isomerism/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="organic" {...props} />;

function attempt<R>(f: () => R): { ok: R } | { error: string } {
  try {
    return { ok: f() };
  } catch (e) {
    if (e instanceof SmilesError || e instanceof NamingError || e instanceof IsomerError) return { error: e.message };
    if (e instanceof Error && /must be|above zero/.test(e.message)) return { error: e.message };
    throw e;
  }
}

/** "40 times stronger", "1.7 × 10¹¹ times weaker". */
const times = (ratio: number) => {
  const r = ratio >= 1 ? ratio : 1 / ratio;
  return `${r < 1000 ? +r.toPrecision(2) : sci(r, 1)} times ${ratio >= 1 ? "stronger" : "weaker"}`;
};
const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");

function MoleculeReader() {
  const [smiles, setSmiles] = useState("CCC(CC)CC(C)C");
  const r = attempt(() => {
    const m = parseSmiles(smiles);
    return { m, name: iupacName(m) };
  });
  return (
    <>
      <Field label="SMILES" value={smiles} onChange={setSmiles} mono />
      <Pills label="Examples" options={NAMING_PRESETS.slice(0, 10).map((p) => ({ id: p.smiles, label: <span className="font-mono">{p.smiles}</span> }))} value={smiles} onChange={setSmiles} />
      {"error" in r ? (
        <Refusal>{r.error}</Refusal>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-center gap-4">
            <SkeletalDrawing smiles={smiles} spine={r.ok.name.parent} highlight={r.ok.name.parent} locants={r.ok.name.locants} caption="Bond-line, parent chain numbered" />
            <CompleteFormula molecule={r.ok.m} caption="Complete formula" maxWidth={300} />
          </div>
          <WorkingLines
            lines={[
              { text: r.ok.name.name, strong: true },
              { text: `molecular formula ${formatFormula(molecularFormula(r.ok.m))}` },
              { text: `condensed ${formatFormula(condensedFormula(r.ok.m) ?? "— (branched ring)")}` },
              { text: `degree of unsaturation ${degreeOfUnsaturation(r.ok.m)} (rings + π bonds)` },
              { text: `stereocentres: ${chiralCentres(r.ok.m).length || "none"}` },
              ...r.ok.name.steps.map((text) => ({ text, muted: true })),
            ]}
          />
        </>
      )}
    </>
  );
}

const nameOrSmiles = (s: string) => {
  try {
    return iupacName(parseSmiles(s)).name;
  } catch {
    return s;
  }
};

function IsomerCounter() {
  const [c, setC] = useState("5");
  const [o, setO] = useState<"0" | "1">("0");
  const [a, setA] = useState("CCCCO");
  const [b, setB] = useState("CCOCC");
  const list = attempt(() => isomerSmiles(Math.round(num(c)), o === "1" ? 1 : 0));
  const pair = attempt(() => isomerKind(parseSmiles(a), parseSmiles(b)));
  const SHOW = 18;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-40">
          <Field label="Carbons" value={c} onChange={setC} width="w-16" />
        </div>
        <Pills
          label="Oxygens"
          options={[
            { id: "0", label: "CₙH₂ₙ₊₂ (alkanes)" },
            { id: "1", label: "CₙH₂ₙ₊₂O (alcohols and ethers)" },
          ]}
          value={o}
          onChange={setO}
        />
      </div>
      {"error" in list ? (
        <Refusal>{list.error}</Refusal>
      ) : (
        <>
          <p className="text-sm">
            <strong>{list.ok.length}</strong> structural isomers{list.ok.length > SHOW ? ` (the first ${SHOW} shown)` : ""}.
          </p>
          <IsomerGrid cards={list.ok.slice(0, SHOW).map((s) => ({ smiles: s, name: nameOrSmiles(s) }))} cols={3} />
        </>
      )}
      <p className="pt-2 text-sm font-semibold">What kind of isomers?</p>
      <Field label="First" value={a} onChange={setA} mono />
      <Field label="Second" value={b} onChange={setB} mono />
      {"error" in pair ? <Refusal>{pair.error}</Refusal> : <WorkingLines lines={[{ text: `${nameOrSmiles(a)} and ${nameOrSmiles(b)}: ${pair.ok}`, strong: true }]} />}
    </>
  );
}

function AcidStrength() {
  const [id, setId] = useState("chloro");
  const [conc, setConc] = useState("0.1");
  const acid = ACIDS.find((x) => x.id === id)!;
  const C = num(conc);
  const r = C > 0 ? acidPH(acid.pKa, C) : null;
  const family = ACIDS.filter((x) => x.family === acid.family || (acid.family === "chloro" && x.id === "ethanoic"));
  return (
    <>
      <Pills label="Acid" options={ACIDS.map((x) => ({ id: x.id, label: x.name }))} value={id} onChange={setId} />
      <Field label="C / M" value={conc} onChange={setConc} />
      <PKaBars acids={family.length > 1 ? family : ACIDS.filter((x) => x.pKa < 5.2)} highlight={acid.id} />
      {r ? (
        <WorkingLines
          lines={[
            { text: `pKa ${acid.pKa} → Ka = ${r.Ka.toExponential(2)}`, strong: true },
            { text: `pH = ${f(r.pH)}, ${f(r.alpha * 100, 1)} % ionised at ${C} M (exact quadratic)` },
            { text: acid.id === "ethanoic" ? "the reference acid (pKa 4.76)" : `${times(strengthRatio(acid.pKa, 4.76))} than ethanoic acid (pKa 4.76)` },
          ]}
        />
      ) : (
        <Refusal>Give a concentration above zero.</Refusal>
      )}
    </>
  );
}

function RfCalculator() {
  const [spot, setSpot] = useState("32");
  const [front, setFront] = useState("80");
  const s = num(spot);
  const fr = num(front);
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Spot / mm" value={spot} onChange={setSpot} width="w-24" />
        <Field label="Front / mm" value={front} onChange={setFront} width="w-24" />
      </div>
      {fr > 0 && s >= 0 && s <= fr ? (
        <WorkingLines lines={[{ text: `Rf = ${s} / ${fr} = ${f(rf(s, fr))}`, strong: true }, { text: "distances from the baseline; Rf is always between 0 and 1" }]} />
      ) : (
        <Refusal>{"The spot can't move further than the solvent front."}</Refusal>
      )}
    </>
  );
}

type Method = "combustion" | "dumas" | "kjeldahl" | "carius" | "sulfur";

// Starting numbers for each method: ethanol for combustion, NCERT-style data for the rest.
const BASE = { co2: "0.440", h2o: "0.270", vN: "50", t: "300", p: "715", aq: "15", M: "0.5", V: "10", basicity: "2", agx: "0.188", x: "Br", baso4: "0.466" };
const SAMPLE: Record<Method, Record<string, string>> = { combustion: { m: "0.230" }, dumas: { m: "0.300" }, kjeldahl: { m: "0.500" }, carius: { m: "0.150" }, sulfur: { m: "0.157" } };

function ElementalAnalysis() {
  const [method, setMethod] = useState<Method>("combustion");
  const [v, setV] = useState<Record<string, string>>({ ...BASE, ...SAMPLE.combustion });
  const set = (k: string) => (s: string) => setV((o) => ({ ...o, [k]: s }));
  const F = (k: string, label: string) => <Field key={k} label={label} value={v[k]} onChange={set(k)} width="w-36" />;
  const m = num(v.m);
  let fields: React.ReactNode[] = [];
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  if (!(m > 0)) lines = [];
  else if (method === "combustion") {
    fields = [F("co2", "CO₂ (in KOH) / g"), F("h2o", "H₂O (in CaCl₂) / g")];
    const c = fromCombustion(m, num(v.co2), num(v.h2o));
    let empirical: string;
    if (!(num(v.co2) >= 0 && num(v.h2o) >= 0)) empirical = "Give the CO₂ and H₂O masses as numbers (0 or more).";
    else if (c.pctO < -0.5) empirical = "C + H come to more than the sample: check the masses";
    else {
      try {
        const e = empiricalFromCombustion(c);
        empirical = e.ok ? `empirical formula ${formatFormula(e.formula)}` : e.message;
      } catch (err) {
        empirical = err instanceof Error ? err.message : String(err);
      }
    }
    lines = [
      { text: `C = ${v.co2} × 12/44 = ${f(c.cG, 4)} g → ${f(c.pctC)} %` },
      { text: `H = ${v.h2o} × 2/18 = ${f(c.hG, 4)} g → ${f(c.pctH)} %` },
      { text: `O by difference = ${f(c.pctO)} %` },
      { text: empirical, strong: true },
    ];
  } else if (method === "dumas") {
    fields = [F("vN", "N₂ volume / mL"), F("t", "T / K"), F("p", "pressure / mm Hg"), F("aq", "aqueous tension / mm")];
    const d = dumasN(m, num(v.vN), num(v.t), num(v.p), num(v.aq));
    lines = [
      { text: `dry pressure = ${v.p} − ${v.aq} = ${f(d.pDryMm, 0)} mm` },
      { text: `V at STP = ${f(d.pDryMm, 0)} × ${v.vN} × 273 / (760 × ${v.t}) = ${f(d.vStpML)} mL` },
      { text: `N₂ mass = 28 × ${f(d.vStpML)} / 22 400 = ${f(d.nG, 4)} g` },
      { text: `%N = ${f(d.pct)} %`, strong: true },
    ];
  } else if (method === "kjeldahl") {
    fields = [F("M", "acid molarity / M"), F("V", "acid used by NH₃ / mL"), F("basicity", "basicity (2 = H₂SO₄)")];
    const k = kjeldahlN(m, num(v.M), num(v.V), v.basicity === "1" ? 1 : 2);
    lines = [
      { text: `acid = ${v.M} × ${v.V} = ${f(k.acidMmol, 3)} mmol → NH₃ = ${f(k.nh3Mmol, 3)} mmol` },
      { text: `%N = 1.4 × M × basicity × V / m = ${f(k.pct)} %`, strong: true },
    ];
  } else if (method === "carius") {
    fields = [F("agx", "AgX / g")];
    const x = v.x as Halogen;
    const c = cariusHalogen(m, num(v.agx), x);
    lines = [
      { text: `${x} = ${v.agx} × ${x === "Cl" ? 35.5 : x === "Br" ? 80 : 127} / ${f(c.mAgX, 1)} = ${f(c.xG, 4)} g` },
      { text: `%${x} = ${f(c.pct)} %`, strong: true },
    ];
  } else {
    fields = [F("baso4", "BaSO₄ / g")];
    const c = cariusSulfur(m, num(v.baso4));
    lines = [
      { text: `S = ${v.baso4} × 32 / 233 = ${f(c.sG, 4)} g` },
      { text: `%S = ${f(c.pct)} %`, strong: true },
    ];
  }
  return (
    <>
      <Pills
        label="Method"
        options={[
          { id: "combustion", label: "C and H (combustion)" },
          { id: "dumas", label: "N (Dumas)" },
          { id: "kjeldahl", label: "N (Kjeldahl)" },
          { id: "carius", label: "Halogen (Carius)" },
          { id: "sulfur", label: "S (Carius)" },
        ]}
        value={method}
        onChange={(id) => {
          setMethod(id);
          setV((o) => ({ ...o, ...SAMPLE[id] }));
        }}
      />
      {F("m", "sample / g")}
      {method === "carius" && <Pills label="Halogen" options={HALOGENS.map((h) => ({ id: h, label: `Ag${h}` }))} value={v.x} onChange={set("x")} />}
      {fields}
      {m > 0 ? <WorkingLines lines={lines} /> : <Refusal>The sample mass must be above zero.</Refusal>}
    </>
  );
}

/** Unit 8 Toolbox: the lessons' calculators on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={8} note="Molecules are typed as SMILES (CCO is ethanol, CC(=O)O ethanoic acid, C=C ethene). Atomic masses for the analysis are NCERT's rounded ones (C 12, H 1, N 14, S 32, Ag 108).">
      <T title="SMILES → name, formulas and drawing" lesson="8.2">
        <MoleculeReader />
      </T>
      <T title="Isomer counter" lesson="8.3">
        <IsomerCounter />
      </T>
      <T title="Acid strength: pKa and pH" lesson="8.4">
        <AcidStrength />
      </T>
      <T title="Rf calculator" lesson="8.6">
        <RfCalculator />
      </T>
      <T title="Elemental analysis: %C, %H, %N, %X, %S" lesson="8.8">
        <ElementalAnalysis />
      </T>
    </ToolboxPage>
  );
}
