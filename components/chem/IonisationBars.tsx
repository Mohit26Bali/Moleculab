"use client";

import { motion } from "motion/react";
import { round3 } from "@/lib/round";

/**
 * Successive ionisation enthalpies as bars on a zero baseline, one per electron
 * removed, with the big jump marked as "next shell in". Values come from NIST
 * (kJ mol⁻¹); `shown` reveals them one at a time.
 */
export function IonisationBars({ symbol, values, shown, jumpAfter }: { symbol: string; values: number[]; shown: number; jumpAfter?: number }) {
  const W = 340;
  const H = 170;
  const L = 40;
  const B = H - 30;
  const T = 16;
  const max = Math.max(...values) * 1.08;
  const bw = Math.min(30, (W - L - 10) / values.length - 6);
  const step = (W - L - 10) / values.length;
  const Y = (v: number) => round3(B - (v / max) * (B - T));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round((max * f) / 1000) * 1000).filter((v, i, a) => a.indexOf(v) === i);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${symbol}, successive ionisation enthalpies: ${values.slice(0, shown).map((v, i) => `${i + 1}: ${Math.round(v)} kJ mol⁻¹`).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - 6} y1={Y(t)} y2={Y(t)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(t) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
              {t}
            </text>
          </g>
        ))}
        <text x={4} y={T - 4} fontSize={7} fill="#9a9ca3">
          kJ mol⁻¹
        </text>
        {values.map((v, i) => {
          const x = round3(L + i * step + (step - bw) / 2);
          const on = i < shown;
          return (
            <g key={i}>
              <motion.rect x={x} width={round3(bw)} initial={{ y: B, height: 0 }} animate={{ y: on ? Y(v) : B, height: on ? round3(B - Y(v)) : 0 }} rx={2} fill={jumpAfter !== undefined && i >= jumpAfter ? "#f97316" : "#38bdf8"} />
              <text x={round3(x + bw / 2)} y={B + 10} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                {i + 1}
              </text>
              {on && (
                <text x={round3(x + bw / 2)} y={round3(Y(v) - 3)} fontSize={6.5} textAnchor="middle" fill="#ececec">
                  {Math.round(v)}
                </text>
              )}
            </g>
          );
        })}
        {jumpAfter !== undefined && shown > jumpAfter && (
          <g>
            <line x1={round3(L + jumpAfter * step)} x2={round3(L + jumpAfter * step)} y1={T} y2={B} stroke="#ececec" strokeDasharray="3 3" strokeWidth={0.8} />
            <text x={round3(L + jumpAfter * step + 4)} y={T + 8} fontSize={7.5} fill="#ececec">
              next shell in →
            </text>
          </g>
        )}
        <text x={round3((L + W) / 2)} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          electron removed (1st, 2nd, …)
        </text>
      </svg>
    </figure>
  );
}
