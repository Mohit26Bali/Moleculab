"use client";

import { useId } from "react";
import { covalentCharacter } from "@/chem-engine/bonding/parameters";
import { round3 } from "@/lib/round";

/**
 * Heating AlCl₃ and NaCl side by side, from room temperature to 250 °C
 * (`t` 0–1). AlCl₃ sublimes at about 180 °C (white fumes, re-forming as a solid
 * on the cool upper wall); NaCl doesn't change (it melts only at 801 °C).
 */
export function HeatScene({ t, sublimeC = 180, meltC = 801 }: { t: number; sublimeC?: number; meltC?: number }) {
  const W = 320;
  const H = 204;
  const T = Math.round(20 + t * 230);
  const gone = Math.min(1, Math.max(0, (T - sublimeC) / 50));
  const tube = (x: number, label: string, pile: number, fumes: number, deposit: number) => (
    <g>
      <path d={`M${x - 16} 30 L${x - 16} 140 Q${x - 16} 156 ${x} 156 Q${x + 16} 156 ${x + 16} 140 L${x + 16} 30`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
      {pile > 0.02 && <path d={`M${x - 14} 150 Q${x} ${round3(150 - 22 * pile)} ${x + 14} 150 Z`} fill="#f5f5f4" fillOpacity={0.9} />}
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={i} cx={round3(x - 8 + (i % 3) * 8 + Math.sin(t * 30 + i) * 2)} cy={round3(132 - ((i * 19 + t * 300) % 80))} r={4 + (i % 2) * 2} fill="#f5f5f4" fillOpacity={round3(0.35 * fumes)} />
      ))}
      {deposit > 0 && <rect x={x - 15} y={40} width={4} height={round3(30 * deposit)} fill="#f5f5f4" fillOpacity={0.8} />}
      {deposit > 0 && <rect x={x + 11} y={40} width={4} height={round3(30 * deposit)} fill="#f5f5f4" fillOpacity={0.8} />}
      <path d={`M${x - 14} 182 Q${x - 6} 166 ${x} 178 Q${x + 6} 164 ${x + 14} 182 Z`} fill="#38bdf8" fillOpacity={t > 0 ? 0.8 : 0.2} />
      <text x={x} y={22} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
        {label}
      </text>
    </g>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Heating AlCl₃ and NaCl, now at ${T} °C: ${T >= sublimeC ? "AlCl₃ has turned straight to vapour (white fumes) and re-formed on the cool top of the tube; NaCl is unchanged" : "both solids unchanged so far"}`}>
        {tube(60, "AlCl₃", 1 - gone, T >= sublimeC ? Math.min(1, gone * 2) * (1 - Math.max(0, gone - 0.8) * 3) : 0, gone)}
        {tube(260, "NaCl", 1, 0, 0)}
        <text x={160} y={95} fontSize={16} textAnchor="middle" fill="#facc15" fontWeight={700}>
          {T} °C
        </text>
        <text x={160} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          AlCl₃ sublimes ≈ {sublimeC} °C · NaCl melts {meltC} °C
        </text>
      </svg>
    </figure>
  );
}

/** Horizontal bars on one axis, e.g. bond lengths or enthalpies. */
export function BondBars({ items, unit, title, highlight = [] }: { items: { label: string; value: number }[]; unit: string; title: string; highlight?: string[] }) {
  const W = 300;
  const row = 20;
  const L = 52;
  const R = 250;
  const H = items.length * row + 26;
  const max = Math.max(...items.map((i) => i.value));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <figcaption className="text-xs font-semibold">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${title}: ${items.map((i) => `${i.label} ${i.value} ${unit}`).join(", ")}`}>
        {items.map((it, i) => {
          const y = 6 + i * row;
          const lit = highlight.includes(it.label);
          return (
            <g key={it.label}>
              <text x={L - 6} y={y + 11} fontSize={9.5} textAnchor="end" fill="#ececec" fontWeight={lit ? 700 : 400}>
                {it.label}
              </text>
              <rect x={L} y={y + 2} width={round3(((R - L) * it.value) / max)} height={12} rx={2} fill={lit ? "#facc15" : "#38bdf8"} fillOpacity={lit ? 0.9 : 0.7} />
              <text x={round3(L + ((R - L) * it.value) / max + 4)} y={y + 11} fontSize={8.5} fill="#ececec">
                {it.value}
              </text>
            </g>
          );
        })}
        <text x={L} y={H - 4} fontSize={7.5} fill="#9a9ca3">
          {unit}
        </text>
      </svg>
    </figure>
  );
}

/**
 * A cation beside an anion, drawn to scale (Shannon radii, 3.3), with the
 * anion's electron cloud pulled towards the cation by an amount set by Fajans'
 * ranking (a picture of the trend, not a calculation). `t` 0–1 animates it.
 */
export function PolariseScene({ cation, anion, t = 1 }: { cation: string; anion: string; t?: number }) {
  const W = 320;
  const H = 150;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const c = covalentCharacter(cation, anion);
  const k = 0.18;
  const rc = c.cation.pm * k;
  const ra = c.anion.pm * k;
  const pull = Math.min(0.85, Math.max(0.1, Math.log10(c.score) / 2 + (c.d10 ? 0.2 : 0))) * t;
  const cx = 110;
  const ax = cx + rc + ra + 6;
  const cy = 72;
  const name = (i: typeof c.cation) => `${i.symbol}${Math.abs(i.charge) > 1 ? "⁰¹²³"[Math.abs(i.charge)] : ""}${i.charge > 0 ? "⁺" : "⁻"}`;
  // The cloud: an egg stretched towards the cation.
  const bulge = ra * pull * 0.9;
  const cloud = `M${round3(ax + ra)} ${cy} C${round3(ax + ra)} ${round3(cy - ra * 1.1)} ${round3(ax - ra * 0.6)} ${round3(cy - ra)} ${round3(ax - ra - bulge)} ${cy} C${round3(ax - ra * 0.6)} ${round3(cy + ra)} ${round3(ax + ra)} ${round3(cy + ra * 1.1)} ${round3(ax + ra)} ${cy} Z`;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${name(c.cation)} (${c.cation.pm} pm) beside ${name(c.anion)} (${c.anion.pm} pm): the anion's electron cloud is ${pull > 0.55 ? "strongly" : pull > 0.35 ? "noticeably" : "only slightly"} pulled towards the cation`}>
        <path d={cloud} fill="#4ade80" fillOpacity={0.25} stroke="#4ade80" strokeOpacity={0.7} />
        <circle cx={round3(ax)} cy={cy} r={3} fill="#ececec" />
        <circle cx={cx} cy={cy} r={round3(rc)} fill="#a78bfa" fillOpacity={0.85} />
        <text x={cx} y={cy + 4} fontSize={10} textAnchor="middle" fill="#111214" fontWeight={700}>
          {name(c.cation)}
        </text>
        <text x={round3(ax + ra * 0.3)} y={round3(cy + ra + 14)} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {name(c.anion)}
        </text>
        {pull > 0.3 && <path d={`M${round3(ax - ra * 0.2)} ${cy - 2} L${round3(cx + rc + 4)} ${cy - 2}`} stroke="#facc15" strokeWidth={1.5} markerEnd={`url(#pol-${uid})`} />}
        <defs>
          <marker id={`pol-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#facc15" />
          </marker>
        </defs>
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          radii to scale · {c.d10 ? "Ag⁺ is d¹⁰: it polarises more than its size suggests" : "the cation pulls the anion's cloud: covalent character"}
        </text>
      </svg>
    </figure>
  );
}

/** HCl's measured dipole against the one it would have if fully ionic. */
export function IonicBar({ muD, fullD, percent }: { muD: number; fullD: number; percent: number }) {
  const W = 300;
  const L = 70;
  const R = 240;
  const X = (v: number) => round3(L + ((R - L) * v) / fullD);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 90`} className="w-full max-w-sm" role="img" aria-label={`Measured dipole ${muD} D against ${fullD.toFixed(2)} D if fully ionic: ${percent.toFixed(1)} % ionic character`}>
        {[
          ["measured", muD, "#facc15"],
          ["fully ionic", fullD, "#6c6f76"],
        ].map(([l, v, c], i) => (
          <g key={l as string}>
            <text x={L - 6} y={22 + i * 26} fontSize={9} textAnchor="end" fill="#ececec">
              {l}
            </text>
            <rect x={L} y={12 + i * 26} width={round3(X(v as number) - L)} height={14} rx={2} fill={c as string} fillOpacity={0.85} />
            <text x={round3(X(v as number) + 4)} y={23 + i * 26} fontSize={8.5} fill="#ececec">
              {(v as number).toFixed(2)} D
            </text>
          </g>
        ))}
        <text x={W / 2} y={84} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {percent.toFixed(1)} % ionic
        </text>
      </svg>
    </figure>
  );
}
