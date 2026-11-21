"use client";

import { motion } from "motion/react";
import { PARTICLE_MASS_U } from "@/chem-data/isotopes";
import { molarMassWorking } from "@/chem-engine/basic-concepts/formula";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { C12_PARTS, H1_MASS, H_AVERAGE } from "./lessonScript";
import { round3 } from "@/lib/round";

const P = "#dc2626";
const N = "#9a9ca3";
const E = "#3b82f6";

// ── Hydrogen: what you see (a high-precision mass scale) ──

export function PrecisionScale({ done }: { done: boolean }) {
  const lo = 0.995;
  const hi = 1.015;
  const x = (m: number) => 30 + ((m - lo) / (hi - lo)) * 340;
  return (
    <figure>
      <svg viewBox="0 0 400 150" className="w-full" role="img" aria-label="High-precision mass scale around 1 u">
        <line x1={20} x2={380} y1={100} y2={100} stroke="#d0d1d4" strokeWidth={2} />
        {[0.995, 1.0, 1.005, 1.01, 1.015].map((m) => (
          <g key={m}>
            <line x1={x(m)} x2={x(m)} y1={96} y2={106} stroke="#9a9ca3" />
            <text x={x(m)} y={120} fontSize={10} fill="#9a9ca3" textAnchor="middle">
              {m.toFixed(3)}
            </text>
          </g>
        ))}
        <line x1={x(1)} x2={x(1)} y1={30} y2={100} stroke="#f8fafc" strokeDasharray="4 3" />
        <text x={x(1)} y={22} fontSize={10} fill="#f8fafc" textAnchor="middle">
          1 u = ¹⁄₁₂ of a ¹²C atom
        </text>
        {done && (
          <motion.g initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <rect x={x(H1_MASS) - 5} y={44} width={10} height={56} fill="#38bdf8" />
            <text x={x(H1_MASS) + 10} y={52} fontSize={11} fill="#38bdf8">
              ¹H lands at {H1_MASS.toFixed(5)} u
            </text>
          </motion.g>
        )}
        <text x={380} y={142} fontSize={9} fill="#6c6f76" textAnchor="end">
          high-resolution mass spectrometer, zoomed to 0.995–1.015 u
        </text>
      </svg>
    </figure>
  );
}

// ── Hydrogen: particles (building atoms from their parts) ──

function Parts({ p, n, e, assembled, x0 }: { p: number; n: number; e: number; assembled: boolean; x0: number }) {
  const parts = [...Array(p).fill("p"), ...Array(n).fill("n")] as ("p" | "n")[];
  return (
    <g>
      {parts.map((k, i) => {
        const loose = { x: x0 + (i % 6) * 14 - 35, y: 18 + Math.floor(i / 6) * 14 };
        const d = 3.6 * Math.sqrt(i + 0.5);
        const packed = { x: round3(x0 + d * Math.cos(i * 2.39996)), y: round3(58 + d * Math.sin(i * 2.39996)) };
        const at = assembled ? packed : loose;
        return <motion.circle key={`${k}${i}`} r={4} fill={k === "p" ? P : N} stroke="#0e0f11" strokeWidth={0.5} initial={false} animate={{ cx: at.x, cy: at.y }} transition={{ duration: 1.4, delay: i * 0.03 }} />;
      })}
      {Array.from({ length: e }, (_, i) => {
        const loose = { x: x0 + (i % 6) * 14 - 35, y: 18 + (Math.ceil(parts.length / 6) + 0.5) * 14 };
        const a = (i / e) * Math.PI * 2;
        const orbit = { x: round3(x0 + 32 * Math.cos(a)), y: round3(58 + 32 * Math.sin(a)) };
        const at = assembled ? orbit : loose;
        return <motion.circle key={`e${i}`} r={2.2} fill={E} initial={false} animate={{ cx: at.x, cy: at.y }} transition={{ duration: 1.4, delay: 0.3 + i * 0.03 }} />;
      })}
      {assembled && e > 0 && <circle cx={x0} cy={58} r={32} fill="none" stroke={E} strokeOpacity={0.25} strokeDasharray="2 3" />}
    </g>
  );
}

export function PartsLens({ done }: { done: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 320 140" className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label="Building a carbon-12 atom and a hydrogen-1 atom from protons, neutrons and electrons">
        <Parts p={6} n={6} e={6} assembled={done} x0={95} />
        <Parts p={1} n={0} e={1} assembled={done} x0={245} />
        <text x={95} y={130} fontSize={10} fill="#e5e5e7" textAnchor="middle">
          {done ? "¹²C atom: exactly 12 u" : `6 p + 6 n + 6 e = ${C12_PARTS.toFixed(4)} u`}
        </text>
        <text x={245} y={130} fontSize={10} fill="#e5e5e7" textAnchor="middle">
          {done ? `¹H atom: ${H1_MASS.toFixed(5)} u` : `1 p + 1 e = ${H1_MASS.toFixed(5)} u`}
        </text>
        {done && (
          <motion.text x={95} y={12} fontSize={10} fill="#fbbf24" textAnchor="middle" initial={{ opacity: 0, y: 24 }} animate={{ opacity: [0, 1, 1, 0.7], y: 12 }} transition={{ duration: 2, delay: 1 }}>
            −{(C12_PARTS - 12).toFixed(4)} u released as energy
          </motion.text>
        )}
      </svg>
      <p className="text-[10px] text-foreground-muted">
        <span style={{ color: P }}>●</span> proton {PARTICLE_MASS_U.proton.toFixed(5)} u · <span style={{ color: N }}>●</span> neutron {PARTICLE_MASS_U.neutron.toFixed(5)} u · <span style={{ color: E }}>●</span> electron {PARTICLE_MASS_U.electron.toFixed(5)} u
      </p>
    </div>
  );
}

export function HydrogenLedger({ done }: { done: boolean }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs text-foreground-muted">
        <tr>
          <th className="py-1 pr-3">Atom</th>
          <th className="pr-3">Its parts, weighed separately</th>
          <th className="pr-3">The atom</th>
          <th>Difference</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        <tr className="border-t border-panel-border/50">
          <td className="py-1 pr-3 font-sans">¹²C</td>
          <td className="pr-3">{C12_PARTS.toFixed(4)} u</td>
          <td className="pr-3">12.0000 u <span className="font-sans text-xs text-foreground-muted">(by definition)</span></td>
          <td className="text-amber-400">{done ? `−${(C12_PARTS - 12).toFixed(4)} u` : "?"}</td>
        </tr>
        <tr className="border-t border-panel-border/50">
          <td className="py-1 pr-3 font-sans">¹H</td>
          <td className="pr-3">{H1_MASS.toFixed(5)} u</td>
          <td className="pr-3">{done ? `${H1_MASS.toFixed(5)} u` : "?"}</td>
          <td>{done ? "≈ 0 (no nucleus to bind)" : "?"}</td>
        </tr>
        <tr className="border-t border-panel-border/50">
          <td className="py-1 pr-3 font-sans">H (natural)</td>
          <td className="pr-3 font-sans text-xs text-foreground-muted">mostly ¹H, a trace of ²H</td>
          <td className="pr-3">{done ? `${H_AVERAGE.toFixed(5)} u` : "?"}</td>
          <td className="font-sans text-xs text-foreground-muted">{done ? "the table's 1.008" : ""}</td>
        </tr>
      </tbody>
    </table>
  );
}

// ── Salt ──

export function SaltSee() {
  const cubes = [
    [40, 70],
    [70, 60],
    [56, 88],
    [92, 84],
    [120, 72],
  ];
  return (
    <figure>
      <svg viewBox="0 0 320 140" className="w-full" role="img" aria-label="Salt crystals and a drop of water">
        <ellipse cx={85} cy={110} rx={75} ry={10} fill="#33363b" />
        {cubes.map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y} l14 -7 l14 7 l0 16 l-14 7 l-14 -7 Z`} fill="#f8fafc" opacity={0.9} stroke="#d0d1d4" />
            <path d={`M${x} ${y} l14 7 l14 -7 M${x + 14} ${y + 7} l0 16`} fill="none" stroke="#d0d1d4" />
          </g>
        ))}
        <text x={85} y={134} fontSize={10} fill="#9a9ca3" textAnchor="middle">
          salt crystals (cubic)
        </text>
        <path d="M245 40 Q270 80 270 92 A25 25 0 0 1 220 92 Q220 80 245 40 Z" fill="#7dd3fc" opacity={0.5} />
        <text x={245} y={134} fontSize={10} fill="#9a9ca3" textAnchor="middle">
          a drop of water
        </text>
      </svg>
    </figure>
  );
}

export function LatticeLens({ done }: { done: boolean }) {
  const cols = 6;
  const rows = 5;
  const s = 22;
  const ox = 22;
  const oy = 26;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 330 160" className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={done ? "A lattice of alternating sodium and chloride ions, beside separate water molecules" : "Salt crystal, before zooming in"}>
        <motion.g initial={false} animate={{ opacity: done ? 1 : 0.15, scale: done ? 1 : 0.5 }} transition={{ duration: 1.2 }} style={{ transformOrigin: "80px 80px" }}>
          {Array.from({ length: rows * cols }, (_, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            const na = (r + c) % 2 === 0;
            return (
              <g key={i}>
                <circle cx={ox + c * s} cy={oy + r * s} r={na ? 6 : 8.5} fill={elementColor(na ? "Na" : "Cl")} stroke="#0e0f11" strokeWidth={0.6} />
                <text x={ox + c * s} y={oy + r * s + 3} fontSize={8} textAnchor="middle" fill="#0e0f11" fontWeight={700}>
                  {na ? "+" : "−"}
                </text>
              </g>
            );
          })}
          {done && <rect x={ox + 2 * s - 9} y={oy + 2 * s - 11} width={s + 20} height={22} rx={4} fill="none" stroke="#fbbf24" strokeDasharray="4 3" />}
          {done && (
            <text x={6} y={oy + rows * s + 4} fontSize={9} fill="#fbbf24">
              dashed box: one formula unit, Na⁺Cl⁻ (not a molecule)
            </text>
          )}
        </motion.g>
        {done &&
          [0, 1, 2].map((k) => (
            <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 + k * 0.15 }}>
              <rect x={222} y={18 + k * 42} width={46} height={32} rx={5} fill="none" stroke="#4b4e54" strokeDasharray="3 3" />
              <circle cx={245} cy={32 + k * 42} r={7} fill={elementColor("O")} />
              <circle cx={235} cy={40 + k * 42} r={4} fill={elementColor("H")} />
              <circle cx={255} cy={40 + k * 42} r={4} fill={elementColor("H")} />
            </motion.g>
          ))}
        {done && (
          <text x={245} y={150} fontSize={9} fill="#9a9ca3" textAnchor="middle">
            separate H₂O molecules
          </text>
        )}
      </svg>
      <p className="text-[10px] text-foreground-muted">
        <span style={{ color: elementColor("Na") }}>●</span> Na⁺ · <span style={{ color: elementColor("Cl") }}>●</span> Cl⁻ · each ion touches six of the other kind (a 2D slice is shown)
      </p>
    </div>
  );
}

export function FormulaMassLedger({ done }: { done: boolean }) {
  const line = (formula: string, label: string) => {
    const { terms, total } = molarMassWorking(formula);
    return (
      <p className="font-mono text-sm">
        <span className="font-sans text-foreground-muted">{label} </span>
        {formatFormula(formula)} = {terms.map((t) => (t.count > 1 ? `${t.count} × ${t.mass}` : `${t.mass}`)).join(" + ")} = <strong>{total.toFixed(3)} u</strong>
      </p>
    );
  };
  return (
    <div className="space-y-2">
      {line("H2O", "molecular mass:")}
      {done ? line("NaCl", "formula mass:") : <p className="text-sm text-foreground-muted">NaCl = 22.990 + 35.45 = 58.44 u, but is that a molecular mass?</p>}
    </div>
  );
}
