"use client";

import { motion } from "motion/react";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

// ── Thomson's atom ──

export function ThomsonAtom() {
  const electrons = [
    [-30, -20],
    [20, -34],
    [34, 10],
    [-10, 30],
    [-38, 12],
    [8, 2],
    [26, 34],
    [-18, -42],
  ];
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 160 140" className="h-40" role="img" aria-label="Thomson's model: a sphere of spread-out positive charge with electrons embedded in it">
        <circle cx={80} cy={70} r={56} fill={QUANTITY_COLOR.positive} opacity={0.25} stroke={QUANTITY_COLOR.positive} />
        {electrons.map(([x, y], i) => (
          <circle key={i} cx={80 + x} cy={70 + y} r={5} fill={QUANTITY_COLOR.electron} />
        ))}
      </svg>
      <figcaption className="max-w-56 text-center text-[11px] text-foreground-muted">Thomson (1904): positive charge and mass spread evenly through the atom, electrons embedded like seeds in a watermelon</figcaption>
    </figure>
  );
}

// ── The scattering experiment, seen from above ──

/** Source, foil and a ring-shaped ZnS screen; each flash marks one α particle's deflection angle. */
export function ScatterRing({ angles, label }: { angles: number[]; label: string }) {
  const cx = 160;
  const cy = 90;
  const R = 72;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 180" className="w-full max-w-md" role="img" aria-label={label}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#4ade80" strokeOpacity={0.3} strokeWidth={6} />
        <rect x={12} y={cy - 8} width={26} height={16} rx={3} fill="#6c6f76" />
        <text x={25} y={cy + 22} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          α source
        </text>
        <line x1={38} y1={cy} x2={cx - 2} y2={cy} stroke="#fbbf24" strokeWidth={1.5} strokeDasharray="3 3" />
        <rect x={cx - 1.5} y={cy - 22} width={3} height={44} fill="#facc15" />
        <text x={cx} y={cy + 34} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          gold foil
        </text>
        <text x={cx + R + 10} y={cy - R + 6} fontSize={8} fill="#4ade80">
          ZnS screen
        </text>
        {angles.map((a, i) => {
          const side = i % 2 ? 1 : -1;
          const t = (a * Math.PI) / 180;
          const jitter = ((i * 37) % 7) - 3;
          return <circle key={i} cx={round3(cx + (R + jitter * 0.6) * Math.cos(t))} cy={round3(cy + side * (R + jitter * 0.6) * Math.sin(t))} r={a > 10 ? 2.6 : 1.2} fill={a > 90 ? "#f97316" : "#fde047"} opacity={a > 10 ? 1 : 0.5} />;
        })}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

/** Counts per 10° bin on a log scale, measured against a prediction. */
export function AngleHistogram({ series }: { series: { label: string; colour: string; bins: number[] }[] }) {
  const X = (bin: number) => round3(36 + bin * 15);
  const max = Math.log10(Math.max(...series.flatMap((s) => s.bins), 10));
  const Y = (c: number) => (c <= 0 ? 140 : round3(140 - ((Math.log10(c) + 0.3) / (max + 0.3)) * 120));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-md" role="img" aria-label={series.map((s) => `${s.label}: ${s.bins.reduce((a, b) => a + b, 0)} particles`).join("; ")}>
        <line x1={36} x2={306} y1={140} y2={140} stroke="#6c6f76" />
        <line x1={36} x2={36} y1={14} y2={140} stroke="#6c6f76" />
        {[0, 30, 60, 90, 120, 150, 180].map((d) => (
          <text key={d} x={X(d / 10)} y={151} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {d}°
          </text>
        ))}
        {[1, 10, 100, 1000, 10000, 100000].filter((c) => Math.log10(c) <= max).map((c) => (
          <text key={c} x={32} y={Y(c) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
            {c >= 1000 ? `${c / 1000}k` : c}
          </text>
        ))}
        <text x={171} y={164} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          deflection angle (counts on a log scale)
        </text>
        {series.map((s, k) =>
          s.bins.map((c, i) =>
            c > 0 ? <motion.rect key={`${k}-${i}`} x={X(i) + 1 + k * 6} width={6} initial={false} animate={{ y: Y(c), height: 140 - Y(c) }} fill={s.colour} opacity={0.85} /> : null,
          ),
        )}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px]">
        {series.map((s) => (
          <span key={s.label} style={{ color: s.colour }}>
            ■ {s.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

// ── α paths past a nucleus ──

/** Hyperbolic paths of α particles past one nucleus, for several impact parameters (in units of d). */
export function NucleusPaths({ impacts }: { impacts: number[] }) {
  const paths = impacts.map((b) => {
    // Integrate a repulsive 1/r² force in units where d = 1 (closest approach for b = 0).
    let x = -12;
    let y = b;
    let vx = 1;
    let vy = 0;
    const pts: string[] = [];
    const dt = 0.01;
    for (let i = 0; i < 4000 && x > -13 && x < 13 && Math.abs(y) < 9; i++) {
      const r = Math.hypot(x, y);
      const f = 0.5 / (r * r * r); // a = (d/2)·v²·r̂ / r² with v = 1
      vx += f * x * dt;
      vy += f * y * dt;
      x += vx * dt;
      y += vy * dt;
      if (i % 8 === 0) pts.push(`${pts.length ? "L" : "M"}${round3(160 + x * 11)} ${round3(90 - y * 9)}`);
    }
    return { b, d: pts.join(" ") };
  });
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 180" className="w-full max-w-md" role="img" aria-label="α particles passing a nucleus at different distances: far ones barely bend, a near one turns back">
        <circle cx={160} cy={90} r={4} fill={QUANTITY_COLOR.positive} />
        {paths.map((p) => (
          <motion.path key={p.b} d={p.d} fill="none" stroke={Math.abs(p.b) < 0.5 ? "#f97316" : "#fde047"} strokeWidth={1.4} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} />
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Paths past one nucleus (drawn hugely magnified): only a near-miss is thrown wide or back</figcaption>
    </figure>
  );
}

// ── Classical collapse ──

export function CollapseSpiral({ progress }: { progress: number }) {
  const turns = 9;
  const pts = Array.from({ length: 361 }, (_, i) => {
    const s = i / 360;
    const r = 60 * Math.cbrt(1 - s * 0.999);
    const t = s * turns * 2 * Math.PI;
    return `${i ? "L" : "M"}${round3(160 + r * Math.cos(t))} ${round3(80 + r * Math.sin(t))}`;
  });
  const s = Math.min(progress, 0.999);
  const r = 60 * Math.cbrt(1 - s);
  const t = s * turns * 2 * Math.PI;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 160" className="w-full max-w-md" role="img" aria-label={`Classical electron spiralling in: ${(progress * 100).toFixed(0)} % of the way`}>
        <path d={pts.join(" ")} fill="none" stroke="#4b4e54" strokeWidth={0.8} />
        <circle cx={160} cy={80} r={4} fill={QUANTITY_COLOR.positive} />
        <circle cx={round3(160 + r * Math.cos(t))} cy={round3(80 + r * Math.sin(t))} r={4} fill={QUANTITY_COLOR.electron} />
      </svg>
    </figure>
  );
}

// ── Moseley ──

export function MoseleyPlot({ points, shown, byMass }: { points: { symbol: string; Z: number; sqrtNu: number; mass: number }[]; shown: number; byMass: boolean }) {
  const xs = points.map((p) => (byMass ? p.mass : p.Z));
  const lo = Math.min(...xs) - 1;
  const hi = Math.max(...xs) + 1;
  const ylo = Math.min(...points.map((p) => p.sqrtNu)) * 0.95;
  const yhi = Math.max(...points.map((p) => p.sqrtNu)) * 1.03;
  const X = (v: number) => round3(36 + ((v - lo) / (hi - lo)) * 270);
  const Y = (v: number) => round3(140 - ((v - ylo) / (yhi - ylo)) * 120);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-md" role="img" aria-label={`√ν against ${byMass ? "atomic mass" : "atomic number"} for ${shown} metals`}>
        <line x1={36} x2={306} y1={140} y2={140} stroke="#6c6f76" />
        <line x1={36} x2={36} y1={14} y2={140} stroke="#6c6f76" />
        {points.slice(0, shown).map((p) => (
          <g key={p.symbol}>
            <circle cx={X(byMass ? p.mass : p.Z)} cy={Y(p.sqrtNu)} r={3} fill={p.symbol === "Co" || p.symbol === "Ni" ? "#f97316" : "#38bdf8"} />
            <text x={X(byMass ? p.mass : p.Z)} y={Y(p.sqrtNu) - 6} fontSize={7} textAnchor="middle" fill="#d0d1d4">
              {p.symbol}
            </text>
          </g>
        ))}
        <text x={171} y={160} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {byMass ? "atomic mass (u)" : "position in the periodic table (Z)"}
        </text>
        <text x={12} y={77} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform="rotate(-90 12 77)">
          √ν of the X-rays
        </text>
      </svg>
    </figure>
  );
}

// ── Nuclide symbol ──

export function NuclideSymbol({ symbol, Z, A, charge }: { symbol: string; Z: number; A: number; charge: number }) {
  const q = charge === 0 ? "" : `${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "+" : "−"}`;
  return (
    <div className="flex items-center justify-center py-2" aria-label={`Mass number ${A}, atomic number ${Z}, ${symbol}${q ? `, charge ${q}` : ""}`}>
      <div className="flex flex-col items-end font-mono text-lg leading-tight">
        <span>{A}</span>
        <span>{Z}</span>
      </div>
      <span className="ml-1 text-5xl font-semibold">{symbol}</span>
      {q && <span className="-mt-8 ml-1 font-mono text-xl">{q}</span>}
    </div>
  );
}
