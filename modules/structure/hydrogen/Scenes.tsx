"use client";

import { motion } from "motion/react";
import type { Transition } from "@/chem-engine/structure/bohr";
import { visibleColour } from "@/chem-engine/structure/light";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";
import type { Source } from "./lessonScript";

// ── Light source → slit → prism ──

function SourceIcon({ source }: { source: Source }) {
  if (source === "sun")
    return (
      <g>
        <circle cx={40} cy={60} r={20} fill="#fde047" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={round3(40 + 25 * Math.cos(a))} y1={round3(60 + 25 * Math.sin(a))} x2={round3(40 + 32 * Math.cos(a))} y2={round3(60 + 32 * Math.sin(a))} stroke="#fde047" strokeWidth={2} />;
        })}
      </g>
    );
  if (source === "tube")
    return (
      <g>
        <rect x={14} y={50} width={52} height={20} rx={10} fill="#f0abfc" opacity={0.75} />
        <rect x={8} y={54} width={6} height={12} fill="#6c6f76" />
        <rect x={66} y={54} width={6} height={12} fill="#6c6f76" />
        <text x={40} y={88} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          H₂ at low pressure, high voltage
        </text>
      </g>
    );
  return (
    <g>
      <circle cx={40} cy={56} r={16} fill="#fefce8" />
      <rect x={34} y={70} width={12} height={10} fill="#6c6f76" />
    </g>
  );
}

/** The bench: a source, a slit and a prism fanning the light out. */
export function PrismBench({ source }: { source: Source }) {
  const fan = source === "tube" ? [656.5, 486.3, 434.2, 410.3] : [700, 620, 580, 530, 480, 430];
  return (
    <svg viewBox="0 0 320 110" className="w-full max-w-md" role="img" aria-label={`${source === "sun" ? "Sunlight" : source === "tube" ? "A hydrogen discharge tube" : "A white lamp"} shining through a slit onto a prism`}>
      <SourceIcon source={source} />
      <rect x={96} y={44} width={4} height={14} fill="#6c6f76" />
      <rect x={96} y={62} width={4} height={14} fill="#6c6f76" />
      <line x1={72} y1={60} x2={160} y2={60} stroke={source === "tube" ? "#f0abfc" : "#fefce8"} strokeWidth={2} opacity={0.8} />
      <path d="M160 30 L190 90 L130 90 Z" fill="#d0d1d4" fillOpacity={0.15} stroke="#d0d1d4" />
      {fan.map((nm, i) => (
        <line key={nm} x1={172} y1={64} x2={300} y2={round3(30 + i * (60 / (fan.length - 1)))} stroke={visibleColour(nm) ?? "#fff"} strokeWidth={1.6} opacity={0.85} />
      ))}
    </svg>
  );
}

// ── Rutherford's atom (no reason for lines) ──

export function RutherfordAtom() {
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 160" className="w-full max-w-60" role="img" aria-label="Rutherford's model: an electron circling a nucleus">
        <circle cx={100} cy={80} r={58} fill="none" stroke="#4b4e54" strokeDasharray="3 4" />
        <circle cx={100} cy={80} r={6} fill={QUANTITY_COLOR.positive} />
        <motion.g style={{ originX: "100px", originY: "80px" }} animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}>
          <circle cx={158} cy={80} r={4.5} fill={QUANTITY_COLOR.electron} />
        </motion.g>
      </svg>
      <figcaption className="max-w-xs text-center text-[11px] text-foreground-muted">Rutherford&apos;s atom: nothing fixes the orbit&apos;s size, so the electron could have any energy and give out any colour.</figcaption>
    </figure>
  );
}

// ── Franck–Hertz ──

const P = { x0: 36, x1: 290, y0: 150, y1: 14 };

/** Collector current against accelerating voltage, built up reading by reading. */
export function FranckHertzPlot({ readings, maxV, minima }: { readings: [number, number][]; maxV: number; minima?: number[] }) {
  const maxI = 2.2;
  const X = (v: number) => round3(P.x0 + (v / maxV) * (P.x1 - P.x0));
  const Y = (i: number) => round3(P.y0 - (Math.min(i, maxI) / maxI) * (P.y0 - P.y1));
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 300 180" className="w-full max-w-md" role="img" aria-label={`Franck–Hertz curve: ${readings.length} readings${minima?.length ? `, drops at ${minima.map((m) => m.toFixed(1)).join(", ")} V` : ""}`}>
        <line x1={P.x0} x2={P.x1} y1={P.y0} y2={P.y0} stroke="#6c6f76" />
        <line x1={P.x0} x2={P.x0} y1={P.y0} y2={P.y1} stroke="#6c6f76" />
        {Array.from({ length: Math.floor(maxV / 5) + 1 }, (_, k) => (
          <text key={k} x={X(k * 5)} y={P.y0 + 12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {k * 5}
          </text>
        ))}
        <text x={(P.x0 + P.x1) / 2} y={P.y0 + 25} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          accelerating voltage (V)
        </text>
        <text x={10} y={(P.y0 + P.y1) / 2} fontSize={9} textAnchor="middle" fill="#9a9ca3" transform={`rotate(-90 10 ${(P.y0 + P.y1) / 2})`}>
          current
        </text>
        {readings.map(([v, i]) => (
          <circle key={v} cx={X(v)} cy={Y(i)} r={1.6} fill="#38bdf8" />
        ))}
        {minima?.map((m) => (
          <g key={m}>
            <line x1={X(m)} x2={X(m)} y1={P.y1} y2={P.y0} stroke={QUANTITY_COLOR.Q} strokeDasharray="3 3" />
            <text x={X(m)} y={P.y1 - 2} fontSize={8} textAnchor="middle" fill={QUANTITY_COLOR.Q}>
              {m.toFixed(1)}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Measured (simulated, with noise)</figcaption>
    </figure>
  );
}

// ── Bohr orbits to scale ──

export function BohrOrbits({ atoms }: { atoms: { label: string; Z: number }[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-4">
      {atoms.map((a) => (
        <figure key={a.label} className="flex flex-col items-center">
          <svg viewBox="0 0 120 120" className="h-28 w-28" role="img" aria-label={`${a.label}: orbits n = 1 to 3, radii 52.9 n²/${a.Z} pm`}>
            {[1, 2, 3].map((n) => (
              <circle key={n} cx={60} cy={60} r={round3((5.6 * n * n) / a.Z)} fill="none" stroke={n === 1 ? "#e5e5e7" : "#4b4e54"} strokeDasharray={n === 1 ? undefined : "2 3"} />
            ))}
            <circle cx={60} cy={60} r={2 + a.Z} fill={QUANTITY_COLOR.positive} />
          </svg>
          <figcaption className="text-xs text-foreground-muted">{a.label}: n = 1 to 3, to scale</figcaption>
        </figure>
      ))}
    </div>
  );
}

// ── Flame test ──

export function FlameSee({ colour, label }: { colour: string | null; label: string }) {
  const c = colour ?? "#60a5fa";
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 160 200" className="h-48" role="img" aria-label={label}>
        <motion.path
          d="M80 40 C60 80 52 110 62 140 C68 156 92 156 98 140 C108 110 100 80 80 40 Z"
          fill={c}
          opacity={colour ? 0.85 : 0.35}
          animate={{ scaleY: [1, 1.05, 0.97, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ originX: "80px", originY: "150px" }}
        />
        <path d="M80 100 C72 118 72 136 80 146 C88 136 88 118 80 100 Z" fill="#93c5fd" opacity={0.6} />
        <rect x={70} y={150} width={20} height={40} fill="#6c6f76" />
        {colour && <line x1={110} y1={90} x2={86} y2={120} stroke="#e5e5e7" strokeWidth={2} />}
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

// ── Series table ──

export function SeriesTable({ series }: { series: { name: string; ends: number; first: Transition; limitNm: number }[] }) {
  return (
    <table className="w-full text-left text-xs">
      <thead className="text-foreground-muted">
        <tr>
          <th className="py-1 font-normal">Series</th>
          <th className="py-1 font-normal">Ends on</th>
          <th className="py-1 font-normal">Longest λ</th>
          <th className="py-1 font-normal">Limit</th>
          <th className="py-1 font-normal">Region</th>
        </tr>
      </thead>
      <tbody>
        {series.map((s) => (
          <tr key={s.name} className="border-t border-panel-border">
            <td className="py-1">{s.name}</td>
            <td>n = {s.ends}</td>
            <td className="font-mono">{s.first.wavelengthNm.toFixed(1)} nm</td>
            <td className="font-mono">{s.limitNm.toFixed(1)} nm</td>
            <td>{s.first.region}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
