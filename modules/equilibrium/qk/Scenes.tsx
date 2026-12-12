"use client";

import { direction } from "@/chem-engine/equilibrium/massAction";
import { sci } from "@/lib/formatScientific";
import { round3 } from "@/lib/round";

const num = (v: number) => (v >= 1000 || v < 0.01 ? sci(v, 2) : v.toPrecision(3));

const BROWN_FULL = 0.035;

/**
 * A gas syringe of NO₂/N₂O₄ seen from the side, in a water bath. The brown
 * comes from NO₂ only (N₂O₄ is colourless), so its depth follows [NO₂].
 * Illustrative: colour intensity ∝ [NO₂] is an approximation (absorbance, not a
 * colour model).
 */
export function SyringeGas({ no2, volumeMl, T, maxMl = 100 }: { no2: number; volumeMl: number; T: number; maxMl?: number }) {
  const W = 320;
  const H = 150;
  const x0 = 40;
  const len = (volumeMl / maxMl) * 200;
  const a = Math.min(1, Math.max(0, no2 / BROWN_FULL));
  const bath = T < 285 ? "#bae6fd" : T > 315 ? "#fb923c" : "#9a9ca3";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Syringe of NO₂ and N₂O₄, ${Math.round(volumeMl)} mL at ${Math.round(T)} K: ${a > 0.6 ? "dark brown" : a > 0.3 ? "brown" : a > 0.12 ? "pale brown" : "almost colourless"} ([NO₂] = ${no2.toFixed(4)} mol L⁻¹)`}>
        <rect x={20} y={70} width={280} height={60} rx={6} fill={bath} fillOpacity={0.12} stroke={bath} strokeOpacity={0.5} />
        <text x={292} y={124} fontSize={8} textAnchor="end" fill={bath}>
          {T < 285 ? "ice bath" : T > 315 ? "hot water" : "room temperature"} · {Math.round(T)} K
        </text>
        <rect x={x0} y={40} width={230} height={36} rx={4} fill="none" stroke="#d6d3d1" strokeWidth={1.5} />
        <rect x={x0 + 1} y={41} width={round3(len)} height={34} fill="#b45309" fillOpacity={round3(0.04 + 0.85 * a)} />
        <rect x={round3(x0 + len)} y={36} width={6} height={44} fill="#9a9ca3" />
        <line x1={round3(x0 + len + 6)} x2={round3(x0 + len + 60)} y1={58} y2={58} stroke="#9a9ca3" strokeWidth={4} />
        <rect x={round3(x0 + len + 60)} y={44} width={6} height={28} fill="#9a9ca3" />
        <line x1={x0} x2={x0 - 16} y1={58} y2={58} stroke="#d6d3d1" strokeWidth={3} />
        <text x={x0} y={30} fontSize={9} fill="#ececec">
          {Math.round(volumeMl)} mL
        </text>
      </svg>
    </figure>
  );
}

/** A log-scale bar with K fixed and Q moving, plus the direction the mixture will shift. */
export function QKGauge({ Q, K, decades = 2, labels }: { Q: number; K: number; decades?: number; labels?: { Q?: string; K?: string; forward?: string; reverse?: string; equilibrium?: string } }) {
  const W = 320;
  const H = 96;
  const L = 20;
  const R = 300;
  const lo = Math.log10(K) - decades;
  const hi = Math.log10(K) + decades;
  const X = (v: number) => round3(L + ((Math.min(hi, Math.max(lo, Math.log10(v))) - lo) / (hi - lo)) * (R - L));
  const d = direction(Q, K);
  const text = d === "forward" ? (labels?.forward ?? "Q < K: shifts forward →") : d === "reverse" ? (labels?.reverse ?? "← Q > K: shifts back") : (labels?.equilibrium ?? "Q = K: at equilibrium");
  const qName = labels?.Q ?? "Q";
  const kName = labels?.K ?? "K";
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${qName} = ${num(Q)}, ${kName} = ${num(K)}: ${text}`}>
        <line x1={L} x2={R} y1={50} y2={50} stroke="#6c6f76" strokeWidth={4} strokeLinecap="round" />
        <line x1={X(K)} x2={X(K)} y1={30} y2={70} stroke="#ececec" strokeWidth={2} strokeDasharray="4 3" />
        <text x={X(K)} y={24} fontSize={9} textAnchor="middle" fill="#ececec">
          {kName} = {num(K)}
        </text>
        <path d={`M${X(Q)} 56 l-6 12 h12 z`} fill="#f97316" />
        <text x={X(Q)} y={82} fontSize={9} textAnchor="middle" fill="#fb923c">
          {qName} = {num(Q)}
        </text>
        <text x={W / 2} y={12} fontSize={9.5} textAnchor="middle" fill={d === "equilibrium" ? "#4ade80" : "#facc15"} fontWeight={700}>
          {text}
        </text>
        <text x={L} y={94} fontSize={7} fill="#9a9ca3">
          log scale
        </text>
      </svg>
    </figure>
  );
}

/** Kc and Kp side by side for reactions with different Δn; a row with a `note` gets a marker and its note under the table. */
export function KpKcTable({ rows, T }: { rows: { label: string; dn: number; kc: number; kp: number; note?: string }[]; T: number }) {
  const fmt = (v: number) => (v >= 1000 || v < 0.01 ? v.toExponential(2) : v.toPrecision(3));
  const notes = rows.filter((r) => r.note);
  const mark = (label: string) => "*".repeat(notes.findIndex((r) => r.label === label) + 1);
  return (
    <div className="w-full space-y-1.5">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-foreground-muted">
            <th className="py-1 pr-2">reaction</th>
            <th className="pr-2">Δn</th>
            <th className="pr-2">Kc</th>
            <th className="pr-2">(RT)^Δn at {T} K</th>
            <th>Kp</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-panel-border">
              <td className="py-0.5 pr-2 font-sans">
                {r.label}
                {r.note && <span className="text-amber-300">{mark(r.label)}</span>}
              </td>
              <td className="pr-2">{r.dn > 0 ? `+${r.dn}` : r.dn < 0 ? `−${-r.dn}` : 0}</td>
              <td className="pr-2">{fmt(r.kc)}</td>
              <td className="pr-2">{fmt(r.kp / r.kc)}</td>
              <td className={r.dn === 0 ? "text-amber-300" : ""}>{fmt(r.kp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {notes.map((r) => (
        <p key={r.label} className="text-[11px] leading-snug text-foreground-muted">
          <span className="text-amber-300">{mark(r.label)}</span> {r.note}
        </p>
      ))}
    </div>
  );
}
