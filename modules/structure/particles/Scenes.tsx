"use client";

import { motion } from "motion/react";
import { ELEMENTARY_CHARGE } from "@/chem-engine/structure/constants";
import { unitMisfit } from "@/chem-engine/structure/particles";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";
import { sci } from "@/lib/formatScientific";

// ── Discharge tube ──

export type TubeState = "dark" | "glow" | "rays";

/** A gas discharge tube: cathode (−) left, anode (+) right, fluorescent screen at the far end. */
export function DischargeTube({ state, mmHg }: { state: TubeState; mmHg: number }) {
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 130" className="w-full max-w-md" role="img" aria-label={`Discharge tube at ${mmHg.toPrecision(2)} mm Hg: ${state === "dark" ? "nothing happens" : state === "glow" ? "the gas glows" : "cathode rays light the screen and the cross casts a shadow"}`}>
        <rect x={20} y={36} width={280} height={56} rx={28} fill={state === "glow" ? "#f0abfc" : "#0e0f11"} fillOpacity={state === "glow" ? 0.45 : 0.5} stroke="#d0d1d4" />
        <rect x={34} y={48} width={6} height={32} fill="#6c6f76" />
        <text x={37} y={104} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          cathode (−)
        </text>
        <rect x={120} y={46} width={4} height={14} fill="#6c6f76" />
        <rect x={120} y={68} width={4} height={14} fill="#6c6f76" />
        <text x={122} y={104} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          anode (+)
        </text>
        {/* Maltese-cross obstacle */}
        <path d="M206 54 L212 64 L222 64 L214 70 L218 80 L208 74 L198 80 L202 70 L194 64 L204 64 Z" fill="#9a9ca3" />
        {state === "rays" && (
          <>
            <motion.line x1={42} y1={64} x2={290} y2={64} stroke={QUANTITY_COLOR.electron} strokeWidth={1} strokeDasharray="3 4" initial={{ opacity: 0 }} animate={{ opacity: 0.6 }} />
            <rect x={286} y={44} width={8} height={40} fill="#4ade80" opacity={0.8} />
            <path d="M286 58 L294 58 L294 70 L286 70 Z" fill="#0e0f11" />
          </>
        )}
        <text x={160} y={24} fontSize={9} textAnchor="middle" fill="#d0d1d4">
          {mmHg.toPrecision(2)} mm Hg
        </text>
        <text x={292} y={104} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          screen
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        {state === "dark" ? "Too much gas: no discharge" : state === "glow" ? "The gas glows (as in a neon sign)" : "Cathode rays: invisible, but they light the screen; the cross casts a sharp shadow"}
      </figcaption>
    </figure>
  );
}

// ── Beams between plates ──

const BX0 = 20;
const BX1 = 300;
const BMAX_X = 0.15;
const BMAX_Y = 0.03;
const bx = (m: number) => round3(BX0 + (m / BMAX_X) * (BX1 - BX0));
const by = (m: number) => round3(70 - (Math.max(-BMAX_Y, Math.min(BMAX_Y, m)) / BMAX_Y) * 58);

export interface BeamDraw {
  key: string;
  points: [number, number][];
  colour: string;
  label: string;
  hitPlate?: boolean;
}

/** Charged beams through a pair of plates (and a magnetic field), drawn to the screen. */
export function BeamView({ beams, topPlate, magnet }: { beams: BeamDraw[]; topPlate: "+" | "−" | null; magnet: boolean }) {
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 150" className="w-full max-w-md" role="img" aria-label={beams.map((b) => `${b.label}: ${b.hitPlate ? "hits a plate" : "reaches the screen"}`).join("; ")}>
        {magnet && <rect x={bx(0)} y={22} width={bx(0.05) - bx(0)} height={96} fill="#a78bfa" opacity={0.12} />}
        {magnet && (
          <text x={(bx(0) + bx(0.05)) / 2} y={132} fontSize={8} textAnchor="middle" fill="#a78bfa">
            magnetic field (into the screen)
          </text>
        )}
        {topPlate && (
          <>
            <rect x={bx(0)} y={by(0.01) - 4} width={bx(0.05) - bx(0)} height={4} fill={topPlate === "+" ? QUANTITY_COLOR.positive : QUANTITY_COLOR.electron} />
            <rect x={bx(0)} y={by(-0.01)} width={bx(0.05) - bx(0)} height={4} fill={topPlate === "+" ? QUANTITY_COLOR.electron : QUANTITY_COLOR.positive} />
            <text x={bx(0) - 4} y={by(0.01)} fontSize={10} textAnchor="end" fill="#e5e5e7">
              {topPlate}
            </text>
            <text x={bx(0) - 4} y={by(-0.01) + 6} fontSize={10} textAnchor="end" fill="#e5e5e7">
              {topPlate === "+" ? "−" : "+"}
            </text>
          </>
        )}
        <line x1={bx(0.15)} x2={bx(0.15)} y1={14} y2={126} stroke="#4ade80" strokeWidth={3} opacity={0.6} />
        <line x1={bx(0)} x2={bx(0.15)} y1={70} y2={70} stroke="#33363b" strokeDasharray="2 4" />
        {beams.map((b) => (
          <g key={b.key}>
            <motion.path
              d={b.points.map(([x, y], i) => `${i ? "L" : "M"}${bx(x)} ${by(y)}`).join(" ")}
              fill="none"
              stroke={b.colour}
              strokeWidth={2}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8 }}
            />
            {!b.hitPlate && <circle cx={bx(b.points[b.points.length - 1][0])} cy={by(b.points[b.points.length - 1][1])} r={3.5} fill={b.colour} />}
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10px]">
        {beams.map((b) => (
          <span key={b.key} style={{ color: b.colour }}>
            — {b.label}
            {b.hitPlate ? " (hits a plate)" : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

// ── Millikan ──

export function ChargeTable({ charges }: { charges: number[] }) {
  return (
    <table className="w-full text-left font-mono text-xs">
      <thead className="font-sans text-foreground-muted">
        <tr>
          <th className="py-1 font-normal">Drop</th>
          <th className="py-1 font-normal">Charge (× 10⁻¹⁹ C)</th>
        </tr>
      </thead>
      <tbody>
        {charges.map((q, i) => (
          <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-panel-border">
            <td className="py-0.5">{i + 1}</td>
            <td>{(q / 1e-19).toFixed(2)}</td>
          </motion.tr>
        ))}
      </tbody>
    </table>
  );
}

/** How well each candidate unit fits all the charges (lower is better); the chosen unit is marked. */
export function UnitFitPlot({ charges, chosen }: { charges: number[]; chosen: number | null }) {
  const lo = 0.5e-19;
  const hi = 4e-19;
  const X = (u: number) => round3(30 + ((u - lo) / (hi - lo)) * 275);
  const Y = (m: number) => round3(120 - (m / 0.5) * 100);
  const us = Array.from({ length: 351 }, (_, i) => lo + (i * (hi - lo)) / 350);
  const d = us.map((u, i) => `${i ? "L" : "M"}${X(u)} ${Y(unitMisfit(charges, u))}`).join(" ");
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 150" className="w-full max-w-md" role="img" aria-label={`Fit of candidate unit charges${chosen ? `; best large unit ${sci(chosen, 3)} C` : ""}`}>
        <line x1={30} x2={305} y1={120} y2={120} stroke="#6c6f76" />
        <line x1={30} x2={30} y1={20} y2={120} stroke="#6c6f76" />
        <rect x={30} y={Y(0.12)} width={275} height={120 - Y(0.12)} fill="#4ade80" opacity={0.08} />
        <text x={302} y={Y(0.12) - 3} fontSize={7} textAnchor="end" fill="#4ade80">
          every charge close to a whole multiple
        </text>
        {[1, 2, 3, 4].map((t) => (
          <text key={t} x={X(t * 1e-19)} y={132} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {t}
          </text>
        ))}
        <text x={167} y={145} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          candidate unit charge (× 10⁻¹⁹ C)
        </text>
        <text x={12} y={70} fontSize={8} textAnchor="middle" fill="#9a9ca3" transform="rotate(-90 12 70)">
          misfit
        </text>
        {charges.length > 0 && <path d={d} fill="none" stroke="#38bdf8" strokeWidth={1.4} />}
        {chosen && (
          <>
            <line x1={X(chosen)} x2={X(chosen)} y1={20} y2={120} stroke="#fbbf24" strokeDasharray="3 3" />
            <text x={X(chosen) + 3} y={28} fontSize={8} fill="#fbbf24">
              {(chosen / 1e-19).toFixed(2)} × 10⁻¹⁹ C
            </text>
          </>
        )}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        The deep dip marks the unit. (With perfect data e/2, e/3… would fit too, which is why the rule is the largest unit that fits every drop.) (True value {sci(ELEMENTARY_CHARGE, 3)} C.)
      </figcaption>
    </figure>
  );
}

/** An oil drop between the plates, rising, falling or held still. */
export function DropView({ drift, label }: { drift: number; label: string }) {
  const y = round3(70 - Math.max(-1, Math.min(1, drift)) * 40);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 140" className="w-full max-w-60" role="img" aria-label={label}>
        <rect x={30} y={18} width={140} height={6} fill={QUANTITY_COLOR.positive} />
        <rect x={30} y={116} width={140} height={6} fill={QUANTITY_COLOR.electron} />
        <text x={24} y={24} fontSize={10} textAnchor="end" fill="#e5e5e7">
          +
        </text>
        <text x={24} y={122} fontSize={10} textAnchor="end" fill="#e5e5e7">
          −
        </text>
        <motion.circle cx={100} cy={y} r={5} fill="#fbbf24" initial={false} animate={{ cy: y }} transition={{ duration: 0.4 }} />
        <text x={100} y={136} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {Math.abs(drift) < 0.02 ? "held still" : drift > 0 ? "rising" : "falling"}
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{label}</figcaption>
    </figure>
  );
}
