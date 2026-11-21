"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { formatFormula } from "@/lib/formatFormula";
import type { SampleReading } from "./useMoleBench";

interface BenchViewProps {
  readings: SampleReading[];
  /** A draggable scoop (solids) or dropper (water) feeding station 0, or null when locked. */
  tool: { kind: "scoop" | "dropper"; label: string; onUse: () => void } | null;
}

/**
 * Macroscopic view: digital balances for solids and liquids, gas syringes for
 * gases. Piles and liquids use the substance's real appearance.
 */
export function BenchView({ readings, tool }: BenchViewProps) {
  const targetRef = useRef<HTMLDivElement>(null);
  /** Releasing a drag also fires a tap (the tool is under the pointer); this tells them apart. */
  const draggedRef = useRef(false);

  const handleDragEnd = (info: PanInfo) => {
    const rect = targetRef.current?.getBoundingClientRect();
    if (!rect || !tool) return;
    const x = info.point.x - window.scrollX;
    const y = info.point.y - window.scrollY;
    if (x > rect.left && x < rect.right && y > rect.top - 40 && y < rect.bottom) tool.onUse();
  };

  return (
    <div className="flex h-full flex-col gap-2">
      {tool && (
        <div className="flex items-center gap-3 rounded-lg border border-dashed border-accent/60 px-3 py-2">
          <motion.button
            type="button"
            drag
            dragSnapToOrigin
            dragMomentum={false}
            whileDrag={{ scale: 1.1, zIndex: 20 }}
            onPointerDown={() => (draggedRef.current = false)}
            onDragStart={() => (draggedRef.current = true)}
            onDragEnd={(_, info) => handleDragEnd(info)}
            onTap={() => {
              if (!draggedRef.current) tool.onUse();
            }}
            aria-label={tool.label}
            className="relative flex h-12 w-14 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg border border-accent bg-accent/15 active:cursor-grabbing"
          >
            <motion.span className="absolute inset-0 rounded-lg border-2 border-accent" animate={{ opacity: [0.9, 0.1, 0.9] }} transition={{ duration: 1.6, repeat: Infinity }} />
            {tool.kind === "scoop" ? <ScoopIcon /> : <DropperIcon />}
          </motion.button>
          <p className="text-xs text-foreground-muted">{tool.label}: drag it onto the balance, or tap it.</p>
        </div>
      )}

      <div className={`grid flex-1 gap-3 ${readings.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {readings.map((r, i) => (
          <div key={`${r.substance.id}-${i}`} ref={i === 0 ? targetRef : undefined} className="flex flex-col items-center">
            {r.substance.state === "gas" ? <Syringe reading={r} /> : <Balance reading={r} />}
            <p className="mt-1 text-center text-xs font-semibold">
              {r.substance.name} <span className="font-mono text-foreground-muted">{formatFormula(r.substance.formula)}</span>
            </p>
            {r.substance.hypothetical && <p className="mt-0.5 max-w-56 text-center text-[10px] leading-snug text-amber-300/90">{r.substance.hypothetical}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A number that tweens to its new value instead of jumping. */
function AnimatedNumber({ value, digits, suffix }: { value: number; digits: number; suffix: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => `${v.toFixed(digits)}${suffix}`);
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.8, ease: "easeOut" });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.tspan>{text}</motion.tspan>;
}

function Balance({ reading }: { reading: SampleReading }) {
  const isLiquid = reading.substance.state === "liquid";
  const size = Math.min(130, 18 + 30 * Math.cbrt(reading.massG));
  const pileH = isLiquid ? Math.min(14, 2 + size * 0.08) : size * 0.45;
  return (
    <svg viewBox="0 0 220 190" className="w-full max-w-64" role="img" aria-label={`Balance reading ${reading.massG.toFixed(3)} grams of ${reading.substance.name}`}>
      {/* pan (drawn first so even a single drop sits visibly on top) */}
      <ellipse cx={110} cy={106} rx={78} ry={7} fill="#6c6f76" />
      <rect x={104} y={110} width={12} height={16} fill="#4b4e54" />
      {/* pile or liquid on the pan */}
      {reading.massG > 0 &&
        (isLiquid ? (
          <motion.ellipse cx={110} initial={false} animate={{ cy: 104 - pileH / 2, rx: size / 2, ry: pileH / 2 }} fill={reading.substance.appearance} opacity={0.75} />
        ) : (
          <motion.path
            initial={false}
            animate={{ d: `M${110 - size / 2} 104 Q110 ${104 - pileH * 2} ${110 + size / 2} 104 Z` }}
            transition={{ duration: 0.5 }}
            fill={reading.substance.appearance}
            stroke="#e5e5e7"
            strokeOpacity={0.35}
          />
        ))}
      {/* body */}
      <rect x={30} y={124} width={160} height={52} rx={8} fill="#33363b" stroke="#4b4e54" />
      <rect x={58} y={134} width={104} height={30} rx={4} fill="#0b1222" />
      <text x={110} y={155} textAnchor="middle" fontFamily="var(--font-geist-mono), monospace" fontSize={17} fill="#4ade80">
        <AnimatedNumber value={reading.massG} digits={3} suffix=" g" />
      </text>
    </svg>
  );
}

const SYRINGE_MAX_L = 50;

function Syringe({ reading }: { reading: SampleReading }) {
  const volume = reading.volumeL ?? 0;
  const barrelX = 20;
  const barrelW = 170;
  const plungerX = barrelX + 8 + Math.min(1, volume / SYRINGE_MAX_L) * (barrelW - 16);
  const dashed = reading.substance.hypothetical ? "5 4" : undefined;
  return (
    <svg viewBox="0 0 220 190" className="w-full max-w-64" role="img" aria-label={`Gas syringe holding ${volume.toFixed(2)} litres of ${reading.substance.name}`}>
      {/* scale */}
      {[0, 10, 20, 30, 40, 50].map((v) => {
        const x = barrelX + 8 + (v / SYRINGE_MAX_L) * (barrelW - 16);
        return (
          <g key={v}>
            <line x1={x} x2={x} y1={52} y2={60} stroke="#9a9ca3" />
            <text x={x} y={48} fontSize={9} fill="#9a9ca3" textAnchor="middle">
              {v}
            </text>
          </g>
        );
      })}
      <text x={barrelX + barrelW} y={36} fontSize={9} fill="#9a9ca3" textAnchor="end">
        litres
      </text>
      {/* gas */}
      <motion.rect x={barrelX + 8} y={64} height={42} initial={false} animate={{ width: Math.max(0, plungerX - barrelX - 8) }} transition={{ duration: 0.8, ease: "easeOut" }} fill="#bae6fd" opacity={0.25} />
      {/* barrel */}
      <rect x={barrelX} y={60} width={barrelW} height={50} rx={6} fill="none" stroke="#d0d1d4" strokeWidth={2} strokeDasharray={dashed} />
      <rect x={barrelX - 12} y={78} width={12} height={14} fill="#d0d1d4" />
      {/* plunger */}
      <motion.g initial={false} animate={{ x: plungerX }} transition={{ duration: 0.8, ease: "easeOut" }}>
        <rect x={-3} y={62} width={6} height={46} fill="#9a9ca3" />
        <rect x={0} y={80} width={60} height={10} fill="#6c6f76" />
      </motion.g>
      <text x={110} y={140} textAnchor="middle" fontFamily="var(--font-geist-mono), monospace" fontSize={15} fill="#4ade80">
        V = <AnimatedNumber value={volume} digits={2} suffix=" L" />
      </text>
      <text x={110} y={162} textAnchor="middle" fontSize={11} fill="#9a9ca3">
        mass of gas: <AnimatedNumber value={reading.massG} digits={3} suffix=" g" />
      </text>
      <text x={110} y={180} textAnchor="middle" fontSize={9} fill="#6c6f76">
        at STP (0 °C, 1 bar)
      </text>
    </svg>
  );
}

function ScoopIcon() {
  return (
    <svg width={30} height={22} viewBox="0 0 30 22" aria-hidden="true">
      <path d="M2 8 Q2 18 12 18 L18 18 Q22 18 22 8 Z" fill="#9a9ca3" />
      <rect x={21} y={9} width={8} height={3} rx={1.5} fill="#6c6f76" />
      <ellipse cx={12} cy={8} rx={9} ry={2.5} fill="#3f3f46" />
    </svg>
  );
}

function DropperIcon() {
  return (
    <svg width={22} height={26} viewBox="0 0 22 26" aria-hidden="true">
      <ellipse cx={11} cy={5} rx={5} ry={4} fill="#6c6f76" />
      <path d="M8 9h6v10l-3 6-3-6z" fill="#7dd3fc" opacity={0.7} stroke="#e5e5e7" />
    </svg>
  );
}
