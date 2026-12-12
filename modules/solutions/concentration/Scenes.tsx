"use client";

import { round3 } from "@/lib/round";

const WATER = "#60a5fa";
const SOLUTE = "#f97316";

/**
 * A volumetric flask. `rise` lifts the liquid up the neck (0 = at the mark,
 * 1 = 14 px above it), as when a solution is warmed.
 */
export function Flask({ label, sub, tempC, rise = 0, tint = WATER }: { label: string; sub?: string; tempC?: number; rise?: number; tint?: string }) {
  const W = 220;
  const H = 210;
  const cx = 110;
  const neckL = cx - 11;
  const neckR = cx + 11;
  const mark = 70;
  const level = round3(mark - rise * 14);
  const bulb = "M99 95 C40 112 34 186 70 196 L150 196 C186 186 180 112 121 95 Z";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[16rem]" role="img" aria-label={`${label}${tempC !== undefined ? ` at ${tempC} °C` : ""}${rise > 0 ? ", liquid above the mark" : ", liquid at the mark"}`}>
        <defs>
          <clipPath id="flask-clip">
            <path d={`${bulb} M${neckL} 95 L${neckL} 20 L${neckR} 20 L${neckR} 95 Z`} />
          </clipPath>
        </defs>
        <rect x={0} y={level} width={W} height={H - level} fill={tint} fillOpacity={0.4} clipPath="url(#flask-clip)" />
        <path d={bulb} fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <path d={`M${neckL} 96 L${neckL} 16 M${neckR} 96 L${neckR} 16`} stroke="#9a9ca3" strokeWidth={1.6} />
        <line x1={neckL - 6} x2={neckR + 6} y1={mark} y2={mark} stroke="#e5e7eb" strokeWidth={1} />
        <text x={neckR + 10} y={mark + 3} fontSize={8} fill="#9a9ca3">
          mark
        </text>
        <text x={cx} y={160} fontSize={10} textAnchor="middle" fill="#e5e7eb">
          {label}
        </text>
        {sub && (
          <text x={cx} y={174} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {sub}
          </text>
        )}
        {tempC !== undefined && (
          <text x={W - 6} y={24} fontSize={10} textAnchor="end" fill={tempC > 30 ? "#f97316" : "#93c5fd"}>
            {tempC.toFixed(0)} °C
          </text>
        )}
      </svg>
    </figure>
  );
}

/** Two bars: the solute's share of the mass, and of the molecules. */
export function ShareBars({ byMass, byMolecules, solute, solvent }: { byMass: number; byMolecules: number; solute: string; solvent: string }) {
  const W = 320;
  const H = 110;
  const L = 86;
  const R = 304;
  const bar = (y: number, share: number, label: string) => (
    <g>
      <text x={L - 6} y={y + 12} fontSize={9} textAnchor="end" fill="#9a9ca3">
        {label}
      </text>
      <rect x={L} y={y} width={R - L} height={18} fill={WATER} fillOpacity={0.35} />
      <rect x={L} y={y} width={round3(Math.max(share > 0 ? 1 : 0, share * (R - L)))} height={18} fill={SOLUTE} />
      <text x={L + 4} y={y + 30} fontSize={9} fill={SOLUTE}>
        {solute} {(share * 100).toFixed(share < 0.01 ? 4 : 1)} %
      </text>
    </g>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${solute}: ${(byMass * 100).toFixed(1)} % of the mass, ${(byMolecules * 100).toFixed(1)} % of the molecules`}>
        {bar(8, byMass, "by mass")}
        {bar(58, byMolecules, "by molecules")}
        <text x={R} y={H - 2} fontSize={8} textAnchor="end" fill={WATER}>
          the rest: {solvent}
        </text>
      </svg>
    </figure>
  );
}

/** 100 molecules on a 10 × 10 grid, `solute` of them coloured; `t` reveals them row by row. */
export function MoleculeTally({ solute, t = 1, soluteLabel, solventLabel }: { solute: number; t?: number; soluteLabel: string; solventLabel: string }) {
  const W = 240;
  const H = 230;
  const shown = Math.round(Math.min(1, Math.max(0, t)) * 100);
  // Spread the solute molecules through the grid rather than bunching them.
  const isSolute = (i: number) => solute > 0 && Math.floor(((i + 1) * solute) / 100) > Math.floor((i * solute) / 100);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[15rem]" role="img" aria-label={`Of 100 molecules, ${solute} are ${soluteLabel} and ${100 - solute} are ${solventLabel}`}>
        {Array.from({ length: 100 }, (_, i) => {
          const x = 24 + (i % 10) * 20;
          const y = 16 + Math.floor(i / 10) * 18;
          const s = isSolute(i);
          return i < shown ? <circle key={i} cx={x} cy={y} r={s ? 7 : 5} fill={s ? SOLUTE : WATER} fillOpacity={s ? 1 : 0.7} /> : <circle key={i} cx={x} cy={y} r={2} fill="#4b5563" />;
        })}
        <text x={W / 2} y={H - 22} fontSize={10} textAnchor="middle" fill={SOLUTE}>
          {shown === 100 ? `${solute} ${soluteLabel}` : "…"}
        </text>
        <text x={W / 2} y={H - 8} fontSize={9} textAnchor="middle" fill={WATER}>
          {shown === 100 ? `${100 - solute} ${solventLabel}` : ""}
        </text>
      </svg>
    </figure>
  );
}

/** A palladium lattice taking up hydrogen atoms into the gaps as t goes 0 → 1. */
export function PalladiumLattice({ t }: { t: number }) {
  const W = 260;
  const H = 200;
  const pd: { x: number; y: number }[] = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) pd.push({ x: 30 + c * 34, y: 22 + r * 32 });
  const holes: { x: number; y: number }[] = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) holes.push({ x: 47 + c * 34, y: 38 + r * 32 });
  const filled = Math.round(Math.min(1, Math.max(0, t)) * holes.length * 0.7);
  const order = holes.map((_, i) => i).sort((a, b) => ((a * 37) % 29) - ((b * 37) % 29));
  const on = new Set(order.slice(0, filled));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Palladium lattice with ${filled} hydrogen atoms in the gaps`}>
        {pd.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={12} fill="#a8a29e" fillOpacity={0.8} />
        ))}
        {holes.map((h, i) => (on.has(i) ? <circle key={`h${i}`} cx={h.x} cy={h.y} r={4} fill="#f8fafc" /> : null))}
        <text x={6} y={H - 4} fontSize={8} fill="#9a9ca3">
          grey: Pd atoms · white: H atoms in the gaps ({filled})
        </text>
      </svg>
    </figure>
  );
}

/** NCERT Table 1.1 as a grid: rows are the solvent's state (which sets the solution's), columns the solute's. */
export function TypesGrid({ types, highlight }: { types: { kind: string; solute: string; solvent: string; example: string }[]; highlight?: { solute: string; solvent: string } }) {
  const states = ["gas", "liquid", "solid"] as const;
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[20rem] border-collapse text-[11px]">
        <thead>
          <tr>
            <th className="p-1 text-left font-normal text-foreground-muted">solvent ↓ · solute →</th>
            {states.map((s) => (
              <th key={s} className="p-1 text-left font-semibold">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {states.map((solv) => (
            <tr key={solv} className="border-t border-panel-border">
              <th className="p-1 text-left align-top font-semibold">
                {solv}
                <span className="block font-normal text-foreground-muted">{solv === "gas" ? "gaseous" : solv} solution</span>
              </th>
              {states.map((sol) => {
                const t = types.find((x) => x.solvent === solv && x.solute === sol);
                const on = highlight && highlight.solute === sol && highlight.solvent === solv;
                return (
                  <td key={sol} className={`p-1 align-top ${on ? "rounded bg-accent/20 font-semibold text-foreground" : "text-foreground-muted"}`}>
                    {t?.example}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
