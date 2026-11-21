"use client";

import { AIR_P_CO2_ATM, KH_CO2, SODA_P_ATM } from "@/chem-data/equilibrium";
import { movingAverage, vapourPressureKPa, type EvapStep } from "@/chem-engine/equilibrium/physical";
import { round3 } from "@/lib/round";

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A box of water: liquid below, vapour molecules above. Sealed, a lid closes
 * it and droplets bead on the walls; open, vapour drifts out of the top.
 */
export function EvapBox({ step, sealed, T, frame }: { step: EvapStep; sealed: boolean; T: number; frame: number }) {
  const W = 320;
  const H = 200;
  const x0 = 50;
  const x1 = 270;
  const top = 24;
  const bottom = 178;
  const level = round3(bottom - (Math.max(0, step.liquid) / 400) * 110);
  const n = Math.max(0, Math.min(260, step.vapour));
  const dots = Array.from({ length: n }, (_, i) => {
    const jx = Math.sin(frame * 0.21 + i) * 3;
    const jy = Math.cos(frame * 0.17 + i * 1.3) * 3;
    return { x: round3(x0 + 6 + hash(i, 1) * (x1 - x0 - 12) + jx), y: round3(top + 8 + hash(i, 2) * Math.max(4, level - top - 16) + jy) };
  });
  const droplets = sealed ? Math.min(14, Math.floor(n / 4)) : 0;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${sealed ? "Sealed" : "Open"} container of water at ${Math.round(T)} K: ${step.vapour} vapour molecules; liquid level ${Math.round((step.liquid / 400) * 100)} %`}>
        <rect x={x0} y={level} width={x1 - x0} height={round3(bottom - level)} fill="#3b82f6" fillOpacity={0.45} />
        <path d={`M${x0} ${top} L${x0} ${bottom} L${x1} ${bottom} L${x1} ${top}`} fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        {sealed ? <rect x={x0 - 6} y={top - 8} width={x1 - x0 + 12} height={8} rx={2} fill="#6c6f76" /> : <text x={(x0 + x1) / 2} y={top - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">↑ open: vapour drifts away ↑</text>}
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={2.2} fill="#93c5fd" />
        ))}
        {Array.from({ length: droplets }, (_, i) => (
          <circle key={`d${i}`} cx={i % 2 ? x1 - 3 : x0 + 3} cy={round3(top + 10 + hash(i, 3) * (level - top - 20))} r={1.8 + hash(i, 4)} fill="#bfdbfe" fillOpacity={0.8} />
        ))}
        <text x={x1 + 6} y={top + 10} fontSize={8} fill="#93c5fd">
          vapour
        </text>
        <text x={x1 + 6} y={top + 20} fontSize={8} fill="#93c5fd">
          {step.vapour}
        </text>
        <text x={x1 + 6} y={bottom - 4} fontSize={8} fill="#60a5fa">
          liquid
        </text>
        <text x={x1 + 6} y={bottom + 6} fontSize={8} fill="#60a5fa">
          {Math.max(0, step.liquid)}
        </text>
        <text x={x0} y={H - 4} fontSize={8} fill="#9a9ca3">
          {Math.round(T)} K · each dot one molecule (a model)
        </text>
      </svg>
    </figure>
  );
}

/** Evaporation and condensation per step (smoothed), drawn up to `upTo`. */
export function RateTrace({ run, upTo }: { run: EvapStep[]; upTo: number }) {
  const W = 320;
  const H = 150;
  const L = 28;
  const R = 308;
  const T = 14;
  const B = 124;
  const ev = movingAverage(run.map((s) => s.evaporated));
  const co = movingAverage(run.map((s) => s.condensed));
  const max = Math.max(3, ...ev, ...co) * 1.15;
  const X = (i: number) => round3(L + (i / (run.length - 1)) * (R - L));
  const Y = (v: number) => round3(B - (v / max) * (B - T));
  const path = (xs: number[]) => xs.slice(0, upTo + 1).map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join(" ");
  const i = Math.min(upTo, run.length - 1);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Evaporation ${ev[i].toFixed(1)} and condensation ${co[i].toFixed(1)} molecules per step`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        <text x={(L + R) / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          time →
        </text>
        <text x={10} y={(T + B) / 2} fontSize={8} fill="#9a9ca3" textAnchor="middle" transform={`rotate(-90 10 ${(T + B) / 2})`}>
          molecules per step
        </text>
        {upTo > 0 && <path d={path(ev)} fill="none" stroke="#f97316" strokeWidth={1.8} />}
        {upTo > 0 && <path d={path(co)} fill="none" stroke="#38bdf8" strokeWidth={1.8} />}
        <text x={R} y={T + 6} fontSize={8} textAnchor="end" fill="#f97316">
          evaporating
        </text>
        <text x={R} y={T + 16} fontSize={8} textAnchor="end" fill="#38bdf8">
          condensing
        </text>
      </svg>
    </figure>
  );
}

/** Water's equilibrium vapour pressure against temperature, with a marker. */
export function VapourPressureChart({ T, marks = [] }: { T?: number; marks?: number[] }) {
  const W = 320;
  const H = 170;
  const L = 34;
  const R = 308;
  const top = 12;
  const B = 140;
  const X = (t: number) => round3(L + ((t - 273) / 100) * (R - L));
  const Y = (p: number) => round3(B - (p / 105) * (B - top));
  const pts = Array.from({ length: 51 }, (_, i) => 274 + i * 2).map((t) => `${X(t)} ${Y(vapourPressureKPa(t))}`);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Vapour pressure of water against temperature${T ? `: ${vapourPressureKPa(T).toFixed(2)} kPa at ${Math.round(T)} K` : ""}`}>
        {[0, 25, 50, 75, 100].map((p) => (
          <g key={p}>
            <line x1={L} x2={R} y1={Y(p)} y2={Y(p)} stroke="#3a3c42" strokeWidth={0.6} />
            <text x={L - 4} y={Y(p) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {p}
            </text>
          </g>
        ))}
        {[273, 298, 323, 348, 373].map((t) => (
          <text key={t} x={X(t)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          temperature, K
        </text>
        <text x={L + 2} y={top + 2} fontSize={8} fill="#9a9ca3">
          kPa
        </text>
        <line x1={L} x2={R} y1={Y(101.3)} y2={Y(101.3)} stroke="#f97316" strokeDasharray="4 3" strokeWidth={0.8} />
        <text x={L + 30} y={Y(101.3) - 3} fontSize={7.5} fill="#fb923c">
          1 atm: it boils at 373 K
        </text>
        <path d={`M${pts.join(" L")}`} fill="none" stroke="#38bdf8" strokeWidth={2} />
        {[...marks, ...(T ? [T] : [])].map((t, i) => (
          <g key={`${t}-${i}`}>
            <circle cx={X(t)} cy={Y(vapourPressureKPa(t))} r={3.5} fill="#38bdf8" />
            <text x={X(t) - 4} y={Y(vapourPressureKPa(t)) - 6} fontSize={8} textAnchor="end" fill="#ececec">
              {vapourPressureKPa(t).toFixed(1)} kPa
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** Two soft-drink bottles: sealed (cap on) and opened (fizzing, then flat as t → 1). */
export function SodaBottles({ t, opened }: { t: number; opened: boolean }) {
  const fizz = opened ? Math.max(0, 1 - t) : 0;
  const n = Math.round(26 * fizz);
  const bottle = (cx: number, capped: boolean, bubbles: number, label: string, sub: string) => (
    <g>
      <path d={`M${cx - 10} 20 L${cx - 10} 40 Q${cx - 26} 52 ${cx - 26} 70 L${cx - 26} 150 Q${cx - 26} 156 ${cx - 20} 156 L${cx + 20} 156 Q${cx + 26} 156 ${cx + 26} 150 L${cx + 26} 70 Q${cx + 26} 52 ${cx + 10} 40 L${cx + 10} 20`} fill="#78350f" fillOpacity={0.35} stroke="#9a9ca3" strokeWidth={1.4} />
      {capped && <rect x={cx - 12} y={12} width={24} height={9} rx={2} fill="#dc2626" />}
      {Array.from({ length: bubbles }, (_, i) => {
        const f = (t * 3 + hash(i, 5)) % 1;
        return <circle key={i} cx={round3(cx - 18 + hash(i, 6) * 36)} cy={round3(150 - f * 100)} r={1.4 + hash(i, 7)} fill="none" stroke="#fde68a" strokeWidth={0.8} />;
      })}
      <text x={cx} y={170} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={600}>
        {label}
      </text>
      <text x={cx} y={180} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
        {sub}
      </text>
    </g>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 186" className="w-full max-w-sm" role="img" aria-label={`Sealed bottle: no bubbles. Opened bottle: ${n > 10 ? "fizzing" : n > 0 ? "a few bubbles" : "flat"}`}>
        {bottle(90, true, 0, "sealed", `p(CO₂) ≈ ${SODA_P_ATM} atm above`)}
        {bottle(230, !opened, n, opened ? "opened" : "sealed", opened ? "p(CO₂) in air ≈ 0.0004 atm" : `p(CO₂) ≈ ${SODA_P_ATM} atm above`)}
      </svg>
    </figure>
  );
}

/** Henry's law: dissolved CO₂ against the pressure of CO₂ above, with the current point. */
export function HenryChart({ p }: { p: number }) {
  const W = 320;
  const H = 150;
  const L = 40;
  const R = 300;
  const T = 12;
  const B = 120;
  const PMAX = 5;
  const X = (pp: number) => round3(L + (pp / PMAX) * (R - L));
  const Y = (c: number) => round3(B - (c / (KH_CO2 * PMAX)) * (B - T));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Henry's law: at ${p.toFixed(2)} atm, ${(KH_CO2 * p).toFixed(3)} mol L⁻¹ of CO₂ dissolves`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        {[0, 1, 2, 3, 4, 5].map((pp) => (
          <text key={pp} x={X(pp)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {pp}
          </text>
        ))}
        {[0, 0.05, 0.1, 0.15].map((c) => (
          <text key={c} x={L - 4} y={Y(c) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
            {c}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          p(CO₂) above the drink, atm
        </text>
        <line x1={X(0)} y1={Y(0)} x2={X(PMAX)} y2={Y(KH_CO2 * PMAX)} stroke="#fbbf24" strokeWidth={2} />
        <circle cx={X(p)} cy={Y(KH_CO2 * p)} r={4} fill="#fbbf24" />
        <text x={X(p) + 6} y={Y(KH_CO2 * p) - 8} fontSize={8} fill="#ececec">
          {(KH_CO2 * p).toFixed(p < 0.01 ? 6 : 3)} mol L⁻¹
        </text>
        <text x={L + 4} y={T + 6} fontSize={8} fill="#fbbf24">
          c = kH × p
        </text>
        {p <= AIR_P_CO2_ATM * 1.01 && (
          <text x={L + 4} y={T + 18} fontSize={7.5} fill="#9a9ca3">
            open to air: almost nothing stays dissolved
          </text>
        )}
      </svg>
    </figure>
  );
}

/** Ice in water in a vacuum flask. At 273 K melting and freezing balance; warmer, the ice shrinks. */
export function IceFlask({ T, t }: { T: number; t: number }) {
  const melt = T > 273.2 ? Math.min(0.85, (T - 273) * 0.12 * t) : 0;
  const size = 26 * (1 - melt);
  const balanced = T <= 273.2;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-sm" role="img" aria-label={`Ice and water at ${Math.round(T)} K: ${balanced ? "melting and freezing balance; neither grows" : "the ice is melting"}`}>
        <rect x={90} y={40} width={140} height={110} rx={10} fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <rect x={96} y={60} width={128} height={86} rx={6} fill="#3b82f6" fillOpacity={0.35} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={round3(110 + i * 38 + (26 - size) / 2)} y={round3(66 + (26 - size) / 2 + (i % 2) * 8)} width={round3(size)} height={round3(size)} rx={3} fill="#e0f2fe" fillOpacity={0.85} transform={`rotate(${i * 12 - 10} ${110 + i * 38 + 13} ${79 + (i % 2) * 8})`} />
        ))}
        <text x={160} y={30} fontSize={9} textAnchor="middle" fill="#ececec">
          {Math.round(T)} K
        </text>
        <text x={250} y={86} fontSize={8} fill="#fb923c">
          melting →
        </text>
        <text x={250} y={104} fontSize={8} fill="#38bdf8">
          ← freezing
        </text>
        <line x1={240} x2={300} y1={90} y2={90} stroke="#fb923c" strokeWidth={balanced ? 2 : 4} />
        <line x1={240} x2={300} y1={108} y2={108} stroke="#38bdf8" strokeWidth={2} />
        <text x={160} y={166} fontSize={8.5} textAnchor="middle" fill={balanced ? "#4ade80" : "#facc15"}>
          {balanced ? "equal rates: neither grows" : "melting faster than freezing"}
        </text>
      </svg>
    </figure>
  );
}
