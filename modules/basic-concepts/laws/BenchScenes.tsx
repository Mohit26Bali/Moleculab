"use client";

import { useId } from "react";
import { motion } from "motion/react";
import type { Equation } from "@/chem-engine/basic-concepts/balance";
import { gasVolumesFrom } from "@/chem-engine/basic-concepts/stoichiometry";
import { AnimatedNumber, LabBalance, PAN_Y } from "@/components/chem/LabBalance";
import { formatFormula } from "@/lib/formatFormula";
import { CANDLE_G, CRUCIBLE_G, MG_BURN, MG_G, PAIR, SEALED, WATER_SAMPLES, WAX_BURNED_G } from "./lessonScript";

const ASH = "#ececec";
const RIBBON = "#a1a1aa";

/** A white flash when something ignites. Remounts (and replays) whenever `burnKey` changes. */
function Flash({ cx, cy, burnKey }: { cx: number; cy: number; burnKey: string }) {
  return (
    <motion.circle key={burnKey} cx={cx} cy={cy} r={34} fill="#fffbeb" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.95, 0] }} transition={{ duration: 1.3, times: [0, 0.2, 1] }} />
  );
}

function Crucible({ burnt, x = 110, y = PAN_Y }: { burnt: boolean; x?: number; y?: number }) {
  return (
    <g>
      {burnt ? (
        <motion.ellipse cx={x} cy={y - 14} rx={20} ry={6} fill={ASH} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} />
      ) : (
        <polyline points={`${x - 18},${y - 14} ${x - 10},${y - 24} ${x - 2},${y - 12} ${x + 6},${y - 24} ${x + 14},${y - 13} ${x + 20},${y - 22}`} fill="none" stroke={RIBBON} strokeWidth={3} />
      )}
      <path d={`M${x - 30} ${y - 26} L${x + 30} ${y - 26} L${x + 22} ${y} L${x - 22} ${y} Z`} fill="#d0d1d4" opacity={0.3} stroke="#e5e5e7" />
    </g>
  );
}

function Candle({ burnt, x = 110, y = PAN_Y, scale = 1 }: { burnt: boolean; x?: number; y?: number; scale?: number }) {
  const h = (burnt ? 46 : 70) * scale;
  return (
    <g>
      <rect x={x - 20 * scale} y={y - 6 * scale} width={40 * scale} height={6 * scale} rx={2} fill="#9a9ca3" />
      <motion.rect x={x - 9 * scale} width={18 * scale} fill="#fef3c7" initial={false} animate={{ y: y - 6 * scale - h, height: h }} transition={{ duration: 2.2, ease: "easeInOut" }} />
      {burnt && (
        <motion.path
          d={`M${x} ${y - 6 * scale - h - 16 * scale} Q${x + 7 * scale} ${y - 6 * scale - h - 4 * scale} ${x} ${y - 6 * scale - h} Q${x - 7 * scale} ${y - 6 * scale - h - 4 * scale} ${x} ${y - 6 * scale - h - 16 * scale}`}
          fill="#fbbf24"
          animate={{ opacity: [0.8, 1, 0.75, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
      )}
    </g>
  );
}

/** Round-bottom flask with a stopper, standing on the pan; `children` draws what's inside. */
function SealedFlask({ children }: { children: React.ReactNode }) {
  return (
    <g>
      <circle cx={110} cy={PAN_Y - 44} r={44} fill="#7dd3fc" opacity={0.06} stroke="#d0d1d4" strokeWidth={2} />
      <rect x={100} y={PAN_Y - 112} width={20} height={26} fill="none" stroke="#d0d1d4" strokeWidth={2} />
      <rect x={97} y={PAN_Y - 120} width={26} height={10} rx={2} fill="#78716c" />
      {children}
    </g>
  );
}

export function MgSee({ burnt }: { burnt: boolean }) {
  return (
    <LabBalance readingG={CRUCIBLE_G + (burnt ? MG_BURN.MgO : MG_G)} label={`Crucible (${CRUCIBLE_G.toFixed(3)} g) + magnesium ribbon (${MG_G.toFixed(3)} g), open to the air`}>
      <Crucible burnt={burnt} />
      {burnt && <Flash cx={110} cy={PAN_Y - 30} burnKey="mg" />}
    </LabBalance>
  );
}

export function CandleSee({ burnt }: { burnt: boolean }) {
  return (
    <LabBalance readingG={CANDLE_G - (burnt ? WAX_BURNED_G : 0)} label="Candle in a holder, open to the air">
      <Candle burnt={burnt} />
    </LabBalance>
  );
}

export function SealedSee({ burnt }: { burnt: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <LabBalance readingG={SEALED.mgFlask} label="Sealed flask with magnesium">
        <SealedFlask>
          <g transform={`translate(0 ${-12})`}>
            <Crucible burnt={burnt} />
          </g>
          {burnt && <Flash cx={110} cy={PAN_Y - 40} burnKey="mg-sealed" />}
        </SealedFlask>
      </LabBalance>
      <LabBalance readingG={SEALED.candleFlask} label="Sealed flask with a candle">
        <SealedFlask>
          <Candle burnt={burnt} y={PAN_Y - 6} scale={0.7} />
          {burnt &&
            [
              [80, 60],
              [138, 70],
              [92, 98],
              [130, 104],
            ].map(([cx, cy], i) => <motion.circle key={i} cx={cx} cy={cy} r={2} fill="#bae6fd" initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 1.6 + i * 0.2 }} />)}
        </SealedFlask>
      </LabBalance>
    </div>
  );
}

/** A sample broken down into two collected gases, with each gas weighed. */
/** `fill` is each collected gas's share of the jar (by volume), e.g. H₂ : O₂ = 1 : 0.5 from water. */
function SplitStation({ title, sampleG, parts, done, note }: { title: string; sampleG: number; parts: { label: string; g: number; fill?: number }[]; done: boolean; note?: string }) {
  const arrowId = useId();
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 220 130" className="w-full max-w-60" role="img" aria-label={`${title}: ${sampleG.toFixed(3)} g`}>
        <path d="M20 40 L20 110 Q20 116 26 116 L66 116 Q72 116 72 110 L72 40" fill="none" stroke="#d0d1d4" strokeWidth={2} />
        <motion.rect x={21} width={50} fill="#7dd3fc" opacity={0.4} initial={false} animate={{ y: done ? 112 : 64, height: done ? 3 : 51 }} transition={{ duration: 1.6 }} />
        <text x={46} y={32} fontSize={10} fill="#9a9ca3" textAnchor="middle">
          {sampleG.toFixed(3)} g
        </text>
        <path d="M76 80 L104 80" stroke="#6c6f76" strokeWidth={2} markerEnd={`url(#${arrowId})`} />
        <defs>
          <marker id={arrowId} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#6c6f76" />
          </marker>
        </defs>
        {parts.map((p, i) => {
          const x = 116 + i * 52;
          return (
            <g key={p.label}>
              <rect x={x} y={34} width={40} height={78} rx={4} fill="none" stroke="#d0d1d4" strokeWidth={1.5} />
              <motion.rect x={x + 1} width={38} fill="#e5e5e7" opacity={0.18} initial={false} animate={{ y: done ? 110 - 74 * (p.fill ?? 1) : 110, height: done ? 74 * (p.fill ?? 1) : 0 }} transition={{ duration: 1.6 }} />
              <text x={x + 20} y={26} fontSize={10} fill="#e5e5e7" textAnchor="middle">
                {p.label}
              </text>
              <text x={x + 20} y={126} fontSize={10} fill={done ? "#4ade80" : "#6c6f76"} textAnchor="middle" fontFamily="monospace">
                {done ? <AnimatedNumber value={p.g} digits={3} suffix=" g" /> : "? g"}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">
        {title}
        {done && note && <span className="block text-[10px]">{note}</span>}
      </figcaption>
    </figure>
  );
}

export function WaterSee({ done }: { done: boolean }) {
  // Jar fill is by volume: H₂ : O₂ = 2 : 1, and half the water gives half the gas.
  const biggest = Math.max(...WATER_SAMPLES.map((w) => w.massG));
  return (
    <div className="grid grid-cols-2 gap-2">
      {WATER_SAMPLES.map((s) => (
        <SplitStation
          key={s.label}
          title={s.label}
          sampleG={s.massG}
          parts={[
            { label: "H₂", g: s.h, fill: s.massG / biggest },
            { label: "O₂", g: s.o, fill: (0.5 * s.massG) / biggest },
          ]}
          done={done}
          note="By volume the gases come out 2 : 1; by mass, 1 : 7.94."
        />
      ))}
    </div>
  );
}

export function PairSee({ done }: { done: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {PAIR.map((p) => (
        <SplitStation
          key={p.formula}
          title={`${p.formula === "H2O" ? "Water" : "Hydrogen peroxide"}, ${formatFormula(p.formula)}`}
          sampleG={p.sample}
          parts={[
            { label: "H", g: p.h },
            { label: "O", g: p.o },
          ]}
          done={done}
        />
      ))}
    </div>
  );
}

// ── Gas syringes ──

const SYRINGE_MAX = 40;

function GasSyringe({ label, volume, y }: { label: string; volume: number; y: number }) {
  const x0 = 70;
  const len = 180;
  const px = x0 + (Math.min(volume, SYRINGE_MAX) / SYRINGE_MAX) * len; // the label still shows the real volume
  return (
    <g>
      <text x={x0 - 8} y={y + 16} fontSize={11} fill="#e5e5e7" textAnchor="end">
        {label}
      </text>
      <motion.rect x={x0} y={y} height={24} fill="#e5e5e7" opacity={0.18} initial={false} animate={{ width: Math.max(0, px - x0) }} transition={{ duration: 1.6, ease: "easeInOut" }} />
      <rect x={x0} y={y} width={len} height={24} rx={3} fill="none" stroke="#d0d1d4" strokeWidth={1.5} />
      <motion.rect y={y + 1} width={4} height={22} fill="#9a9ca3" initial={false} animate={{ x: px - 2 }} transition={{ duration: 1.6, ease: "easeInOut" }} />
      {[0, 10, 20, 30, 40].map((v) => (
        <line key={v} x1={x0 + (v / SYRINGE_MAX) * len} x2={x0 + (v / SYRINGE_MAX) * len} y1={y + 24} y2={y + 29} stroke="#6c6f76" />
      ))}
      <text x={x0 + len + 8} y={y + 16} fontSize={11} fill="#4ade80" fontFamily="monospace">
        <AnimatedNumber value={volume} digits={0} suffix=" mL" />
      </text>
    </g>
  );
}

/**
 * Two reactant syringes feeding a product syringe, all at the same
 * temperature and pressure. Volumes come from the balanced equation.
 */
export function GasSee({ eq, firstVolume, done }: { eq: Equation; firstVolume: number; done: boolean }) {
  const v = gasVolumesFrom(eq, eq.reactants[0].formula, firstVolume);
  const rows = [
    ...eq.reactants.map((t) => ({ formula: t.formula, volume: done ? 0 : v[t.formula] })),
    ...eq.products.map((t) => ({ formula: t.formula, volume: done ? v[t.formula] : 0 })),
  ];
  return (
    <figure>
      <svg viewBox="0 0 320 150" className="w-full" role="img" aria-label="Gas syringes">
        {rows.map((r, i) => (
          <GasSyringe key={r.formula} label={formatFormula(r.formula)} volume={r.volume} y={14 + i * 44 + (i >= eq.reactants.length ? 10 : 0)} />
        ))}
        <line x1={20} x2={300} y1={14 + eq.reactants.length * 44 - 6} y2={14 + eq.reactants.length * 44 - 6} stroke="#4b4e54" strokeDasharray="4 4" />
        {done && <Flash cx={160} cy={60} burnKey={`spark-${eq.products[0].formula}`} />}
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">All at the same temperature and pressure. Scale 0–{SYRINGE_MAX} mL.</figcaption>
    </figure>
  );
}
