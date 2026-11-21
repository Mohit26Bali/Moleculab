"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { motion } from "motion/react";
import { QUANTITY_COLOR } from "@/constants/theme";
import { CYLINDER, readingFor } from "./lessonScript";

const TOP_Y = 40;
const BASE_Y = 290;
const PX_PER_ML = (BASE_Y - TOP_Y) / CYLINDER.capacityMl;
const LEFT = 150;
const WALL = 210; // near wall, where the scale is printed
const AXIS = (LEFT + WALL) / 2;
const EYE_X = WALL + CYLINDER.eyeDistance;
const MENISCUS_RISE = 0.6; // mL the liquid climbs up the glass at the walls

const yOf = (ml: number) => BASE_Y - ml * PX_PER_ML;
const mlOf = (y: number) => (BASE_Y - y) / PX_PER_ML;

interface CylinderProps {
  trueLevel: number;
  eyeLevel: number;
  onEyeLevel?: (ml: number) => void;
}

/** Side view of a measuring cylinder with a draggable eye and its line of sight. */
export function CylinderSee({ trueLevel, eyeLevel, onEyeLevel }: CylinderProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const reading = readingFor(trueLevel, eyeLevel);
  const crossY = yOf(reading);
  const edgeY = yOf(trueLevel + MENISCUS_RISE);
  const control = 2 * yOf(trueLevel) - edgeY; // quadratic control point so the curve's bottom sits at the true level
  const level = Math.abs(eyeLevel - trueLevel) <= 0.3;

  const toMl = (e: PointerEvent) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return Math.min(CYLINDER.capacityMl, Math.max(0, mlOf(pt.y)));
  };

  const onKey = (e: KeyboardEvent) => {
    if (!onEyeLevel) return;
    if (e.key === "ArrowUp") onEyeLevel(Math.min(CYLINDER.capacityMl, eyeLevel + 0.2));
    if (e.key === "ArrowDown") onEyeLevel(Math.max(0, eyeLevel - 0.2));
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <svg
        ref={svgRef}
        viewBox="0 0 380 320"
        className="w-full max-w-md touch-none select-none"
        onPointerMove={(e) => {
          if (!dragging || !onEyeLevel) return;
          const ml = toMl(e);
          if (ml !== null) onEyeLevel(ml);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
        role="img"
        aria-label={`Measuring cylinder, side view. Your eye is at ${eyeLevel.toFixed(1)} mL; your reading is ${reading.toFixed(1)} mL.`}
      >
        {/* liquid */}
        <path d={`M${LEFT} ${BASE_Y} L${LEFT} ${edgeY} Q${AXIS} ${control} ${WALL} ${edgeY} L${WALL} ${BASE_Y} Z`} fill="#7dd3fc" opacity={0.3} />
        <path d={`M${LEFT} ${edgeY} Q${AXIS} ${control} ${WALL} ${edgeY}`} fill="none" stroke="#7dd3fc" strokeWidth={2} />
        {/* glass */}
        <path d={`M${LEFT} ${TOP_Y - 10} L${LEFT} ${BASE_Y} L${WALL} ${BASE_Y} L${WALL} ${TOP_Y - 10}`} fill="none" stroke="#d0d1d4" strokeWidth={2.5} />
        <rect x={LEFT - 20} y={BASE_Y} width={WALL - LEFT + 40} height={8} rx={2} fill="#6c6f76" />
        {/* scale on the near wall */}
        {Array.from({ length: CYLINDER.capacityMl + 1 }, (_, ml) => (
          <g key={ml}>
            <line x1={WALL} x2={WALL - (ml % 5 === 0 ? 12 : 6)} y1={yOf(ml)} y2={yOf(ml)} stroke="#e5e5e7" strokeWidth={ml % 5 === 0 ? 1.4 : 0.8} />
            {ml % 5 === 0 && ml > 0 && (
              <text x={WALL + 6} y={yOf(ml) + 3.5} fontSize={10} fill="#9a9ca3">
                {ml}
              </text>
            )}
          </g>
        ))}
        <text x={WALL + 6} y={TOP_Y - 18} fontSize={9} fill="#6c6f76">
          mL (scale on the front of the glass)
        </text>
        <text x={AXIS} y={BASE_Y + 20} fontSize={9} fill="#6c6f76" textAnchor="middle">
          side view
        </text>

        {/* sight line: eye → bottom of the meniscus, crossing the scale */}
        <line x1={EYE_X} y1={yOf(eyeLevel)} x2={AXIS} y2={yOf(trueLevel)} stroke={level ? "#4ade80" : QUANTITY_COLOR.Q} strokeWidth={1.5} strokeDasharray="5 4" />
        <circle cx={WALL} cy={crossY} r={4} fill={level ? "#4ade80" : QUANTITY_COLOR.Q} />
        <circle cx={AXIS} cy={yOf(trueLevel)} r={2.5} fill="#7dd3fc" />

        {/* eye */}
        <motion.g
          initial={false}
          animate={{ y: yOf(eyeLevel) }}
          transition={dragging ? { duration: 0 } : { duration: 0.9, ease: "easeInOut" }}
          onPointerDown={(e) => {
            if (!onEyeLevel) return;
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDragging(true);
          }}
          onKeyDown={onKey}
          tabIndex={onEyeLevel ? 0 : -1}
          role={onEyeLevel ? "slider" : undefined}
          aria-label="Eye height"
          aria-valuemin={0}
          aria-valuemax={CYLINDER.capacityMl}
          aria-valuenow={Number(eyeLevel.toFixed(1))}
          style={{ cursor: onEyeLevel ? "ns-resize" : "default" }}
        >
          <ellipse cx={EYE_X + 14} cy={0} rx={16} ry={10} fill="#f8fafc" stroke="#9a9ca3" />
          <circle cx={EYE_X + 7} cy={0} r={5.5} fill="#17191c" />
          <circle cx={EYE_X + 5.5} cy={-1.5} r={1.5} fill="#fff" />
          {onEyeLevel && (
            <text x={EYE_X + 14} y={24} fontSize={9} fill="#9a9ca3" textAnchor="middle">
              drag ↕
            </text>
          )}
        </motion.g>
      </svg>
      <p className="font-mono text-sm">
        Your reading: <span style={{ color: level ? "#4ade80" : QUANTITY_COLOR.Q }}>{reading.toFixed(1)} mL</span>
        {level && <span className="ml-2 font-sans text-xs text-emerald-400">eye level ✓</span>}
      </p>
    </div>
  );
}

/** Magnified scale around the meniscus: which digits you count, and which one you estimate. */
export function CylinderUpClose({ trueLevel, eyeLevel }: CylinderProps) {
  const lo = Math.floor(trueLevel) - 1;
  const hi = lo + 3;
  const H = 240;
  const y = (ml: number) => H - ((ml - lo) / (hi - lo)) * H + 10;
  const reading = readingFor(trueLevel, eyeLevel);
  const whole = Math.floor(trueLevel);
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 300 260" className="w-full max-w-sm" role="img" aria-label="Magnified scale around the meniscus">
        <rect x={20} y={10} width={180} height={H} fill="#7dd3fc" opacity={0.08} />
        <path d={`M20 ${y(trueLevel + 0.15)} Q110 ${y(trueLevel) * 2 - y(trueLevel + 0.15)} 200 ${y(trueLevel + 0.15)} L200 ${H + 10} L20 ${H + 10} Z`} fill="#7dd3fc" opacity={0.25} />
        {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((ml) => (
          <g key={ml}>
            <line x1={150} x2={200} y1={y(ml)} y2={y(ml)} stroke="#e5e5e7" strokeWidth={1.5} />
            <text x={208} y={y(ml) + 4} fontSize={13} fill="#e5e5e7">
              {ml} mL
            </text>
          </g>
        ))}
        {/* certain / estimated bracket */}
        <line x1={140} x2={140} y1={y(whole)} y2={y(trueLevel)} stroke={QUANTITY_COLOR.Q} strokeWidth={3} />
        <text x={132} y={(y(whole) + y(trueLevel)) / 2 + 4} fontSize={11} fill={QUANTITY_COLOR.Q} textAnchor="end">
          ≈ {(trueLevel - whole).toFixed(1)} of a division
        </text>
        <text x={132} y={(y(whole) + y(trueLevel)) / 2 + 18} fontSize={10} fill="#9a9ca3" textAnchor="end">
          (estimated)
        </text>
        {reading >= lo && reading <= hi && Math.abs(reading - trueLevel) > 0.05 && (
          <g>
            <line x1={150} x2={200} y1={y(reading)} y2={y(reading)} stroke={QUANTITY_COLOR.Q} strokeWidth={2} strokeDasharray="4 3" />
            <text x={150} y={y(reading) - 5} fontSize={10} fill={QUANTITY_COLOR.Q}>
              where your sight line lands
            </text>
          </g>
        )}
      </svg>
      <p className="max-w-sm text-center text-xs text-foreground-muted">
        The marks are 1 mL apart, so the {whole} is certain: you can count it. The last digit is your best estimate between two marks. A reading
        records all the certain digits plus <strong className="text-foreground">one estimated digit</strong>: those are its significant figures.
      </p>
    </div>
  );
}

/** The reading written down: certain digits, the estimated digit, and any parallax error. */
export function CylinderSymbols({ trueLevel, eyeLevel }: CylinderProps) {
  const reading = readingFor(trueLevel, eyeLevel);
  const text = reading.toFixed(1);
  const error = reading - trueLevel;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="font-mono text-3xl">
        {text.slice(0, -1)}
        <span style={{ color: QUANTITY_COLOR.Q }}>{text.slice(-1)}</span>
        <span className="ml-2 text-lg text-foreground-muted">mL</span>
      </div>
      <div className="space-y-1 text-sm">
        <p>
          <span className="text-foreground-muted">certain digits:</span> <span className="font-mono">{text.slice(0, -2)}</span>
          {"  "}
          <span className="text-foreground-muted">estimated digit:</span> <span className="font-mono" style={{ color: QUANTITY_COLOR.Q }}>{text.slice(-1)}</span>
          {"  → "}
          <strong>{text.replace(".", "").replace(/^0+/, "").length} significant figures</strong>
        </p>
        <p className={Math.abs(error) > 0.05 ? "" : "text-foreground-muted"} style={Math.abs(error) > 0.05 ? { color: QUANTITY_COLOR.Q } : undefined}>
          Parallax error: {error >= 0 ? "+" : "−"}
          {Math.abs(error).toFixed(1)} mL {Math.abs(error) <= 0.05 && "(none: your eye is level)"}
        </p>
      </div>
    </div>
  );
}
