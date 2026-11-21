"use client";

import { motion } from "motion/react";
import type { EmpiricalResult } from "@/chem-engine/basic-concepts/composition";
import { atomRadius } from "@/components/chem/molecules";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

export type Phase = "hidden" | "mass" | "moles" | "ratio" | "units" | "molecules";
const ORDER: Phase[] = ["hidden", "mass", "moles", "ratio", "units", "molecules"];
export const reached = (phase: Phase, target: Phase) => ORDER.indexOf(phase) >= ORDER.indexOf(target);

/** Dark text on light element colours (H is white), light text otherwise. */
const ink = (el: string) => (["H", "Cl", "Mg", "Ca", "S"].includes(el) ? "#0e0f11" : "#f8fafc");

function StackedBar({ parts, y, label }: { parts: { element: string; value: number; text: string }[]; y: number; label: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const widths = parts.map((p) => (p.value / total) * 320);
  const starts = widths.map((_, i) => 20 + widths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <g>
      <text x={20} y={y - 6} fontSize={10} fill="#9a9ca3">
        {label}
      </text>
      {parts.map((p, i) => {
        const w = widths[i];
        const x0 = starts[i];
        return (
          <g key={p.element}>
            <motion.rect initial={{ width: 0 }} animate={{ width: Math.max(0, w - 1) }} transition={{ duration: 1 }} x={x0} y={y} height={26} fill={elementColor(p.element)} rx={2} />
            {w > 34 && (
              <text x={x0 + w / 2} y={y + 17} fontSize={10} textAnchor="middle" fill={ink(p.element)} fontWeight={700}>
                {p.element}
              </text>
            )}
            <text x={x0 + Math.max(w, 30) / 2} y={y + 40} fontSize={9} textAnchor="middle" fill="#d0d1d4">
              {p.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** What you'd weigh: a 100 g sample split by mass, and (once converted) by number of atoms. */
export function CompositionSee({ result, name, appearance, phase }: { result: EmpiricalResult; name: string; appearance: string; phase: Phase }) {
  const totalMoles = result.rows.reduce((a, r) => a + r.moles, 0);
  return (
    <figure>
      <svg viewBox="0 0 360 210" className="w-full" role="img" aria-label={`A 100 g sample of ${name}, split by mass${reached(phase, "moles") ? " and by number of atoms" : ""}`}>
        <rect x={20} y={10} width={44} height={50} rx={6} fill={appearance} opacity={0.85} stroke="#d0d1d4" />
        <rect x={28} y={4} width={28} height={8} rx={2} fill="#6c6f76" />
        <text x={74} y={30} fontSize={11} fill="#e5e5e7">
          {reached(phase, "mass") ? "100.00 g sample" : "sample"} of {name}
        </text>
        <text x={74} y={46} fontSize={9} fill="#9a9ca3">
          analysis: {result.rows.map((r) => `${r.element} ${r.percent}%`).join(", ")}
        </text>
        {reached(phase, "mass") && <StackedBar y={92} label="by mass: grams in the 100 g sample" parts={result.rows.map((r) => ({ element: r.element, value: r.grams, text: `${r.grams.toFixed(2)} g` }))} />}
        {reached(phase, "moles") && (
          <StackedBar y={160} label="by number of atoms (moles)" parts={result.rows.map((r) => ({ element: r.element, value: r.moles, text: `${((100 * r.moles) / totalMoles).toFixed(0)} % of atoms` }))} />
        )}
      </svg>
    </figure>
  );
}

/** A multiplier coprime with n, so (i × m) mod n visits every slot once: a deterministic shuffle. */
function coprimeStep(n: number): number {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  return [7, 11, 13, 17, 19].find((m) => gcd(m, n) === 1) ?? 1;
}

/**
 * Particle view. "moles": the atoms, scattered, in their true proportions.
 * "units": they sort into identical empirical-formula units. "molecules":
 * units join, n at a time, into the real molecules.
 */
export function AtomGrouping({ subscripts, formula, units, n, phase }: { subscripts: Record<string, number>; formula: string; units: number; n: number; phase: Phase }) {
  const W = 320;
  const H = 210;
  const perUnit = Object.values(subscripts).reduce((a, b) => a + b, 0);
  const atoms = Array.from({ length: units }, (_, u) => Object.entries(subscripts).flatMap(([el, c]) => Array.from({ length: c }, () => ({ el, unit: u })))).flat();
  const N = atoms.length;
  const step = coprimeStep(N);
  const cols = Math.ceil(Math.sqrt(N * 1.6));
  const rows = Math.ceil(N / cols);

  const molecules = Math.max(1, Math.floor(units / n));
  const unitR = perUnit === 1 ? 0 : 8 + perUnit * 1.6;
  const grouped = reached(phase, "units");
  const joined = phase === "molecules" && n > 1;

  const unitCentre = (u: number) => {
    if (joined) {
      const m = Math.floor(u / n);
      const k = u % n;
      const my = ((m + 0.5) / molecules) * H;
      const gap = unitR * 2 + 20; // ring diameter plus a little air, so neighbouring unit rings don't overlap
      const spread = gap * (n - 1);
      return { x: W / 2 - spread / 2 + k * gap, y: my };
    }
    const c = Math.ceil(Math.sqrt(units));
    const r = Math.ceil(units / c);
    return { x: ((u % c) + 0.5) * (W / c), y: (Math.floor(u / c) + 0.5) * (H / r) };
  };

  const position = (i: number) => {
    const a = atoms[i];
    if (!grouped) {
      const slot = (i * step) % N;
      return { x: round3(((slot % cols) + 0.5) * (W / cols) + ((i * 13) % 9) - 4), y: round3((Math.floor(slot / cols) + 0.5) * (H / rows) + ((i * 7) % 9) - 4) };
    }
    const c = unitCentre(a.unit);
    const k = atoms.slice(0, i).filter((b) => b.unit === a.unit).length;
    const ang = (k / perUnit) * Math.PI * 2 - Math.PI / 2;
    return { x: round3(c.x + unitR * Math.cos(ang)), y: round3(c.y + unitR * Math.sin(ang)) };
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={phase === "hidden" || phase === "mass" ? "Atoms not yet counted" : `${N} atoms ${joined ? `joined into ${molecules} molecules` : grouped ? `grouped into ${units} units of ${formula}` : "in their true proportions"}`}>
        {phase === "hidden" || phase === "mass" ? (
          <text x={W / 2} y={H / 2} fontSize={12} fill="#9a9ca3" textAnchor="middle">
            How many atoms of each? Convert grams to moles to find out.
          </text>
        ) : (
          <>
            {grouped &&
              Array.from({ length: units }, (_, u) => {
                const c = unitCentre(u);
                return <motion.circle key={`u${u}`} r={unitR + 9} fill="none" stroke="#fbbf24" strokeOpacity={0.6} strokeDasharray="3 3" initial={{ opacity: 0, cx: c.x, cy: c.y }} animate={{ opacity: 1, cx: c.x, cy: c.y }} transition={{ duration: 1.2 }} />;
              })}
            {joined &&
              Array.from({ length: molecules }, (_, m) => {
                const first = unitCentre(m * n);
                const last = unitCentre(m * n + n - 1);
                return (
                  <motion.rect
                    key={`m${m}`}
                    x={first.x - unitR - 16}
                    y={first.y - unitR - 16}
                    width={last.x - first.x + 2 * unitR + 32}
                    height={2 * unitR + 32}
                    rx={14}
                    fill="none"
                    stroke="#4ade80"
                    strokeDasharray="5 4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1 }}
                  />
                );
              })}
            {atoms.map((a, i) => {
              const p = position(i);
              return <motion.circle key={i} r={atomRadius(a.el) * 1.35} fill={elementColor(a.el)} stroke="#0e0f11" strokeWidth={0.6} initial={false} animate={{ cx: p.x, cy: p.y }} transition={{ duration: 1.4, ease: "easeInOut", delay: (i % 8) * 0.03 }} />;
            })}
          </>
        )}
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">
        {reached(phase, "moles") && `${N} atoms drawn in their true proportions. `}
        {grouped && !joined && `Yellow rings: ${units} identical units of ${formatFormula(formula)}.`}
        {joined && `Green boxes: molecules, each made of ${n} units.`}
      </p>
      <div className="flex flex-wrap justify-center gap-2 text-[10px] text-foreground-muted">
        {Object.keys(subscripts).map((el) => (
          <span key={el} className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: elementColor(el) }} />
            {el}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The working, one column per step; each column appears when its step is reached. */
export function EmpiricalTable({ result, phase, molecular }: { result: EmpiricalResult; phase: Phase; molecular?: { n: number; empiricalMass: number; formula: string; molarMass: number } }) {
  const k = result.ok ? result.k : null;
  const showK = reached(phase, "units") && k !== null && k > 1;
  return (
    <div className="space-y-2">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-foreground-muted">
          <tr>
            <th className="py-1 pr-2">Element</th>
            <th className="pr-2">Mass %</th>
            {reached(phase, "mass") && <th className="pr-2">g in 100 g</th>}
            {reached(phase, "moles") && <th className="pr-2">÷ atomic mass = mol</th>}
            {reached(phase, "ratio") && <th className="pr-2">÷ smallest</th>}
            {showK && <th className="pr-2">× {k}</th>}
            {reached(phase, "units") && result.ok && <th>In the formula</th>}
          </tr>
        </thead>
        <tbody className="font-mono">
          {result.rows.map((r, i) => (
            <tr key={r.element} className="border-t border-panel-border/50">
              <td className="py-1 pr-2 font-sans font-semibold">{r.element}</td>
              <td className="pr-2">{r.percent}</td>
              {reached(phase, "mass") && <td className="pr-2">{r.grams.toFixed(2)}</td>}
              {reached(phase, "moles") && <td className="pr-2">{r.moles.toFixed(3)}</td>}
              {reached(phase, "ratio") && <td className="pr-2">{r.ratio.toFixed(2)}</td>}
              {showK && result.ok && <td className="pr-2">{result.trials[result.trials.length - 1].scaled[i].toFixed(2)}</td>}
              {reached(phase, "units") && result.ok && <td className="font-bold text-amber-400">{result.subscripts[r.element]}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      {reached(phase, "units") && result.trials.length > 1 && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-mono text-xs">
          {result.trials.map((t) => (
            <span key={t.k} className={`mr-3 ${t.fits ? "text-emerald-400" : "text-foreground-muted"}`}>
              ×{t.k}: {t.scaled.map((x) => x.toFixed(2)).join(" : ")} {t.fits ? "✓" : "✗"}
            </span>
          ))}
        </motion.p>
      )}

      {reached(phase, "units") &&
        (result.ok ? (
          <p className="text-sm">
            Empirical formula: <strong className="font-mono text-lg">{formatFormula(result.formula)}</strong>
          </p>
        ) : (
          <p className="text-sm text-red-400">{result.message}</p>
        ))}

      {phase === "molecules" && molecular && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm">
          n = {molecular.molarMass} ÷ {molecular.empiricalMass.toFixed(2)} = <strong>{molecular.n}</strong> → molecular formula{" "}
          <strong className="font-mono text-lg text-emerald-400">{formatFormula(molecular.formula)}</strong>
        </motion.p>
      )}
      {Math.abs(result.percentTotal - 100) > 0.5 && <p className="text-xs text-amber-400">The percentages add up to {result.percentTotal.toFixed(2)} %, not 100 %: check the data.</p>}
    </div>
  );
}
