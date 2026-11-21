"use client";

import { motion } from "motion/react";
import { emRegion, VISIBLE, visibleColour } from "@/chem-engine/structure/light";
import { glowColour, planck, rayleighJeans, wienPeakNm } from "@/chem-engine/structure/photo";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

/** Display colour for any wavelength: real colours in the visible, conventional greys/purples outside. */
export function lightColour(nm: number): string {
  return visibleColour(nm) ?? (nm < VISIBLE.min ? "#a78bfa" : "#9f1239");
}

// ── The whole electromagnetic spectrum ──

const LOG_MIN = -3;
const LOG_MAX = 11;
const BANDS: { from: number; to: number; name: string; fill: string }[] = [
  { from: -3, to: -2, name: "γ", fill: "#4c1d95" },
  { from: -2, to: 1, name: "X-rays", fill: "#5b21b6" },
  { from: 1, to: Math.log10(380), name: "UV", fill: "#6d28d9" },
  { from: Math.log10(750), to: 6, name: "infrared", fill: "#7f1d1d" },
  { from: 6, to: 9, name: "microwaves", fill: "#78350f" },
  { from: 9, to: 11, name: "radio", fill: "#713f12" },
];

export function EmBar({ nm }: { nm: number }) {
  const X = (lg: number) => round3(10 + ((lg - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 300);
  const lg = Math.log10(nm);
  const vis = Array.from({ length: 12 }, (_, i) => VISIBLE.min + (i * (VISIBLE.max - VISIBLE.min)) / 11);
  return (
    <svg viewBox="0 0 320 64" className="w-full max-w-lg" role="img" aria-label={`Electromagnetic spectrum, marker at ${nm.toPrecision(3)} nm: ${emRegion(nm)}`}>
      <defs>
        <linearGradient id="em-vis" x1="0" x2="1">
          {vis.map((v, i) => (
            <stop key={v} offset={i / 11} stopColor={visibleColour(v) ?? "#000"} />
          ))}
        </linearGradient>
      </defs>
      {BANDS.map((b) => (
        <g key={b.name}>
          <rect x={X(b.from)} y={20} width={X(b.to) - X(b.from)} height={18} fill={b.fill} />
          <text x={(X(b.from) + X(b.to)) / 2} y={33} fontSize={7} textAnchor="middle" fill="#e5e5e7">
            {b.name}
          </text>
        </g>
      ))}
      <rect x={X(Math.log10(VISIBLE.min))} y={20} width={X(Math.log10(VISIBLE.max)) - X(Math.log10(VISIBLE.min))} height={18} fill="url(#em-vis)" />
      {[-3, 0, 3, 6, 9].map((t) => (
        <text key={t} x={X(t)} y={50} fontSize={7} textAnchor="middle" fill="#9a9ca3">
          {t === 0 ? "1 nm" : t === 3 ? "1 µm" : t === 6 ? "1 mm" : t === 9 ? "1 m" : "1 pm"}
        </text>
      ))}
      <text x={315} y={60} fontSize={7} textAnchor="end" fill="#6c6f76">
        wavelength, log scale
      </text>
      <path d={`M${X(lg)} 14 L${round3(X(lg) - 5)} 6 L${round3(X(lg) + 5)} 6 Z`} fill="#fbbf24" />
      <line x1={X(lg)} x2={X(lg)} y1={16} y2={40} stroke="#fbbf24" strokeWidth={1.5} />
    </svg>
  );
}

// ── A travelling wave ──

/** A wave drawn with a wavelength on screen that grows with log λ, moving right at the same speed whatever its wavelength. */
export function WaveView({ nm, label, moving = true }: { nm: number; label?: string; moving?: boolean }) {
  const screen = round3(10 + ((Math.log10(nm) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 110);
  const pts: string[] = [];
  for (let x = -screen * 2; x <= 340; x += 2) pts.push(`${pts.length ? "L" : "M"}${x} ${round3(30 - 18 * Math.sin((2 * Math.PI * x) / screen))}`);
  return (
    <figure className="flex w-full flex-col items-center">
      <svg viewBox="0 0 320 60" className="w-full max-w-lg overflow-hidden" role="img" aria-label={`A wave of wavelength ${nm.toPrecision(3)} nm`}>
        <clipPath id={`wave-${Math.round(nm * 1000)}`}>
          <rect x={0} y={0} width={320} height={60} />
        </clipPath>
        <g clipPath={`url(#wave-${Math.round(nm * 1000)})`}>
          <motion.path d={pts.join(" ")} fill="none" stroke={lightColour(nm)} strokeWidth={2} animate={moving ? { x: [0, screen] } : { x: 0 }} transition={moving ? { duration: screen / 60, ease: "linear", repeat: Infinity } : undefined} />
        </g>
      </svg>
      {label && <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>}
    </figure>
  );
}

// ── Photon energy on a log scale ──

export function PhotonEnergyScale({ ev, markers }: { ev: number; markers: { ev: number; label: string }[] }) {
  const lo = -6;
  const hi = 6;
  const X = (e: number) => round3(10 + ((Math.log10(e) - lo) / (hi - lo)) * 300);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 112" className="w-full max-w-lg" role="img" aria-label={`One photon carries ${ev.toPrecision(3)} eV`}>
        <line x1={10} x2={310} y1={60} y2={60} stroke="#6c6f76" />
        {[-6, -3, 0, 3, 6].map((t) => (
          <text key={t} x={X(10 ** t)} y={74} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {t === 0 ? "1 eV" : `10${t < 0 ? "⁻" : ""}${"⁰¹²³⁴⁵⁶"[Math.abs(t)]} eV`}
          </text>
        ))}
        {markers.map((m, i) => (
          <g key={m.label}>
            <line x1={X(m.ev)} x2={X(m.ev)} y1={56} y2={64} stroke="#9a9ca3" />
            <line x1={X(m.ev)} x2={X(m.ev)} y1={64} y2={80 + (i % 3) * 10 - 7} stroke="#33363b" />
            <text x={X(m.ev)} y={80 + (i % 3) * 10} fontSize={7} textAnchor="middle" fill="#9a9ca3">
              {m.label}
            </text>
          </g>
        ))}
        {(() => {
          const px = X(Math.min(1e6, Math.max(1e-6, ev)));
          return (
            <g>
              <circle cx={px} cy={44} r={6} fill="#fbbf24" />
              <text x={px} y={30} fontSize={9} textAnchor="middle" fill="#fbbf24">
                one photon
              </text>
            </g>
          );
        })()}
      </svg>
    </figure>
  );
}

// ── Black body ──

const BB = { x0: 40, x1: 310, y0: 150, y1: 16, maxNm: 6000 };

/** Planck curves (and optionally the classical prediction) against wavelength, with the visible band shaded. */
export function BlackBodyChart({ temps, showClassical }: { temps: number[]; showClassical: boolean }) {
  const X = (nm: number) => round3(BB.x0 + (nm / BB.maxNm) * (BB.x1 - BB.x0));
  const peakOfHottest = planck(wienPeakNm(Math.max(...temps)), Math.max(...temps));
  const Y = (v: number) => round3(BB.y0 - Math.min(1.15, v / peakOfHottest) * (BB.y0 - BB.y1) * 0.85);
  const nms = Array.from({ length: 240 }, (_, i) => 60 + i * 25);
  const visStops = Array.from({ length: 12 }, (_, i) => VISIBLE.min + (i * (VISIBLE.max - VISIBLE.min)) / 11);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 180" className="w-full max-w-md" role="img" aria-label={`Black-body curves at ${temps.join(", ")} K, peak at ${wienPeakNm(temps[temps.length - 1]).toFixed(0)} nm${showClassical ? ", with the classical prediction running away at short wavelengths" : ""}`}>
        <defs>
          <linearGradient id="bb-vis" x1="0" x2="1">
            {visStops.map((v, i) => (
              <stop key={v} offset={i / 11} stopColor={visibleColour(v) ?? "#000"} />
            ))}
          </linearGradient>
        </defs>
        <rect x={X(VISIBLE.min)} y={BB.y1} width={X(VISIBLE.max) - X(VISIBLE.min)} height={BB.y0 - BB.y1} fill="url(#bb-vis)" opacity={0.35} />
        <text x={X(565)} y={BB.y1 + 8} fontSize={7} textAnchor="middle" fill="#e5e5e7">
          visible
        </text>
        <line x1={BB.x0} x2={BB.x1} y1={BB.y0} y2={BB.y0} stroke="#6c6f76" />
        <line x1={BB.x0} x2={BB.x0} y1={BB.y0} y2={BB.y1} stroke="#6c6f76" />
        {[0, 1000, 2000, 3000, 4000, 5000, 6000].map((t) => (
          <text key={t} x={X(t)} y={BB.y0 + 11} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        <text x={(BB.x0 + BB.x1) / 2} y={BB.y0 + 24} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          wavelength (nm)
        </text>
        <text x={12} y={(BB.y0 + BB.y1) / 2} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform={`rotate(-90 12 ${(BB.y0 + BB.y1) / 2})`}>
          brightness
        </text>
        {showClassical &&
          (() => {
            const T = temps[temps.length - 1];
            const d = nms.map((nm, i) => `${i ? "L" : "M"}${X(nm)} ${Y(rayleighJeans(nm, T))}`).join(" ");
            return (
              <>
                <path d={d} fill="none" stroke={QUANTITY_COLOR.Q} strokeWidth={1.6} strokeDasharray="5 3" />
                <text x={X(900)} y={BB.y1 + 4} fontSize={8} fill={QUANTITY_COLOR.Q}>
                  classical prediction → ∞
                </text>
              </>
            );
          })()}
        {temps.map((T, k) => {
          const d = nms.map((nm, i) => `${i ? "L" : "M"}${X(nm)} ${Y(planck(nm, T))}`).join(" ");
          const peak = wienPeakNm(T);
          const c = glowColour(T).rgb;
          return (
            <g key={T}>
              <path d={d} fill="none" stroke={`rgb(${c[0]}, ${c[1]}, ${c[2]})`} strokeWidth={2} opacity={k === temps.length - 1 ? 1 : 0.55} />
              {k === temps.length - 1 && peak < BB.maxNm && (
                <>
                  <line x1={X(peak)} x2={X(peak)} y1={Y(planck(peak, T))} y2={BB.y0} stroke="#fbbf24" strokeDasharray="2 3" />
                  <text x={X(peak) + 3} y={Y(planck(peak, T)) - 4} fontSize={8} fill="#fbbf24">
                    peak {peak.toFixed(0)} nm ({T} K)
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** An iron rod glowing at temperature T. */
export function GlowingRod({ T }: { T: number }) {
  const { rgb, brightness } = glowColour(T);
  const lit = T > 750;
  const fill = lit ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` : "#52525b";
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 220 90" className="w-full max-w-60" role="img" aria-label={`Iron rod at ${T} K, ${lit ? "glowing" : "not visibly glowing"}`}>
        {lit && <ellipse cx={110} cy={40} rx={90} ry={26} fill={fill} opacity={0.25 * brightness} />}
        <rect x={30} y={30} width={160} height={20} rx={4} fill={fill} opacity={lit ? 0.4 + 0.6 * brightness : 1} />
        <text x={110} y={80} fontSize={11} textAnchor="middle" fill="#e5e5e7" fontFamily="var(--font-geist-mono), monospace">
          {T.toFixed(0)} K
        </text>
      </svg>
    </figure>
  );
}

// ── Photocell ──

/** A photocell: light on a metal plate, ejected electrons crossing to the collector. */
export function PhotoTube({ nm, plateColour, rate, keFraction, label }: { nm: number; plateColour: string; rate: number; keFraction: number; label: string }) {
  const n = Math.min(14, Math.round(rate * 5));
  const reach = Math.max(0, Math.min(1, keFraction));
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 240 130" className="w-full max-w-72" role="img" aria-label={`${label}: ${n ? `${n} electrons per moment leaving the plate` : "no electrons leave the plate"}`}>
        <ellipse cx={130} cy={70} rx={100} ry={50} fill="none" stroke="#d0d1d4" strokeOpacity={0.4} />
        <rect x={52} y={36} width={8} height={68} fill={plateColour} />
        <rect x={204} y={46} width={6} height={48} fill="#9a9ca3" />
        <motion.path d={`M8 8 L56 ${50} L56 ${90} L8 30 Z`} fill={lightColour(nm)} opacity={0.35} />
        {Array.from({ length: n }, (_, i) => (
          <motion.circle
            key={`${i}-${n}-${reach}`}
            cx={62}
            cy={round3(44 + ((i * 37) % 52))}
            r={2.6}
            fill={QUANTITY_COLOR.electron}
            animate={{ x: [0, round3(140 * reach), reach >= 1 ? 140 : 0] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: (i * 0.137) % 1.4, ease: "linear", times: reach >= 1 ? [0, 0.8, 1] : [0, 0.5, 1] }}
          />
        ))}
        <text x={56} y={120} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          metal plate
        </text>
        <text x={207} y={120} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          collector
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

// ── Current against collector voltage ──

export function IVPlot({ curves, vMin = -4, vMax = 2 }: { curves: { label: string; colour: string; at: (v: number) => number }[]; vMin?: number; vMax?: number }) {
  const X = (v: number) => round3(30 + ((v - vMin) / (vMax - vMin)) * 270);
  const maxI = Math.max(...curves.map((c) => c.at(vMax)), 1);
  const Y = (i: number) => round3(130 - (i / maxI) * 105);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 160" className="w-full max-w-md" role="img" aria-label={`Current against collector voltage: ${curves.map((c) => c.label).join("; ")}`}>
        <line x1={30} x2={300} y1={130} y2={130} stroke="#6c6f76" />
        <line x1={X(0)} x2={X(0)} y1={20} y2={130} stroke="#6c6f76" />
        {[vMin, -2, 0, vMax].map((v) => (
          <text key={v} x={X(v)} y={142} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {v} V
          </text>
        ))}
        <text x={165} y={155} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          collector voltage (negative: pushes electrons back)
        </text>
        {curves.map((c) => {
          const d = Array.from({ length: 121 }, (_, i) => vMin + (i * (vMax - vMin)) / 120)
            .map((v, i) => `${i ? "L" : "M"}${X(v)} ${Y(c.at(v))}`)
            .join(" ");
          return <path key={c.label} d={d} fill="none" stroke={c.colour} strokeWidth={2} />;
        })}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px]">
        {curves.map((c) => (
          <span key={c.label} style={{ color: c.colour }}>
            — {c.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

// ── Stopping potential against frequency ──

export interface V0Point {
  hz: number;
  volts: number;
  series: string;
}

const VP = { x0: 36, x1: 306, y0: 140, y1: 14, maxHz: 2.2e15, maxV: 7 };

export function V0Plot({ points, fits, colours }: { points: V0Point[]; fits: { series: string; slopeVperHz: number; interceptV: number }[]; colours: Record<string, string> }) {
  const X = (hz: number) => round3(VP.x0 + (hz / VP.maxHz) * (VP.x1 - VP.x0));
  const Y = (v: number) => round3(VP.y0 - (v / VP.maxV) * (VP.y0 - VP.y1));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-md" role="img" aria-label={`Stopping potential against frequency: ${points.length} measurements${fits.length ? `, ${fits.length} fitted lines` : ""}`}>
        <line x1={VP.x0} x2={VP.x1} y1={VP.y0} y2={VP.y0} stroke="#6c6f76" />
        <line x1={VP.x0} x2={VP.x0} y1={VP.y0} y2={VP.y1} stroke="#6c6f76" />
        {[0, 0.5e15, 1e15, 1.5e15, 2e15].map((t) => (
          <text key={t} x={X(t)} y={VP.y0 + 11} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {t ? `${(t / 1e15).toFixed(1)}` : "0"}
          </text>
        ))}
        <text x={(VP.x0 + VP.x1) / 2} y={VP.y0 + 24} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          frequency (× 10¹⁵ Hz)
        </text>
        {[0, 2, 4, 6].map((v) => (
          <text key={v} x={VP.x0 - 4} y={Y(v) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
            {v}
          </text>
        ))}
        <text x={12} y={(VP.y0 + VP.y1) / 2} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform={`rotate(-90 12 ${(VP.y0 + VP.y1) / 2})`}>
          stopping potential V₀ (V)
        </text>
        {fits.map((f) => {
          const threshold = -f.interceptV / f.slopeVperHz;
          return (
            <g key={f.series}>
              <line x1={X(threshold)} y1={Y(0)} x2={X(VP.maxHz)} y2={Y(f.slopeVperHz * VP.maxHz + f.interceptV)} stroke={colours[f.series]} strokeWidth={1.4} />
              <circle cx={X(threshold)} cy={Y(0)} r={2.5} fill="none" stroke={colours[f.series]} />
            </g>
          );
        })}
        {points.map((p, i) => (
          <circle key={i} cx={X(p.hz)} cy={Y(p.volts)} r={2.8} fill={colours[p.series]} stroke="#0e0f11" strokeWidth={0.6} />
        ))}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px]">
        {Object.entries(colours).map(([s, c]) => (
          <span key={s} style={{ color: c }}>
            ● {s}
          </span>
        ))}
        <span className="text-foreground-muted">measured (simulated, with noise)</span>
      </div>
    </figure>
  );
}
