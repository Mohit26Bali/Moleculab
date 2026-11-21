"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { solutionColor, speciesOf } from "@/chem-engine/equilibrium/thiocyanate";
import { rgbString } from "@/constants/theme";
import { STRESSES, STRESS_ORDER } from "./lessonScript";
import type { SimSnapshot, StressKind } from "./useThiocyanateEquilibrium";

interface LabViewProps {
  snapshot: SimSnapshot;
  /** Reagents the learner may use right now. */
  enabled: StressKind[];
  /** A reagent to spotlight even while locked (e.g. "predict first"). */
  spotlight?: StressKind;
  onStress: (kind: StressKind) => void;
}

const FLASK_PATH = "M180 58 L180 124 L92 262 Q86 280 106 280 L294 280 Q314 280 308 262 L220 124 L220 58 Z";
const BOTTOM_Y = 280;
const ML_TO_PX = 1.15;
const DROP_START_Y = 30;

/** Real colours of the two starting solutions (same absorbance model as the flask). */
const FECL3_COLOUR = rgbString(solutionColor({ fe: 4e-3, scn: 0, complex: 0 }));
const KSCN_COLOUR = "rgb(226, 232, 240)";

function liquidTop(volumeMl: number) {
  return BOTTOM_Y - volumeMl * ML_TO_PX;
}

/**
 * Macroscopic view — what a student actually sees at the bench. The flask
 * colour is computed from the live concentrations, so it's the same numbers
 * the particle and symbolic views show.
 */
export function LabView({ snapshot, enabled, spotlight, onStress }: LabViewProps) {
  const flaskRef = useRef<SVGPathElement>(null);
  const [falling, setFalling] = useState<{ kind: StressKind; key: number } | null>(null);
  const dropKey = useRef(0);
  const landedKey = useRef(0);
  /** Releasing a drag also fires a tap (the dropper is under the pointer); this tells them apart. */
  const draggedRef = useRef(false);

  const colour = rgbString(solutionColor(speciesOf(snapshot.state)));
  const levelY = liquidTop(snapshot.volumeMl);

  const release = (kind: StressKind) => {
    if (falling || !enabled.includes(kind)) return;
    dropKey.current += 1;
    setFalling({ kind, key: dropKey.current });
  };

  const handleDragEnd = (kind: StressKind, info: PanInfo) => {
    const rect = flaskRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = info.point.x - window.scrollX;
    const y = info.point.y - window.scrollY;
    const pad = 30;
    if (x > rect.left - pad && x < rect.right + pad && y > rect.top - 80 && y < rect.bottom) release(kind);
  };

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Reagent shelf */}
      <div className="grid grid-cols-4 gap-2">
        {STRESS_ORDER.map((kind) => {
          const stress = STRESSES[kind];
          const isEnabled = enabled.includes(kind) && !falling;
          const isSpot = spotlight === kind;
          return (
            <motion.button
              key={kind}
              type="button"
              drag={isEnabled}
              dragSnapToOrigin
              dragMomentum={false}
              whileDrag={{ scale: 1.08, zIndex: 20 }}
              onPointerDown={() => (draggedRef.current = false)}
              onDragStart={() => (draggedRef.current = true)}
              onDragEnd={(_, info) => handleDragEnd(kind, info)}
              onTap={() => {
                if (!draggedRef.current) release(kind);
              }}
              disabled={!isEnabled}
              aria-label={`Add ${stress.reagent} to the flask`}
              className={`relative flex touch-none flex-col items-center rounded-lg border px-1 py-1.5 text-center transition-colors ${
                isEnabled
                  ? "cursor-grab border-accent bg-accent/15 active:cursor-grabbing"
                  : isSpot
                    ? "border-dashed border-foreground-muted/60 bg-panel"
                    : "border-panel-border bg-panel opacity-40"
              }`}
            >
              {isEnabled && (
                <motion.span
                  className="absolute inset-0 rounded-lg border-2 border-accent"
                  animate={{ opacity: [0.9, 0.1, 0.9] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                />
              )}
              <DropperIcon water={kind === "add-water"} />
              <span className="text-[11px] font-semibold leading-tight">{stress.reagent}</span>
              <span className="font-mono text-[10px] text-foreground-muted">{stress.formula}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Bench */}
      <svg viewBox="0 0 400 300" className="min-h-0 w-full flex-1" role="img" aria-label={`Conical flask, ${snapshot.mixed ? "containing the equilibrium mixture" : "empty"}`}>
        <defs>
          <clipPath id="flask-interior">
            <path d={FLASK_PATH} />
          </clipPath>
          <linearGradient id="glass-shine" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Starting beakers (before mixing) */}
        <AnimatePresence>
          {!snapshot.mixed && (
            <>
              <motion.g key="b1" exit={{ opacity: 0, x: 60, rotate: 35 }} transition={{ duration: 0.6 }}>
                <Beaker x={18} colour={FECL3_COLOUR} label="FeCl₃(aq)" sub="Fe³⁺ · pale yellow" />
              </motion.g>
              <motion.g key="b2" exit={{ opacity: 0, x: -60, rotate: -35 }} transition={{ duration: 0.6 }}>
                <Beaker x={322} colour={KSCN_COLOUR} label="KSCN(aq)" sub="SCN⁻ · colourless" />
              </motion.g>
            </>
          )}
        </AnimatePresence>

        {/* Liquid */}
        <g clipPath="url(#flask-interior)">
          <motion.rect
            x={80}
            width={240}
            initial={false}
            animate={{ y: snapshot.mixed ? levelY : BOTTOM_Y + 2, height: snapshot.mixed ? BOTTOM_Y - levelY + 4 : 0, fill: colour }}
            transition={{ duration: 0.8, ease: "easeOut", fill: { duration: 0.2 } }}
          />
          {snapshot.mixed && <rect x={80} y={levelY} width={240} height={3} fill="#fff" opacity={0.25} />}
        </g>

        {/* Flask glass */}
        <path ref={flaskRef} d={FLASK_PATH} fill="url(#glass-shine)" stroke="#d0d1d4" strokeWidth={2.5} strokeLinejoin="round" />
        <rect x={174} y={52} width={52} height={8} rx={2} fill="none" stroke="#d0d1d4" strokeWidth={2.5} />

        {/* Zoom lens → particle view */}
        {snapshot.mixed && (
          <g>
            <circle cx={232} cy={256} r={14} fill="none" stroke="#f8fafc" strokeWidth={2} />
            <line x1={242} y1={266} x2={252} y2={276} stroke="#f8fafc" strokeWidth={3} strokeLinecap="round" />
            <text x={322} y={252} fill="#9a9ca3" fontSize={11} textAnchor="middle">
              zoom →
            </text>
          </g>
        )}

        {/* Falling drop. No exit animation: onAnimationComplete must fire exactly once per drop. */}
        {falling && (
          <motion.circle
            key={falling.key}
            cx={200}
            r={falling.kind === "add-water" ? 7 : 5}
            fill={falling.kind === "add-water" ? "#bae6fd" : falling.kind === "add-fe" ? FECL3_COLOUR : "#e5e5e7"}
            initial={{ cy: DROP_START_Y }}
            animate={{ cy: levelY }}
            transition={{ duration: 0.5, ease: "easeIn" }}
            onAnimationComplete={() => {
              if (landedKey.current === falling.key) return;
              landedKey.current = falling.key;
              onStress(falling.kind);
              setFalling(null);
            }}
          />
        )}

        <text x={200} y={296} fill="#9a9ca3" fontSize={11} textAnchor="middle">
          {snapshot.mixed ? `${snapshot.volumeMl.toFixed(0)} mL` : "empty flask"}
        </text>
      </svg>
      <p className="text-[10px] leading-snug text-foreground-muted">
        Flask colour comes from the live concentrations through a simple absorbance model, so it&apos;s approximate.
      </p>
    </div>
  );
}

function Beaker({ x, colour, label, sub }: { x: number; colour: string; label: string; sub: string }) {
  return (
    <g>
      <path d={`M${x} 170 L${x} 250 Q${x} 258 ${x + 8} 258 L${x + 52} 258 Q${x + 60} 258 ${x + 60} 250 L${x + 60} 170`} fill="none" stroke="#d0d1d4" strokeWidth={2} />
      <rect x={x + 2} y={200} width={56} height={56} rx={5} fill={colour} opacity={0.9} />
      <text x={x + 30} y={276} fill="#ececec" fontSize={11} textAnchor="middle" fontWeight={600}>
        {label}
      </text>
      <text x={x + 30} y={290} fill="#9a9ca3" fontSize={9} textAnchor="middle">
        {sub}
      </text>
    </g>
  );
}

function DropperIcon({ water }: { water: boolean }) {
  return water ? (
    <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 8h10l-1 13H8z" fill="#bae6fd" opacity={0.5} stroke="#e5e5e7" strokeWidth={1.5} />
      <path d="M12 8V4l5-2" fill="none" stroke="#e5e5e7" strokeWidth={1.5} />
    </svg>
  ) : (
    <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx={12} cy={5} rx={4} ry={3.5} fill="#6c6f76" />
      <path d="M10 8h4v9l-2 5-2-5z" fill="#e5e5e7" opacity={0.6} stroke="#e5e5e7" strokeWidth={1.2} />
    </svg>
  );
}
