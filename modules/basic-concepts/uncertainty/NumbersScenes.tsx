"use client";

import { motion } from "motion/react";
import { significantDigitMask } from "@/chem-engine/basic-concepts/sigFigs";
import { QUANTITY_COLOR } from "@/constants/theme";
import { DIGIT_NUMBERS, MASSES, MASS_CALC, RECT, RECT_BOUNDS, RECT_CALC, ROUNDING_EXPR, ROUND_AT_END, ROUND_EACH_STEP } from "./lessonScript";

const AMBER = QUANTITY_COLOR.Q;

// ── Round 3: which digits count ─────────────────────────────────────────

export function DigitsSee() {
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-xs">
      <figure className="space-y-1">
        <svg viewBox="0 0 120 70" className="w-full" aria-hidden="true">
          <ellipse cx={33} cy={22} rx={12.5} ry={7} fill="#a16207" />
          <rect x={10} y={36} width={100} height={22} fill="#fde68a" rx={2} />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} x1={20 + i * 8} x2={20 + i * 8} y1={36} y2={i % 5 === 0 ? 48 : 43} stroke="#78350f" />
          ))}
          <text x={20} y={56} fontSize={7} fill="#78350f">
            0
          </text>
          <text x={60} y={56} fontSize={7} fill="#78350f">
            5 mm
          </text>
        </svg>
        <figcaption className="text-foreground-muted">{DIGIT_NUMBERS[0].source}</figcaption>
      </figure>
      <figure className="space-y-1">
        <svg viewBox="0 0 120 70" className="w-full" aria-hidden="true">
          <rect x={10} y={20} width={100} height={40} rx={5} fill="#33363b" />
          <rect x={22} y={28} width={76} height={22} rx={3} fill="#0b1222" />
          <text x={60} y={44} fontSize={13} fill="#4ade80" textAnchor="middle" fontFamily="monospace">
            2.500 g
          </text>
        </svg>
        <figcaption className="text-foreground-muted">{DIGIT_NUMBERS[1].source}</figcaption>
      </figure>
      <figure className="space-y-1">
        <svg viewBox="0 0 120 70" className="w-full" aria-hidden="true">
          <path d="M40 8 L40 64 L82 64 L82 8" fill="none" stroke="#d0d1d4" strokeWidth={2} />
          <rect x={41} y={30} width={40} height={33} fill="#7dd3fc" opacity={0.35} />
          {[["150", 14], ["100", 30], ["50", 47]].map(([t, yy]) => (
            <g key={t}>
              <line x1={82} x2={74} y1={yy} y2={yy} stroke="#e5e5e7" />
              <text x={86} y={Number(yy) + 3} fontSize={7} fill="#9a9ca3">
                {t}
              </text>
            </g>
          ))}
        </svg>
        <figcaption className="text-foreground-muted">{DIGIT_NUMBERS[2].source}</figcaption>
      </figure>
    </div>
  );
}

const SCI: Record<string, { mantissa: string; exp: string; note: string }> = {
  "0.0025": { mantissa: "2.5", exp: "⁻³", note: "the zeros only placed the decimal point" },
  "2.500": { mantissa: "2.500", exp: "⁰", note: "the trailing zeros stay: the balance measured them" },
  "100": { mantissa: "1", exp: "²", note: "write 1.00 × 10² (or 100.) if you meant 3 s.f." },
};

export function DigitsUpClose({ revealed }: { revealed: boolean }) {
  return (
    <div className="space-y-3">
      {DIGIT_NUMBERS.map((n) => {
        const s = SCI[n.text];
        return (
          <div key={n.text} className="flex flex-wrap items-baseline gap-3 font-mono text-xl">
            <span className="w-24">{n.text}</span>
            <motion.span initial={false} animate={{ opacity: revealed ? 1 : 0, x: revealed ? 0 : -12 }} transition={{ duration: 0.6 }}>
              → {s.mantissa} × 10{s.exp} {n.unit}
            </motion.span>
            {revealed && <span className="font-sans text-xs text-foreground-muted">{s.note}</span>}
          </div>
        );
      })}
      {!revealed && <p className="text-xs text-foreground-muted">Check your highlighting to see each number in scientific notation.</p>}
    </div>
  );
}

export function DigitsSymbols({ revealed }: { revealed: boolean }) {
  const rules = [
    { text: "All non-zero digits are significant.", applies: "all three" },
    { text: "Zeros between non-zero digits are significant (e.g. 2.005).", applies: "none here" },
    { text: "Zeros to the left of the first non-zero digit are not significant.", applies: "0.0025" },
    { text: "Zeros at the right end are significant only if there is a decimal point.", applies: "2.500 (yes), 100 (no)" },
    { text: "Counted and defined numbers are exact: unlimited significant figures.", applies: "e.g. 2 days, 100 cm = 1 m" },
  ];
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      {rules.map((r) => (
        <li key={r.text}>
          {r.text}
          {revealed && <span className="ml-2 text-xs text-foreground-muted">({r.applies})</span>}
        </li>
      ))}
    </ol>
  );
}

/** The prediction: tap each digit you think is significant. */
export function DigitHighlighter({ selections, onToggle, locked, revealed }: { selections: Record<string, number[]>; onToggle: (text: string, index: number) => void; locked: boolean; revealed: boolean }) {
  return (
    <div className="space-y-2">
      {DIGIT_NUMBERS.map((n) => {
        const mask = significantDigitMask(n.text);
        const chosen = new Set(selections[n.text] ?? []);
        return (
          <div key={n.text} className="flex items-center gap-1 font-mono text-2xl">
            {n.text.split("").map((ch, i) => {
              if (mask[i] === null) return <span key={i}>{ch}</span>;
              const on = chosen.has(i);
              const right = on === mask[i];
              return (
                <button
                  key={i}
                  type="button"
                  disabled={locked}
                  onClick={() => onToggle(n.text, i)}
                  aria-pressed={on}
                  aria-label={`${n.text}: digit ${i + 1} (${ch})`}
                  className={`w-8 rounded border transition ${on ? "border-amber-400 bg-amber-400/25" : "border-panel-border"} ${revealed ? (right ? "outline-2 outline-emerald-400" : "outline-2 outline-red-400") : ""}`}
                  style={revealed ? { outlineStyle: "solid" } : undefined}
                >
                  {ch}
                </button>
              );
            })}
            <span className="ml-2 text-sm text-foreground-muted">{n.unit}</span>
            {revealed && <span className="ml-2 font-sans text-xs">= {mask.filter(Boolean).length} s.f.</span>}
          </div>
        );
      })}
    </div>
  );
}

// ── Round 4: multiplying (the card and two rulers) ──────────────────────

const CM = 80;

export function RectangleSee({ showBand }: { showBand: boolean }) {
  const ox = 50;
  const oy = 20;
  const w = RECT.width * CM;
  const h = RECT.height * CM;
  return (
    <svg viewBox="0 0 320 200" className="w-full" role="img" aria-label="A card measured with two rulers">
      {showBand && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
          <rect x={ox} y={oy} width={(RECT.width + RECT.dWidth) * CM} height={(RECT.height + RECT.dHeight) * CM} fill={AMBER} opacity={0.15} stroke={AMBER} strokeDasharray="4 3" />
          <rect x={ox} y={oy} width={(RECT.width - RECT.dWidth) * CM} height={(RECT.height - RECT.dHeight) * CM} fill="none" stroke={AMBER} strokeDasharray="4 3" />
        </motion.g>
      )}
      <rect x={ox} y={oy} width={w} height={h} fill="#e5e5e7" opacity={0.85} rx={2} />
      {/* width ruler: 1 cm marks only */}
      <rect x={ox} y={oy + h + 8} width={3 * CM} height={18} fill="#fde68a" />
      {[0, 1, 2, 3].map((c) => (
        <g key={c}>
          <line x1={ox + c * CM} x2={ox + c * CM} y1={oy + h + 8} y2={oy + h + 18} stroke="#78350f" />
          <text x={ox + c * CM + 2} y={oy + h + 24} fontSize={8} fill="#78350f">
            {c}
          </text>
        </g>
      ))}
      <text x={ox + 3 * CM} y={oy + h + 38} fontSize={9} fill="#9a9ca3" textAnchor="end">
        cm ruler: marks every 1 cm
      </text>
      {/* height ruler: mm marks */}
      <rect x={ox - 26} y={oy} width={18} height={1.5 * CM} fill="#fde68a" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1={ox - 8} x2={ox - (i % 5 === 0 ? 18 : 13)} y1={oy + i * 8} y2={oy + i * 8} stroke="#78350f" />
      ))}
      <text x={ox - 30} y={oy - 6} fontSize={9} fill="#9a9ca3">
        mm marks
      </text>
      <text x={ox + w / 2} y={oy + h / 2 + 4} fontSize={13} fill="#0e0f11" textAnchor="middle" fontWeight={700}>
        {RECT.width} cm × {RECT.height} cm
      </text>
      {showBand && (
        <text x={ox + w / 2} y={oy + h + 58} fontSize={10} fill={AMBER} textAnchor="middle">
          true area: somewhere from {RECT_BOUNDS.min.toFixed(2)} to {RECT_BOUNDS.max.toFixed(2)} cm²
        </text>
      )}
    </svg>
  );
}

/**
 * The card's top-right corner, magnified, drawn to ONE scale in both
 * directions (0.1 cm = 60 units). The width's ±0.1 cm band is therefore ten
 * times wider than the height's ±0.01 cm band — the rough measurement dominates.
 */
export function RectangleUpClose({ showBand }: { showBand: boolean }) {
  const unit = 600; // drawing units per cm
  const cx = 160;
  const cy = 90;
  const dw = RECT.dWidth * unit;
  const dh = RECT.dHeight * unit;
  return (
    <svg viewBox="0 0 320 210" className="w-full" role="img" aria-label="Magnified corner of the card, drawn to one scale">
      <rect x={0} y={cy} width={cx} height={210 - cy} fill="#e5e5e7" opacity={0.85} />
      {showBand ? (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
          {/* where the right edge could be: two dashed limits 0.2 cm apart */}
          {[cx - dw, cx + dw].map((x) => (
            <line key={x} x1={x} x2={x} y1={cy - dh} y2={210} stroke={AMBER} strokeWidth={2} strokeDasharray="6 4" />
          ))}
          {/* where the top edge could be: two dashed limits only 0.02 cm apart */}
          {[cy - dh, cy + dh].map((y) => (
            <line key={y} x1={0} x2={cx + dw} y1={y} y2={y} stroke={AMBER} strokeWidth={1.5} strokeDasharray="6 4" />
          ))}
          <line x1={cx - dw} x2={cx + dw} y1={40} y2={40} stroke={AMBER} strokeWidth={2} />
          <line x1={cx - dw} x2={cx - dw} y1={34} y2={46} stroke={AMBER} strokeWidth={2} />
          <line x1={cx + dw} x2={cx + dw} y1={34} y2={46} stroke={AMBER} strokeWidth={2} />
          <text x={cx} y={28} fontSize={11} fill={AMBER} textAnchor="middle">
            right edge: somewhere in here (± 0.1 cm)
          </text>
          <text x={8} y={cy - dh - 8} fontSize={11} fill={AMBER}>
            top edge: ± 0.01 cm
          </text>
        </motion.g>
      ) : (
        <text x={cx + 10} y={cy - 12} fontSize={11} fill="#9a9ca3">
          the card&apos;s top-right corner, magnified
        </text>
      )}
      <text x={316} y={204} fontSize={8} fill="#6c6f76" textAnchor="end">
        same scale both ways
      </text>
    </svg>
  );
}

export function RectangleSymbols({ done }: { done: boolean }) {
  return (
    <div className="space-y-1 font-mono text-sm">
      <p>
        A = 2.5 cm <span className="text-foreground-muted">(2 s.f.)</span> × 1.25 cm <span className="text-foreground-muted">(3 s.f.)</span>
      </p>
      <p>
        = 3.1<span className="text-foreground-muted/50">25</span> cm²
        {done && (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {"  →  "}
            <strong style={{ color: AMBER }}>{RECT_CALC.answer} cm²</strong> <span className="font-sans text-xs text-foreground-muted">(fewest s.f.: 2)</span>
          </motion.span>
        )}
      </p>
    </div>
  );
}

// ── Round 5: adding (three balances) ────────────────────────────────────

export function BalancesSee({ done }: { done: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-xs">
      {MASSES.map((m) => (
        <figure key={m.text} className="space-y-1">
          <svg viewBox="0 0 120 60" className="w-full" aria-hidden="true">
            <rect x={10} y={10} width={100} height={42} rx={5} fill="#33363b" />
            <rect x={20} y={18} width={80} height={24} rx={3} fill="#0b1222" />
            <text x={60} y={35} fontSize={13} fill="#4ade80" textAnchor="middle" fontFamily="monospace">
              {m.text} g
            </text>
          </svg>
          <figcaption className="text-foreground-muted">{m.balance}</figcaption>
        </figure>
      ))}
      {done && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-3 text-sm">
          All three into one beaker: <strong className="font-mono" style={{ color: AMBER }}>{MASS_CALC.answer} g</strong>
        </motion.p>
      )}
    </div>
  );
}

export function BalancesUpClose({ done }: { done: boolean }) {
  const rows = [
    ["1", "2", ".", "1", "1", "?"],
    ["1", "8", ".", "0", "?", "?"],
    [" ", "1", ".", "0", "1", "2"],
  ];
  const total = ["3", "1", ".", "1", "?", "?"];
  const cell = (ch: string, i: number) => (
    <span key={i} className={`inline-block w-6 text-center ${ch === "?" ? "text-red-400" : ""} ${i >= 4 ? "bg-red-400/10" : ""}`}>
      {ch}
    </span>
  );
  return (
    <div className="font-mono text-2xl">
      {rows.map((r, ri) => (
        <div key={ri}>
          {ri === 2 ? "+" : " "}
          {r.map(cell)}
        </div>
      ))}
      <div className="my-1 border-t border-foreground-muted" />
      {done ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {" "}
          {total.map(cell)}
        </motion.div>
      ) : (
        <div className="text-base text-foreground-muted">add them to see which columns are known</div>
      )}
      <p className="mt-2 font-sans text-xs text-foreground-muted">? = a digit that was never measured. Any column containing a ? is unknown in the total.</p>
    </div>
  );
}

export function BalancesSymbols({ done }: { done: boolean }) {
  return (
    <p className="font-mono text-sm">
      12.11 + 18.0 + 1.012 = 31.1<span className="text-foreground-muted/50">22</span>
      {done && (
        <>
          {"  →  "}
          <strong style={{ color: AMBER }}>{MASS_CALC.answer} g</strong> <span className="font-sans text-xs text-foreground-muted">(fewest decimal places: 1)</span>
        </>
      )}
    </p>
  );
}

// ── Round 6: when to round ──────────────────────────────────────────────

export function RoundingSee() {
  return (
    <svg viewBox="0 0 300 120" className="w-full" role="img" aria-label="A tile plus a sticker">
      <rect x={30} y={20} width={1.25 * 70} height={1.1 * 70} fill="#e5e5e7" opacity={0.85} />
      <text x={30 + 0.625 * 70} y={20 + 0.55 * 70 + 4} fontSize={10} textAnchor="middle" fill="#0e0f11">
        1.25 × 1.1 cm
      </text>
      <text x={150} y={65} fontSize={18} fill="#9a9ca3">
        +
      </text>
      <rect x={180} y={30} width={90} height={50} rx={6} fill="#f472b6" opacity={0.8} />
      <text x={225} y={59} fontSize={10} textAnchor="middle" fill="#0e0f11">
        2.468 cm²
      </text>
    </svg>
  );
}

export function RoundingUpClose({ done }: { done: boolean }) {
  const lo = 3.78;
  const hi = 3.92;
  const x = (v: number) => 20 + ((v - lo) / (hi - lo)) * 260;
  const exactTotal = ROUND_AT_END.steps[ROUND_AT_END.steps.length - 1].raw;
  return (
    <svg viewBox="0 0 300 110" className="w-full" role="img" aria-label="The two answers on a number line">
      <line x1={20} x2={280} y1={60} y2={60} stroke="#4b4e54" />
      {[3.8, 3.85, 3.9].map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={55} y2={65} stroke="#6c6f76" />
          <text x={x(v)} y={80} fontSize={10} fill="#9a9ca3" textAnchor="middle">
            {v.toFixed(2)}
          </text>
        </g>
      ))}
      <circle cx={x(exactTotal)} cy={60} r={5} fill="#f8fafc" />
      <text x={x(exactTotal)} y={44} fontSize={10} fill="#f8fafc" textAnchor="middle">
        unrounded {exactTotal.toFixed(3)}
      </text>
      {done && (
        <>
          <text x={x(3.8)} y={100} fontSize={11} fill="#4ade80" textAnchor="middle">
            ▲ at the end
          </text>
          <text x={x(3.9)} y={100} fontSize={11} fill="#f87171" textAnchor="middle">
            ▲ every step
          </text>
        </>
      )}
    </svg>
  );
}

export function RoundingSymbols({ done }: { done: boolean }) {
  const columns = [
    { title: "Round after every step", calc: ROUND_EACH_STEP, colour: "#f87171" },
    { title: "Keep guard digits, round at the end", calc: ROUND_AT_END, colour: "#4ade80" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {columns.map((c, ci) => (
        <div key={c.title} className="space-y-1 font-mono text-sm">
          <p className="font-sans text-xs font-semibold" style={{ color: c.colour }}>
            {c.title}
          </p>
          {done ? (
            <>
              {c.calc.steps.map((s, i) => (
                <motion.p key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.6 + ci * 0.2 }}>
                  {s.description} = {Number(s.raw.toPrecision(10))}
                  {ci === 0 && <span className="text-foreground-muted"> → {String(s.carried.value)}</span>}
                </motion.p>
              ))}
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
                answer: <strong style={{ color: c.colour }}>{c.calc.answer}</strong>
              </motion.p>
            </>
          ) : (
            <p className="text-foreground-muted">{ROUNDING_EXPR} = ?</p>
          )}
        </div>
      ))}
    </div>
  );
}
