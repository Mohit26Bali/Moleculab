"use client";

import { motion } from "motion/react";
import type { SolutionDescription } from "@/chem-engine/basic-concepts/concentration";
import { LabBalance, PAN_Y } from "@/components/chem/LabBalance";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

// ── Volumetric flask ──

const NECK_L = 98;
const NECK_R = 122;
const NECK_TOP = 22;
const NECK_BASE = 149.1; // where the neck meets the bulb (circle centre 110, 214, r 66)
const FLOOR = 272;
const MARK_Y = 62;
const BULB_SHARE = 0.92; // fraction of the capacity held below the neck
const FLASK_PATH = `M${NECK_L} ${NECK_TOP} L${NECK_L} ${NECK_BASE} A66 66 0 0 0 78.5 ${FLOOR} L141.5 ${FLOOR} A66 66 0 0 0 ${NECK_R} ${NECK_BASE} L${NECK_R} ${NECK_TOP}`;

/** Height of the liquid surface for a volume (linear in the bulb, then up the narrow neck). */
function levelY(volumeML: number, capacityML: number): number {
  const bulb = BULB_SHARE * capacityML;
  const y = volumeML <= bulb ? FLOOR - (volumeML / bulb) * (FLOOR - NECK_BASE) : NECK_BASE - ((volumeML - bulb) / ((1 - BULB_SHARE) * capacityML)) * (NECK_BASE - MARK_Y);
  return round3(Math.max(NECK_TOP + 2, y));
}

export interface FlaskProps {
  capacityML: number;
  volumeML: number;
  fill?: { colour: string; opacity: number };
  /** Undissolved solid at the bottom, g (drawn as a small pile). */
  solidG?: number;
  funnel?: boolean;
  stoppered?: boolean;
  /** Turning the flask over and back to mix it. */
  mixing?: boolean;
  tempC?: number;
  label: string;
}

/** A volumetric flask, side view: bulb, long neck, the etched mark, and its contents. */
export function VolumetricFlask({ capacityML, volumeML, fill = { colour: "#7dd3fc", opacity: 0.28 }, solidG = 0, funnel, stoppered, mixing, tempC, label }: FlaskProps) {
  const y = volumeML > 0 ? levelY(volumeML, capacityML) : FLOOR;
  const inNeck = y < NECK_BASE;
  const above = volumeML - capacityML;
  const pile = Math.min(16, 5 + Math.sqrt(solidG) * 5);
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 230 290" className="w-full max-w-56" role="img" aria-label={`${label}: ${volumeML.toFixed(1)} mL in a ${capacityML} mL flask${tempC !== undefined ? ` at ${tempC} °C` : ""}`}>
        <defs>
          <clipPath id={`flask-${capacityML}`}>
            <path d={`${FLASK_PATH} Z`} />
          </clipPath>
        </defs>
        <motion.g animate={{ rotate: mixing ? [0, 170, 0, 170, 0] : 0 }} transition={{ duration: mixing ? 1.6 : 0.3 }} style={{ originX: "110px", originY: "160px" }}>
          <g clipPath={`url(#flask-${capacityML})`}>
            <motion.rect x={40} width={140} initial={false} animate={{ y, height: 290 - y }} transition={{ duration: 0.8, ease: "easeInOut" }} fill={fill.colour} opacity={fill.opacity} />
            {inNeck && <motion.path initial={false} animate={{ d: `M${NECK_L} ${round3(y - 2.5)} Q110 ${round3(y + 2)} ${NECK_R} ${round3(y - 2.5)}` }} transition={{ duration: 0.8 }} stroke={fill.colour} strokeWidth={1.5} fill="none" />}
            {solidG > 0 && <path d={`M${110 - pile * 1.6} ${FLOOR} Q110 ${FLOOR - pile * 1.4} ${110 + pile * 1.6} ${FLOOR} Z`} fill="#f8fafc" opacity={0.9} />}
          </g>
          <path d={FLASK_PATH} fill="none" stroke="#d0d1d4" strokeWidth={2.2} strokeLinejoin="round" />
          <rect x={74} y={FLOOR} width={72} height={5} rx={2} fill="#6c6f76" />
          <ellipse cx={110} cy={MARK_Y} rx={12} ry={1.6} fill="none" stroke="#f8fafc" strokeWidth={1.1} />
          {stoppered && <rect x={95} y={10} width={30} height={14} rx={3} fill="#9a9ca3" />}
        </motion.g>
        <text x={128} y={MARK_Y + 3.5} fontSize={9} fill="#9a9ca3">
          ← mark: {capacityML} mL
        </text>
        {funnel && <path d={`M84 0 L136 0 L114 20 L114 44 L106 44 L106 20 Z`} fill="#d0d1d4" opacity={0.35} stroke="#d0d1d4" />}
        {Math.abs(above) >= 0.05 && inNeck && (
          <text x={NECK_L - 4} y={y + 3} fontSize={9} textAnchor="end" fill={above > 0 ? QUANTITY_COLOR.Q : "#9a9ca3"}>
            {above > 0 ? `+${above.toFixed(1)} mL →` : ""}
          </text>
        )}
        {tempC !== undefined && <Thermometer tempC={tempC} />}
      </svg>
      <figcaption className="text-center text-xs text-foreground-muted">{label}</figcaption>
    </figure>
  );
}

function Thermometer({ tempC }: { tempC: number }) {
  const top = 70;
  const bottom = 240;
  const yT = round3(bottom - (tempC / 100) * (bottom - top));
  return (
    <g>
      <rect x={196} y={top - 6} width={10} height={bottom - top + 10} rx={5} fill="#0e0f11" stroke="#6c6f76" />
      <circle cx={201} cy={bottom + 8} r={8} fill="#ef4444" />
      <motion.rect x={199} width={4} initial={false} animate={{ y: yT, height: bottom + 4 - yT }} transition={{ duration: 1.2 }} fill="#ef4444" />
      <text x={201} y={bottom + 30} fontSize={10} textAnchor="middle" fill="#e5e5e7">
        {tempC} °C
      </text>
    </g>
  );
}

// ── Neck close-up: making up to the mark ──

const PX_PER_ML = 36;
const CLOSE_MARK = 104;

/**
 * The flask's neck magnified around the mark. The etched ring goes all the
 * way round the glass: with your eye level it shows as a single line; above
 * or below, you see it as an ellipse.
 */
export function NeckCloseUp({ volumeML, capacityML, eye }: { volumeML: number; capacityML: number; eye: number }) {
  const level = Math.abs(eye) < 0.5;
  const yLevel = round3(CLOSE_MARK - (volumeML - capacityML) * PX_PER_ML);
  const visible = yLevel < 220;
  const ry = round3(Math.abs(eye) * 1.8);
  const front = eye > 0 ? 0 : 1; // looking down, the front of the ring is its lower arc
  const eyeY = round3(CLOSE_MARK - eye * 8);
  const at = Math.abs(volumeML - capacityML) < 0.05;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 300 210" className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={`Neck close-up: liquid at ${volumeML.toFixed(1)} mL; your eye is ${level ? "level with" : eye > 0 ? "above" : "below"} the mark`}>
        <defs>
          <clipPath id="neck-clip">
            <rect x={110} y={0} width={80} height={210} />
          </clipPath>
        </defs>
        <g clipPath="url(#neck-clip)">
          {visible && (
            <>
              <motion.rect x={110} width={80} initial={false} animate={{ y: yLevel - 8, height: 230 - yLevel }} transition={{ duration: 0.5 }} fill="#7dd3fc" opacity={0.28} />
              <motion.path
                initial={false}
                animate={{ d: `M110 ${round3(yLevel - 10)} Q150 ${round3(yLevel + 9)} 190 ${round3(yLevel - 10)}` }}
                transition={{ duration: 0.5 }}
                stroke="#7dd3fc"
                strokeWidth={2}
                fill="#7dd3fc"
                fillOpacity={0}
              />
            </>
          )}
        </g>
        <line x1={110} x2={110} y1={0} y2={210} stroke="#d0d1d4" strokeWidth={2.5} />
        <line x1={190} x2={190} y1={0} y2={210} stroke="#d0d1d4" strokeWidth={2.5} />
        {/* the etched ring: back half faint, front half bright */}
        <path d={`M110 ${CLOSE_MARK} A40 ${Math.max(ry, 0.01)} 0 0 ${1 - front} 190 ${CLOSE_MARK}`} fill="none" stroke="#f8fafc" strokeOpacity={0.35} strokeDasharray="3 3" strokeWidth={1.4} />
        <path d={`M110 ${CLOSE_MARK} A40 ${Math.max(ry, 0.01)} 0 0 ${front} 190 ${CLOSE_MARK}`} fill="none" stroke={level ? "#4ade80" : "#f8fafc"} strokeWidth={1.8} />
        {visible && <circle cx={150} cy={yLevel} r={2.5} fill={at ? "#4ade80" : "#7dd3fc"} />}
        {/* eye */}
        <line x1={258} y1={eyeY} x2={190} y2={CLOSE_MARK} stroke={level ? "#4ade80" : QUANTITY_COLOR.Q} strokeDasharray="4 3" strokeWidth={1.3} />
        <motion.g initial={false} animate={{ y: eyeY }} transition={{ duration: 0.3 }}>
          <ellipse cx={268} cy={0} rx={12} ry={7} fill="#f8fafc" />
          <circle cx={262} cy={0} r={3.5} fill="#0e0f11" />
        </motion.g>
        <text x={8} y={CLOSE_MARK + 3} fontSize={9} fill="#9a9ca3">
          mark ({capacityML} mL) →
        </text>
        {!visible && (
          <text x={150} y={196} fontSize={9} textAnchor="middle" fill="#9a9ca3">
            liquid still below this view
          </text>
        )}
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">
        {level ? (
          <span className="text-green-400">Eye level: the front and back of the ring line up.</span>
        ) : (
          <>Your eye is {eye > 0 ? "above" : "below"} the mark, so the ring looks like an ellipse.</>
        )}{" "}
        {visible && (at ? <span className="text-green-400">The bottom of the meniscus sits on the mark.</span> : volumeML > capacityML ? <span className="text-orange-400">Past the mark.</span> : "Bottom of the meniscus: below the mark.")}
      </p>
    </div>
  );
}

// ── Solution lens: solute particles in the liquid ──

const LENS = { x: 20, y: 10, w: 200, h: 180 };

/** Deterministic 0–1 noise per particle, so the server and browser draw the same picture. */
function noise(i: number, k: number): number {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return round3(s - Math.floor(s));
}

export interface LensProps {
  solute: number;
  water: number;
  /** Fraction of the box the liquid fills (0–1). */
  fill: number;
  /** Fraction of the liquid (from the bottom) the solute has spread through; 1 = evenly mixed. */
  span?: number;
  /** Solute still a solid pile at the bottom. */
  clumped?: boolean;
  /** Draws a dashed line at this fill fraction (the mark). */
  markAt?: number;
  caption: React.ReactNode;
  /** Replaces the "not to scale" note when the dots are drawn in a true ratio. */
  note?: string;
}

export function SolutionLens({ solute, water, fill, span = 1, clumped, markAt, caption, note = "not to scale: each dot stands for very many molecules" }: LensProps) {
  const bottom = LENS.y + LENS.h;
  const fillH = fill * LENS.h;
  const pos = (i: number, k: number, spread: number) => ({ x: round3(LENS.x + 6 + noise(i, k) * (LENS.w - 12)), y: round3(bottom - 4 - noise(i, k + 1) * Math.max(0, spread - 8)) });
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 240 200" className="w-full max-w-sm rounded-lg bg-background/70" role="img" aria-label={`${solute} solute particle${solute === 1 ? "" : "s"} among ${water} water particles`}>
        <motion.rect x={LENS.x} width={LENS.w} initial={false} animate={{ y: round3(bottom - fillH), height: round3(fillH) }} transition={{ duration: 1 }} fill="#7dd3fc" opacity={0.12} />
        <rect x={LENS.x} y={LENS.y} width={LENS.w} height={LENS.h} fill="none" stroke="#4b4e54" />
        {markAt !== undefined && (
          <>
            <line x1={LENS.x} x2={LENS.x + LENS.w} y1={round3(bottom - markAt * LENS.h)} y2={round3(bottom - markAt * LENS.h)} stroke="#f8fafc" strokeOpacity={0.5} strokeDasharray="4 3" />
            <text x={LENS.x + LENS.w - 2} y={round3(bottom - markAt * LENS.h - 3)} fontSize={8} textAnchor="end" fill="#9a9ca3">
              mark
            </text>
          </>
        )}
        {Array.from({ length: water }, (_, i) => {
          const p = pos(i + 500, 3, fillH);
          return <motion.circle key={`w${i}`} r={2.2} fill="#9a9ca3" opacity={0.55} initial={false} animate={{ cx: p.x, cy: p.y }} transition={{ duration: 1 }} />;
        })}
        {Array.from({ length: solute }, (_, i) => {
          const p = clumped ? { x: round3(120 + (noise(i, 7) - 0.5) * 34), y: round3(bottom - 4 - noise(i, 8) * 12) } : pos(i, 1, fillH * span);
          return <motion.circle key={`s${i}`} r={4} fill={QUANTITY_COLOR.reactant} stroke="#0e0f11" strokeWidth={0.6} initial={false} animate={{ cx: p.x, cy: p.y }} transition={{ duration: 1.2, ease: "easeInOut", delay: (i % 6) * 0.04 }} />;
        })}
      </svg>
      <p className="text-center text-[11px] text-foreground-muted">{caption}</p>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-center text-[10px] text-foreground-muted">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: QUANTITY_COLOR.reactant }} /> solute
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-neutral-400" /> water
        </span>
        <span>{note}</span>
      </div>
    </div>
  );
}

// ── Weighing ──

/** The balance, tared with a watch glass, and the crystals weighed so far. */
export function WeighSee({ massG }: { massG: number }) {
  const h = Math.min(18, Math.sqrt(massG) * 9);
  return (
    <LabBalance readingG={massG} label="Balance, tared with the watch glass on it">
      <path d={`M60 ${PAN_Y - 1} Q110 ${PAN_Y + 8} 160 ${PAN_Y - 1}`} fill="#d0d1d4" fillOpacity={0.25} stroke="#d0d1d4" />
      {massG > 0 && <motion.path initial={false} animate={{ d: `M${round3(110 - h * 2)} ${PAN_Y + 1} Q110 ${round3(PAN_Y - h * 1.6)} ${round3(110 + h * 2)} ${PAN_Y + 1} Z` }} fill="#f8fafc" />}
    </LabBalance>
  );
}

// ── Numbers ──

export function WorkingLines({ lines }: { lines: { text: React.ReactNode; strong?: boolean; muted?: boolean }[] }) {
  return (
    <ul className="space-y-1.5 font-mono text-sm">
      {lines.map((l, i) => (
        <motion.li key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={l.strong ? "font-semibold text-foreground" : l.muted ? "text-foreground-muted" : ""}>
          {l.text}
        </motion.li>
      ))}
    </ul>
  );
}

/** One solution, four ways of saying how concentrated it is. */
export function MeasuresTable({ d }: { d: SolutionDescription }) {
  const rows = [
    { name: "Mass per cent", value: `${d.massPercent.toFixed(2)} %`, def: "mass of solute ÷ mass of solution × 100", temp: false },
    { name: "Mole fraction", value: d.moleFraction.toFixed(4), def: "moles of solute ÷ total moles", temp: false },
    { name: "Molarity, M", value: `${d.molarity.toFixed(2)} mol L⁻¹`, def: "moles of solute ÷ litres of solution", temp: true },
    { name: "Molality, m", value: `${d.molality.toFixed(2)} mol kg⁻¹`, def: "moles of solute ÷ kg of solvent", temp: false },
  ];
  return (
    <table className="w-full text-left text-xs">
      <thead className="text-foreground-muted">
        <tr>
          <th className="py-1 pr-2 font-normal">Measure</th>
          <th className="py-1 pr-2 font-normal">Value</th>
          <th className="py-1 font-normal">Changes when warmed?</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="border-t border-panel-border align-top">
            <td className="py-1.5 pr-2">
              <div className="font-semibold">{r.name}</div>
              <div className="text-[10px] text-foreground-muted">{r.def}</div>
            </td>
            <td className="py-1.5 pr-2 font-mono">{r.value}</td>
            <td className={`py-1.5 ${r.temp ? "text-orange-400" : "text-green-400"}`}>{r.temp ? "Yes: it uses a volume" : "No: masses and moles only"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A bar splitting the solution's mass into solute and solvent. */
export function MassSplit({ soluteG, solventG, soluteLabel, volumeML }: { soluteG: number; solventG: number; soluteLabel: string; volumeML: number }) {
  const total = soluteG + solventG;
  return (
    <div className="flex w-full flex-col items-center gap-2 px-2">
      <p className="text-sm">
        {volumeML} mL of solution weighs <strong className="font-mono">{total.toFixed(0)} g</strong>
      </p>
      <div className="flex h-10 w-full max-w-sm overflow-hidden rounded-lg border border-panel-border text-[11px]">
        <motion.div initial={{ width: 0 }} animate={{ width: `${(soluteG / total) * 100}%` }} transition={{ duration: 1 }} className="flex items-center justify-center" style={{ background: QUANTITY_COLOR.reactant, color: "#0e0f11" }} />
        <div className="flex flex-1 items-center justify-center bg-sky-300/20">water {solventG.toFixed(1)} g</div>
      </div>
      <p className="text-xs" style={{ color: QUANTITY_COLOR.reactant }}>
        {soluteLabel}: {soluteG.toFixed(1)} g
      </p>
      <p className="text-center text-[11px] text-foreground-muted">Molarity divides by the litre of solution; molality divides by the kilograms of water in it.</p>
    </div>
  );
}
