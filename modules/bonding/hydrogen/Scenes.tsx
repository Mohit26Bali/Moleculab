"use client";

import { HYDRIDE_BP } from "@/chem-data/boilingPoints";
import { extrapolate, groupTrend, type HydrideGroup } from "@/chem-engine/bonding/hydrogen";
import { seededRng } from "@/chem-engine/structure/noise";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

export const GROUP_COLOUR: Record<HydrideGroup, string> = { 14: "#a78bfa", 15: "#38bdf8", 16: "#f97316", 17: "#4ade80" };

/**
 * Boiling points of the group 14–17 hydrides against period. `trend` (0–1)
 * draws each shown group's line through periods 3–5 back to period 2, and the
 * gap to the real period-2 value.
 */
export function HydrideChart({ groups, trend = 0 }: { groups: HydrideGroup[]; trend?: number }) {
  const W = 340;
  const H = 220;
  const L = 40;
  const R = 300;
  const T = 14;
  const B = 190;
  const yMin = -180;
  const yMax = 120;
  const X = (p: number) => round3(L + ((p - 1.6) / 3.4) * (R - L));
  const Y = (v: number) => round3(B - ((v - yMin) / (yMax - yMin)) * (B - T));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-md"
        role="img"
        aria-label={`Boiling points of hydrides against period: ${groups.map((g) => `group ${g}: ${HYDRIDE_BP[g].map((h) => `${formatFormula(h.formula)} ${h.bpC < 0 ? `−${-h.bpC}` : h.bpC} °C`).join(", ")}${trend > 0.9 ? `; trend predicts ${extrapolate(g).predicted < 0 ? `−${-extrapolate(g).predicted}` : extrapolate(g).predicted} °C for ${extrapolate(g).formula}` : ""}`).join("; ")}`}
      >
        {[-150, -100, -50, 0, 50, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={R} y1={Y(t)} y2={Y(t)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(t) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {t < 0 ? `−${-t}` : t}
            </text>
          </g>
        ))}
        {[2, 3, 4, 5].map((p) => (
          <text key={p} x={X(p)} y={B + 12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {p}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          period · boiling point, °C
        </text>
        {groups.map((g) => {
          const pts = HYDRIDE_BP[g];
          const c = GROUP_COLOUR[g];
          const { a, b } = groupTrend(g);
          const ex = extrapolate(g);
          const x2 = 5 - trend * 3;
          return (
            <g key={g}>
              <path d={pts.map((h, i) => `${i ? "L" : "M"}${X(h.period)} ${Y(h.bpC)}`).join(" ")} fill="none" stroke={c} strokeWidth={1.8} />
              {pts.map((h) => (
                <g key={h.formula}>
                  <circle cx={X(h.period)} cy={Y(h.bpC)} r={3.5} fill={c} />
                  {(h.period === 2 || groups.length === 1) && (
                    <text x={X(h.period) + (h.period === 2 ? -6 : 6)} y={Y(h.bpC) - 6} fontSize={8} textAnchor={h.period === 2 ? "end" : "start"} fill={c}>
                      {formatFormula(h.formula)}
                    </text>
                  )}
                </g>
              ))}
              <text x={R + 4} y={Y(pts[3].bpC) + 3} fontSize={8} fill={c}>
                gp {g}
              </text>
              {trend > 0 && <line x1={X(5)} y1={Y(a + 5 * b)} x2={X(x2)} y2={Y(a + x2 * b)} stroke={c} strokeDasharray="3 3" strokeOpacity={0.8} />}
              {trend >= 1 && (
                <g>
                  <circle cx={X(2)} cy={Y(ex.predicted)} r={3.5} fill="none" stroke={c} />
                  {ex.gap > 40 && (
                    <>
                      <line x1={X(2) + 8} x2={X(2) + 8} y1={Y(ex.predicted)} y2={Y(ex.actual)} stroke="#facc15" strokeWidth={1.2} />
                      {groups.length === 1 && (
                        <text x={X(2) + 12} y={round3((Y(ex.predicted) + Y(ex.actual)) / 2)} fontSize={8} fill="#facc15">
                          +{ex.gap} °C: hydrogen bonds
                        </text>
                      )}
                    </>
                  )}
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/**
 * An ice cube dropped into water (it floats, about a tenth above the surface)
 * beside a block of solid wax dropped into molten wax (it sinks).
 */
export function FloatScene({ t, which = "both" }: { t: number; which?: "both" | "ice" | "wax" }) {
  const W = 320;
  const H = 170;
  const surf = 70;
  const fall = Math.min(1, t * 2.2);
  const bob = Math.sin(t * 18) * 2 * (1 - t);
  const iceY = fall < 1 ? 10 + fall * (surf - 22 - 10) : surf - 22 + 18 * 0.92 * Math.min(1, (t - 0.45) * 4) + bob;
  const waxY = fall < 1 ? 10 + fall * (surf - 22 - 10) : Math.min(H - 42, surf - 4 + (t - 0.45) * 260);
  const beaker = (x: number, liquid: string, solid: string, y: number, label: string, show: boolean) =>
    show && (
      <g>
        <rect x={x} y={surf} width={110} height={H - surf - 22} fill={liquid} fillOpacity={0.35} />
        <path d={`M${x} 40 L${x} ${H - 22} L${x + 110} ${H - 22} L${x + 110} 40`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <rect x={x + 41} y={round3(y)} width={28} height={22} rx={3} fill={solid} fillOpacity={0.9} stroke="#ececec" strokeOpacity={0.4} />
        <text x={x + 55} y={H - 6} fontSize={8.5} textAnchor="middle" fill="#ececec">
          {label}
        </text>
      </g>
    );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${which !== "wax" ? `Ice in water: ${t > 0.5 ? "floats, a little above the surface" : "dropping in"}. ` : ""}${which !== "ice" ? `Solid wax in molten wax: ${t > 0.5 ? "sinks to the bottom" : "dropping in"}.` : ""}`}>
        {beaker(which === "wax" ? 105 : 30, "#7dd3fc", "#e0f2fe", iceY, "ice in water", which !== "wax")}
        {beaker(which === "ice" ? 105 : 180, "#fbbf24", "#fef3c7", waxY, "wax in molten wax", which !== "ice")}
      </svg>
    </figure>
  );
}

/** Ice's open network of hydrogen-bonded water (2D sketch), collapsing into the liquid as `t` → 1. */
export function WaterNetwork({ t }: { t: number }) {
  const W = 320;
  const H = 200;
  const rng = seededRng(7);
  const ice: { x: number; y: number }[] = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) ice.push({ x: 24 + c * 34, y: 22 + r * 39 + ((c + r) % 2 ? 8 : 0) });
  const edges: [number, number][] = [];
  for (let i = 0; i < ice.length; i++) for (let j = i + 1; j < ice.length; j++) if (Math.hypot(ice[i].x - ice[j].x, ice[i].y - ice[j].y) < 36) edges.push([i, j]);
  const cx = W / 2;
  const cy = H / 2;
  const liquid = ice.map((p) => ({ x: cx + (p.x - cx) * 0.86 + (rng() - 0.5) * 22, y: cy + (p.y - cy) * 0.86 + (rng() - 0.5) * 22 }));
  const pos = ice.map((p, i) => ({ x: p.x + (liquid[i].x - p.x) * t, y: p.y + (liquid[i].y - p.y) * t }));
  const kept = edges.filter(([i, j]) => Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) < 34 + (1 - t) * 4);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={t < 0.5 ? "Ice: each water molecule hydrogen-bonded to its neighbours in an open, ordered network with gaps" : "Liquid water: the network partly broken, molecules packed closer together"}>
        {kept.map(([i, j]) => {
          const a = pos[i];
          const b = pos[j];
          const hx = a.x + (b.x - a.x) * 0.3;
          const hy = a.y + (b.y - a.y) * 0.3;
          return (
            <g key={`${i}-${j}`}>
              <line x1={round3(a.x)} y1={round3(a.y)} x2={round3(hx)} y2={round3(hy)} stroke="#ececec" strokeWidth={2} />
              <circle cx={round3(hx)} cy={round3(hy)} r={2.6} fill="#ececec" />
              <line x1={round3(hx)} y1={round3(hy)} x2={round3(b.x)} y2={round3(b.y)} stroke="#facc15" strokeWidth={1.2} strokeDasharray="2 2" />
            </g>
          );
        })}
        {pos.map((p, i) => (
          <circle key={i} cx={round3(p.x)} cy={round3(p.y)} r={5.5} fill="#ef4444" />
        ))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">red O, white H; yellow dots: hydrogen bonds O–H···O</figcaption>
    </figure>
  );
}

/** Values either side of zero, as horizontal bars from a common zero line. */
export function SignedBars({ items, unit, title }: { items: { label: string; value: number; colour?: string }[]; unit: string; title: string }) {
  const W = 300;
  const L = 96;
  const R = 280;
  const lo = Math.min(0, ...items.map((i) => i.value));
  const hi = Math.max(0, ...items.map((i) => i.value));
  const X = (v: number) => round3(L + ((v - lo) / (hi - lo || 1)) * (R - L));
  const H = items.length * 26 + 22;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <figcaption className="text-xs font-semibold">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${title}: ${items.map((i) => `${i.label} ${i.value} ${unit}`).join(", ")}`}>
        <line x1={X(0)} x2={X(0)} y1={4} y2={H - 16} stroke="#6c6f76" />
        {items.map((it, i) => {
          const y = 8 + i * 26;
          return (
            <g key={it.label}>
              <text x={L - 6} y={y + 11} fontSize={9} textAnchor="end" fill="#ececec">
                {it.label}
              </text>
              <rect x={Math.min(X(0), X(it.value))} y={y + 2} width={round3(Math.abs(X(it.value) - X(0)))} height={13} rx={2} fill={it.colour ?? "#38bdf8"} fillOpacity={0.8} />
              <text x={it.value >= 0 ? X(it.value) + 4 : X(it.value) - 4} y={y + 12} fontSize={8.5} textAnchor={it.value >= 0 ? "start" : "end"} fill="#ececec">
                {it.value < 0 ? `−${-it.value}` : it.value}
              </text>
            </g>
          );
        })}
        <text x={X(0)} y={H - 4} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          0 {unit}
        </text>
      </svg>
    </figure>
  );
}

/** A benzene ring with substituents at given ring positions (0 = top, clockwise). */
function Ring({ x, y, subs }: { x: number; y: number; subs: { pos: number; text: string; colour: string }[] }) {
  const r = 20;
  const pt = (k: number, rr = r) => ({ x: x + rr * Math.sin((k * Math.PI) / 3), y: y - rr * Math.cos((k * Math.PI) / 3) });
  const hex = Array.from({ length: 6 }, (_, k) => pt(k));
  return (
    <g>
      <path d={hex.map((p, k) => `${k ? "L" : "M"}${round3(p.x)} ${round3(p.y)}`).join(" ") + " Z"} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
      <circle cx={x} cy={y} r={11} fill="none" stroke="#6c6f76" />
      {subs.map((s) => {
        const a = pt(s.pos);
        const b = pt(s.pos, r + 14);
        return (
          <g key={s.pos}>
            <line x1={round3(a.x)} y1={round3(a.y)} x2={round3(b.x)} y2={round3(b.y)} stroke="#9a9ca3" strokeWidth={1.5} />
            <text x={round3(pt(s.pos, r + 24).x)} y={round3(pt(s.pos, r + 24).y + 3.5)} fontSize={10} textAnchor="middle" fill={s.colour} fontWeight={700}>
              {s.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * o-Nitrophenol: its O–H hydrogen-bonds to its own NO₂ (intramolecular).
 * p-Nitrophenol: the OH and NO₂ are opposite, so molecules bond to each other
 * (intermolecular).
 */
export function NitrophenolScene({ show = "both" }: { show?: "both" | "ortho" | "para" }) {
  const W = 360;
  const H = 176;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label="o-Nitrophenol: OH next to NO₂, hydrogen-bonded within the molecule. p-Nitrophenol: OH opposite NO₂, so each molecule's OH hydrogen-bonds to a neighbour's NO₂.">
        {show !== "para" && (
          <g>
            <Ring x={70} y={92} subs={[{ pos: 0, text: "OH", colour: "#ef4444" }, { pos: 1, text: "NO₂", colour: "#38bdf8" }]} />
            <path d="M78 46 Q96 44 103 56" fill="none" stroke="#facc15" strokeDasharray="2 2" strokeWidth={1.5} />
            <text x={70} y={H - 8} fontSize={9} textAnchor="middle" fill="#ececec">
              ortho: H bond inside
            </text>
          </g>
        )}
        {show !== "ortho" && (
          <g transform={`translate(${show === "para" ? -90 : 0} 0)`}>
            <Ring x={195} y={50} subs={[{ pos: 2, text: "OH", colour: "#ef4444" }, { pos: 5, text: "NO₂", colour: "#38bdf8" }]} />
            <Ring x={300} y={122} subs={[{ pos: 2, text: "OH", colour: "#ef4444" }, { pos: 5, text: "NO₂", colour: "#38bdf8" }]} />
            <line x1={242} y1={77} x2={256} y2={93} stroke="#facc15" strokeDasharray="2 2" strokeWidth={1.5} />
            <text x={245} y={H - 8} fontSize={9} textAnchor="middle" fill="#ececec">
              para: H bonds between molecules
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}

/**
 * Steam distillation of a nitrophenol mixture: steam bubbles through the flask,
 * and yellow o-nitrophenol comes over with it into the receiver; p-nitrophenol
 * stays behind. `t` 0–1.
 */
export function SteamScene({ t }: { t: number }) {
  const W = 320;
  const H = 180;
  const collected = Math.min(1, Math.max(0, (t - 0.25) / 0.7));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Steam distillation of mixed nitrophenols: ${t > 0.3 ? "yellow o-nitrophenol collects in the receiver with the water; p-nitrophenol stays in the flask" : "steam passing through the mixture"}`}>
        {/* steam generator */}
        <path d="M10 60 L10 140 Q10 150 20 150 L50 150 Q60 150 60 140 L60 60 Z" fill="#7dd3fc" fillOpacity={0.15} stroke="#9a9ca3" />
        <path d="M35 60 L35 30 L100 30 L100 130" fill="none" stroke="#9a9ca3" strokeWidth={2} />
        {/* flask with mixture */}
        <circle cx={110} cy={125} r={32} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <path d="M80 135 A32 32 0 0 0 140 135 Z" fill="#facc15" fillOpacity={round3(0.6 - 0.25 * collected)} />
        {t > 0 &&
          [0, 1, 2, 3].map((i) => (
            <circle key={i} cx={102 + i * 5} cy={round3(150 - ((t * 120 + i * 9) % 30))} r={2.4} fill="#ececec" fillOpacity={0.6} />
          ))}
        <text x={110} y={172} fontSize={8} textAnchor="middle" fill="#ececec">
          p stays
        </text>
        {/* condenser */}
        <path d="M128 98 L230 120" stroke="#9a9ca3" strokeWidth={9} strokeOpacity={0.35} />
        <path d="M128 98 L230 120" stroke="#9a9ca3" strokeWidth={1.5} />
        {t > 0.2 && <circle cx={round3(150 + ((t * 300) % 80))} cy={round3(103 + ((t * 300) % 80) * 0.215)} r={2.5} fill="#facc15" />}
        {/* receiver */}
        <path d="M230 110 L230 160 Q230 168 238 168 L282 168 Q290 168 290 160 L290 110" fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <rect x={231} y={round3(167 - collected * 30)} width={58} height={round3(collected * 30)} fill="#7dd3fc" fillOpacity={0.3} />
        <ellipse cx={260} cy={166} rx={round3(4 + collected * 22)} ry={round3(1 + collected * 3)} fill="#facc15" fillOpacity={0.9} />
        <text x={260} y={102} fontSize={8} textAnchor="middle" fill="#ececec">
          o comes over
        </text>
      </svg>
    </figure>
  );
}
