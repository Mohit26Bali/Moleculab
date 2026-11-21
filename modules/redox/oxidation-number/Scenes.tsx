"use client";

import { useId } from "react";
import type { StateColour } from "@/chem-data/redox";
import { formatON, fracValue, onOf, oxidationNumbers } from "@/chem-engine/redox/oxidationNumber";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

const chip = (v: number) => (v > 0 ? "border-orange-400/60 bg-orange-400/10 text-orange-200" : v < 0 ? "border-sky-400/60 bg-sky-400/10 text-sky-200" : "border-panel-border text-foreground-muted");

/** A formula, large, with each element's oxidation number (and the rule that set it) underneath. */
export function FormulaON({ formula, reveal = true, highlight }: { formula: string; reveal?: boolean; highlight?: string }) {
  let r: ReturnType<typeof oxidationNumbers> | null = null;
  try {
    r = oxidationNumbers(formula);
  } catch {
    r = null;
  }
  if (!r) return <p className="text-sm text-amber-300">Can&apos;t read “{formula}”. Try e.g. KMnO4, Cr2O7^2-, Fe3O4.</p>;
  return (
    <figure className="flex w-full flex-col items-center gap-2" aria-label={`${formatFormula(formula)}: ${r.elements.map((e) => `${e.element} ${reveal ? formatON(e.on) : "?"}`).join(", ")}`}>
      <div className="font-mono text-3xl tracking-wide">{formatFormula(formula)}</div>
      <div className="flex flex-wrap justify-center gap-2">
        {r.elements.map((e) => (
          <div key={e.element} className={`rounded-lg border px-2.5 py-1 text-center ${reveal ? chip(fracValue(e.on)) : "border-panel-border"} ${highlight === e.element ? "ring-2 ring-amber-300" : ""}`}>
            <div className="text-lg font-semibold">
              {e.element} <span className="font-mono">{reveal ? formatON(e.on) : "?"}</span>
            </div>
            <div className="max-w-[11rem] text-[10px] leading-tight text-foreground-muted">{reveal ? e.rule : `${e.count} atom${e.count === 1 ? "" : "s"}`}</div>
          </div>
        ))}
      </div>
    </figure>
  );
}

/** One element's oxidation states on a vertical number line, each with its colour; `current` marks one. */
export function ONLadder({ element, states, current }: { element: string; states: StateColour[]; current?: string }) {
  const ons = states.map((s) => ({ ...s, v: fracValue(onOf(s.species, element)) }));
  const hi = Math.max(...ons.map((s) => s.v));
  const lo = Math.min(0, ...ons.map((s) => s.v));
  const W = 320;
  const T = 16;
  const B = 190;
  const Y = (v: number) => round3(B - ((v - lo) / Math.max(1, hi - lo)) * (B - T));
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${B + 16}`} className="w-full max-w-sm" role="img" aria-label={`Oxidation states of ${element}: ${ons.map((s) => `${formatFormula(s.species)} ${formatON(onOf(s.species, element))} ${s.name}`).join("; ")}`}>
        <line x1={60} x2={60} y1={T} y2={B} stroke="#6c6f76" strokeWidth={2} />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={56} x2={64} y1={Y(v)} y2={Y(v)} stroke="#6c6f76" />
            <text x={50} y={Y(v) + 3} fontSize={8.5} textAnchor="end" fill="#9a9ca3">
              {v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0"}
            </text>
          </g>
        ))}
        <text x={14} y={(T + B) / 2} fontSize={8} fill="#9a9ca3" textAnchor="middle" transform={`rotate(-90 14 ${(T + B) / 2})`}>
          oxidation number of {element}
        </text>
        {ons.map((s) => {
          const on = current === s.species;
          return (
            <g key={s.species}>
              <line x1={64} x2={90} y1={Y(s.v)} y2={Y(s.v)} stroke={on ? "#facc15" : "#3a3c42"} strokeWidth={on ? 2 : 1} />
              <rect x={92} y={Y(s.v) - 9} width={18} height={18} rx={s.solid ? 2 : 9} fill={s.colour} stroke={on ? "#facc15" : "#6c6f76"} strokeWidth={on ? 2 : 0.8} />
              <text x={118} y={Y(s.v) + 4} fontSize={10} fill={on ? "#facc15" : "#ececec"} fontWeight={on ? 700 : 400}>
                {formatFormula(s.species)}
              </text>
              <text x={190} y={Y(s.v) + 4} fontSize={8.5} fill="#9a9ca3">
                {s.name}
              </text>
            </g>
          );
        })}
        <text x={300} y={B + 13} fontSize={7.5} textAnchor="end" fill="#fb923c">
          ↓ each step down is a reduction
        </text>
      </svg>
    </figure>
  );
}

/** A conical flask of coloured solution, with an optional brown precipitate (MnO₂). */
export function Flask({ colour, opacity = 0.75, precipitate = 0, label }: { colour: string | null; opacity?: number; precipitate?: number; label: string }) {
  const clip = `flask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 200 170" className="w-full max-w-[14rem]" role="img" aria-label={`${label}${precipitate > 0.1 ? ", with a brown precipitate" : ""}`}>
        <defs>
          <clipPath id={clip}>
            <path d="M84 20 L84 60 L40 140 Q36 150 46 150 L154 150 Q164 150 160 140 L116 60 L116 20 Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect x={30} y={80} width={140} height={75} fill={colour ?? "#cfe3ff"} fillOpacity={colour ? opacity : 0.12} style={{ transition: "fill 500ms ease, fill-opacity 500ms ease" }} />
          {precipitate > 0 && <rect x={30} y={round3(150 - 16 * precipitate)} width={140} height={round3(16 * precipitate)} fill="#78350f" />}
        </g>
        <path d="M84 20 L84 60 L40 140 Q36 150 46 150 L154 150 Q164 150 160 140 L116 60 L116 20" fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <text x={100} y={166} fontSize={9} textAnchor="middle" fill="#ececec">
          {label}
        </text>
      </svg>
    </figure>
  );
}
