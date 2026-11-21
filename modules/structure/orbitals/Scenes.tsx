"use client";

import { motion } from "motion/react";
import { seededRng, gaussian } from "@/chem-engine/structure/noise";
import { checkQuantumNumbers, psi, realOrbital, toPm } from "@/chem-engine/structure/orbitals";
import type { ShotResult } from "@/chem-engine/structure/schrodinger";
import { PHASE_COLOUR } from "@/components/chem/OrbitalCloud";
import { round3 } from "@/lib/round";

// ── The shooting chart ──

const SW = 320;
const SH = 180;
const SX0 = 30;
const SX1 = SW - 10;
const SMID = 90;
const SAMP = 70;

/**
 * u(r) = r·R(r) from the trial solution, scaled to its size near the atom.
 * Far out it either runs off the top or bottom (not allowed) or settles (allowed).
 */
export function ShootingChart({ shot, rShowA0, verdict }: { shot: ShotResult; rShowA0: number; verdict: "up" | "down" | "settles" }) {
  const lastIdx = shot.r.findIndex((r) => r > rShowA0);
  const end = lastIdx < 0 ? shot.r.length : lastIdx;
  // Scale by the largest |u| over the first 40 % of the view, so the blow-up shows as running off the chart.
  let scale = 0;
  for (let i = 0; i < end * 0.4; i++) scale = Math.max(scale, Math.abs(shot.u[i]));
  const step = Math.max(1, Math.floor(end / 300));
  const pts: string[] = [];
  for (let i = 0; i < end; i += step) {
    const yv = Math.max(-1.6, Math.min(1.6, shot.u[i] / (scale || 1)));
    pts.push(`${pts.length ? "L" : "M"}${round3(SX0 + (shot.r[i] / rShowA0) * (SX1 - SX0))} ${round3(SMID - yv * (SAMP / 1.6))}`);
  }
  const colour = verdict === "settles" ? "#4ade80" : "#f97316";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${SW} ${SH}`} className="w-full max-w-md" role="img" aria-label={`Trial wave: ${verdict === "settles" ? "settles to zero far away: allowed" : `blows up towards ${verdict === "up" ? "+" : "−"}∞: not allowed`}`}>
        <rect x={SX0} y={SMID - SAMP} width={SX1 - SX0} height={2 * SAMP} fill="none" stroke="#33363b" />
        <line x1={SX0} x2={SX1} y1={SMID} y2={SMID} stroke="#6c6f76" />
        <path d={pts.join(" ")} fill="none" stroke={colour} strokeWidth={2} />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} x={round3(SX0 + f * (SX1 - SX0))} y={SH - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {toPm(f * rShowA0).toFixed(0)}
          </text>
        ))}
        <text x={SX0 - 4} y={SMID + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
          0
        </text>
        <text x={SX1} y={SMID - SAMP - 4} fontSize={8} textAnchor="end" fill="#9a9ca3">
          distance from nucleus (pm) →
        </text>
      </svg>
      <figcaption className="text-center text-[11px]" style={{ color: colour }}>
        {verdict === "settles" ? "ψ settles to zero far from the atom: a real, normalisable state" : `ψ runs off to ${verdict === "up" ? "+∞" : "−∞"}: the total probability would be infinite, so this energy is not allowed`}
      </figcaption>
    </figure>
  );
}

// ── ψ along an axis ──

export function PsiAlongAxis({ n, orbital, axis, extentA0 }: { n: number; orbital: string; axis: "x" | "z"; extentA0: number }) {
  const o = realOrbital(orbital);
  const N = 200;
  const xs = Array.from({ length: N + 1 }, (_, i) => -extentA0 + (2 * extentA0 * i) / N);
  const ys = xs.map((s) => (axis === "z" ? psi(n, o, 0, 0, s) : psi(n, o, s, 0, 0)));
  const max = Math.max(...ys.map(Math.abs));
  const X = (s: number) => round3(20 + ((s + extentA0) / (2 * extentA0)) * 280);
  const Y = (v: number) => round3(70 - (v / max) * 55);
  const d = xs.map((s, i) => `${i ? "L" : "M"}${X(s)} ${Y(ys[i])}`).join(" ");
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 140" className="w-full max-w-md" role="img" aria-label={`ψ along the ${axis} axis: positive on one side, negative on the other, zero at the nucleus`}>
        <line x1={20} x2={300} y1={70} y2={70} stroke="#6c6f76" />
        <line x1={X(0)} x2={X(0)} y1={10} y2={130} stroke="#4b4e54" strokeDasharray="3 3" />
        <path d={`${d} L${X(extentA0)} 70 L${X(-extentA0)} 70 Z`} fill={PHASE_COLOUR.plus} opacity={0.12} />
        <path d={d} fill="none" stroke="#e5e5e7" strokeWidth={2} />
        <text x={X(extentA0 * 0.5)} y={22} fontSize={10} fill={PHASE_COLOUR.plus} textAnchor="middle">
          ψ &gt; 0
        </text>
        <text x={X(-extentA0 * 0.5)} y={128} fontSize={10} fill={PHASE_COLOUR.minus} textAnchor="middle">
          ψ &lt; 0
        </text>
        <text x={X(0) + 4} y={84} fontSize={8} fill="#9a9ca3">
          nucleus: ψ = 0
        </text>
        <text x={300} y={84} fontSize={8} textAnchor="end" fill="#9a9ca3">
          {axis} →
        </text>
      </svg>
    </figure>
  );
}

// ── Quantum-number sets ──

export function QuantumSets({ sets, shown }: { sets: [number, number, number][]; shown: boolean }) {
  return (
    <ul className="w-full space-y-1 text-sm">
      {sets.map((s) => {
        const r = checkQuantumNumbers(...s);
        return (
          <li key={s.join()} className="flex flex-wrap items-baseline gap-2 rounded border border-panel-border px-2 py-1">
            <span className="font-mono">
              n = {s[0]}, l = {s[1]}, m_l = {s[2]}
            </span>
            {shown && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={r.ok ? "text-green-400" : "text-red-400"}>{r.ok ? `✓ a ${r.name} orbital` : `✗ ${r.reason}`}</motion.span>}
          </li>
        );
      })}
    </ul>
  );
}

// ── Stern–Gerlach ──

const HITS = (() => {
  const rng = seededRng(1922);
  return Array.from({ length: 260 }, () => {
    const up = rng() < 0.5;
    return { x: 270 + gaussian(rng) * 4, y: (up ? 52 : 108) + gaussian(rng) * 4 };
  });
})();

export function SternGerlachSee({ progress, showClassical }: { progress: number; showClassical: boolean }) {
  const shown = HITS.slice(0, Math.round(progress * HITS.length));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 160" className="w-full max-w-md" role="img" aria-label={`Stern–Gerlach: ${shown.length} silver atoms arrived${progress >= 1 ? ", in two spots" : ""}`}>
        <rect x={6} y={68} width={34} height={24} rx={3} fill="#4b4e54" />
        <text x={23} y={104} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          oven (Ag)
        </text>
        <line x1={40} y1={80} x2={110} y2={80} stroke="#d0d1d4" strokeDasharray="2 3" />
        <path d="M120 40 L190 40 L190 64 L155 74 L120 64 Z" fill="#ef4444" opacity={0.7} />
        <text x={155} y={54} fontSize={9} textAnchor="middle" fill="#fff">
          N
        </text>
        <rect x={120} y={98} width={70} height={22} fill="#3b82f6" opacity={0.7} />
        <text x={155} y={113} fontSize={9} textAnchor="middle" fill="#fff">
          S
        </text>
        <rect x={262} y={20} width={16} height={120} fill="#0e0f11" stroke="#4b4e54" />
        <text x={270} y={152} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          screen
        </text>
        {showClassical && <rect x={266} y={46} width={8} height={68} fill="#9a9ca3" opacity={0.18} />}
        {showClassical && (
          <text x={244} y={84} fontSize={7} textAnchor="end" fill="#9a9ca3">
            classical: a smear
          </text>
        )}
        {shown.map((h, i) => (
          <circle key={i} cx={round3(h.x)} cy={round3(h.y)} r={1.4} fill={h.y < 80 ? PHASE_COLOUR.plus : PHASE_COLOUR.minus} />
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Measured (simulated, with noise): each dot is one silver atom</figcaption>
    </figure>
  );
}
