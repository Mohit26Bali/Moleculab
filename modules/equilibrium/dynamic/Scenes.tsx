"use client";

import { seededRng } from "@/chem-engine/structure/noise";
import { round3 } from "@/lib/round";

export const SPECIES_COLOUR: Record<string, string> = { H2: "#38bdf8", I2: "#a855f7", HI: "#f472b6", A: "#38bdf8", B: "#f472b6", DI: "#facc15", N2O4: "#38bdf8", NO2: "#d97706" };

/** A sealed glass tube in a furnace at 731 K, tinted violet by its iodine vapour (`i2` relative to `full`). */
export function TubeScene({ i2, full, label, caption }: { i2: number; full: number; label: string; caption?: string }) {
  const W = 150;
  const H = 210;
  const a = Math.min(1, Math.max(0, i2 / full));
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-32" role="img" aria-label={`${label}: violet iodine vapour at ${Math.round(a * 100)} % of the starting colour`}>
        <rect x={20} y={40} width={110} height={140} rx={8} fill="#7c2d12" fillOpacity={0.35} stroke="#9a3412" />
        <path d="M60 20 L60 165 Q60 175 75 175 Q90 175 90 165 L90 20" fill="#a855f7" fillOpacity={round3(0.05 + 0.85 * Math.sqrt(a))} stroke="#d6d3d1" strokeWidth={1.5} />
        <path d="M60 20 Q75 10 90 20" fill="none" stroke="#d6d3d1" strokeWidth={1.5} />
        <text x={W / 2} y={198} fontSize={9} textAnchor="middle" fill="#ececec">
          {label}
        </text>
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}

export interface Series {
  id: string;
  label: string;
  values: number[];
}

/** Concentration against time for each species, up to index `upTo`; an optional ghost run drawn dashed. */
export function ConcChart({ t, series, upTo, ghost, unit = "mol L⁻¹", yMax }: { t: number[]; series: Series[]; upTo: number; ghost?: Series[]; unit?: string; yMax?: number }) {
  const W = 340;
  const H = 200;
  const L = 46;
  const R = 330;
  const T = 12;
  const B = 168;
  const n = t.length - 1;
  const max = yMax ?? Math.max(...series.flatMap((s) => s.values), ...(ghost ?? []).flatMap((s) => s.values)) * 1.08;
  const X = (i: number) => round3(L + (i / n) * (R - L));
  const Y = (v: number) => round3(B - (v / max) * (B - T));
  const path = (vals: number[], k: number) => vals.slice(0, k + 1).map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join(" ");
  const ticks = [0, max / 2, max];
  const fmt = (v: number) => (v === 0 ? "0" : v < 0.1 ? v.toFixed(3) : v.toFixed(2));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Concentration against time: ${series.map((s) => `${s.label} ${fmt(s.values[Math.min(upTo, n)])}`).join(", ")} ${unit}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={R} y1={Y(v)} y2={Y(v)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(v) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {fmt(v)}
            </text>
          </g>
        ))}
        {ghost?.map((s) => (
          <path key={`g${s.id}`} d={path(s.values, n)} fill="none" stroke={SPECIES_COLOUR[s.id] ?? "#9a9ca3"} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="4 3" />
        ))}
        {series.map((s) => (
          <g key={s.id}>
            <path d={path(s.values, Math.min(upTo, n))} fill="none" stroke={SPECIES_COLOUR[s.id] ?? "#ececec"} strokeWidth={2} />
            <text x={R} y={round3(Y(s.values[Math.min(upTo, n)]) - 4)} fontSize={9} textAnchor="end" fill={SPECIES_COLOUR[s.id] ?? "#ececec"} fontWeight={700}>
              {s.label}
            </text>
          </g>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          time → · concentration, {unit}{ghost ? " · dashed: the other tube" : ""}
        </text>
      </svg>
    </figure>
  );
}

/**
 * Molecules in the tube, counts in proportion to the engine's concentrations
 * (`perUnit` molecules per mol L⁻¹). They jiggle with `t`. Optional DI and
 * D₂ counts for the isotope round.
 */
export function MoleculeBox({ conc, perUnit, t, labelled }: { conc: Record<string, number>; perUnit: number; t: number; labelled?: { D2: number; DI: number } }) {
  const W = 300;
  const H = 170;
  const rng = seededRng(17);
  const kinds: { id: string; n: number; a: string; b: string }[] = [
    { id: "H2", n: Math.round((conc.H2 ?? 0) * perUnit) - (labelled?.D2 ?? 0) - Math.ceil((labelled?.DI ?? 0) / 2), a: "#ececec", b: "#ececec" },
    { id: "I2", n: Math.round((conc.I2 ?? 0) * perUnit), a: "#a855f7", b: "#a855f7" },
    { id: "HI", n: Math.round((conc.HI ?? 0) * perUnit) - (labelled?.DI ?? 0), a: "#ececec", b: "#a855f7" },
    { id: "D2", n: labelled?.D2 ?? 0, a: "#facc15", b: "#facc15" },
    { id: "DI", n: labelled?.DI ?? 0, a: "#facc15", b: "#a855f7" },
  ];
  const items = kinds.flatMap((k) => Array.from({ length: Math.max(0, k.n) }, (_, i) => ({ ...k, key: `${k.id}${i}`, x: rng(), y: rng(), ph: rng() * 6, ang: rng() * 3 })));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Molecules: ${kinds.filter((k) => k.n > 0).map((k) => `${k.n} ${k.id}`).join(", ")}`}>
        <rect x={4} y={4} width={W - 8} height={H - 26} rx={6} fill="none" stroke="#4b4e54" />
        {items.map((m) => {
          const cx = 16 + m.x * (W - 32) + Math.sin(t * 30 + m.ph) * 4;
          const cy = 16 + m.y * (H - 50) + Math.cos(t * 26 + m.ph) * 4;
          const a = m.ang + t * 4;
          const big = m.b === "#a855f7" ? 5 : 3.5;
          return (
            <g key={m.key}>
              <circle cx={round3(cx - Math.cos(a) * 3.5)} cy={round3(cy - Math.sin(a) * 3.5)} r={m.a === "#a855f7" ? 5 : 3.5} fill={m.a} />
              <circle cx={round3(cx + Math.cos(a) * 3.5)} cy={round3(cy + Math.sin(a) * 3.5)} r={big} fill={m.b} />
            </g>
          );
        })}
        <text x={W / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          white H · violet I{labelled ? " · yellow D (deuterium)" : ""} · counts ∝ concentrations
        </text>
      </svg>
    </figure>
  );
}

/** Candidate ratios for several equilibrium mixtures: which one stays constant? `shown` columns are filled in. */
export function RatioTable({ rows, shown }: { rows: { H2: number; I2: number; HI: number }[]; shown: number }) {
  const cols: { head: string; f: (r: { H2: number; I2: number; HI: number }) => number }[] = [
    { head: "[HI] / [H₂][I₂]", f: (r) => r.HI / (r.H2 * r.I2) },
    { head: "2[HI] / [H₂][I₂]", f: (r) => (2 * r.HI) / (r.H2 * r.I2) },
    { head: "[HI]² / [H₂][I₂]", f: (r) => (r.HI * r.HI) / (r.H2 * r.I2) },
  ];
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2">[H₂]</th>
          <th className="pr-2">[I₂]</th>
          <th className="pr-2">[HI]</th>
          {cols.map((c, i) => (
            <th key={c.head} className={`pr-2 ${i < shown ? "" : "opacity-30"}`}>
              {c.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="font-mono">
        {rows.map((r, k) => (
          <tr key={k} className="border-t border-panel-border">
            <td className="py-0.5 pr-2">{r.H2.toFixed(5)}</td>
            <td className="pr-2">{r.I2.toFixed(5)}</td>
            <td className="pr-2">{r.HI.toFixed(5)}</td>
            {cols.map((c, i) => (
              <td key={c.head} className={`pr-2 ${i === 2 && shown >= 3 ? "font-semibold text-amber-300" : ""}`}>
                {i < shown ? c.f(r).toFixed(i === 2 ? 1 : 0) : "?"}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
