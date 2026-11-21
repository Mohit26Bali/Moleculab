"use client";

import { motion } from "motion/react";
import type { HeatingSegment, HeatingState } from "@/chem-engine/basic-concepts/matter";
import type { Sample } from "@/chem-data/samples";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

// ── Jars ──

function JarIcon({ s }: { s: Sample }) {
  const gas = s.arrangement === "gas";
  return (
    <svg viewBox="0 0 60 70" className="h-16 w-14" aria-hidden>
      <rect x={10} y={8} width={40} height={56} rx={6} fill="none" stroke="#d0d1d4" strokeWidth={2} />
      <rect x={14} y={2} width={32} height={8} rx={2} fill="#6c6f76" />
      {s.arrangement === "lattice" &&
        Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${14 + (i % 4) * 9} ${58 - Math.floor(i / 4) * 7} q4 -6 8 0`} stroke={s.look} strokeWidth={3} fill="none" />)}
      {s.arrangement === "liquid" && <rect x={12} y={26} width={36} height={36} rx={4} fill={s.look} opacity={0.45} />}
      {gas && <rect x={12} y={12} width={36} height={50} rx={4} fill={s.look} opacity={0.08} />}
    </svg>
  );
}

/** The jars on the bench; clicking one points the lens at it. */
export function JarsSee({ samples, selected, visited, onSelect }: { samples: Sample[]; selected: string; visited?: Set<string>; onSelect?: (id: string) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {samples.map((s) => (
        <button
          key={s.id}
          type="button"
          disabled={!onSelect}
          onClick={() => onSelect?.(s.id)}
          aria-pressed={selected === s.id}
          className={`flex flex-col items-center rounded-lg border px-2 py-1 text-xs ${selected === s.id ? "border-accent bg-accent/15" : "border-panel-border hover:border-accent"} disabled:cursor-default`}
        >
          <JarIcon s={s} />
          <span>{s.name}</span>
          {visited && <span className="text-[10px] text-foreground-muted">{visited.has(s.id) ? "✓ looked inside" : "tap to zoom in"}</span>}
        </button>
      ))}
    </div>
  );
}

// ── Heating on a hot plate ──

const BK = { x: 60, y: 40, w: 120, h: 130 };

/** A beaker of ice/water/steam on a hot plate, with a thermometer. */
export function BeakerSee({ state, heating, tint = "#7dd3fc", solidLook = "#e0f2fe" }: { state: HeatingState; heating: boolean; tint?: string; solidLook?: string }) {
  const solidLeft = state.phase === "solid" ? 1 : state.phase === "melting" ? 1 - state.fraction : 0;
  const liquidLeft = state.phase === "solid" ? 0 : state.phase === "melting" ? state.fraction : state.phase === "liquid" ? 1 : state.phase === "boiling" ? 1 - state.fraction : 0;
  const bottom = BK.y + BK.h;
  const liquidTop = round3(bottom - 6 - liquidLeft * 62);
  const cube = 26 * Math.cbrt(solidLeft);
  const tY = round3(150 - Math.max(-30, Math.min(130, state.tempC)) * 0.9);
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 260 220" className="w-full max-w-72" role="img" aria-label={`Beaker on a hot plate: thermometer reads ${state.tempC.toFixed(1)} °C; ${state.phase}`}>
        {/* hot plate */}
        <rect x={40} y={bottom + 4} width={160} height={14} rx={3} fill="#33363b" />
        <motion.rect x={52} y={bottom + 4} width={136} height={4} rx={2} fill="#f97316" animate={{ opacity: heating ? [0.5, 1, 0.5] : 0.1 }} transition={{ duration: 1, repeat: heating ? Infinity : 0 }} />
        {/* liquid */}
        <motion.rect x={BK.x + 3} width={BK.w - 6} initial={false} animate={{ y: liquidTop, height: bottom - 3 - liquidTop }} fill={tint} opacity={0.35} transition={{ duration: 0.2 }} />
        {/* ice cubes */}
        {solidLeft > 0 &&
          [0, 1, 2].map((i) => (
            <rect
              key={i}
              x={round3(BK.x + 18 + i * 32 + (26 - cube) / 2)}
              y={round3(Math.min(liquidTop, bottom - 4) - cube * 0.9 + (i % 2) * 4)}
              width={round3(cube)}
              height={round3(cube)}
              rx={4}
              fill={solidLook}
              opacity={0.85}
              stroke="#f8fafc"
            />
          ))}
        {/* bubbles while boiling, wisps of steam above */}
        {state.phase === "boiling" &&
          [0, 1, 2, 3].map((i) => (
            <motion.circle
              key={i}
              cx={BK.x + 25 + i * 22}
              cy={bottom - 8}
              r={3}
              fill="none"
              stroke="#e0f2fe"
              animate={{ y: [0, round3(liquidTop + 12 - bottom)], opacity: [1, 0] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.22 }}
            />
          ))}
        {(state.phase === "boiling" || state.phase === "gas") &&
          [0, 1, 2].map((i) => (
            <motion.path
              key={`s${i}`}
              d={`M${BK.x + 30 + i * 30} ${BK.y} q-8 -12 0 -24 q8 -12 0 -24`}
              stroke="#e5e5e7"
              strokeWidth={2}
              fill="none"
              animate={{ opacity: [0, 0.6, 0], y: [0, -8] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.5 }}
            />
          ))}
        {/* beaker */}
        <path d={`M${BK.x} ${BK.y} L${BK.x} ${bottom} L${BK.x + BK.w} ${bottom} L${BK.x + BK.w} ${BK.y}`} fill="none" stroke="#d0d1d4" strokeWidth={2.2} />
        {/* thermometer */}
        <rect x={214} y={18} width={10} height={150} rx={5} fill="#0e0f11" stroke="#6c6f76" />
        <circle cx={219} cy={174} r={8} fill="#ef4444" />
        <motion.rect x={217} width={6} initial={false} animate={{ y: tY, height: 172 - tY }} transition={{ duration: 0.2 }} fill="#ef4444" />
        {[0, 100].map((c) => (
          <g key={c}>
            <line x1={224} x2={230} y1={150 - c * 0.9} y2={150 - c * 0.9} stroke="#9a9ca3" />
            <text x={232} y={153 - c * 0.9} fontSize={8} fill="#9a9ca3">
              {c}
            </text>
          </g>
        ))}
        <text x={219} y={200} fontSize={12} textAnchor="middle" fill="#f8fafc" fontFamily="var(--font-geist-mono), monospace">
          {state.tempC.toFixed(1)} °C
        </text>
      </svg>
    </figure>
  );
}

// ── Heating curve ──

const CH = { x: 40, y: 12, w: 250, h: 150 };

/** Temperature against heat added, with the current point and the flat steps labelled. */
export function HeatingCurveChart({ curve, q, name }: { curve: HeatingSegment[]; q: number; name: string }) {
  const qMax = curve[curve.length - 1].q1;
  const tMin = curve[0].t0;
  const tMax = curve[curve.length - 1].t1;
  const X = (v: number) => round3(CH.x + (v / qMax) * CH.w);
  const Y = (t: number) => round3(CH.y + CH.h - ((t - tMin) / (tMax - tMin)) * CH.h);
  const seg = curve.find((s) => q <= s.q1) ?? curve[curve.length - 1];
  const f = seg.q1 === seg.q0 ? 1 : Math.min(1, Math.max(0, (q - seg.q0) / (seg.q1 - seg.q0)));
  const t = seg.t0 + (seg.t1 - seg.t0) * f;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 300 200" className="w-full max-w-sm" role="img" aria-label={`Heating curve of ${name}: now at ${t.toFixed(1)} °C after ${q.toFixed(0)} J`}>
        <line x1={CH.x} x2={CH.x} y1={CH.y} y2={CH.y + CH.h} stroke="#6c6f76" />
        <line x1={CH.x} x2={CH.x + CH.w} y1={CH.y + CH.h} y2={CH.y + CH.h} stroke="#6c6f76" />
        {curve.map((s) => (
          <line key={s.phase} x1={X(s.q0)} y1={Y(s.t0)} x2={X(s.q1)} y2={Y(s.t1)} stroke={s.t0 === s.t1 ? QUANTITY_COLOR.enthalpy : "#e5e5e7"} strokeWidth={s.t0 === s.t1 ? 3 : 2} />
        ))}
        {curve
          .filter((s) => s.t0 === s.t1)
          .map((s) => (
            <g key={`l${s.phase}`}>
              <text x={X((s.q0 + s.q1) / 2)} y={Y(s.t0) - 6} fontSize={9} textAnchor="middle" fill={QUANTITY_COLOR.enthalpy}>
                {s.phase} ({s.t0} °C)
              </text>
            </g>
          ))}
        <circle cx={X(q)} cy={Y(t)} r={5} fill={QUANTITY_COLOR.Q} stroke="#0e0f11" />
        <text x={CH.x - 4} y={Y(tMax) + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
          {tMax}
        </text>
        <text x={CH.x - 4} y={Y(tMin) + 3} fontSize={8} textAnchor="end" fill="#9a9ca3">
          {tMin}
        </text>
        <text x={12} y={CH.y + CH.h / 2} fontSize={9} fill="#9a9ca3" transform={`rotate(-90 12 ${CH.y + CH.h / 2})`} textAnchor="middle">
          temperature (°C)
        </text>
        <text x={CH.x + CH.w / 2} y={CH.y + CH.h + 16} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          heat added (J), total {qMax.toFixed(0)} J
        </text>
      </svg>
    </figure>
  );
}

// ── Steam: two cubes to scale ──

export function VolumeCubes({ liquidML, steamL, done }: { liquidML: number; steamL: number; done: boolean }) {
  const small = 10;
  const big = round3(small * Math.cbrt((steamL * 1000) / liquidML));
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 300 180" className="w-full max-w-sm" role="img" aria-label={`1 g of water: ${liquidML.toFixed(2)} mL as liquid, ${steamL.toFixed(2)} L as steam`}>
        <rect x={30} y={160 - small} width={small} height={small} fill="#7dd3fc" opacity={0.7} />
        <text x={35} y={175} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          liquid
        </text>
        <motion.rect x={110} y={160 - big} width={big} height={big} fill="#e5e5e7" fillOpacity={0.12} stroke="#e5e5e7" strokeDasharray="4 3" initial={false} animate={{ opacity: done ? 1 : 0 }} transition={{ duration: 1.2 }} />
        {done && (
          <text x={110 + big / 2} y={175} fontSize={9} textAnchor="middle" fill="#9a9ca3">
            the same 1 g as steam ({steamL.toFixed(2)} L)
          </text>
        )}
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">Drawn to scale: cube edges {done ? `1 : ${(big / small).toFixed(1)}` : "…"}</figcaption>
    </figure>
  );
}

// ── Ice floating ──

export function FloatSee({ dropped, submerged }: { dropped: boolean; submerged: number }) {
  const surface = 90;
  const cube = 44;
  const y = dropped ? round3(surface - cube * (1 - submerged)) : 10;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 220 200" className="w-full max-w-64" role="img" aria-label={dropped ? `Ice floats with ${(submerged * 100).toFixed(0)} % below the surface` : "An ice cube above a glass of water"}>
        <rect x={42} y={surface} width={136} height={92} fill="#7dd3fc" opacity={0.3} />
        <motion.rect x={88} width={cube} height={cube} rx={5} fill="#e0f2fe" opacity={0.85} stroke="#f8fafc" initial={false} animate={{ y }} transition={{ type: "spring", stiffness: 60, damping: 9 }} />
        <path d="M40 40 L40 184 L180 184 L180 40" fill="none" stroke="#d0d1d4" strokeWidth={2.2} />
        <line x1={42} x2={178} y1={surface} y2={surface} stroke="#7dd3fc" strokeWidth={1.5} />
        {dropped && (
          <text x={110} y={197} fontSize={10} textAnchor="middle" fill="#9a9ca3">
            {(submerged * 100).toFixed(0)} % of the ice is under the surface
          </text>
        )}
      </svg>
    </figure>
  );
}

// ── Electrolysis ──

/** Two inverted tubes over water: hydrogen collects at one electrode, oxygen at the other, 2 : 1 by volume. */
export function ElectrolysisSee({ done }: { done: boolean }) {
  const tube = (x: number, gasH: number, label: string) => (
    <g>
      <motion.rect x={x + 2} y={42} width={26} initial={false} animate={{ height: done ? gasH : 0 }} transition={{ duration: 2 }} fill="#e5e5e7" opacity={0.25} />
      <path d={`M${x} 150 L${x} 44 Q${x + 15} 30 ${x + 30} 44 L${x + 30} 150`} fill="none" stroke="#d0d1d4" strokeWidth={2} />
      <line x1={x + 15} x2={x + 15} y1={150} y2={190} stroke="#9a9ca3" strokeWidth={3} />
      {done && (
        <text x={x + 15} y={36} fontSize={10} textAnchor="middle" fill="#e5e5e7">
          {label}
        </text>
      )}
      {done &&
        [0, 1, 2].map((i) => (
          <motion.circle key={i} cx={x + 10 + i * 5} cy={146} r={2} fill="none" stroke="#e5e5e7" animate={{ y: [0, -60], opacity: [1, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.35 }} />
        ))}
    </g>
  );
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 220 210" className="w-full max-w-56" role="img" aria-label={done ? "Electrolysis: hydrogen and oxygen collect, 2 : 1 by volume" : "Electrolysis cell, switched off"}>
        <rect x={20} y={90} width={180} height={100} fill="#7dd3fc" opacity={0.25} />
        <path d="M20 70 L20 190 L200 190 L200 70" fill="none" stroke="#d0d1d4" strokeWidth={2} />
        {tube(50, 72, "H₂")}
        {tube(140, 36, "O₂")}
        <rect x={92} y={196} width={36} height={12} rx={2} fill={done ? "#facc15" : "#4b4e54"} />
        <text x={110} y={205} fontSize={8} textAnchor="middle" fill="#0e0f11">
          {done ? "on" : "off"}
        </text>
      </svg>
    </figure>
  );
}

// ── Air ──

export function AirComposition({ shown }: { shown: boolean }) {
  const parts = [
    { f: "N₂", v: 78.08, c: "#3050f8" },
    { f: "O₂", v: 20.95, c: "#ff0d0d" },
    { f: "Ar", v: 0.93, c: "#80d1e3" },
  ];
  return (
    <div className="w-full space-y-2">
      <div className="flex h-8 w-full overflow-hidden rounded border border-panel-border">
        {parts.map((p) => (
          <motion.div key={p.f} initial={{ width: 0 }} animate={{ width: shown ? `${p.v}%` : 0 }} transition={{ duration: 1 }} style={{ background: p.c, opacity: 0.7 }} />
        ))}
      </div>
      {shown && (
        <p className="text-center text-xs text-foreground-muted">
          Dry air by volume: {parts.map((p) => `${p.f} ${p.v} %`).join(", ")}, plus traces (CO₂ ≈ 0.04 %).
        </p>
      )}
    </div>
  );
}

// ── Classification tree ──

const CLASS_COLOUR: Record<string, string> = {
  element: "#38bdf8",
  compound: "#a78bfa",
  "homogeneous mixture": "#34d399",
  "heterogeneous mixture": "#fbbf24",
};

export function ClassificationTree({ highlight }: { highlight?: string }) {
  const box = (label: string, sub?: string) => (
    <div
      className={`rounded-lg border px-2 py-1 text-center text-xs ${highlight === label ? "ring-2 ring-offset-1 ring-offset-panel" : ""}`}
      style={{ borderColor: CLASS_COLOUR[label] ?? "#4b4e54", color: CLASS_COLOUR[label], ...(highlight === label ? { boxShadow: `0 0 0 2px ${CLASS_COLOUR[label]}` } : {}) }}
    >
      <div className="font-semibold">{label}</div>
      {sub && <div className="text-[10px] text-foreground-muted">{sub}</div>}
    </div>
  );
  return (
    <div className="space-y-2 text-xs">
      <div className="mx-auto w-fit rounded-lg border border-panel-border px-3 py-1 font-semibold">Matter</div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="text-center text-[11px] text-foreground-muted">one kind of particle</div>
          <div className="mx-auto w-fit rounded-lg border border-panel-border px-2 py-1 font-semibold">Pure substance</div>
          <div className="grid grid-cols-2 gap-1">
            {box("element", "one kind of atom: Cu, O₂, O₃")}
            {box("compound", "elements combined, fixed ratio: H₂O, NaCl")}
          </div>
          <p className="text-center text-[10px] text-foreground-muted">compound → elements only by a chemical change</p>
        </div>
        <div className="space-y-2">
          <div className="text-center text-[11px] text-foreground-muted">several kinds, not combined</div>
          <div className="mx-auto w-fit rounded-lg border border-panel-border px-2 py-1 font-semibold">Mixture</div>
          <div className="grid grid-cols-2 gap-1">
            {box("homogeneous mixture", "same throughout: air, brass, salt water")}
            {box("heterogeneous mixture", "visibly uneven: sand in water, milk")}
          </div>
          <p className="text-center text-[10px] text-foreground-muted">separated by physical methods: filtering, distilling…</p>
        </div>
      </div>
    </div>
  );
}

export { CLASS_COLOUR };
