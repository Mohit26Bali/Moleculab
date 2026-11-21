"use client";

import { motion } from "motion/react";
import { K_FESCN, predictedShift, rates, reactionQuotient, speciesOf, type Shift } from "@/chem-engine/equilibrium/thiocyanate";
import { QUANTITY_COLOR } from "@/constants/theme";
import { mM, sci } from "@/lib/formatScientific";
import type { EventKind, SimEvent, SimSnapshot } from "./useThiocyanateEquilibrium";

const EVENT_LABEL: Record<EventKind, string> = {
  mix: "mixed",
  "add-scn": "+SCN⁻",
  "add-fe": "+Fe³⁺",
  "add-oxalate": "−Fe³⁺",
  "add-water": "+H₂O",
};

const SHIFT_TEXT: Record<Shift, string> = {
  forward: "Q < K → forward reaction runs faster → more [Fe(SCN)]²⁺",
  backward: "Q > K → backward reaction runs faster → less [Fe(SCN)]²⁺",
  none: "Q = K → at equilibrium: both directions at the same rate",
};

/**
 * Symbolic view — the equation, Q written out with the live numbers, Q vs K,
 * and the two rates. Everything here is the same state the flask and the
 * particle lens are drawing.
 */
export function SymbolicView({ snapshot, events }: { snapshot: SimSnapshot; events: SimEvent[] }) {
  const sp = speciesOf(snapshot.state);
  const Q = reactionQuotient(sp);
  const shift: Shift = snapshot.mixed ? predictedShift(Q) : "none";
  const r = rates(snapshot.state);

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col gap-3">
        {/* Equation */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg bg-background/60 px-3 py-3 font-mono">
          <Species formula="Fe³⁺(aq)" value={sp.fe} colour={QUANTITY_COLOR.reactant} active={snapshot.mixed} />
          <span className="text-lg">+</span>
          <Species formula="SCN⁻(aq)" value={sp.scn} colour={QUANTITY_COLOR.reactant} active={snapshot.mixed} />
          <EquilibriumArrows shift={shift} />
          <Species formula="[Fe(SCN)]²⁺(aq)" value={sp.complex} colour={QUANTITY_COLOR.product} active={snapshot.mixed} />
        </div>

        {/* Q written out */}
        <div className="rounded-lg border border-panel-border px-3 py-2 text-sm">
          <div className="font-mono">
            <span style={{ color: QUANTITY_COLOR.Q }}>Q</span> ={" "}
            <Fraction top="[Fe(SCN)²⁺]" bottom="[Fe³⁺][SCN⁻]" />
            {snapshot.mixed && (
              <>
                {" "}={" "}
                <Fraction top={sci(sp.complex)} bottom={`(${sci(sp.fe)})(${sci(sp.scn)})`} /> ={" "}
                <span className="font-semibold" style={{ color: QUANTITY_COLOR.Q }}>
                  {Number.isFinite(Q) ? Q.toFixed(0) : "∞"}
                </span>
              </>
            )}
          </div>
          <div className="mt-1 text-xs text-foreground-muted">
            K = {K_FESCN} at this temperature. Concentrations in mol L⁻¹.
          </div>
        </div>

        <QKGauge Q={Q} mixed={snapshot.mixed} shift={shift} />
        <RateBars forward={r.forward} reverse={r.reverse} mixed={snapshot.mixed} />
      </div>

      <ConcentrationChart snapshot={snapshot} events={events} />
    </div>
  );
}

function Species({ formula, value, colour, active }: { formula: string; value: number; colour: string; active: boolean }) {
  return (
    <span className="flex flex-col items-center">
      <span className="text-base font-semibold" style={{ color: colour }}>
        {formula}
      </span>
      <span className="text-[11px] text-foreground-muted">{active ? `${mM(value)} mM` : "—"}</span>
    </span>
  );
}

function EquilibriumArrows({ shift }: { shift: Shift }) {
  return (
    <span className="flex flex-col items-center leading-none" aria-label={`Net direction: ${shift}`}>
      <motion.span
        animate={{ opacity: shift === "backward" ? 0.25 : 1, scale: shift === "forward" ? 1.35 : 1 }}
        style={{ color: shift === "forward" ? QUANTITY_COLOR.product : undefined }}
        className="text-xl"
      >
        ⇀
      </motion.span>
      <motion.span
        animate={{ opacity: shift === "forward" ? 0.25 : 1, scale: shift === "backward" ? 1.35 : 1 }}
        style={{ color: shift === "backward" ? QUANTITY_COLOR.reactant : undefined }}
        className="-mt-1 text-xl"
      >
        ↽
      </motion.span>
    </span>
  );
}

function Fraction({ top, bottom }: { top: string; bottom: string }) {
  return (
    <span className="inline-flex flex-col items-center align-middle text-xs leading-tight">
      <span className="border-b border-foreground-muted px-1">{top}</span>
      <span className="px-1">{bottom}</span>
    </span>
  );
}

const GAUGE_W = 360;
const GAUGE_PAD = 24;

function QKGauge({ Q, mixed, shift }: { Q: number; mixed: boolean; shift: Shift }) {
  // Log scale from K/10 to 10K, K in the middle.
  const xOf = (q: number) => {
    if (q <= 0) return GAUGE_PAD;
    if (!Number.isFinite(q)) return GAUGE_W - GAUGE_PAD;
    const t = (Math.log10(q / K_FESCN) + 1) / 2;
    return GAUGE_PAD + Math.min(1, Math.max(0, t)) * (GAUGE_W - 2 * GAUGE_PAD);
  };
  const kx = xOf(K_FESCN);
  const qx = xOf(Q);

  return (
    <div className="rounded-lg border border-panel-border px-2 pt-2 pb-1">
      <svg viewBox={`0 0 ${GAUGE_W} 64`} className="w-full" role="img" aria-label={`Q is ${Number.isFinite(Q) ? Q.toFixed(0) : "infinite"}, K is ${K_FESCN}`}>
        <text x={GAUGE_PAD} y={12} fontSize={10} fill="#9a9ca3">
          Q too small → goes forward
        </text>
        <text x={GAUGE_W - GAUGE_PAD} y={12} fontSize={10} fill="#9a9ca3" textAnchor="end">
          Q too big → goes backward
        </text>
        <line x1={GAUGE_PAD} x2={GAUGE_W - GAUGE_PAD} y1={32} y2={32} stroke={QUANTITY_COLOR.grid} strokeWidth={6} strokeLinecap="round" />
        <line x1={kx} x2={kx} y1={20} y2={46} stroke={QUANTITY_COLOR.K} strokeWidth={2} strokeDasharray="3 2" />
        <text x={kx} y={60} fontSize={11} fill={QUANTITY_COLOR.K} textAnchor="middle">
          K = {K_FESCN}
        </text>
        {mixed && (
          <motion.g initial={false} animate={{ x: qx }} transition={{ type: "spring", stiffness: 140, damping: 20 }}>
            <path d="M0 26 L-7 14 L7 14 Z" fill={QUANTITY_COLOR.Q} />
            <text x={0} y={48} fontSize={11} fill={QUANTITY_COLOR.Q} textAnchor="middle" fontWeight={700}>
              Q
            </text>
          </motion.g>
        )}
      </svg>
      <p className="pb-1 text-center text-xs" style={{ color: shift === "none" ? "#9a9ca3" : QUANTITY_COLOR.Q }}>
        {mixed ? SHIFT_TEXT[shift] : "Nothing mixed yet"}
      </p>
    </div>
  );
}

function RateBars({ forward, reverse, mixed }: { forward: number; reverse: number; mixed: boolean }) {
  const max = Math.max(forward, reverse) * 1.1 || 1;
  const equal = mixed && Math.abs(forward - reverse) / max < 0.03;
  return (
    <div className="rounded-lg border border-panel-border px-3 py-2 text-xs">
      <div className="mb-1 flex justify-between text-foreground-muted">
        <span>Reaction rates</span>
        <span className={equal ? "font-semibold text-foreground" : ""}>{equal ? "Equal → dynamic equilibrium" : mixed ? "Unequal → shifting" : ""}</span>
      </div>
      <Bar label="forward ⇀" value={mixed ? forward / max : 0} colour={QUANTITY_COLOR.product} />
      <Bar label="backward ↽" value={mixed ? reverse / max : 0} colour={QUANTITY_COLOR.reactant} />
    </div>
  );
}

function Bar({ label, value, colour }: { label: string; value: number; colour: string }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="w-20 shrink-0 font-mono">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-background">
        <motion.div className="h-full rounded-full" style={{ background: colour }} animate={{ width: `${value * 100}%` }} transition={{ duration: 0.15 }} />
      </div>
    </div>
  );
}

const CH_W = 360;
const CH_H = 230;
const M = { l: 34, r: 10, t: 12, b: 26 };
const WINDOW_S = 24;

function ConcentrationChart({ snapshot, events }: { snapshot: SimSnapshot; events: SimEvent[] }) {
  const h = snapshot.history;
  const tEnd = Math.max(WINDOW_S, snapshot.t);
  const tStart = tEnd - WINDOW_S;
  const yMax = Math.max(1, ...h.map((p) => Math.max(p.fe, p.scn, p.complex) * 1000)) * 1.1;
  const x = (t: number) => M.l + ((t - tStart) / WINDOW_S) * (CH_W - M.l - M.r);
  const y = (c: number) => CH_H - M.b - ((c * 1000) / yMax) * (CH_H - M.t - M.b);
  const line = (key: "fe" | "scn" | "complex") => h.map((p) => `${x(p.t).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const ticks = [0, yMax / 2, yMax].map((v) => Number(v.toFixed(1)));

  return (
    <div className="flex flex-col rounded-lg border border-panel-border p-2">
      <div className="mb-1 flex flex-wrap gap-x-3 text-[11px]">
        <span style={{ color: QUANTITY_COLOR.reactant }}>━ [Fe³⁺]</span>
        <span style={{ color: QUANTITY_COLOR.reactant }}>┅ [SCN⁻]</span>
        <span style={{ color: QUANTITY_COLOR.product }}>━ [Fe(SCN)²⁺]</span>
        <span className="text-foreground-muted">concentration in mM</span>
      </div>
      <svg viewBox={`0 0 ${CH_W} ${CH_H}`} className="w-full" role="img" aria-label="Concentration of each species against time">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={M.l} x2={CH_W - M.r} y1={y(v / 1000)} y2={y(v / 1000)} stroke={QUANTITY_COLOR.grid} strokeOpacity={0.35} />
            <text x={M.l - 4} y={y(v / 1000) + 3} fontSize={9} fill="#9a9ca3" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        <text x={CH_W - M.r} y={CH_H - 6} fontSize={9} fill="#9a9ca3" textAnchor="end">
          time →
        </text>
        {events
          .filter((e) => e.t >= tStart)
          .map((e) => (
            <g key={e.id}>
              <line x1={x(e.t)} x2={x(e.t)} y1={M.t} y2={CH_H - M.b} stroke="#f8fafc" strokeOpacity={0.4} strokeDasharray="3 3" />
              <text x={x(e.t) + 3} y={M.t + 8} fontSize={9} fill="#ececec">
                {EVENT_LABEL[e.kind]}
              </text>
            </g>
          ))}
        {h.length > 1 && (
          <>
            <polyline points={line("fe")} fill="none" stroke={QUANTITY_COLOR.reactant} strokeWidth={2} />
            <polyline points={line("scn")} fill="none" stroke={QUANTITY_COLOR.reactant} strokeWidth={2} strokeDasharray="5 4" />
            <polyline points={line("complex")} fill="none" stroke={QUANTITY_COLOR.product} strokeWidth={2.5} />
          </>
        )}
        {!snapshot.mixed && (
          <text x={CH_W / 2} y={CH_H / 2} fontSize={12} fill="#9a9ca3" textAnchor="middle">
            The graph starts when you mix
          </text>
        )}
      </svg>
      <p className="mt-1 text-[10px] leading-snug text-foreground-muted">
        Time is slowed down so you can watch: the real reaction settles in a fraction of a second.
      </p>
    </div>
  );
}
