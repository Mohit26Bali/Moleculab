"use client";

import { useState } from "react";
import { ELECTRON_GAIN_KJ } from "@/chem-data/electronGain";
import { NCERT_PAULING, PAULING } from "@/chem-data/electronegativity";
import { FIRST_IONISATION_EV } from "@/chem-data/ionisation";
import { COVALENT_RADIUS_PM, IONIC_RADIUS_PM, NCERT_ATOMIC_RADIUS_PM, VAN_DER_WAALS_RADIUS_PM } from "@/chem-data/radii";
import { CLEMENTI_ZEFF } from "@/chem-data/zeffClementi";
import { allredRochowPull, mullikenEv } from "@/chem-engine/periodic/electronGain";
import { evToKJ } from "@/chem-engine/periodic/ionisation";
import { permanentName, systematicName, systematicSymbol } from "@/chem-engine/periodic/nomenclature";
import { outermostGroup, slater, slaterSize, slaterWorking } from "@/chem-engine/periodic/slater";
import { ELEMENTS, groundState, massLabel } from "@/chem-engine/periodic/table";
import { RADIUS_KIND_LABEL, orderByRadius, type RadiusKind } from "@/chem-engine/periodic/trends";
import { otherFormulas, oxidationRange, typicalFormula, typicalValence } from "@/chem-engine/periodic/valence";
import { coreNotation } from "@/chem-engine/structure/configuration";
import { Field, Pills, Refusal, Tool, ToolboxPage, inputClass } from "@/components/toolbox/ToolboxPage";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";

const T = (props: { title: string; lesson: string; children: React.ReactNode }) => <Tool base="periodic" {...props} />;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function ElementSelect({ value, onChange, label = "Element", maxZ = 118 }: { value: number; onChange: (Z: number) => void; label?: string; maxZ?: number }) {
  return (
    <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={`${inputClass} w-auto`} aria-label={label}>
      {ELEMENTS.filter((e) => e.Z <= maxZ).map((e) => (
        <option key={e.Z} value={e.Z}>
          {e.Z} {e.symbol} {e.name}
        </option>
      ))}
    </select>
  );
}

function PropertyLookup() {
  const [Z, setZ] = useState(17);
  const e = ELEMENTS[Z - 1];
  const s = e.symbol;
  const ie = FIRST_IONISATION_EV[s];
  const eg = ELECTRON_GAIN_KJ[s];
  const ncertR = NCERT_ATOMIC_RADIUS_PM[s];
  const ions = IONIC_RADIUS_PM.filter((i) => i.id.replace(/\d*[+-]$/, "") === s);
  const none = "no data in the tables";
  let mulliken: string | null = null;
  let allred: string | null = null;
  try {
    mulliken = `${mullikenEv(s).toFixed(2)} eV (Mulliken, (IE + EA)/2)`;
  } catch {
    mulliken = null;
  }
  try {
    allred = `${allredRochowPull(s).toFixed(2)} (Allred–Rochow pull, Z_eff/r²)`;
  } catch {
    allred = null;
  }
  return (
    <>
      <ElementSelect value={Z} onChange={setZ} />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <tbody>
            {(
              [
                ["Name", `${e.name} (${e.symbol}), Z = ${e.Z}, A_r ${massLabel(e)}`],
                ["Place", `period ${e.period}, ${e.group ? `group ${e.group}` : "f-block (no group number)"}, ${e.block}-block; ${e.character}, ${e.state} at 25 °C`],
                ["Configuration", coreNotation(groundState(Z))],
                ["Atomic radius (NCERT)", ncertR ? `${ncertR.pm} pm (${ncertR.kind})` : none],
                ["Covalent radius", COVALENT_RADIUS_PM[s] ? `${COVALENT_RADIUS_PM[s]} pm (Cordero 2008)` : none],
                ["van der Waals radius", VAN_DER_WAALS_RADIUS_PM[s] ? `${VAN_DER_WAALS_RADIUS_PM[s]} pm` : none],
                ["Ionic radius", ions.length ? ions.map((i) => `${formatFormula(i.id.replace(/(\d*)([+-])$/, "^$1$2"))} ${i.pm} pm`).join(", ") : none],
                ["First ionisation", ie ? `${ie.ev.toFixed(3)} eV = ${evToKJ(ie.ev).toFixed(0)} kJ mol⁻¹ (NIST, ${ie.ref})` : none],
                ["Electron gain ΔegH", eg ? (eg.value !== undefined ? `${eg.value} kJ mol⁻¹ (${eg.source === "ncert" ? "NCERT Table 3.7" : eg.source === "estimate" ? "NCERT Table 3.7; an estimate, as no stable anion exists to measure" : "measured"})` : `positive (${eg.source}): the anion is unstable`) : none],
                ["Electronegativity", PAULING[s] !== undefined ? `${PAULING[s]} (Pauling, revised)${NCERT_PAULING[s] !== undefined ? `; NCERT prints ${NCERT_PAULING[s]}` : ""}` : "none (no compounds to measure)"],
                ["Other scales", [mulliken, allred].filter(Boolean).join("; ") || none],
                ["Z_eff (Clementi)", CLEMENTI_ZEFF[s] ? `${CLEMENTI_ZEFF[s].zeff} for ${CLEMENTI_ZEFF[s].orbital} (Hartree–Fock, calculated)` : none],
              ] as const
            ).map(([k, v]) => (
              <tr key={k} className="border-t border-panel-border align-top">
                <td className="w-40 py-1 pr-2 text-foreground-muted">{k}</td>
                <td className={v === none ? "text-foreground-muted" : ""}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

type OrderProp = RadiusKind | "ie" | "en" | "eg";
const PROPS: { id: OrderProp; label: string }[] = [
  { id: "ncert", label: "atomic radius (NCERT)" },
  { id: "covalent", label: "covalent radius" },
  { id: "vanDerWaals", label: "van der Waals radius" },
  { id: "ionic", label: "ionic radius" },
  { id: "ie", label: "first ionisation" },
  { id: "en", label: "electronegativity" },
  { id: "eg", label: "electron gain (most negative first)" },
];

function ArrangeInOrder() {
  const [text, setText] = useState("Na+, Mg2+, Al3+, F-, O2-");
  const [prop, setProp] = useState<OrderProp>("ionic");
  const ids = text
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    if (ids.length < 2) throw new Error("Give at least two species, separated by commas.");
    if (prop === "ncert" || prop === "covalent" || prop === "vanDerWaals" || prop === "ionic") {
      const r = orderByRadius(ids, prop);
      if (!r.ok) throw new Error(r.reason);
      lines = [{ text: r.order.map((o) => `${o.id} (${o.pm})`).join(" > "), strong: true }, ...r.steps.map((st) => ({ text: `${st.big} > ${st.small}: ${st.reason}` })), { text: `${RADIUS_KIND_LABEL[prop]}, pm`, muted: true }];
    } else {
      const val = (id: string): number => {
        if (/[+-]$/.test(id)) throw new Error(`${id}: this property is tabulated for neutral atoms only.`);
        if (prop === "ie") {
          const v = FIRST_IONISATION_EV[id];
          if (!v) throw new Error(`No first ionisation energy for ${id} in the table (H to Ba).`);
          return evToKJ(v.ev);
        }
        if (prop === "en") {
          if (PAULING[id] === undefined) throw new Error(`No electronegativity for ${id}.`);
          return PAULING[id];
        }
        const g = ELECTRON_GAIN_KJ[id];
        if (!g) throw new Error(`No electron gain enthalpy for ${id}.`);
        return g.value ?? 50;
      };
      const rows = ids.map((id) => ({ id, v: val(id) })).sort((a, b) => (prop === "eg" ? a.v - b.v : b.v - a.v));
      const fmt = (r: { id: string; v: number }) => (prop === "eg" && ELECTRON_GAIN_KJ[r.id].value === undefined ? `${r.id} (positive)` : `${r.id} (${prop === "en" ? r.v : r.v.toFixed(0)})`);
      lines = [{ text: rows.map(fmt).join(" > "), strong: true }, { text: prop === "ie" ? "kJ mol⁻¹, from NIST data" : prop === "en" ? "Pauling scale (revised values)" : "kJ mol⁻¹; positive values (the atom resists an extra electron) last", muted: true }];
    }
  } catch (e) {
    error = message(e);
  }
  return (
    <>
      <Field label="Species" value={text} onChange={setText} mono />
      <Pills label="Property" options={PROPS} value={prop} onChange={setProp} />
      {error ? <Refusal>{error}</Refusal> : <WorkingLines lines={lines} />}
    </>
  );
}

function NameGenerator() {
  const [z, setZ] = useState("120");
  const Z = Math.round(Number(z));
  const ok = Z >= 101 && Z <= 999;
  const perm = ok ? permanentName(Z) : null;
  return (
    <>
      <Field label="Z (101–999)" value={z} onChange={setZ} width="w-28" />
      {ok ? (
        <WorkingLines
          lines={[
            { text: `${systematicName(Z)} (${systematicSymbol(Z)})`, strong: true },
            { text: `digits ${String(Z).split("").join("-")} → nil 0, un 1, bi 2, tri 3, quad 4, pent 5, hex 6, sept 7, oct 8, enn 9, + ium` },
            { text: perm ? `permanent IUPAC name: ${perm.name} (${perm.symbol})` : "no permanent name yet", muted: !perm },
          ]}
        />
      ) : (
        <Refusal>IUPAC&apos;s temporary names are for Z above 100.</Refusal>
      )}
    </>
  );
}

const MAIN = ELEMENTS.filter((e) => e.Z <= 56 && e.group !== null && (e.group <= 2 || e.group >= 13));

function FormulaPredictor() {
  const [a, setA] = useState("Al");
  const [b, setB] = useState("O");
  let lines: { text: string; strong?: boolean; muted?: boolean }[] = [];
  let error = "";
  try {
    const r = typicalFormula(a, b);
    const others = otherFormulas(a, b);
    const range = (s: string) => {
      try {
        const x = oxidationRange(s);
        return x.max === 0 ? `${s}: only ${x.min} (nothing is more electronegative)` : `${s}: oxidation states from +${x.max} down to ${x.min === 0 ? "0 (a metal forms no anions)" : x.min}`;
      } catch {
        return null;
      }
    };
    lines = [
      { text: `valence: ${a} ${typicalValence(a)}, ${b} ${typicalValence(b)}` },
      { text: r.working },
      { text: formatFormula(r.formula), strong: true },
      ...(others.length ? [{ text: `also common: ${others.map(formatFormula).join(", ")}` }] : []),
      ...[range(a), range(b)].filter((x): x is string => !!x).map((text) => ({ text, muted: true })),
    ];
  } catch (e) {
    error = message(e);
  }
  const sel = (label: string, v: string, set: (s: string) => void) => (
    <select value={v} onChange={(e) => set(e.target.value)} className={`${inputClass} w-auto`} aria-label={label}>
      {MAIN.map((e) => (
        <option key={e.symbol} value={e.symbol}>
          {e.symbol} {e.name}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {sel("First element", a, setA)}
        <span className="text-foreground-muted">with</span>
        {sel("Second element", b, setB)}
      </div>
      {error ? <Refusal>{error}</Refusal> : <WorkingLines lines={lines} />}
    </>
  );
}

function SlaterTool() {
  const [Z, setZ] = useState(19);
  const c = groundState(Z);
  const r = slater(Z, c);
  const s = ELEMENTS[Z - 1].symbol;
  const cr = CLEMENTI_ZEFF[s];
  return (
    <>
      <ElementSelect value={Z} onChange={setZ} maxZ={86} />
      <WorkingLines
        lines={[
          { text: `${coreNotation(c)}; the electron removed first is in the ${outermostGroup(c).label} group` },
          ...r.terms.map((t) => ({ text: `${t.label}: ${t.count} × ${t.each.toFixed(2)} = ${(t.count * t.each).toFixed(2)}` })),
          { text: `σ = ${r.sigma.toFixed(2)}; Z_eff = ${slaterWorking(r)}`, strong: true },
          { text: `size proxy n*²/Z_eff = ${r.nStar}² / ${r.zeff.toFixed(2)} = ${slaterSize(r).toFixed(2)}` },
          { text: cr ? `Clementi–Raimondi (Hartree–Fock, ${cr.orbital}): ${cr.zeff}` : "no Clementi–Raimondi value in the table", muted: !cr },
        ]}
      />
    </>
  );
}

/** Unit 3 Toolbox: the lessons' tools on one page, for revision. */
export function Toolbox() {
  return (
    <ToolboxPage unit={3} note="Every value says where it comes from; radii of different kinds are never mixed in one series. Ions are written Na+, Mg2+, O2-.">
      <T title="Property lookup" lesson="3.3">
        <PropertyLookup />
      </T>
      <T title="Arrange in order" lesson="3.3">
        <ArrangeInOrder />
      </T>
      <T title="Names of new elements" lesson="3.2">
        <NameGenerator />
      </T>
      <T title="Typical formula" lesson="3.6">
        <FormulaPredictor />
      </T>
      <T title="Z_eff by Slater's rules" lesson="3.3">
        <SlaterTool />
      </T>
    </ToolboxPage>
  );
}
