"use client";

import { useState } from "react";
import { AdditionError, addReagent, type Reagent } from "@/chem-engine/hydrocarbons/addition";
import { REACTIONS, SUBSTITUENTS, substitute, type Group, type ReactionId } from "@/chem-engine/hydrocarbons/aromatic";
import { RING_PRESETS, RingError, huckel, type Ring } from "@/chem-engine/hydrocarbons/aromaticity";
import { COMPOUNDS, PreparationError, compound, decarboxylate, eliminate, kolbe, route, wurtz, type Step } from "@/chem-engine/hydrocarbons/preparation";
import { AlkaneError, REACTIVITY, monohalogenation, type Halogen } from "@/chem-engine/hydrocarbons/radical";
import { SmilesError, parseSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { ReactionScheme, nameOf } from "@/components/chem/ReactionScheme";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass, pill } from "@/components/toolbox/ToolboxPage";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { PRESETS, REAGENTS } from "../addition/lessonScript";
import { BENCH_ALKANES } from "../alkanes/lessonScript";
import { ShareBars } from "../alkanes/Scenes";
import { HETERO } from "../benzene/lessonScript";
import { RingCard } from "../benzene/Scenes";
import { RouteMap } from "../preparation/Scenes";
import { Products } from "../substitution/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="hydrocarbons" {...props} />;

/** Run `f`, turning the engine's own refusals into a message. */
function attempt<R>(f: () => R): { ok: R } | { error: string } {
  try {
    return { ok: f() };
  } catch (e) {
    if (e instanceof SmilesError || e instanceof AdditionError || e instanceof AlkaneError || e instanceof RingError || e instanceof PreparationError) return { error: e.message };
    throw e;
  }
}

function AdditionMachine() {
  const [smiles, setSmiles] = useState("C=CC");
  const [reagent, setReagent] = useState<Reagent>("HBr");
  const rg = REAGENTS.find((x) => x.id === reagent)!;
  const r = attempt(() => {
    const reactant = parseSmiles(smiles);
    return { reactant, out: addReagent(reactant, reagent) };
  });
  return (
    <>
      <Field label="SMILES" value={smiles} onChange={setSmiles} mono />
      <Pills label="Alkene or alkyne" options={PRESETS.map((p) => ({ id: p.smiles, label: p.name }))} value={smiles} onChange={setSmiles} />
      <Pills label="Reagent" options={REAGENTS.map((x) => ({ id: x.id, label: x.label }))} value={reagent} onChange={setReagent} />
      {"error" in r ? (
        <Refusal>{r.error}</Refusal>
      ) : (
        <>
          <ReactionScheme reactant={r.ok.reactant} reagent={rg.long} products={r.ok.out.products} />
          <WorkingLines lines={[{ text: `${nameOf(r.ok.reactant)} + ${rg.label} → ${r.ok.out.products.map(nameOf).join(" + ")}`, strong: true }, ...(r.ok.out.note ? [{ text: r.ok.out.note }] : [])]} />
        </>
      )}
    </>
  );
}

function HalogenationRatios() {
  const [smiles, setSmiles] = useState("CCC");
  const [x, setX] = useState<Halogen>("Cl");
  const r = attempt(() => monohalogenation(parseSmiles(smiles), x));
  return (
    <>
      <Field label="SMILES" value={smiles} onChange={setSmiles} mono />
      <Pills label="Alkane" options={BENCH_ALKANES.map((a) => ({ id: a.smiles, label: a.name }))} value={smiles} onChange={setSmiles} />
      <Pills
        label="Halogen"
        options={[
          { id: "Cl", label: "Cl₂, light" },
          { id: "Br", label: "Br₂, light" },
        ]}
        value={x}
        onChange={setX}
      />
      {"error" in r ? (
        <Refusal>{r.error}</Refusal>
      ) : (
        <>
          <ShareBars rows={r.ok.map((p) => ({ name: nameOf(p.molecule), statistical: p.statistical, percent: p.percent }))} />
          <WorkingLines lines={[...r.ok.map((p) => ({ text: `${nameOf(p.molecule)}: ${p.hCount} ${p.kind} H × ${p.factor} = ${+p.weight.toFixed(1)} → ${p.percent.toFixed(1)} %` })), { text: `reactivity per H, 1° : 2° : 3° = ${REACTIVITY[x].primary} : ${REACTIVITY[x].secondary} : ${REACTIVITY[x].tertiary}`, muted: true }]} />
        </>
      )}
    </>
  );
}

const CUSTOM = "custom";

function AromaticityChecker() {
  const [preset, setPreset] = useState("benzene");
  const [ring, setRing] = useState<Ring>(RING_PRESETS[0]);
  const choose = (id: string) => {
    setPreset(id);
    const p = RING_PRESETS.find((q) => q.id === id);
    if (p) setRing({ size: p.size, piBonds: p.piBonds, charge: p.charge, heteroLonePair: p.heteroLonePair, planar: p.planar });
  };
  const edit = (patch: Partial<Ring>) => {
    setPreset(CUSTOM);
    setRing((r) => ({ ...r, ...patch }));
  };
  const r = attempt(() => huckel(ring));
  const name = RING_PRESETS.find((p) => p.id === preset)?.name ?? "your ring";
  const num = (label: string, value: number, min: number, max: number, set: (v: number) => void) => (
    <label className="flex items-center gap-2">
      <span className="whitespace-nowrap text-foreground-muted">{label}</span>
      <input type="number" min={min} max={max} value={value} onChange={(e) => set(Math.round(Number(e.target.value)))} className={`${inputClass} w-16`} aria-label={label} />
    </label>
  );
  return (
    <>
      <Pills label="Ring" options={[...RING_PRESETS.map((p) => ({ id: p.id, label: p.name })), { id: CUSTOM, label: "custom" }]} value={preset} onChange={choose} />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {num("ring atoms", ring.size, 3, 10, (v) => edit({ size: v }))}
        {num("double bonds", ring.piBonds, 0, 5, (v) => edit({ piBonds: v }))}
        <select value={ring.heteroLonePair ? "lp" : String(ring.charge)} onChange={(e) => edit(e.target.value === "lp" ? { charge: 0, heteroLonePair: true } : { charge: Number(e.target.value) as Ring["charge"], heteroLonePair: false })} className={`${inputClass} w-auto`} aria-label="Extra">
          <option value="0">nothing else</option>
          <option value="-1">a carbanion (−)</option>
          <option value="1">a carbocation (+)</option>
          <option value="lp">N, O or S lone pair</option>
        </select>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={ring.planar} onChange={(e) => edit({ planar: e.target.checked })} />
          planar
        </label>
      </div>
      {"error" in r ? (
        <Refusal>{r.error}</Refusal>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <RingCard ring={ring} title={name} hetero={preset in HETERO ? HETERO[preset] : ring.heteroLonePair ? "X" : undefined} />
          <div className="min-w-0 flex-1">
            <WorkingLines lines={[...r.ok.reasons.map((text) => ({ text })), { text: r.ok.verdict, strong: true }]} />
          </div>
        </div>
      )}
    </>
  );
}

function DirectingGroups() {
  const [group, setGroup] = useState<Group>("CH3");
  const [rxn, setRxn] = useState<ReactionId>("nitration");
  const out = substitute(group, rxn);
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-foreground-muted">
            <tr>
              <th className="py-1 pr-2">Group</th>
              <th className="pr-2">Directs</th>
              <th className="pr-2">Effect</th>
              <th>Why</th>
            </tr>
          </thead>
          <tbody>
            {SUBSTITUENTS.filter((s) => s.id !== "H").map((s) => (
              <tr key={s.id} className={`cursor-pointer border-t border-panel-border ${group === s.id ? "bg-accent/15" : ""}`} onClick={() => setGroup(s.id)}>
                <td className="py-1 pr-2 font-mono">{s.formula}</td>
                <td className={`pr-2 ${s.directs === "meta" ? "text-sky-300" : "text-amber-300"}`}>{s.directs}</td>
                <td className="pr-2">{s.effect}</td>
                <td className="text-foreground-muted">{s.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pills label="Group on the ring" options={SUBSTITUENTS.map((s) => ({ id: s.id, label: s.id === "H" ? "benzene" : s.formula }))} value={group} onChange={setGroup} />
      <Pills label="Reaction" options={REACTIONS.map((x) => ({ id: x.id, label: x.name }))} value={rxn} onChange={setRxn} />
      <Products out={out} />
      <WorkingLines lines={[{ text: `${out.reaction.reagents}; electrophile ${out.reaction.electrophile}`, strong: true }, { text: out.reaction.generation }, ...(out.note ? [{ text: out.note }] : [])]} />
    </>
  );
}

type PrepMode = "route" | "decarboxylate" | "kolbe" | "wurtz" | "eliminate";
const PREP: { id: PrepMode; label: string; example: string; reagent: string }[] = [
  { id: "route", label: "Route finder", example: "", reagent: "" },
  { id: "decarboxylate", label: "Decarboxylation", example: "CCC(=O)O", reagent: "Na salt, soda lime, heat" },
  { id: "kolbe", label: "Kolbe", example: "CC(=O)O", reagent: "Na salt, electrolysis" },
  { id: "wurtz", label: "Wurtz", example: "CC(Br)C", reagent: "Na, dry ether" },
  { id: "eliminate", label: "Elimination", example: "CC(Br)CC", reagent: "alc. KOH or conc. H₂SO₄, heat" },
];

const routeLines = (path: Step[]) => path.map((s, i) => ({ text: `${i + 1}. ${compound(s.from).name} → ${compound(s.to).name}: ${s.reagent} (${s.kind})` }));

function Preparations() {
  const [mode, setMode] = useState<PrepMode>("route");
  const [from, setFrom] = useState("cac2");
  const [to, setTo] = useState("butane");
  const [smiles, setSmiles] = useState("");
  const m = PREP.find((p) => p.id === mode)!;
  let body: React.ReactNode;
  if (mode === "route") {
    const path = route(from, to);
    body = (
      <>
        {(
          [
            ["From", from, setFrom],
            ["To", to, setTo],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label} className="flex items-center gap-2 text-sm">
            <span className="w-12 text-foreground-muted">{label}</span>
            <select value={value} onChange={(e) => set(e.target.value)} className={inputClass} aria-label={`Route ${label.toLowerCase()}`}>
              {COMPOUNDS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <RouteMap path={path ?? []} from={from} to={to} />
        <WorkingLines lines={path === null ? [{ text: `No route on this map from ${compound(from).name} to ${compound(to).name}: these reactions don't run backwards.`, muted: true }] : path.length ? routeLines(path) : [{ text: "same compound" }]} />
      </>
    );
  } else {
    const r = attempt((): { reactant: Molecule; products: Molecule[]; tags?: string[] } => {
      const reactant = parseSmiles(smiles || m.example);
      if (mode === "decarboxylate") return { reactant, products: [decarboxylate(reactant)] };
      if (mode === "kolbe") return { reactant, products: [kolbe(reactant)] };
      if (mode === "wurtz") return { reactant, products: wurtz(reactant) };
      const es = eliminate(reactant);
      return { reactant, products: es.map((e) => e.alkene), tags: es.map((_, i) => (es.length < 2 ? "" : i === 0 ? "major (Saytzeff)" : "minor")) };
    });
    body = (
      <>
        <Field label="SMILES" value={smiles} onChange={setSmiles} mono placeholder={m.example} />
        {"error" in r ? <Refusal>{r.error}</Refusal> : <ReactionScheme reactant={r.ok.reactant} reagent={m.reagent} products={r.ok.products} tags={r.ok.tags} />}
      </>
    );
  }
  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preparation">
        {PREP.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={mode === p.id}
            onClick={() => {
              setMode(p.id);
              setSmiles("");
            }}
            className={pill(mode === p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>
      {body}
    </>
  );
}

/** Unit 9 Toolbox: the lessons' benches on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={9} note="Molecules are typed as SMILES (C=CC is propene, C#C ethyne, CCBr bromoethane); products are worked out on the molecule and named by the Unit 8 namer.">
      <T title="The addition machine" lesson="9.4">
        <AdditionMachine />
      </T>
      <T title="Halogenation ratios" lesson="9.2">
        <HalogenationRatios />
      </T>
      <T title="Aromaticity checker (Hückel's rule)" lesson="9.6">
        <AromaticityChecker />
      </T>
      <T title="Directing groups" lesson="9.7">
        <DirectingGroups />
      </T>
      <T title="Preparations and the route finder" lesson="9.8">
        <Preparations />
      </T>
    </ToolboxPage>
  );
}
