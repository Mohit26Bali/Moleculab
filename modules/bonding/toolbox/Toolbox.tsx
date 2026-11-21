"use client";

import { useState } from "react";
import { ANGLE_DEG, BOND_DATA, DIATOMIC, DIPOLE_D } from "@/chem-data/bonds";
import { HYBRID_LABEL, hybridOf, sigmaPi } from "@/chem-engine/bonding/hybrid";
import { LEWIS_LIBRARY, bondTally, electronsAround, formalCharges, lewisSteps, octetException, resonanceForms } from "@/chem-engine/bonding/lewis";
import { MO_ELEMENTS, bondOrder, bondingElectrons, configuration, electronCount, moCapacity, moDiagram, speciesLabel, unpaired, type MOElement } from "@/chem-engine/bonding/mo";
import { percentIonic } from "@/chem-engine/bonding/parameters";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { MODiagram } from "@/components/chem/MODiagram";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass, pill, num } from "@/components/toolbox/ToolboxPage";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { SHAPE_LIBRARY, modelFor } from "../shapes/model";
import { Model } from "../shapes/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="bonding" {...props} />;
const pretty = (f: string) => formatFormula(f.replace("^", ""));
const sign = (q: number) => (q === 0 ? "0" : `${q > 0 ? "+" : "−"}${Math.abs(q)}`);

function LewisBuilder() {
  const [formula, setFormula] = useState("NO3-");
  const [form, setForm] = useState(0);
  let steps: ReturnType<typeof lewisSteps> | null = null;
  try {
    steps = lewisSteps(formula);
  } catch {
    steps = null;
  }
  const choose = (f: string) => {
    setFormula(f);
    setForm(0);
  };
  if (!steps)
    return (
      <>
        <Field label="Formula" value={formula} onChange={choose} mono />
        <Refusal>Can&apos;t build “{formula}”. Pick one from the list: one central atom, or a simple chain like C2H4.</Refusal>
        <Pills label="Molecules" options={LEWIS_LIBRARY.map((f) => ({ id: f, label: pretty(f) }))} value={formula} onChange={choose} />
      </>
    );
  const final = steps[steps.length - 1].structure;
  const forms = resonanceForms(final);
  const k = Math.min(form, forms.length - 1);
  const s = forms[k];
  const q = formalCharges(s);
  const exc = octetException(final);
  const tally = bondTally(s);
  return (
    <>
      <Field label="Formula" value={formula} onChange={choose} mono />
      <Pills label="Molecules" options={LEWIS_LIBRARY.map((f) => ({ id: f, label: pretty(f) }))} value={formula} onChange={choose} />
      {forms.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Resonance form">
          {forms.map((_, i) => (
            <button key={i} type="button" aria-pressed={k === i} onClick={() => setForm(i)} className={pill(k === i)}>
              resonance form {i + 1}
            </button>
          ))}
        </div>
      )}
      <LewisDiagram s={s} caption={`${pretty(formula)}${forms.length > 1 ? `: form ${k + 1} of ${forms.length}` : ""}`} highlight={[final.centre]} />
      <WorkingLines
        lines={[
          { text: `${final.totalElectrons} valence electrons; ${electronsAround(final, final.centre)} around ${final.atoms[final.centre].el}${exc ? ` (${exc} octet)` : ""}`, strong: true },
          { text: `formal charges: ${s.atoms.map((a, i) => `${a.el} ${sign(q[i])}`).join(", ")}` },
          { text: `bonds: ${tally.single} single, ${tally.double} double, ${tally.triple} triple` },
          ...steps.map((x, i) => ({ text: `${i + 1}. ${x.label}`, muted: true })),
        ]}
      />
    </>
  );
}

function ShapePredictor() {
  const [f, setF] = useState("SF4");
  const [dipole, setDipole] = useState(true);
  const m = modelFor(f);
  const sp = sigmaPi(m.structure);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select value={f} onChange={(e) => setF(e.target.value)} className={`${inputClass} w-auto`} aria-label="Molecule">
          {SHAPE_LIBRARY.map((x) => (
            <option key={x} value={x}>
              {pretty(x)}
            </option>
          ))}
        </select>
        <button type="button" aria-pressed={dipole} onClick={() => setDipole((d) => !d)} className={pill(dipole)}>
          Show net dipole
        </button>
      </div>
      <div className="flex flex-wrap items-start justify-center gap-4">
        <Model f={f} dipole={dipole} />
        <LewisDiagram s={m.structure} size="sm" />
      </div>
      <WorkingLines
        lines={[
          { text: `${m.shape.notation}: ${m.shape.bonded} bonded, ${m.shape.lonePairs} lone pair${m.shape.lonePairs === 1 ? "" : "s"} (steric number ${m.shape.steric})` },
          { text: `electron geometry ${m.shape.electronGeometry}; shape ${m.shape.shape}`, strong: true },
          { text: `ideal angle${m.shape.idealAngles.length > 1 ? "s" : ""} ${m.shape.idealAngles.map((a) => `${a}°`).join(" and ")}${ANGLE_DEG[f] !== undefined ? `; measured ${ANGLE_DEG[f]}°` : ""}` },
          { text: `${m.centre}: ${HYBRID_LABEL[hybridOf(m.structure, m.structure.centre)]} hybridised; ${sp.sigma} σ and ${sp.pi} π bonds` },
          { text: `${m.dipole.polar ? "polar" : "non-polar"}${DIPOLE_D[f] !== undefined ? ` (μ = ${DIPOLE_D[f]} D)` : ""}`, muted: !m.dipole.polar },
        ]}
      />
      <p className="text-xs text-foreground-muted">Drag the model, or focus it and use the arrow keys.</p>
    </>
  );
}

const valid = (el: MOElement, c: number) => {
  const n = electronCount(el, c);
  return n >= 1 && n <= moCapacity(el);
};

function MOFiller() {
  const [el, setEl] = useState<MOElement>("O");
  const [charge, setCharge] = useState(0);
  const d = moDiagram(el, charge);
  const { nb, na } = bondingElectrons(d);
  const un = unpaired(d);
  const key = `${el}2`;
  return (
    <>
      <Pills
        label="Element"
        options={MO_ELEMENTS.map((e) => ({ id: e, label: `${e}₂` }))}
        value={el}
        onChange={(e) => {
          setEl(e);
          if (!valid(e, charge)) setCharge(0);
        }}
      />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Charge">
        {[-2, -1, 0, 1, 2].map((c) => (
          <button key={c} type="button" aria-pressed={charge === c} disabled={!valid(el, c)} onClick={() => setCharge(c)} className={pill(charge === c)}>
            {c === 0 ? "neutral" : `${c > 0 ? "+" : "−"}${Math.abs(c)}`}
          </button>
        ))}
      </div>
      <MODiagram d={d} title={speciesLabel(el, charge)} />
      <WorkingLines
        lines={[
          { text: configuration(d) },
          { text: `bond order = ½(${nb} − ${na}) = ${bondOrder(d)}${bondOrder(d) <= 0 ? ": no bond, the molecule doesn't exist" : ""}`, strong: true },
          { text: `${un} unpaired: ${un ? "paramagnetic" : "diamagnetic"}` },
          ...(charge === 0 && DIATOMIC[key] ? [{ text: `measured: ${DIATOMIC[key].pm} pm, ${DIATOMIC[key].kJ} kJ mol⁻¹`, muted: true }] : []),
        ]}
      />
    </>
  );
}

type SortKey = "bond" | "pm" | "kJ";

function BondData() {
  const [sort, setSort] = useState<SortKey>("pm");
  const [mu, setMu] = useState("1.03");
  const [d, setD] = useState("127");
  const rows = [...BOND_DATA].sort((a, b) => (sort === "bond" ? a.bond.localeCompare(b.bond) : a[sort] - b[sort]));
  const pct = num(mu) >= 0 && num(d) > 0 ? percentIonic(num(mu), num(d)) : null;
  return (
    <>
      <Pills
        label="Sort by"
        options={[
          { id: "pm", label: "length" },
          { id: "kJ", label: "enthalpy" },
          { id: "bond", label: "bond" },
        ]}
        value={sort}
        onChange={setSort}
      />
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-panel text-foreground-muted">
            <tr>
              <th className="py-1">Bond</th>
              <th>Order</th>
              <th>Length / pm</th>
              <th>Enthalpy / kJ mol⁻¹</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.bond} className="border-t border-panel-border">
                <td className="py-1 font-mono">{b.bond}</td>
                <td>{b.order}</td>
                <td>{b.pm}</td>
                <td>{b.kJ}</td>
                <td className="text-foreground-muted">{b.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pt-1 text-sm font-semibold">Percentage ionic character</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="μ observed / D" value={mu} onChange={setMu} width="w-28" />
        <Field label="bond length / pm" value={d} onChange={setD} width="w-28" />
      </div>
      {pct !== null ? (
        <WorkingLines lines={[{ text: `fully ionic: μ = 4.803 × ${d} / 100 = ${((4.803 * num(d)) / 100).toFixed(2)} D` }, { text: `% ionic = ${mu} / ${((4.803 * num(d)) / 100).toFixed(2)} × 100 = ${pct.toFixed(1)} %`, strong: true }]} />
      ) : (
        <Refusal>Give μ (0 or more) and a bond length above zero.</Refusal>
      )}
    </>
  );
}

/** Unit 4 Toolbox: the lessons' tools on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={4} note="Formulas use plain text, with charges after a caret or at the end: NO3-, CO3^2-, NH4+.">
      <T title="Lewis structure builder" lesson="4.2">
        <LewisBuilder />
      </T>
      <T title="Shape predictor (VSEPR, in 3D)" lesson="4.3">
        <ShapePredictor />
      </T>
      <T title="MO filler for X₂" lesson="4.6">
        <MOFiller />
      </T>
      <T title="Bond data" lesson="4.4">
        <BondData />
      </T>
    </ToolboxPage>
  );
}
