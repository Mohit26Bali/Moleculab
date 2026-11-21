"use client";

import { motion } from "motion/react";
import { atomTally, isSimplest, type Equation } from "@/chem-engine/basic-concepts/balance";
import type { LimitingResult } from "@/chem-engine/basic-concepts/stoichiometry";
import { atomRadius, spriteFor } from "@/components/chem/molecules";
import { elementColor } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";

export function equationText(eq: Equation): string {
  const side = (ts: Equation["reactants"]) => ts.map((t) => `${t.coefficient > 1 ? t.coefficient : ""}${formatFormula(t.formula)}`).join(" + ");
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}

// ── Balancing ──

/** The equation with a ▲/▼ stepper under each coefficient. Formulas (subscripts) are locked. */
export function CoefficientEditor({ eq, onChange, locked }: { eq: Equation; onChange: (eq: Equation) => void; locked?: boolean }) {
  const set = (side: "reactants" | "products", i: number, delta: number) =>
    onChange({ ...eq, [side]: eq[side].map((t, j) => (j === i ? { ...t, coefficient: Math.min(9, Math.max(1, t.coefficient + delta)) } : t)) });

  const term = (side: "reactants" | "products", t: Equation["reactants"][number], i: number) => (
    <span key={`${side}${i}`} className="inline-flex flex-col items-center">
      <button type="button" disabled={locked || t.coefficient >= 9} onClick={() => set(side, i, 1)} aria-label={`More ${t.formula}`} className="text-xs text-foreground-muted hover:text-accent disabled:opacity-30">
        ▲
      </button>
      <span className="font-mono text-xl">
        <span className="text-amber-400">{t.coefficient}</span>
        <span title="Subscripts are part of the substance: they can't change">{formatFormula(t.formula)}</span>
      </span>
      <button type="button" disabled={locked || t.coefficient <= 1} onClick={() => set(side, i, -1)} aria-label={`Fewer ${t.formula}`} className="text-xs text-foreground-muted hover:text-accent disabled:opacity-30">
        ▼
      </button>
    </span>
  );

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-background/60 px-3 py-2">
      {eq.reactants.map((t, i) => (
        <span key={`r${i}`} className="flex items-center gap-2">
          {i > 0 && <span className="text-lg">+</span>}
          {term("reactants", t, i)}
        </span>
      ))}
      <span className="text-lg">→</span>
      {eq.products.map((t, i) => (
        <span key={`p${i}`} className="flex items-center gap-2">
          {i > 0 && <span className="text-lg">+</span>}
          {term("products", t, i)}
        </span>
      ))}
    </div>
  );
}

/** Atom counter: each element's total on the left and the right. */
export function AtomCounter({ eq }: { eq: Equation }) {
  const rows = atomTally(eq);
  const balanced = rows.every((r) => r.left === r.right);
  return (
    <div className="space-y-2">
      <p className="font-mono text-lg">{equationText(eq)}</p>
      <table className="w-full max-w-md text-left text-sm">
        <thead className="text-xs text-foreground-muted">
          <tr>
            <th className="py-1">Atoms of</th>
            <th>Left (reactants)</th>
            <th>Right (products)</th>
            <th />
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((r) => (
            <tr key={r.element} className="border-t border-panel-border/50">
              <td className="py-1 font-sans font-semibold">{r.element}</td>
              <td>{r.left}</td>
              <td>{r.right}</td>
              <td className={r.left === r.right ? "text-emerald-400" : "text-red-400"}>{r.left === r.right ? "✓" : "✗"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`text-sm font-semibold ${balanced ? (isSimplest(eq) ? "text-emerald-400" : "text-amber-400") : "text-red-400"}`}>
        {balanced ? (isSimplest(eq) ? "Balanced, with the smallest whole numbers." : "Balanced, but not the smallest whole numbers: divide them all by a common factor.") : "Not balanced: atoms appear or vanish."}
      </p>
    </div>
  );
}

/** Molecules drawn per coefficient, reactants left, products right. */
export function MoleculeSides({ eq }: { eq: Equation }) {
  const W = 320;
  const H = 170;
  const side = (terms: Equation["reactants"], x0: number, w: number) => {
    const mols = terms.flatMap((t) => Array.from({ length: t.coefficient }, () => t.formula));
    const cols = Math.max(1, Math.ceil(Math.sqrt(mols.length)));
    const rows = Math.ceil(mols.length / cols);
    return mols.map((f, i) => {
      const cx = x0 + ((i % cols) + 0.5) * (w / cols);
      const cy = 20 + (Math.floor(i / cols) + 0.5) * ((H - 40) / rows);
      return (
        <motion.g key={`${f}${i}`} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: `${cx}px ${cy}px` }}>
          {spriteFor(f).map((a, k) => (
            <circle key={k} cx={cx + a.x * 1.3} cy={cy + a.y * 1.3} r={atomRadius(a.el) * 1.3} fill={elementColor(a.el)} stroke="#0e0f11" strokeWidth={0.6} />
          ))}
        </motion.g>
      );
    });
  };
  const tally = atomTally(eq);
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md rounded-lg bg-background/70" role="img" aria-label={`Molecules for ${equationText(eq)}`}>
        <line x1={W / 2} x2={W / 2} y1={10} y2={H - 30} stroke="#4b4e54" strokeDasharray="4 4" />
        <text x={W / 2} y={H / 2 - 10} fontSize={16} fill="#9a9ca3" textAnchor="middle">
          →
        </text>
        {side(eq.reactants, 6, W / 2 - 18)}
        {side(eq.products, W / 2 + 12, W / 2 - 18)}
        <text x={W / 4} y={H - 8} fontSize={10} fill="#9a9ca3" textAnchor="middle">
          {tally.map((r) => `${r.left} ${r.element}`).join(", ")}
        </text>
        <text x={(3 * W) / 4} y={H - 8} fontSize={10} fill="#9a9ca3" textAnchor="middle">
          {tally.map((r) => `${r.right} ${r.element}`).join(", ")}
        </text>
      </svg>
    </div>
  );
}

// ── Limiting reagent ──

export interface Scenario {
  eq: Equation;
  given: Record<string, number>;
  result: LimitingResult;
  /** Display unit: grams, or kilograms for NCERT's industrial-scale problem. */
  unit: "g" | "kg";
}

const show = (g: number, unit: "g" | "kg") => `${(unit === "kg" ? g / 1000 : g).toFixed(2)} ${unit}`;

/** What you'd weigh in a sealed vessel: each substance before and after. */
export function MassBars({ s, after, showTotals }: { s: Scenario; after: boolean; showTotals?: boolean }) {
  const species = [...s.eq.reactants.map((t) => ({ f: t.formula, role: "reactant" as const })), ...s.eq.products.map((t) => ({ f: t.formula, role: "product" as const }))];
  const beforeOf = (f: string, role: string) => (role === "reactant" ? s.given[f] : 0);
  const afterOf = (f: string, role: string) => (role === "reactant" ? s.result.leftoverMass[f] : s.result.massReacting[f]);
  const max = Math.max(...species.flatMap((x) => [beforeOf(x.f, x.role), afterOf(x.f, x.role)]));
  const totalBefore = species.reduce((a, x) => a + beforeOf(x.f, x.role), 0);
  const totalAfter = species.reduce((a, x) => a + afterOf(x.f, x.role), 0);
  const H = 120;

  return (
    <figure className="space-y-2">
      <div className="flex items-end justify-around gap-2" style={{ height: H + 40 }}>
        {species.map((x) => {
          const b = beforeOf(x.f, x.role);
          const a = afterOf(x.f, x.role);
          const value = after ? a : b;
          const limiting = after && s.result.limiting.includes(x.f);
          return (
            <div key={x.f} className="flex flex-col items-center gap-1 text-xs">
              <span className={`font-mono ${limiting ? "text-red-400" : ""}`}>{show(value, s.unit)}</span>
              <motion.div className="w-12 rounded-t" style={{ background: x.role === "product" ? "#f472b6" : "#22d3ee" }} initial={false} animate={{ height: Math.max(2, (value / max) * H) }} transition={{ duration: 1.4, ease: "easeInOut", delay: after ? 0.3 : 0 }} />
              <span className="font-semibold">{formatFormula(x.f)}</span>
              <span className="text-[10px] text-foreground-muted">{limiting ? "used up" : after && x.role === "reactant" && a > 0 ? "left over" : x.role}</span>
            </div>
          );
        })}
      </div>
      {showTotals && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm">
          Total mass: <strong className="font-mono">{show(totalBefore, s.unit)}</strong> before, <strong className="font-mono">{show(totalAfter, s.unit)}</strong> after
        </motion.p>
      )}
      <figcaption className="text-center text-[10px] text-foreground-muted">Everything in a sealed vessel. Cyan: reactants; pink: products.</figcaption>
    </figure>
  );
}

/** The working: the rule "moles ÷ coefficient, the smallest is limiting", then everything that follows. */
export function StoichTable({ s, after }: { s: Scenario; after: boolean }) {
  const all = [...s.eq.reactants, ...s.eq.products];
  const isReactant = (f: string) => s.eq.reactants.some((t) => t.formula === f);
  const cell = "px-2 py-1 font-mono";
  return (
    <div className="space-y-2 overflow-x-auto">
      <p className="font-mono text-lg">{equationText(s.eq)}</p>
      <table className="text-left text-sm">
        <thead className="text-xs text-foreground-muted">
          <tr>
            <th className="py-1 pr-2" />
            {all.map((t) => (
              <th key={t.formula} className="px-2">
                {formatFormula(t.formula)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-panel-border/50">
            <td className="pr-2 text-xs text-foreground-muted">coefficient</td>
            {all.map((t) => (
              <td key={t.formula} className={cell}>
                {t.coefficient}
              </td>
            ))}
          </tr>
          <tr className="border-t border-panel-border/50">
            <td className="pr-2 text-xs text-foreground-muted">mass given</td>
            {all.map((t) => (
              <td key={t.formula} className={cell}>
                {isReactant(t.formula) ? show(s.given[t.formula], s.unit) : "–"}
              </td>
            ))}
          </tr>
          {after && (
            <>
              <tr className="border-t border-panel-border/50">
                <td className="pr-2 text-xs text-foreground-muted">moles given</td>
                {all.map((t) => (
                  <td key={t.formula} className={cell}>
                    {isReactant(t.formula) ? s.result.molesGiven[t.formula].toPrecision(4) : "–"}
                  </td>
                ))}
              </tr>
              <tr className="border-t border-panel-border/50 bg-amber-400/5">
                <td className="pr-2 text-xs font-semibold text-amber-400">moles ÷ coefficient</td>
                {all.map((t) => (
                  <td key={t.formula} className={`${cell} ${s.result.limiting.includes(t.formula) ? "font-bold text-red-400" : ""}`}>
                    {isReactant(t.formula) ? `${s.result.perCoefficient[t.formula].toPrecision(4)}${s.result.limiting.includes(t.formula) ? " ← smallest: limiting" : ""}` : "–"}
                  </td>
                ))}
              </tr>
              <tr className="border-t border-panel-border/50">
                <td className="pr-2 text-xs text-foreground-muted">moles used / formed</td>
                {all.map((t) => (
                  <td key={t.formula} className={cell}>
                    {s.result.molesReacting[t.formula].toPrecision(4)}
                  </td>
                ))}
              </tr>
              <tr className="border-t border-panel-border/50">
                <td className="pr-2 text-xs text-foreground-muted">mass used / formed</td>
                {all.map((t) => (
                  <td key={t.formula} className={`${cell} ${!isReactant(t.formula) ? "font-bold text-pink-400" : ""}`}>
                    {show(s.result.massReacting[t.formula], s.unit)}
                  </td>
                ))}
              </tr>
              <tr className="border-t border-panel-border/50">
                <td className="pr-2 text-xs text-foreground-muted">left over</td>
                {all.map((t) => (
                  <td key={t.formula} className={cell}>
                    {isReactant(t.formula) ? show(s.result.leftoverMass[t.formula], s.unit) : "–"}
                  </td>
                ))}
              </tr>
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── Subscripts round ──

export function SubstancesSee() {
  const bottles = [
    { label: "Water, H₂O", note: "drinkable · boils at 100 °C", fill: "#7dd3fc" },
    { label: "Hydrogen peroxide, H₂O₂", note: "a bleach and antiseptic · boils at about 150 °C", fill: "#e0f2fe" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 text-center text-xs">
      {bottles.map((b) => (
        <figure key={b.label} className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 80 110" className="w-20" aria-hidden="true">
            <rect x={30} y={4} width={20} height={14} rx={2} fill="#6c6f76" />
            <path d="M24 18 h32 v8 q12 8 12 22 v54 q0 4 -4 4 h-48 q-4 0 -4 -4 v-54 q0 -14 12 -22 z" fill={b.fill} opacity={0.6} stroke="#d0d1d4" />
          </svg>
          <figcaption>
            <strong>{b.label}</strong>
            <span className="block text-foreground-muted">{b.note}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function SubscriptSymbols({ done }: { done: boolean }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-mono text-lg">2H₂ + O₂ → 2H₂O</p>
      {done && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
          <p className="font-mono text-lg">
            H₂ + O₂ → H₂O<span className="text-red-400">₂</span>
          </p>
          <p>
            Both are balanced, but they are <strong>different reactions</strong> making different substances. Coefficients say <em>how many</em>; subscripts say{" "}
            <em>what</em>. To balance, change only coefficients.
          </p>
        </motion.div>
      )}
    </div>
  );
}
