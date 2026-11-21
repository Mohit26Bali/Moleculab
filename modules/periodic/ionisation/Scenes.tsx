"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { round3 } from "@/lib/round";

/** A one-shot animation clock: start() runs t from 0 to 1 over `ms`. */
export function useRun(ms: number) {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  // Bumped on every start, so restarting mid-run re-triggers the effect.
  const [runId, setRunId] = useState(0);
  const frame = useRef(0);
  const start = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setT(0);
    setRunning(true);
    setRunId((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!running) return;
    const t0 = performance.now();
    const loop = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - t0) / ms));
      setT(x);
      if (x < 1) frame.current = requestAnimationFrame(loop);
      else setRunning(false);
    };
    frame.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame.current);
  }, [running, ms, runId]);
  return { t, running, start };
}

/**
 * A photoelectron spectrum: one peak per subshell, height ∝ electrons in it,
 * binding energy on a log axis (decreasing to the right, as PES is usually drawn).
 */
export function PesSpectrum({ peaks, shown }: { peaks: { subshell: string; mj: number; electrons: number }[]; shown: number }) {
  const W = 340;
  const H = 160;
  const L = 20;
  const R = 320;
  const B = 128;
  const lo = Math.log10(1);
  const hi = Math.log10(150);
  const X = (mj: number) => round3(R - ((Math.log10(mj) - lo) / (hi - lo)) * (R - L));
  const maxE = Math.max(...peaks.map((p) => p.electrons));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Photoelectron spectrum: ${peaks.slice(0, shown).map((p) => `${p.subshell} at ${p.mj} MJ/mol, ${p.electrons} electrons`).join("; ")}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        {[1, 10, 100].map((m) => (
          <text key={m} x={X(m)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {m}
          </text>
        ))}
        <text x={(L + R) / 2} y={B + 24} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          binding energy, MJ mol⁻¹ (log scale; higher to the left)
        </text>
        {peaks.slice(0, shown).map((p) => {
          const h = (p.electrons / maxE) * 90;
          const x = X(p.mj);
          return (
            <g key={p.subshell}>
              <motion.path initial={{ opacity: 0 }} animate={{ opacity: 1 }} d={`M${round3(x - 10)} ${B} Q${x} ${round3(B - h * 2)} ${round3(x + 10)} ${B} Z`} fill="#38bdf8" fillOpacity={0.6} stroke="#38bdf8" />
              <text x={x} y={round3(B - h - 6)} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {p.subshell}
              </text>
              <text x={x} y={round3(B - h + 6)} fontSize={7} textAnchor="middle" fill="#0e0f11" fontWeight={700}>
                {p.electrons}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
