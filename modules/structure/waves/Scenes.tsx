"use client";

import { motion } from "motion/react";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

// ── Davisson–Germer apparatus ──

/** Electron gun, nickel crystal, and a detector on an arm that swings round. */
export function DGApparatus({ angleDeg, volts }: { angleDeg: number; volts: number }) {
  const cx = 160;
  const cy = 130;
  const a = (angleDeg * Math.PI) / 180;
  // The beam comes straight down onto the crystal; θ is measured from the beam's reverse.
  const dx = round3(cx + 95 * Math.sin(a));
  const dy = round3(cy - 95 * Math.cos(a));
  return (
    <svg viewBox="0 0 320 160" className="w-full max-w-md" role="img" aria-label={`Davisson–Germer: ${volts} V electrons hit a nickel crystal; detector at ${angleDeg.toFixed(0)}°`}>
      <rect x={cx - 10} y={8} width={20} height={26} rx={3} fill="#4b4e54" />
      <text x={cx - 16} y={22} fontSize={8} textAnchor="end" fill="#9a9ca3">
        electron gun ({volts} V)
      </text>
      <line x1={cx} y1={34} x2={cx} y2={cy - 6} stroke={QUANTITY_COLOR.electron} strokeWidth={2} strokeDasharray="4 3" />
      <rect x={cx - 40} y={cy - 6} width={80} height={12} fill="#a1a1aa" />
      <text x={cx} y={cy + 20} fontSize={8} textAnchor="middle" fill="#9a9ca3">
        nickel crystal
      </text>
      <path d={`M${cx} ${cy - 30} A30 30 0 0 1 ${round3(cx + 30 * Math.sin(a))} ${round3(cy - 30 * Math.cos(a))}`} fill="none" stroke="#fbbf24" strokeWidth={1} />
      <text x={cx + 12} y={cy - 34} fontSize={8} fill="#fbbf24">
        θ = {angleDeg.toFixed(0)}°
      </text>
      <line x1={cx} y1={cy} x2={dx} y2={dy} stroke="#6c6f76" strokeWidth={1.5} />
      <rect x={dx - 8} y={dy - 8} width={16} height={16} rx={3} fill="#0ea5e9" transform={`rotate(${angleDeg} ${dx} ${dy})`} />
      <text x={dx + 12} y={dy} fontSize={8} fill="#9a9ca3">
        detector
      </text>
    </svg>
  );
}

/** Counts against detector angle, with what tiny balls would give for comparison. */
export function CountsPlot({ readings, smooth, peakDeg, predictedDeg }: { readings: [number, number][]; smooth?: (deg: number) => number; peakDeg?: number; predictedDeg?: number | null }) {
  const X = (d: number) => round3(36 + (d / 90) * 270);
  const maxC = 1100;
  const Y = (c: number) => round3(140 - (Math.min(c, maxC) / maxC) * 125);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-md" role="img" aria-label={`Detector counts: ${readings.length} angles measured${peakDeg !== undefined ? `, peak at ${peakDeg}°` : ""}`}>
        <line x1={36} x2={306} y1={140} y2={140} stroke="#6c6f76" />
        <line x1={36} x2={36} y1={140} y2={14} stroke="#6c6f76" />
        {[0, 15, 30, 45, 60, 75, 90].map((d) => (
          <text key={d} x={X(d)} y={151} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {d}°
          </text>
        ))}
        <text x={171} y={164} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          detector angle θ
        </text>
        <text x={12} y={77} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform="rotate(-90 12 77)">
          electrons counted
        </text>
        {smooth && (
          <path
            d={Array.from({ length: 91 }, (_, d) => `${d ? "L" : "M"}${X(d)} ${Y(smooth(d))}`).join(" ")}
            fill="none"
            stroke="#9a9ca3"
            strokeDasharray="4 3"
          />
        )}
        {readings.map(([d, c]) => (
          <circle key={d} cx={X(d)} cy={Y(c)} r={1.8} fill="#38bdf8" />
        ))}
        {predictedDeg != null && (
          <line x1={X(predictedDeg)} x2={X(predictedDeg)} y1={14} y2={140} stroke="#4ade80" strokeDasharray="2 3" />
        )}
        {peakDeg !== undefined && (
          <>
            <line x1={X(peakDeg)} x2={X(peakDeg)} y1={14} y2={140} stroke="#fbbf24" strokeDasharray="4 3" />
            <text x={X(peakDeg) + 3} y={22} fontSize={8} fill="#fbbf24">
              peak {peakDeg}°
            </text>
          </>
        )}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px] text-foreground-muted">
        <span className="text-sky-400">● measured (simulated, with noise)</span>
        {smooth && <span>- - if electrons were tiny balls</span>}
        {predictedDeg != null && <span className="text-green-400">- - de Broglie&apos;s prediction</span>}
      </div>
    </figure>
  );
}

/** Rows of atoms reflecting a wave: two rays whose path difference is d sin θ. */
export function CrystalRays({ angleDeg, constructive }: { angleDeg: number; constructive: boolean }) {
  const a = (angleDeg * Math.PI) / 180;
  const atoms = Array.from({ length: 6 }, (_, i) => 60 + i * 40);
  const out = (x: number) => `M${x} 120 L${round3(x + 90 * Math.sin(a))} ${round3(120 - 90 * Math.cos(a))}`;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 150" className="w-full max-w-md" role="img" aria-label={`Waves scattered from neighbouring atoms ${constructive ? "add up" : "cancel"} at ${angleDeg.toFixed(0)}°`}>
        {atoms.map((x) => (
          <circle key={x} cx={x} cy={124} r={6} fill="#a1a1aa" />
        ))}
        <text x={160} y={144} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          nickel atoms, d = 2.15 Å apart
        </text>
        {[100, 140].map((x) => (
          <g key={x}>
            <line x1={x} y1={20} x2={x} y2={118} stroke={QUANTITY_COLOR.electron} strokeWidth={1.2} strokeDasharray="3 3" />
            <path d={out(x)} stroke={constructive ? "#4ade80" : QUANTITY_COLOR.Q} strokeWidth={1.6} fill="none" />
          </g>
        ))}
        <line x1={100} y1={120} x2={round3(100 + 40 * Math.sin(a) * Math.sin(a))} y2={round3(120 - 40 * Math.sin(a) * Math.cos(a))} stroke="#fbbf24" strokeWidth={2} />
        <text x={16} y={16} fontSize={9} fill={constructive ? "#4ade80" : QUANTITY_COLOR.Q}>
          {constructive ? "extra path = one wavelength: the waves add" : "extra path ≠ whole wavelengths: the waves cancel"}
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">The yellow segment is the extra path, d sin θ</figcaption>
    </figure>
  );
}

// ── Sizes on a log scale ──

export function LogLengths({ items }: { items: { label: string; metres: number; colour: string }[] }) {
  const lo = -36;
  const hi = 0;
  const X = (m: number) => round3(16 + ((Math.log10(m) - lo) / (hi - lo)) * 290);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 120" className="w-full max-w-lg" role="img" aria-label={items.map((i) => `${i.label}: ${i.metres.toExponential(1)} m`).join("; ")}>
        <line x1={16} x2={306} y1={60} y2={60} stroke="#6c6f76" />
        {[-36, -30, -24, -18, -12, -6, 0].map((t) => (
          <text key={t} x={X(10 ** t)} y={74} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            10{t === 0 ? "⁰" : `⁻${String(-t).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}`} m
          </text>
        ))}
        {items.map((it, i) => (
          <g key={it.label}>
            <circle cx={X(it.metres)} cy={60} r={4} fill={it.colour} />
            <line x1={X(it.metres)} x2={X(it.metres)} y1={56} y2={i % 2 ? 40 : 26} stroke={it.colour} />
            <text x={X(it.metres)} y={i % 2 ? 36 : 22} fontSize={8} textAnchor="middle" fill={it.colour}>
              {it.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Log scale: each step is a million times smaller</figcaption>
    </figure>
  );
}

/** Orbits n = 1, 2, 3 with n electron wavelengths fitting round each: 2πrₙ = nλₙ (de Broglie's reason for Bohr's rule). */
export function OrbitWave() {
  const panels = [1, 2, 3].map((n, i) => {
    const r = 18 + n * 12;
    const cx = 52 + i * 118;
    const pts = Array.from({ length: 241 }, (_, k) => {
      const t = (k / 240) * 2 * Math.PI;
      const rr = r + 6 * Math.sin(n * t);
      return `${k ? "L" : "M"}${round3(cx + rr * Math.cos(t))} ${round3(70 + rr * Math.sin(t))}`;
    });
    return { n, r, cx, d: pts.join(" ") };
  });
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 360 140" className="w-full max-w-md" role="img" aria-label="Orbits 1, 2 and 3 with 1, 2 and 3 electron wavelengths fitting round them">
        {panels.map((p) => (
          <g key={p.n}>
            <circle cx={p.cx} cy={70} r={p.r} fill="none" stroke="#4b4e54" strokeDasharray="3 3" />
            <path d={p.d} fill="none" stroke={QUANTITY_COLOR.electron} strokeWidth={2} />
            <circle cx={p.cx} cy={70} r={3.5} fill={QUANTITY_COLOR.positive} />
            <text x={p.cx} y={134} fontSize={9} textAnchor="middle" fill="#9a9ca3">
              n = {p.n}: {p.n} wavelength{p.n > 1 ? "s" : ""}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="max-w-sm text-center text-[11px] text-foreground-muted">
        Only orbits that fit a whole number of wavelengths are allowed: 2πr = nλ, which is Bohr&apos;s mvr = nh/2π. For n = 1, λ = 332 pm = 2π × 52.9 pm.
      </figcaption>
    </figure>
  );
}

// ── Wave packets ──

export function PacketPlot({ xs, wave, envelope, label }: { xs: number[]; wave: number[]; envelope: number[]; label: string }) {
  const X = (x: number) => round3(10 + ((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * 300);
  const Y = (v: number) => round3(60 - v * 48);
  const d = (vals: number[]) => xs.map((x, i) => `${i ? "L" : "M"}${X(x)} ${Y(vals[i])}`).join(" ");
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 120" className="w-full max-w-lg" role="img" aria-label={label}>
        <line x1={10} x2={310} y1={60} y2={60} stroke="#33363b" />
        <path d={d(envelope)} fill="none" stroke="#fbbf24" strokeWidth={1} strokeDasharray="4 3" />
        <path d={d(envelope.map((e) => -e))} fill="none" stroke="#fbbf24" strokeWidth={1} strokeDasharray="4 3" />
        <path d={d(wave)} fill="none" stroke={QUANTITY_COLOR.electron} strokeWidth={1.6} />
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

/** The mix of wavenumbers (momenta) in the packet. */
export function MomentumMix({ k0, spreadK }: { k0: number; spreadK: number }) {
  const ks = Array.from({ length: 41 }, (_, i) => k0 - 2 + i * 0.1);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 110" className="w-full max-w-md" role="img" aria-label={`Spread of wavelengths mixed in: ${spreadK.toFixed(2)}`}>
        {ks.map((k, i) => {
          const h = 80 * Math.exp(-((k - k0) ** 2) / (spreadK * spreadK));
          return <motion.rect key={i} x={round3(14 + i * 7.3)} width={5} initial={false} animate={{ y: round3(90 - h), height: round3(h) }} fill="#a78bfa" />;
        })}
        <line x1={10} x2={310} y1={90} y2={90} stroke="#6c6f76" />
        <text x={160} y={104} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          wavenumber (momentum p = h/λ) of each wave mixed in
        </text>
      </svg>
    </figure>
  );
}

// ── Double slit ──

export function SlitScreen({ hits, label }: { hits: number[]; label: string }) {
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 140" className="w-full max-w-md" role="img" aria-label={label}>
        <rect x={0} y={0} width={320} height={140} fill="#05070d" rx={6} />
        {hits.map((u, i) => (
          <circle key={i} cx={round3(160 + u * 150)} cy={round3(10 + ((i * 7919) % 120))} r={1.2} fill="#7dd3fc" opacity={0.8} />
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

// ── Speeds compared ──

export function SpeedBars({ bars }: { bars: { label: string; value: number; colour: string }[] }) {
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <div className="w-full space-y-1.5 text-xs">
      {bars.map((b) => (
        <div key={b.label} className="flex items-center gap-2">
          <span className="w-40 shrink-0 text-right">{b.label}</span>
          <div className="h-4 flex-1 rounded bg-background/60">
            <div className="h-4 rounded" style={{ width: `${(b.value / max) * 100}%`, background: b.colour }} />
          </div>
        </div>
      ))}
    </div>
  );
}
