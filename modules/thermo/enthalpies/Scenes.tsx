"use client";

import { H2SO4_DILUTION } from "@/chem-data/thermo";
import { round3 } from "@/lib/round";

const FLAME: Record<string, string> = { H2: "#93c5fd", CH4: "#38bdf8", C2H5OH: "#60a5fa" };
const NAME: Record<string, string> = { H2: "hydrogen", CH4: "methane", C2H5OH: "ethanol" };

/** A can of water over a burner; the thermometer climbs by `dT` as `t` goes 0 → 1. Some heat visibly misses the can. */
export function CanScene({ fuel, t, dT, grams, waterG }: { fuel: string; t: number; dT: number; grams: number; waterG: number }) {
  const W = 260;
  const H = 210;
  const burning = t > 0 && t < 1;
  const temp = 20 + dT * Math.min(1, t);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[16rem]" role="img" aria-label={`A can of ${waterG} g water over a ${NAME[fuel]} flame: ${t === 0 ? "not lit yet" : `${(grams * Math.min(1, t)).toFixed(2)} g burnt, water at ${temp.toFixed(1)} °C`}`}>
        <rect x={80} y={40} width={100} height={70} rx={4} fill="#a8a29e" fillOpacity={0.25} stroke="#d6d3d1" />
        <rect x={82} y={60} width={96} height={48} fill="#7dd3fc" fillOpacity={0.35} />
        <line x1={150} x2={150} y1={20} y2={100} stroke="#9a9ca3" strokeWidth={2} />
        <rect x={60} y={8} width={70} height={22} rx={3} fill="#111214" stroke="#4b4e54" />
        <text x={95} y={23} fontSize={11} textAnchor="middle" fill={temp > 20.05 ? "#fb923c" : "#ececec"} fontFamily="monospace">
          {temp.toFixed(1)} °C
        </text>
        {burning && (
          <g>
            <path d={`M118 172 Q130 ${round3(128 - 8 * Math.sin(t * 50))} 130 118 Q132 ${round3(130 + 6 * Math.cos(t * 41))} 142 172 Z`} fill={FLAME[fuel]} fillOpacity={0.75} />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M${100 + i * 30} ${round3(112 - ((t * 140 + i * 11) % 30))} q 6 -8 0 -16`} stroke="#fb923c" strokeOpacity={0.35} fill="none" />
            ))}
          </g>
        )}
        <rect x={112} y={172} width={36} height={22} rx={3} fill="#4b4e54" />
        <text x={130} y={206} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {NAME[fuel]} · {(grams * Math.min(1, t)).toFixed(2)} g burnt
        </text>
      </svg>
    </figure>
  );
}

/** One single-axis bar chart. */
function Bars({ title, unit, items, highlight }: { title: string; unit: string; items: { label: string; value: number }[]; highlight?: string }) {
  const W = 300;
  const L = 74;
  const R = 250;
  const max = Math.max(...items.map((i) => i.value));
  const H = items.length * 22 + 22;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <figcaption className="text-xs font-semibold">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${title}: ${items.map((i) => `${i.label} ${i.value.toFixed(1)} ${unit}`).join(", ")}`}>
        {items.map((it, i) => (
          <g key={it.label}>
            <text x={L - 6} y={18 + i * 22} fontSize={9.5} textAnchor="end" fill="#ececec">
              {it.label}
            </text>
            <rect x={L} y={8 + i * 22} width={round3(((R - L) * it.value) / max)} height={13} rx={2} fill={it.label === highlight ? "#facc15" : "#38bdf8"} fillOpacity={0.8} />
            <text x={round3(L + ((R - L) * it.value) / max + 4)} y={18 + i * 22} fontSize={8.5} fill="#ececec">
              {it.value.toFixed(1)}
            </text>
          </g>
        ))}
        <text x={L} y={H - 3} fontSize={7.5} fill="#9a9ca3">
          {unit}
        </text>
      </svg>
    </figure>
  );
}

/** Energy per mole and per gram for three fuels, as two separate charts (small multiples). */
export function FuelBars({ perMol, perGram, highlight }: { perMol: { label: string; value: number }[]; perGram: { label: string; value: number }[]; highlight?: string }) {
  return (
    <div className="grid w-full gap-2 sm:grid-cols-2">
      <Bars title="Per mole burnt" unit="kJ mol⁻¹" items={perMol} highlight={highlight} />
      <Bars title="Per gram burnt" unit="kJ g⁻¹" items={perGram} highlight={highlight} />
    </div>
  );
}

/** Blocks stacked up from the baseline (y = 190): each bond type's top and height. */
function stack(list: { bond: string; kJ: number; n: number }[], scale: number) {
  const out: { b: (typeof list)[number]; y: number; h: number }[] = [];
  for (const b of list) {
    const h = b.n * b.kJ * scale;
    out.push({ b, y: (out.length ? out[out.length - 1].y : 190) - h, h });
  }
  return out;
}

/** Bonds broken (energy in) beside bonds made (energy out), as stacked blocks; the difference is ΔH. */
export function BondLedger({ broken, made, shown = 1 }: { broken: { bond: string; kJ: number; n: number }[]; made: { bond: string; kJ: number; n: number }[]; shown?: number }) {
  const W = 330;
  const H = 210;
  const sum = (l: typeof broken) => l.reduce((s, b) => s + b.n * b.kJ, 0);
  const tb = sum(broken);
  const tm = sum(made);
  const scale = 160 / Math.max(tb, tm);
  const column = (list: typeof broken, x: number, colour: string, visible: boolean) =>
    stack(list, scale).map(({ b, y, h }, i) =>
      visible ? (
        <g key={i}>
          <rect x={x} y={round3(y)} width={70} height={round3(h)} fill={colour} fillOpacity={0.55 + 0.1 * (i % 2)} stroke="#111214" />
          {h > 12 && (
            <text x={x + 35} y={round3(y + h / 2 + 3)} fontSize={8} textAnchor="middle" fill="#111214" fontWeight={700}>
              {b.n} × {b.bond} {b.kJ}
            </text>
          )}
        </g>
      ) : null,
    );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Bonds broken: ${broken.map((b) => `${b.n} ${b.bond} at ${b.kJ}`).join(", ")}, total ${tb}. Bonds made: ${made.map((b) => `${b.n} ${b.bond} at ${b.kJ}`).join(", ")}, total ${tm}. ΔH ≈ ${tb - tm} kJ`}>
        <line x1={20} x2={W - 10} y1={190} y2={190} stroke="#6c6f76" />
        {column(broken, 60, "#38bdf8", shown >= 1)}
        {column(made, 190, "#f97316", shown >= 2)}
        <text x={95} y={204} fontSize={8.5} textAnchor="middle" fill="#7dd3fc">
          broken: +{tb} (in)
        </text>
        {shown >= 2 && (
          <text x={225} y={204} fontSize={8.5} textAnchor="middle" fill="#fb923c">
            made: −{tm} (out)
          </text>
        )}
        {shown >= 3 && (
          <g>
            <line x1={140} x2={180} y1={round3(190 - tb * scale)} y2={round3(190 - tb * scale)} stroke="#facc15" strokeDasharray="3 2" />
            <line x1={160} x2={160} y1={round3(190 - tb * scale)} y2={round3(190 - tm * scale)} stroke="#facc15" strokeWidth={2} />
            <text x={164} y={round3(190 - ((tb + tm) / 2) * scale)} fontSize={9} fill="#facc15" fontWeight={700}>
              ΔH ≈ {tb - tm > 0 ? "+" : "−"}
              {Math.abs(tb - tm)}
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}

/** Heat released as H₂SO₄ is diluted with more and more water (log scale of moles of water per mole of acid). */
export function DilutionCurve({ upTo = H2SO4_DILUTION.length }: { upTo?: number }) {
  const W = 330;
  const H = 190;
  const L = 42;
  const R = 320;
  const T = 14;
  const B = 158;
  const lx = (n: number) => Math.log10(n);
  const X = (n: number) => round3(L + (lx(n) / 5) * (R - L));
  const Y = (v: number) => round3(T + (v / -100) * (B - T));
  const pts = H2SO4_DILUTION.slice(0, upTo);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Enthalpy of solution of sulfuric acid against moles of water per mole of acid: ${pts.map((p) => `${p.n}: ${p.dH}`).join(", ")} kJ mol⁻¹`}>
        {[0, -25, -50, -75, -100].map((v) => (
          <g key={v}>
            <line x1={L} x2={R} y1={Y(v)} y2={Y(v)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(v) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {v === 0 ? 0 : `−${-v}`}
            </text>
          </g>
        ))}
        {[1, 10, 100, 1000, 10000, 100000].map((n) => (
          <text key={n} x={X(n)} y={B + 12} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {n >= 1000 ? `10${["", "", "", "³", "⁴", "⁵"][Math.round(lx(n))]}` : n}
          </text>
        ))}
        <path d={pts.map((p, i) => `${i ? "L" : "M"}${X(p.n)} ${Y(p.dH)}`).join(" ")} fill="none" stroke="#facc15" strokeWidth={2} />
        {pts.map((p) => (
          <circle key={p.n} cx={X(p.n)} cy={Y(p.dH)} r={3} fill="#facc15" />
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          mol H₂O per mol H₂SO₄ (log scale) · ΔsolH, kJ mol⁻¹ (shape from data-book values)
        </text>
      </svg>
    </figure>
  );
}
