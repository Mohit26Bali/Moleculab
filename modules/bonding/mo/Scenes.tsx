"use client";

import { PHASE_COLOUR } from "@/components/chem/OrbitalCloud";
import { round3 } from "@/lib/round";

export type Liquid = "O2" | "N2";

/**
 * Liquid oxygen or liquid nitrogen poured between the poles of a strong magnet
 * (an animation; a demonstration done with care, never in a school lab).
 * O₂ is caught and bridges the gap; N₂ runs straight through and boils off.
 * FLAG: the demonstration as described (liquid O₂ pale blue, held by the field).
 */
export function MagnetScene({ liquid, t }: { liquid: Liquid; t: number }) {
  const W = 340;
  const H = 200;
  const cx = 170;
  const gapTop = 78;
  const gapBottom = 122;
  const caught = liquid === "O2";
  const colour = caught ? "#8ec5ff" : "#dfe8f0";
  const pouring = t > 0.04 && t < 0.86;
  const drops = Array.from({ length: 40 }, (_, i) => {
    // Drop i leaves the flask at `release` and takes ⅙ of the run to fall.
    const release = 0.04 + i * 0.02;
    const s = (t - release) * 6;
    if (s < 0 || s > 1) return null;
    const y = 34 + s * (H - 46);
    if (caught && y > gapTop + 6) return null;
    return { i, y };
  }).filter((d): d is { i: number; y: number } => d !== null);
  const bridge = caught ? Math.min(1, Math.max(0, (t - 0.12) / 0.6)) : 0;
  const puddle = !caught ? Math.min(1, Math.max(0, (t - 0.2) / 0.6)) : 0;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Liquid ${caught ? "oxygen" : "nitrogen"} poured between the poles of a magnet: ${t < 0.1 ? "about to pour" : caught ? "the liquid is held between the poles, bridging the gap" : "the liquid falls straight through and boils away below"}`}>
        {/* magnet */}
        <path d={`M40 ${gapTop - 14} L${cx - 22} ${gapTop} L${cx - 22} ${gapBottom} L40 ${gapBottom + 14} Z`} fill="#c0392b" />
        <path d={`M${W - 40} ${gapTop - 14} L${cx + 22} ${gapTop} L${cx + 22} ${gapBottom} L${W - 40} ${gapBottom + 14} Z`} fill="#6c6f76" />
        <text x={70} y={102} fontSize={14} fill="#ffffff" fontWeight={700}>
          N
        </text>
        <text x={W - 82} y={102} fontSize={14} fill="#ffffff" fontWeight={700}>
          S
        </text>
        {/* flask */}
        <path d={`M${cx - 10} 6 L${cx + 22} 6 L${cx + 14} 22 L${cx + 2} 30 L${cx - 2} 30 Z`} fill="#4b4e54" stroke="#9a9ca3" />
        {pouring && <line x1={cx} y1={30} x2={cx} y2={caught ? gapTop + 4 : H - 14} stroke={colour} strokeOpacity={0.35} strokeWidth={2} />}
        {drops.map((d) => (
          <circle key={d.i} cx={cx + ((d.i % 3) - 1) * 0.8} cy={round3(d.y)} r={2.6} fill={colour} fillOpacity={0.85} />
        ))}
        {/* held liquid */}
        {bridge > 0 && <rect x={round3(cx - 22)} y={round3(gapBottom - 6 - bridge * 30)} width={44} height={round3(6 + bridge * 30)} rx={8} fill={colour} fillOpacity={0.7} />}
        {/* dish and boil-off for N₂ */}
        <rect x={cx - 40} y={H - 12} width={80} height={8} rx={3} fill="#2a2d32" />
        {puddle > 0 && (
          <>
            <ellipse cx={cx} cy={H - 12} rx={round3(10 + puddle * 22)} ry={3} fill={colour} fillOpacity={0.6} />
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={cx - 18 + i * 12} cy={round3(H - 22 - ((t * 60 + i * 7) % 24))} r={4} fill="#ececec" fillOpacity={0.12} />
            ))}
          </>
        )}
        <text x={W / 2} y={H - 1} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {caught ? "liquid O₂ (−183 °C), pale blue" : "liquid N₂ (−196 °C), colourless"}
        </text>
      </svg>
    </figure>
  );
}

/**
 * Two 1s orbitals combining (LCAO), in a plane through both nuclei: in phase
 * (ψA + ψB, bonding: density builds between the nuclei) and out of phase
 * (ψA − ψB, antibonding: a node between them). Colour is the sign of ψ,
 * strength ψ². `t` (0–1) brings the atoms from far apart to the bond length.
 */
export function LcaoScene({ t }: { t: number }) {
  const NX = 64;
  const NY = 20;
  const cell = 5;
  const W = NX * cell;
  const span = 6.4; // a₀ either side
  const R = 6 - t * (6 - 1.4);
  const panel = (sign: 1 | -1, y0: number) => {
    const vals: number[] = [];
    let max = 0;
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const x = ((i + 0.5) / NX - 0.5) * 2 * span;
        const y = ((j + 0.5) / NY - 0.5) * 2 * span * (NY / NX);
        const v = Math.exp(-Math.hypot(x + R / 2, y)) + sign * Math.exp(-Math.hypot(x - R / 2, y));
        vals.push(v);
        max = Math.max(max, v * v);
      }
    return (
      <g>
        {vals.map((v, n) => {
          const a = (v * v) / max;
          if (a < 0.02) return null;
          return <rect key={n} x={(n % NX) * cell} y={y0 + Math.floor(n / NX) * cell} width={cell} height={cell} fill={v >= 0 ? PHASE_COLOUR.plus : PHASE_COLOUR.minus} fillOpacity={round3(Math.min(1, a * 1.1))} />;
        })}
        {[-1, 1].map((s) => (
          <circle key={s} cx={round3(W / 2 + ((s * R) / 2 / span) * (W / 2))} cy={y0 + (NY * cell) / 2} r={2} fill="#ffffff" />
        ))}
      </g>
    );
  };
  const ph = NY * cell;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${2 * ph + 34}`} className="w-full max-w-md" role="img" aria-label={`Two hydrogen 1s orbitals ${t > 0.6 ? "combined" : "approaching"}: in phase they add, building density between the nuclei (bonding σ1s); out of phase they cancel there, leaving a node (antibonding σ*1s).`}>
        <text x={4} y={10} fontSize={8} fill="#ececec">
          ψA + ψB, in phase: σ1s (bonding)
        </text>
        <g transform="translate(0 14)">{panel(1, 0)}</g>
        <text x={4} y={ph + 26} fontSize={8} fill="#ececec">
          ψA − ψB, out of phase: σ*1s (antibonding){t > 0.6 ? " · node between the nuclei" : ""}
        </text>
        <g transform={`translate(0 ${ph + 30})`}>{panel(-1, 0)}</g>
      </svg>
    </figure>
  );
}
