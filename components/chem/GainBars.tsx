"use client";

import { motion } from "motion/react";
import { round3 } from "@/lib/round";

export interface GainItem {
  label: string;
  /** kJ mol⁻¹; null when the anion isn't stable (positive, no number). */
  value: number | null;
  estimate?: boolean;
  highlight?: boolean;
}

/**
 * Electron gain enthalpy as bars from a zero line: down for energy released
 * (negative), up for energy needed (positive). Elements with no stable anion get
 * a hatched "> 0" marker, never an invented number.
 */
export function GainBars({ items, shown = items.length, title }: { items: GainItem[]; shown?: number; title: string }) {
  const W = 340;
  const H = 170;
  const L = 40;
  const R = 6;
  const zeroY = 50;
  const down = 105;
  const up = 34;
  const minV = Math.min(-360, ...items.map((i) => i.value ?? 0));
  const maxV = Math.max(120, ...items.map((i) => i.value ?? 0));
  const Y = (v: number) => round3(v < 0 ? zeroY + (v / minV) * down : zeroY - (v / maxV) * up);
  const step = (W - L - R) / items.length;
  const bw = Math.min(26, step - 6);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${title}: ${items.slice(0, shown).map((i) => `${i.label} ${i.value === null ? "positive (no stable anion)" : `${i.value} kJ mol⁻¹`}`).join(", ")}`}>
        <defs>
          <pattern id="gain-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={4} stroke="#f97316" strokeWidth={1.2} />
          </pattern>
        </defs>
        {[-300, -200, -100, 0, 100].filter((t) => t >= minV && t <= maxV).map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? "#9a9ca3" : "#2a2d32"} strokeWidth={t === 0 ? 1 : 0.6} />
            <text x={L - 4} y={Y(t) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
              {t > 0 ? `+${t}` : t === 0 ? "0" : `−${-t}`}
            </text>
          </g>
        ))}
        <text x={4} y={10} fontSize={7} fill="#9a9ca3">
          kJ mol⁻¹ (down = energy released)
        </text>
        {items.map((it, i) => {
          const x = round3(L + i * step + (step - bw) / 2);
          const on = i < shown;
          const v = it.value;
          return (
            <g key={it.label}>
              {on && v !== null && (
                <motion.rect x={x} width={round3(bw)} initial={{ y: zeroY, height: 0 }} animate={{ y: v < 0 ? zeroY : Y(v), height: round3(Math.abs(Y(v) - zeroY)) }} rx={2} fill={v < 0 ? "#38bdf8" : "#f97316"} fillOpacity={it.estimate ? 0.5 : 1} stroke={it.highlight ? "#ececec" : "none"} strokeWidth={1.2} />
              )}
              {on && v === null && <rect x={x} y={zeroY - 18} width={round3(bw)} height={18} fill="url(#gain-hatch)" stroke="#f97316" strokeWidth={0.6} />}
              {on && (
                <text x={round3(x + bw / 2)} y={v !== null && v < 0 ? round3(Y(v) + 9) : round3((v === null ? zeroY - 18 : Y(v)) - 3)} fontSize={6.5} textAnchor="middle" fill="#ececec">
                  {v === null ? "> 0" : `${v > 0 ? "+" : "−"}${Math.abs(v)}${it.estimate ? "*" : ""}`}
                </text>
              )}
              <text x={round3(x + bw / 2)} y={H - 6} fontSize={8} textAnchor="middle" fill={it.highlight ? "#ececec" : "#9a9ca3"} fontWeight={it.highlight ? 700 : 400}>
                {it.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        {title}
        {items.some((i) => i.estimate) ? " · * estimate (NCERT)" : ""}
        {items.some((i) => i.value === null) ? " · > 0: no stable anion, so no measured value" : ""}
      </figcaption>
    </figure>
  );
}

/**
 * The fluorine-versus-chlorine cycle per halide ion, as a waterfall:
 * ½X₂(g) → X(g) (+), → X⁻(g) (Δ_egH), → X⁻(aq) (hydration), and the total.
 */
export function CycleChart({ cycles }: { cycles: { x: string; atomise: number; gain: number; hydrate: number; total: number }[] }) {
  const W = 340;
  const H = 180;
  const top = 20;
  const zeroY = 40;
  const scale = 130 / 900;
  const Y = (v: number) => round3(zeroY - v * scale);
  const colW = (W - 20) / cycles.length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={cycles.map((c) => `${c.x}: atomise +${c.atomise}, gain ${c.gain}, hydrate ${c.hydrate}, total ${c.total} kJ mol⁻¹`).join("; ")}>
        <line x1={10} x2={W - 10} y1={zeroY} y2={zeroY} stroke="#9a9ca3" strokeWidth={0.8} />
        <text x={12} y={zeroY + 10} fontSize={7} fill="#9a9ca3">
          start: ½X₂(g)
        </text>
        {cycles.map((c, k) => {
          const x0 = 30 + k * colW;
          const steps = [
            { label: "½ bond", v: c.atomise, colour: "#f97316" },
            { label: "Δ_egH", v: c.gain, colour: "#38bdf8" },
            { label: "hydration", v: c.hydrate, colour: "#a78bfa" },
          ];
          let level = 0;
          return (
            <g key={c.x}>
              <text x={round3(x0 + colW / 2 - 14)} y={top - 6} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {c.x}
              </text>
              {steps.map((s, i) => {
                const from = level;
                level += s.v;
                const y1 = Y(Math.max(from, level));
                const h = round3(Math.abs(Y(from) - Y(level)));
                const x = round3(x0 + i * 26);
                return (
                  <g key={s.label}>
                    <rect x={x} y={y1} width={20} height={Math.max(1, h)} fill={s.colour} fillOpacity={0.85} rx={2} />
                    <text x={x + 10} y={round3(Math.max(Y(from), Y(level)) + 9)} fontSize={6.5} textAnchor="middle" fill="#ececec">
                      {s.v > 0 ? `+${s.v}` : `−${-s.v}`}
                    </text>
                  </g>
                );
              })}
              <line x1={x0} x2={round3(x0 + 3 * 26 + 22)} y1={Y(c.total)} y2={Y(c.total)} stroke="#ececec" strokeDasharray="3 2" strokeWidth={0.8} />
              <text x={round3(x0 + 3 * 26 + 24)} y={Y(c.total) + 3} fontSize={8} fill="#ececec" fontWeight={700}>
                {`−${-c.total}`}
              </text>
            </g>
          );
        })}
        <text x={W / 2} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          ½ bond (orange) · Δ_egH (blue) · hydration (violet) · total to X⁻(aq), kJ mol⁻¹
        </text>
      </svg>
    </figure>
  );
}
