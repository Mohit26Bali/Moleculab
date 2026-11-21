"use client";

import { COVALENT_RADIUS_PM } from "@/chem-data/radii";
import { PAULING } from "@/chem-data/electronegativity";
import { allredRochowPull, mullikenEv } from "@/chem-engine/periodic/electronGain";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

/**
 * A two-atom bond with partial charges: the shared pair (two dots) sits nearer the
 * more electronegative atom; δ+ and δ− and an arrow show the direction.
 */
export function BondPolarity({ a, b, enA, enB, scale = "Pauling" }: { a: string; b: string; enA: number; enB: number; scale?: string }) {
  const W = 340;
  const H = 140;
  const ra = round3((COVALENT_RADIUS_PM[a] ?? 100) * 0.32);
  const rb = round3((COVALENT_RADIUS_PM[b] ?? 100) * 0.32);
  const xa = 110;
  const xb = 230;
  const d = enB - enA;
  const shift = round3(Math.max(-30, Math.min(30, d * 22)));
  const mid = (xa + xb) / 2 + shift;
  const polar = Math.abs(d) >= 0.05;
  const neg = d > 0 ? b : a;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${a}–${b} bond: ΔEN ${Math.abs(d).toFixed(2)}; ${polar ? `the shared pair is pulled towards ${neg}` : "shared about equally"}`}>
        <circle cx={xa} cy={70} r={ra} fill="#38bdf8" fillOpacity={0.25} stroke="#38bdf8" />
        <circle cx={xb} cy={70} r={rb} fill="#a3e635" fillOpacity={0.25} stroke="#a3e635" />
        <text x={xa} y={74} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {a}
        </text>
        <text x={xb} y={74} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {b}
        </text>
        <circle cx={round3(mid - 4)} cy={70} r={3.2} fill={QUANTITY_COLOR.electron} />
        <circle cx={round3(mid + 4)} cy={70} r={3.2} fill={QUANTITY_COLOR.electron} />
        {polar && (
          <>
            <text x={xa} y={round3(70 - ra - 8)} fontSize={11} textAnchor="middle" fill="#ececec">
              {d > 0 ? "δ+" : "δ−"}
            </text>
            <text x={xb} y={round3(70 - rb - 8)} fontSize={11} textAnchor="middle" fill="#ececec">
              {d > 0 ? "δ−" : "δ+"}
            </text>
            <line x1={d > 0 ? xa : xb} x2={d > 0 ? xb : xa} y1={118} y2={118} stroke={QUANTITY_COLOR.curlyArrow} strokeWidth={1.5} markerEnd="url(#bp-head)" />
          </>
        )}
        <defs>
          <marker id="bp-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill={QUANTITY_COLOR.curlyArrow} />
          </marker>
        </defs>
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {scale}: {a} {enA.toFixed(2)}, {b} {enB.toFixed(2)} · ΔEN {Math.abs(d).toFixed(2)}
        </text>
      </svg>
    </figure>
  );
}

/** Three ideas of electronegativity side by side, compared by rank (their units differ). */
export function ScalesTable({ symbols }: { symbols: string[] }) {
  const rank = (f: (s: string) => number) => {
    const sorted = [...symbols].sort((x, y) => f(y) - f(x));
    return (s: string) => sorted.indexOf(s) + 1;
  };
  const rp = rank((s) => PAULING[s]);
  const rm = rank(mullikenEv);
  const ra = rank(allredRochowPull);
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-foreground-muted">
            <th className="py-1 text-left font-normal">Element</th>
            <th className="py-1 text-right font-normal">Pauling (bond energies)</th>
            <th className="py-1 text-right font-normal">Mulliken (IE + EA)/2, eV</th>
            <th className="py-1 text-right font-normal">Allred–Rochow Z_eff/r², e Å⁻²</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {symbols.map((s) => (
            <tr key={s} className="border-t border-panel-border">
              <td className="py-1 font-sans font-semibold">{s}</td>
              <td className="py-1 text-right">
                {PAULING[s].toFixed(2)} <span className="text-foreground-muted">#{rp(s)}</span>
              </td>
              <td className="py-1 text-right">
                {mullikenEv(s).toFixed(2)} <span className="text-foreground-muted">#{rm(s)}</span>
              </td>
              <td className="py-1 text-right">
                {allredRochowPull(s).toFixed(1)} <span className="text-foreground-muted">#{ra(s)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-foreground-muted">Different units, same ranking (#1 = pulls hardest).</p>
    </div>
  );
}
