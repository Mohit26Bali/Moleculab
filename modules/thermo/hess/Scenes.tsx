"use client";

import { seededRng } from "@/chem-engine/structure/noise";
import { round3 } from "@/lib/round";

/**
 * Thermite (an animation; never done in a school lab): iron(III) oxide and
 * aluminium powder in a clay pot, lit by a magnesium fuse; a blinding flash,
 * sparks, and white-hot molten iron running out into a tray of sand.
 * FLAG: the temperature reached (about 2500 °C, often quoted). VERIFY.
 */
export function ThermiteScene({ t }: { t: number }) {
  const W = 300;
  const H = 200;
  const lit = t > 0.15;
  const burn = Math.min(1, Math.max(0, (t - 0.15) / 0.5));
  const pour = Math.min(1, Math.max(0, (t - 0.45) / 0.5));
  const rng = seededRng(5);
  const sparks = Array.from({ length: 26 }, () => ({ a: -Math.PI / 2 + (rng() - 0.5) * 2.4, v: 30 + rng() * 60, ph: rng() }));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Thermite: ${!lit ? "a clay pot of iron oxide and aluminium powder, with a magnesium fuse" : pour < 0.3 ? "a blinding white flash and showers of sparks" : "molten iron running out of the pot into the sand"}`}>
        {lit && burn < 1 && <circle cx={150} cy={70} r={round3(30 + burn * 50)} fill="#fff7ed" fillOpacity={round3(0.5 * (1 - burn) + 0.1)} />}
        {/* stand and pot */}
        <line x1={110} y1={110} x2={95} y2={170} stroke="#6c6f76" strokeWidth={3} />
        <line x1={190} y1={110} x2={205} y2={170} stroke="#6c6f76" strokeWidth={3} />
        <path d="M115 60 L185 60 L165 112 L135 112 Z" fill="#b45309" stroke="#78350f" strokeWidth={2} />
        <path d="M120 64 L180 64 L176 74 L124 74 Z" fill={lit ? "#fde68a" : "#7f1d1d"} fillOpacity={lit ? round3(0.6 + 0.4 * (1 - burn)) : 0.9} />
        {!lit && <line x1={150} y1={64} x2={152} y2={40} stroke="#d4d4d8" strokeWidth={1.5} />}
        {lit &&
          burn < 1 &&
          sparks.map((s, i) => {
            const k = (burn * 3 + s.ph) % 1;
            return <circle key={i} cx={round3(150 + Math.cos(s.a) * s.v * k)} cy={round3(64 + Math.sin(s.a) * s.v * k + 40 * k * k)} r={1.6} fill="#fde047" fillOpacity={round3(1 - k)} />;
          })}
        {/* molten iron */}
        {pour > 0 && <path d={`M147 112 Q148 ${round3(112 + 40 * pour)} 150 ${round3(112 + 62 * pour)}`} stroke="#fdba74" strokeWidth={5} fill="none" strokeLinecap="round" />}
        <rect x={90} y={172} width={120} height={16} rx={3} fill="#a8a29e" fillOpacity={0.6} />
        {pour > 0.4 && <ellipse cx={150} cy={175} rx={round3(10 + 24 * pour)} ry={4} fill="#fb923c" />}
        <text x={W / 2} y={H - 2} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          Fe₂O₃ + 2Al → Al₂O₃ + 2Fe, about 2500 °C · never done in a school lab
        </text>
      </svg>
    </figure>
  );
}

/**
 * A few drops of water on white anhydrous copper(II) sulfate: it turns blue
 * and hisses, with a puff of steam. Too fast and too messy to measure cleanly.
 */
export function HydrateScene({ t }: { t: number }) {
  const W = 260;
  const H = 150;
  const blue = Math.min(1, t * 1.6);
  const rng = seededRng(9);
  const grains = Array.from({ length: 60 }, () => ({ x: 80 + rng() * 100, y: 96 + rng() * 14, near: rng() }));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xs" role="img" aria-label={`Water dripped onto white anhydrous copper sulfate: ${t > 0.3 ? "it turns blue and steams" : "a white powder in a dish"}`}>
        <path d="M60 100 Q130 140 200 100" fill="none" stroke="#9a9ca3" strokeWidth={2} />
        {grains.map((g, i) => (
          <circle key={i} cx={round3(g.x)} cy={round3(g.y)} r={2.6} fill={g.near < blue ? "#3b82f6" : "#f5f5f4"} />
        ))}
        {t > 0.05 && t < 0.4 && <circle cx={130} cy={round3(30 + t * 150)} r={4} fill="#7dd3fc" />}
        {t > 0.3 &&
          [0, 1, 2].map((i) => (
            <circle key={i} cx={120 + i * 10} cy={round3(80 - ((t * 80 + i * 13) % 50))} r={6 + i} fill="#ececec" fillOpacity={round3(0.25 * (1 - t))} />
          ))}
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          CuSO₄ (white) + 5H₂O → CuSO₄·5H₂O (blue): hot, fast, hard to measure
        </text>
      </svg>
    </figure>
  );
}

/**
 * Given equations with their multipliers, and what they add up to: species that
 * appear on both sides cancel. Green when the sum is the target.
 */
export function HessWorkbench({ rows, sum, target, reached }: { rows: { k: number; label: string; eq: string; dH: string }[]; sum: { eq: string; dH: string } | null; target: string; reached: boolean }) {
  return (
    <div className="w-full space-y-1.5 text-sm" role="group" aria-label={`Combining equations to reach ${target}${reached ? ": reached" : ""}`}>
      <p className="text-xs text-foreground-muted">
        Target: <span className="font-semibold text-foreground">{target}</span>
      </p>
      {rows.map((r, i) => (
        <div key={i} className={`flex flex-wrap items-baseline gap-x-2 rounded border px-2 py-1 ${r.k === 0 ? "border-panel-border opacity-50" : r.k < 0 ? "border-sky-700/60" : "border-panel-border"}`}>
          <span className="w-20 shrink-0 text-xs text-foreground-muted">{r.label}</span>
          <span className="min-w-0 flex-1">{r.eq}</span>
          <span className="font-mono text-xs">{r.dH}</span>
        </div>
      ))}
      {sum && (
        <div className={`flex flex-wrap items-baseline gap-x-2 rounded border-2 px-2 py-1 ${reached ? "border-emerald-500/70" : "border-amber-500/60"}`}>
          <span className="w-20 shrink-0 text-xs font-semibold">{reached ? "sum = target" : "sum"}</span>
          <span className="min-w-0 flex-1 font-semibold">{sum.eq || "nothing left"}</span>
          <span className="font-mono text-xs font-semibold">{sum.dH}</span>
        </div>
      )}
    </div>
  );
}
