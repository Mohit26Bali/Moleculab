"use client";

import { parseEquation, type Term } from "@/chem-engine/basic-concepts/balance";
import { formatON, oxidationNumbers } from "@/chem-engine/redox/oxidationNumber";
import { analyse } from "@/chem-engine/redox/redoxEquation";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

const f = formatFormula;

/**
 * An equation with every element's oxidation number under its formula.
 * Elements that rise are orange (oxidised), those that fall blue (reduced).
 */
export function ONEquation({ equation, reveal = true }: { equation: string; reveal?: boolean }) {
  const eq = parseEquation(equation);
  const a = analyse(eq);
  const tone = (formula: string, el: string, side: "l" | "r") => {
    const cs = a.changes.filter((x) => x.element === el && (side === "l" ? x.fromSpecies === formula : x.toSpecies === formula));
    const c = cs[0];
    if (!c || !reveal) return "border-panel-border text-foreground-muted";
    if (cs.some((x) => x.kind !== c.kind)) return "border-fuchsia-400/70 bg-fuchsia-400/10 text-fuchsia-200";
    return c.kind === "oxidised" ? "border-orange-400/70 bg-orange-400/10 text-orange-200" : "border-sky-400/70 bg-sky-400/10 text-sky-200";
  };
  const term = (t: Term, side: "l" | "r") => (
    <div key={`${side}${t.formula}`} className="flex flex-col items-center gap-1">
      <div className="font-mono text-lg">
        {t.coefficient === 1 ? "" : t.coefficient}
        {f(t.formula)}
      </div>
      <div className="flex gap-1">
        {oxidationNumbers(t.formula).elements.map((e) => (
          <span key={e.element} className={`rounded border px-1 text-[10px] ${tone(t.formula, e.element, side)}`}>
            {e.element} {reveal ? formatON(e.on) : "?"}
          </span>
        ))}
      </div>
    </div>
  );
  const sep = (s: string, k: string) => (
    <span key={k} className="self-start pt-1 font-mono text-lg text-foreground-muted">
      {s}
    </span>
  );
  const sideNodes = (terms: Term[], side: "l" | "r") => terms.flatMap((t, i) => (i ? [sep("+", `${side}p${i}`), term(t, side)] : [term(t, side)]));
  return (
    <figure className="flex w-full flex-wrap items-start justify-center gap-2" aria-label={`${equation}: ${a.changes.map((c) => `${c.element} ${formatON(c.from)} to ${formatON(c.to)}, ${c.kind}`).join("; ") || "no oxidation numbers change"}`}>
      {sideNodes(eq.reactants, "l")}
      {sep("→", "arrow")}
      {sideNodes(eq.products, "r")}
    </figure>
  );
}

/** Hydrogen peroxide with a pinch of MnO₂: fizzing, and a glowing splint that bursts into flame. */
export function PeroxideBeaker({ t }: { t: number }) {
  const n = t > 0 ? Math.round(30 * Math.min(1, t * 2) * (1 - 0.4 * t)) : 0;
  const lit = t > 0.55;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-sm" role="img" aria-label={`Hydrogen peroxide with manganese dioxide: ${t > 0 ? "fizzing" : "still"}; the glowing splint ${lit ? "bursts into flame (oxygen)" : "glows"}`}>
        <rect x={110} y={80} width={100} height={66} fill="#cfe3ff" fillOpacity={0.14} />
        <path d="M106 50 L110 146 Q110 152 116 152 L204 152 Q210 152 210 146 L214 50" fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        {t > 0 && <ellipse cx={160} cy={146} rx={26} ry={4} fill="#1c1917" />}
        {Array.from({ length: n }, (_, i) => {
          const fy = ((t * 4 + i * 0.37) % 1);
          return <circle key={i} cx={round3(118 + ((i * 29) % 84))} cy={round3(144 - fy * 60)} r={1.6 + (i % 3) * 0.6} fill="none" stroke="#ececec" strokeWidth={0.8} />;
        })}
        <line x1={240} y1={20} x2={168} y2={66} stroke="#a16207" strokeWidth={3} strokeLinecap="round" />
        {lit ? (
          <path d="M168 66 Q160 50 170 40 Q172 54 180 56 Q176 66 168 66 Z" fill="#fb923c" />
        ) : (
          <circle cx={168} cy={66} r={3} fill="#ef4444" />
        )}
        <text x={160} y={166} fontSize={9} textAnchor="middle" fill="#ececec">
          {t <= 0 ? "H₂O₂ solution" : lit ? "fizzing: the splint relights (O₂)" : "MnO₂ added: fizzing"}
        </text>
      </svg>
    </figure>
  );
}

/** A card for an experiment shown as data, not done on the bench. */
export function DataCard({ title, lines, warning }: { title: string; lines: string[]; warning: string }) {
  return (
    <figure className="w-full max-w-md rounded-lg border border-orange-400/50 bg-orange-400/5 p-3 text-sm" aria-label={`${title}: ${lines.join(" ")} ${warning}`}>
      <div className="mb-1 text-xs font-semibold text-orange-300">Data card · {title}</div>
      <ul className="list-disc space-y-0.5 pl-5">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <div className="mt-2 text-xs text-orange-200">⚠ {warning}</div>
    </figure>
  );
}

const TYPE_ORDER = ["combination", "decomposition", "displacement", "disproportionation", "not redox"] as const;

/** Reactions dropped into their type buckets. */
export function TypeSorter({ items }: { items: { label: string; type: string; highlight?: boolean }[] }) {
  return (
    <figure className="grid w-full grid-cols-1 gap-2 text-xs sm:grid-cols-2" aria-label={TYPE_ORDER.map((ty) => `${ty}: ${items.filter((i) => i.type === ty).map((i) => i.label).join(", ") || "none"}`).join("; ")}>
      {TYPE_ORDER.map((ty) => (
        <div key={ty} className="rounded-lg border border-panel-border p-2">
          <div className="mb-1 font-semibold">{ty[0].toUpperCase() + ty.slice(1)}</div>
          <div className="flex flex-wrap gap-1">
            {items
              .filter((i) => i.type === ty)
              .map((i) => (
                <span key={i.label} className={`rounded px-1.5 py-0.5 ${i.highlight ? "bg-amber-400/20 text-amber-200" : "bg-panel-border/40"}`}>
                  {i.label}
                </span>
              ))}
          </div>
        </div>
      ))}
    </figure>
  );
}
