"use client";

import { bondOrder, configuration, speciesLabel, unpaired, type MODiagram as Diagram, type MOId } from "@/chem-engine/bonding/mo";
import { round3 } from "@/lib/round";

/** Schematic energies (not to scale), in arbitrary units; σ2p and π2p swap with mixing. */
const E: Record<MOId, number> = { s1s: -0.6, "s1s*": 0.6, s2s: 1.3, "s2s*": 2.7, s2p: 3.95, p2p: 4.6, "p2p*": 5.9, "s2p*": 6.7 };
const E_MIXED: Partial<Record<MOId, number>> = { p2p: 3.95, s2p: 4.6 };
const ATOMIC = { "1s": 0, "2s": 2, "2p": 5.2 } as const;

const BOND = "#38bdf8";
const ANTI = "#f97316";
const ARROW_UP = "#ececec";

function Arrow({ x, y, up }: { x: number; y: number; up: boolean }) {
  const d = up ? `M${x} ${y + 7} L${x} ${y - 7} M${x - 3} ${y - 3.5} L${x} ${y - 7} L${x + 3} ${y - 3.5}` : `M${x} ${y - 7} L${x} ${y + 7} M${x - 3} ${y + 3.5} L${x} ${y + 7} L${x + 3} ${y + 3.5}`;
  return <path d={d} stroke={ARROW_UP} strokeWidth={1.6} fill="none" strokeLinecap="round" />;
}

/**
 * A molecular-orbital energy diagram for X₂: the atomic orbitals of the two
 * atoms at the sides, the molecular orbitals in the middle (bonding blue,
 * antibonding orange), filled with ↑↓ electrons. Energies are schematic. For
 * molecules beyond He₂ the filled 1s core is left out (NCERT's "KK").
 */
export function MODiagram({ d, size = "md", title }: { d: Diagram; size?: "sm" | "md"; title?: string }) {
  const core = d.levels.length === 2;
  const levels = core ? d.levels : d.levels.filter((l) => l.from !== "1s");
  const e = (id: MOId) => (d.mixed && E_MIXED[id] !== undefined ? E_MIXED[id]! : E[id]);
  const atomic = core ? (["1s"] as const) : (["2s", "2p"] as const);
  const lo = core ? -0.6 : 1.3;
  const hi = core ? 0.6 : 6.7;
  const k = core ? 120 : 44;
  const W = 300;
  const top = 26;
  const H = top + (hi - lo) * k + 34;
  const Y = (v: number) => round3(top + (hi - v) * k);
  const MX = 150;
  const AL = 46;
  const AR = 254;
  const box = 24;
  const label = speciesLabel(d.element, d.charge);
  const bo = bondOrder(d);
  const un = unpaired(d);

  const atomLines = (cx: number) =>
    atomic.map((a) => {
      const n = a === "2p" ? 3 : 1;
      const xs = Array.from({ length: n }, (_, i) => round3(cx + (i - (n - 1) / 2) * (box + 4)));
      return (
        <g key={`${cx}${a}`}>
          {xs.map((x) => (
            <line key={x} x1={round3(x - box / 2)} x2={round3(x + box / 2)} y1={Y(ATOMIC[a])} y2={Y(ATOMIC[a])} stroke="#9a9ca3" strokeWidth={1.5} />
          ))}
          <text x={cx} y={Y(ATOMIC[a]) + 13} fontSize={8} textAnchor="middle" fill="#9a9ca3">
            {a}
          </text>
        </g>
      );
    });

  return (
    <figure className="flex w-full flex-col items-center gap-1">
      {title && <figcaption className="text-xs font-semibold">{title}</figcaption>}
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full ${size === "sm" ? "max-w-60" : "max-w-sm"}`} role="img" aria-label={`MO diagram for ${label}: ${configuration(d)}. Bond order ${bo}; ${un} unpaired electron${un === 1 ? "" : "s"}${d.levels.length > 2 ? `; ${d.mixed ? "π2p below σ2p (as for N₂ and lighter)" : "σ2p below π2p (as for O₂ and heavier)"}` : ""}.`}>
        <text x={AL} y={12} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {d.element}
        </text>
        <text x={MX} y={12} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {label}
        </text>
        <text x={AR} y={12} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {d.element}
        </text>
        {/* correlation lines */}
        {levels.map((l) => {
          const half = l.degeneracy === 2 ? box + 2 : box / 2;
          const a = atomic.includes(l.from as never) ? ATOMIC[l.from] : null;
          if (a === null) return null;
          const aw = l.from === "2p" ? box * 1.5 + 4 : box / 2;
          return (
            <g key={`c${l.id}`} stroke={l.bonding ? BOND : ANTI} strokeOpacity={0.35} strokeDasharray="2 3">
              <line x1={round3(AL + aw)} y1={Y(a)} x2={round3(MX - half)} y2={Y(e(l.id))} />
              <line x1={round3(AR - aw)} y1={Y(a)} x2={round3(MX + half)} y2={Y(e(l.id))} />
            </g>
          );
        })}
        {atomLines(AL)}
        {atomLines(AR)}
        {levels.map((l) => {
          const y = Y(e(l.id));
          const xs = l.degeneracy === 2 ? [MX - box / 2 - 2, MX + box / 2 + 2] : [MX];
          const c = l.bonding ? BOND : ANTI;
          return (
            <g key={l.id}>
              {xs.map((x, i) => (
                <g key={x}>
                  <line x1={round3(x - box / 2)} x2={round3(x + box / 2)} y1={y} y2={y} stroke={c} strokeWidth={2} />
                  {l.electrons[i].up > 0 && <Arrow x={round3(x - 4)} y={y - 8} up />}
                  {l.electrons[i].down > 0 && <Arrow x={round3(x + 4)} y={y - 8} up={false} />}
                </g>
              ))}
              <text x={round3(MX + (l.degeneracy === 2 ? box + 10 : box / 2 + 6))} y={y + 3} fontSize={8} fill={c}>
                {l.label}
              </text>
            </g>
          );
        })}
        <text x={W / 2} y={H - 18} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {core ? "" : "KK: the filled 1s core, left out · "}
          <tspan fill={BOND}>bonding</tspan> · <tspan fill={ANTI}>antibonding</tspan> · energies schematic
        </text>
        <text x={W / 2} y={H - 5} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
          bond order {bo} · {un ? `${un} unpaired: paramagnetic` : "all paired: diamagnetic"}
        </text>
      </svg>
    </figure>
  );
}
