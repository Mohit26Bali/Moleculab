"use client";

import { useState } from "react";
import { WEAK_ACIDS, WEAK_BASES } from "@/chem-data/acidBase";
import { HI_KC_731, HI_REACTION } from "@/chem-data/equilibrium";
import { SALTS } from "@/chem-data/solubility";
import { solvePH, universalIndicator, type Mixture } from "@/chem-engine/equilibrium/acidBase";
import { hendersonPH } from "@/chem-engine/equilibrium/buffer";
import { direction, kcFromKp, kpFromKc, reactionQuotient } from "@/chem-engine/equilibrium/massAction";
import { N2O4_REACTION, kcN2O4 } from "@/chem-engine/equilibrium/n2o4";
import { deltaNGas, inK, type Conc, type Reaction } from "@/chem-engine/equilibrium/reaction";
import { afterMixing, kspFromSolubility, molarSolubility, solubilityWithCommonIon } from "@/chem-engine/equilibrium/solubility";
import { solveEquilibrium } from "@/chem-engine/equilibrium/solveEquilibrium";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass, num } from "@/components/toolbox/ToolboxPage";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { N2O4_KP_NOTE, NH3_KC_NOTE } from "../qk/lessonScript";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="equilibrium" {...props} />;
const sup = (n: number) => (n === 1 ? "" : String(n).replace(/[-\d]/g, (d) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(d)]));
/** (2s)², s, (2 × 1.3e-5)² … */
const term = (k: number, x: string, e: number) => `${k === 1 ? x : `(${k}${x.length > 1 ? " × " : ""}${x})`}${sup(e)}`;
const g = (x: number) => (x === 0 ? "0" : Math.abs(Math.log10(Math.abs(x))) < 3 ? String(+x.toPrecision(3)) : sci(x, 2));

/** N₂ + 3H₂ ⇌ 2NH₃, with the lesson 6.3 value of Kc at 500 K. */
const NH3_REACTION: Reaction = {
  id: "nh3",
  label: "N₂ + 3H₂ ⇌ 2NH₃",
  species: [
    { id: "N2", label: "N₂", nu: -1, phase: "g" },
    { id: "H2", label: "H₂", nu: -3, phase: "g" },
    { id: "NH3", label: "NH₃", nu: 2, phase: "g" },
  ],
};

const SYSTEMS: { id: string; reaction: Reaction; K: number; T: string; start: Conc; note?: string }[] = [
  { id: "hi", reaction: HI_REACTION, K: HI_KC_731, T: "731 K", start: { H2: 0.5, I2: 0.5, HI: 0 } },
  { id: "n2o4", reaction: N2O4_REACTION, K: kcN2O4(298), T: "298 K", start: { N2O4: 0.02, NO2: 0.01 }, note: N2O4_KP_NOTE },
  { id: "nh3", reaction: NH3_REACTION, K: 0.061, T: "500 K", start: { N2: 1, H2: 1, NH3: 1 }, note: NH3_KC_NOTE },
];

function QandK() {
  const [id, setId] = useState("hi");
  const sys = SYSTEMS.find((s) => s.id === id)!;
  const [conc, setConc] = useState<Record<string, string>>(Object.fromEntries(Object.entries(sys.start).map(([k, v]) => [k, String(v)])));
  const choose = (v: string) => {
    setId(v);
    setConc(Object.fromEntries(Object.entries(SYSTEMS.find((s) => s.id === v)!.start).map(([k, x]) => [k, String(x)])));
  };
  const c: Conc = Object.fromEntries(Object.entries(conc).map(([k, v]) => [k, num(v)]));
  const species = sys.reaction.species.filter(inK);
  const bad = species.some((s) => !(c[s.id] >= 0));
  const Q = reactionQuotient(sys.reaction, c);
  let eq: Conc | null = null;
  try {
    eq = bad ? null : solveEquilibrium(sys.reaction, c, sys.K).conc;
  } catch {
    eq = null;
  }
  const dir = Number.isFinite(Q) ? direction(Q, sys.K) : "reverse";
  return (
    <>
      <Pills label="Reaction" options={SYSTEMS.map((s) => ({ id: s.id, label: `${s.reaction.label} (${s.T})` }))} value={id} onChange={choose} />
      <div className="grid gap-2 sm:grid-cols-3">
        {species.map((s) => (
          <Field key={s.id} label={`[${s.label}] / M`} value={conc[s.id] ?? "0"} onChange={(v) => setConc((o) => ({ ...o, [s.id]: v }))} width="w-24" />
        ))}
      </div>
      {bad ? (
        <Refusal>Concentrations can&apos;t be negative.</Refusal>
      ) : (
        <WorkingLines
          lines={[
            { text: `Q = ${Number.isFinite(Q) ? g(Q) : "∞ (no reactants)"}; Kc = ${g(sys.K)} at ${sys.T}` },
            { text: dir === "equilibrium" ? "Q = K: already at equilibrium" : dir === "forward" ? "Q < K: moves forward (towards products)" : "Q > K: moves back (towards reactants)", strong: true },
            ...(eq ? [{ text: `at equilibrium: ${species.map((s) => `[${s.label}] = ${g(eq![s.id])}`).join(", ")}` }, { text: "solved exactly for the extent of reaction", muted: true }] : []),
            ...(sys.note ? [{ text: sys.note, muted: true }] : []),
          ]}
        />
      )}
    </>
  );
}

function KpKc() {
  const [k, setK] = useState("0.061");
  const [dn, setDn] = useState("-2");
  const [t, setT] = useState("500");
  const [from, setFrom] = useState<"kc" | "kp">("kc");
  const K = num(k);
  const D = Math.round(num(dn));
  const TK = num(t);
  const ok = K > 0 && TK > 0 && Number.isFinite(D);
  const out = ok ? (from === "kc" ? kpFromKc(K, D, TK) : kcFromKp(K, D, TK)) : NaN;
  return (
    <>
      <Pills
        label="Convert"
        options={[
          { id: "kc", label: "Kc → Kp" },
          { id: "kp", label: "Kp → Kc" },
        ]}
        value={from}
        onChange={setFrom}
      />
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label={from === "kc" ? "Kc" : "Kp"} value={k} onChange={setK} width="w-10" />
        <Field label="Δn(gas)" value={dn} onChange={setDn} width="w-16" />
        <Field label="T / K" value={t} onChange={setT} width="w-10" />
      </div>
      {ok ? (
        <WorkingLines
          lines={[
            { text: "Kp = Kc (RT)^Δn, R = 0.0831 L bar K⁻¹ mol⁻¹", muted: true },
            { text: `RT = ${(0.08314 * TK).toFixed(2)}; (RT)${sup(D) || "¹"} = ${g((0.08314 * TK) ** D)}` },
            { text: `${from === "kc" ? "Kp" : "Kc"} = ${g(out)}`, strong: true },
            ...(D === 0 ? [{ text: "Δn = 0: Kp = Kc", muted: true }] : []),
          ]}
        />
      ) : (
        <Refusal>K and T must be above zero, and Δn a whole number.</Refusal>
      )}
      <p className="text-xs text-foreground-muted">
        Δn for the three reactions above: {SYSTEMS.map((s) => `${s.reaction.label}: ${deltaNGas(s.reaction)}`).join(" · ")}
      </p>
    </>
  );
}

function PHCalculator() {
  const [v, setV] = useState({ strongAcid: "0", strongBase: "0", weakAcid: "CH3COOH", acid: "0.1", acidSalt: "0", weakBase: "NH3", base: "0", baseSalt: "0" });
  const set = (k: keyof typeof v) => (s: string) => setV((o) => ({ ...o, [k]: s }));
  const nums = [v.strongAcid, v.strongBase, v.acid, v.acidSalt, v.base, v.baseSalt].map(num);
  const bad = nums.some((x) => !(x >= 0));
  const wa = WEAK_ACIDS.find((a) => a.id === v.weakAcid)!;
  const wb = WEAK_BASES.find((b) => b.id === v.weakBase)!;
  const m: Mixture = { strongAcid: nums[0], strongBase: nums[1], weakAcids: [{ Ka: wa.Ka, acid: nums[2], salt: nums[3] }], weakBases: [{ Kb: wb.Kb, base: nums[4], salt: nums[5] }] };
  const r = bad ? null : solvePH(m);
  const ui = r ? universalIndicator(r.pH) : null;
  const sel = (label: string, value: string, set: (s: string) => void, list: { id: string; formula: string }[]) => (
    <select value={value} onChange={(e) => set(e.target.value)} className={`${inputClass} w-auto`} aria-label={label}>
      {list.map((x) => (
        <option key={x.id} value={x.id}>
          {x.formula}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <p className="text-xs text-foreground-muted">Concentrations in the final mixture, mol L⁻¹. Leave a row at 0 to leave it out.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="strong acid (H⁺)" value={v.strongAcid} onChange={set("strongAcid")} width="w-32" />
        <Field label="strong base (OH⁻)" value={v.strongBase} onChange={set("strongBase")} width="w-32" />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {sel("Weak acid", v.weakAcid, set("weakAcid"), WEAK_ACIDS)}
        <span className="text-foreground-muted">Ka {sci(wa.Ka, 1)}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="acid HA" value={v.acid} onChange={set("acid")} width="w-32" />
        <Field label="its Na salt" value={v.acidSalt} onChange={set("acidSalt")} width="w-32" />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {sel("Weak base", v.weakBase, set("weakBase"), WEAK_BASES)}
        <span className="text-foreground-muted">Kb {sci(wb.Kb, 2)}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="base B" value={v.base} onChange={set("base")} width="w-32" />
        <Field label="its chloride" value={v.baseSalt} onChange={set("baseSalt")} width="w-32" />
      </div>
      {r && ui ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-12 w-12 shrink-0 rounded-lg border border-panel-border" style={{ background: ui.colour }} aria-label={`Universal indicator: ${ui.name}`} />
          <div className="min-w-0 flex-1">
            <WorkingLines lines={[{ text: `pH = ${r.pH.toFixed(2)}  (pOH ${r.pOH.toFixed(2)})`, strong: true }, { text: `[H⁺] = ${sci(r.H, 2)} M, [OH⁻] = ${sci(r.OH, 2)} M` }, { text: `universal indicator: ${ui.name}` }, { text: "exact: charge balance solved numerically, Kw = 1.0 × 10⁻¹⁴", muted: true }]} />
          </div>
        </div>
      ) : (
        <Refusal>Concentrations can&apos;t be negative.</Refusal>
      )}
    </>
  );
}

function Henderson() {
  const [id, setId] = useState("CH3COOH");
  const [acid, setAcid] = useState("0.1");
  const [salt, setSalt] = useState("0.1");
  const a = WEAK_ACIDS.find((x) => x.id === id)!;
  const HA = num(acid);
  const A = num(salt);
  const pKa = -Math.log10(a.Ka);
  const ok = HA > 0 && A > 0;
  const exact = ok ? solvePH({ weakAcids: [{ Ka: a.Ka, acid: HA, salt: A }] }).pH : NaN;
  const hh = ok ? hendersonPH(pKa, A, HA) : NaN;
  return (
    <>
      <Pills label="Weak acid" options={WEAK_ACIDS.map((x) => ({ id: x.id, label: x.formula }))} value={id} onChange={setId} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="[HA] / M" value={acid} onChange={setAcid} width="w-20" />
        <Field label="[A⁻] / M" value={salt} onChange={setSalt} width="w-20" />
      </div>
      {ok ? (
        <WorkingLines
          lines={[
            { text: `Henderson: pH = pKa + log([A⁻]/[HA]) = ${pKa.toFixed(2)} + log(${g(A / HA)}) = ${hh.toFixed(2)}` },
            { text: `exact: pH = ${exact.toFixed(2)}`, strong: true },
            { text: Math.abs(hh - exact) < 0.02 ? "they agree: the approximation holds" : `off by ${Math.abs(hh - exact).toFixed(2)}: the acid's own ionisation (or water's) isn't negligible here`, muted: Math.abs(hh - exact) < 0.02 },
          ]}
        />
      ) : (
        <Refusal>Henderson needs both the acid and its salt above zero.</Refusal>
      )}
    </>
  );
}

function SolubilityTool() {
  const [formula, setFormula] = useState("AgCl");
  const [common, setCommon] = useState("0.01");
  const [side, setSide] = useState<"cation" | "anion">("anion");
  const [cat, setCat] = useState("1e-4");
  const [an, setAn] = useState("1e-4");
  const [measured, setMeasured] = useState("1.3e-5");
  const s = SALTS.find((x) => x.formula === formula)!;
  const sol = molarSolubility(s);
  const C = num(common);
  const withCommon = C > 0 ? solubilityWithCommonIon(s, { ion: side, C }) : sol;
  const mix = num(cat) >= 0 && num(an) >= 0 ? afterMixing(s, num(cat), num(an)) : null;
  const ions = `${s.p > 1 ? s.p : ""}${formatFormula(s.cation)} + ${s.q > 1 ? s.q : ""}${formatFormula(s.anion)}`;
  return (
    <>
      <Pills label="Salt" options={SALTS.map((x) => ({ id: x.formula, label: formatFormula(x.formula) }))} value={formula} onChange={setFormula} />
      <WorkingLines
        lines={[
          { text: `${formatFormula(s.formula)}(s) ⇌ ${ions}; Ksp = ${sci(s.Ksp, 1)}` },
          { text: `in water: Ksp = ${term(s.p, "s", s.p)} × ${term(s.q, "s", s.q)} → s = ${sci(sol, 2)} mol L⁻¹`, strong: true },
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Pills
          label="Common ion"
          options={[
            { id: "cation", label: `with ${formatFormula(s.cation)} already` },
            { id: "anion", label: `with ${formatFormula(s.anion)} already` },
          ]}
          value={side}
          onChange={setSide}
        />
        <div className="w-44">
          <Field label="at / M" value={common} onChange={setCommon} width="w-12" />
        </div>
      </div>
      <WorkingLines lines={[{ text: `s = ${sci(withCommon, 2)} mol L⁻¹${C > 0 ? `: ${g(sol / withCommon)} times less soluble` : ""}`, strong: true }]} />
      <p className="pt-1 text-sm font-semibold">Will it precipitate?</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={`[${formatFormula(s.cation)}] / M`} value={cat} onChange={setCat} width="w-24" />
        <Field label={`[${formatFormula(s.anion)}] / M`} value={an} onChange={setAn} width="w-24" />
      </div>
      {mix ? (
        <WorkingLines lines={[{ text: `ionic product = ${sci(mix.Q, 2)} ${mix.precipitates ? ">" : "≤"} Ksp`, strong: true }, { text: mix.precipitates ? `precipitates: ${sci(mix.solid, 2)} mol L⁻¹ of solid, leaving [${formatFormula(s.cation)}] = ${sci(mix.cation, 2)}, [${formatFormula(s.anion)}] = ${sci(mix.anion, 2)}` : "no precipitate" }]} />
      ) : (
        <Refusal>Concentrations can&apos;t be negative.</Refusal>
      )}
      <p className="pt-1 text-sm font-semibold">Ksp from a measured solubility</p>
      <Field label="s / mol L⁻¹" value={measured} onChange={setMeasured} width="w-28" />
      {num(measured) > 0 && <WorkingLines lines={[{ text: `Ksp = ${term(s.p, measured, s.p)} × ${term(s.q, measured, s.q)} = ${sci(kspFromSolubility(s, num(measured)), 2)}`, strong: true }]} />}
    </>
  );
}

/** Unit 6 Toolbox: the lessons' calculators on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={6} note="Everything is solved exactly (no 'x is small' shortcuts) at 298 K unless a temperature is given. Numbers can be typed in e-notation, e.g. 1.8e-5.">
      <T title="Q, K and which way it goes" lesson="6.3">
        <QandK />
      </T>
      <T title="Kp ↔ Kc" lesson="6.3">
        <KpKc />
      </T>
      <T title="pH of any mixture" lesson="6.6">
        <PHCalculator />
      </T>
      <T title="Buffers: Henderson against exact" lesson="6.8">
        <Henderson />
      </T>
      <T title="Ksp, solubility and the common ion" lesson="6.10">
        <SolubilityTool />
      </T>
    </ToolboxPage>
  );
}
