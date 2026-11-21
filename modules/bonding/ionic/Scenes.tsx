"use client";

import type { CycleStep, Sample } from "@/chem-engine/bonding/ionic";
import { elementColor } from "@/constants/theme";
import { round3 } from "@/lib/round";

const LIQUID: Record<Sample["state"], string> = { solid: "#d8dce2", molten: "#f59e0b", solution: "#7dd3fc", liquid: "#c4b5fd" };

/**
 * A conductivity cell: a battery, a bulb and two electrodes dipped in the
 * sample. `on` (0–1) is how far the switch-on has gone; the bulb lights only
 * when the sample conducts. Molten samples sit over a burner.
 */
export function ConductivityCell({ s, on, size = "md" }: { s: Sample; on: number; size?: "sm" | "md" }) {
  const W = 220;
  const H = 190;
  const glow = s.conducts ? Math.min(1, on * 1.6) : 0;
  const solid = s.state === "solid";
  const fill = s.id.startsWith("sugar-s") ? "#f5f5f4" : LIQUID[s.state];
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className={`${size === "sm" ? "w-40" : "w-full max-w-[16rem]"}`} role="img" aria-label={`Conductivity test, ${s.name}: ${on > 0.3 ? (s.conducts ? "the bulb lights" : "the bulb stays dark") : "not switched on yet"}`}>
        {/* bulb */}
        {glow > 0 && <circle cx={110} cy={26} r={round3(14 + glow * 14)} fill="#fde68a" fillOpacity={round3(0.25 * glow)} />}
        <circle cx={110} cy={26} r={11} fill={glow > 0 ? "#fde68a" : "#2a2d32"} fillOpacity={glow > 0 ? round3(0.4 + 0.6 * glow) : 1} stroke="#9a9ca3" />
        <rect x={105} y={36} width={10} height={6} fill="#6c6f76" />
        {/* battery */}
        <rect x={150} y={44} width={30} height={14} rx={2} fill="#4b4e54" stroke="#9a9ca3" />
        <text x={165} y={54} fontSize={8} textAnchor="middle" fill="#ececec">
          + −
        </text>
        {/* wires */}
        <path d="M105 42 L60 42 L60 96" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <path d="M115 42 L150 50 M180 51 L196 51 L196 70 L160 70 L160 96" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        {/* beaker */}
        <path d="M40 80 L40 160 Q40 168 48 168 L172 168 Q180 168 180 160 L180 80" fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        {solid ? (
          <g>
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={52 + i * 13} y={round3(146 - (i % 3) * 5)} width={11} height={11} fill={fill} fillOpacity={0.85} transform={`rotate(${(i * 23) % 30 - 15} ${58 + i * 13} ${152 - (i % 3) * 5})`} />
            ))}
          </g>
        ) : (
          <rect x={41} y={110} width={138} height={57} fill={fill} fillOpacity={s.state === "molten" ? 0.75 : 0.35} />
        )}
        {/* electrodes */}
        <rect x={56} y={94} width={8} height={64} fill="#6c6f76" />
        <rect x={156} y={94} width={8} height={64} fill="#6c6f76" />
        {s.state === "molten" && (
          <g>
            <path d="M90 186 Q100 170 110 182 Q120 168 130 186 Z" fill="#38bdf8" fillOpacity={0.8} />
            <text x={34} y={185} fontSize={7.5} fill="#f59e0b">
              heated
            </text>
          </g>
        )}
        <text x={110} y={H - (s.state === "molten" ? 22 : 6)} fontSize={9} textAnchor="middle" fill="#ececec">
          {s.formula}
        </text>
      </svg>
    </figure>
  );
}

/**
 * The same sample at the particle level: ions fixed in a lattice, ions drifting
 * to the electrodes (Na⁺-like to −, Cl⁻-like to +) when a current flows, or
 * neutral molecules wandering. `t` (0–1) drives the motion.
 */
export function IonsScene({ kind, t, on = false }: { kind: Sample["particles"]; t: number; on?: boolean }) {
  const W = 300;
  const H = 150;
  const items: { x: number; y: number; q: 1 | -1 | 0 }[] = [];
  if (kind === "lattice") {
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 9; i++) {
        const wob = Math.sin(t * 40 + i * 1.7 + j * 2.3) * 1.2;
        items.push({ x: 50 + i * 25 + wob, y: 25 + j * 25 - wob, q: (i + j) % 2 === 0 ? 1 : -1 });
      }
  } else {
    for (let n = 0; n < 24; n++) {
      const bx = 40 + ((n * 47) % 220);
      const by = 20 + ((n * 31) % 110);
      const q: 1 | -1 | 0 = kind === "free" ? (n % 2 ? 1 : -1) : 0;
      const drift = on && q ? -q * t * 60 : 0;
      const x = Math.min(270, Math.max(30, bx + drift + Math.sin(t * 20 + n) * 8));
      const y = by + Math.cos(t * 17 + n * 1.3) * 8;
      items.push({ x, y, q });
    }
  }
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={kind === "lattice" ? "Ions held in place in a lattice: they vibrate but can't move" : kind === "free" ? `Ions free to move${on ? ", drifting towards the electrodes" : ""}` : "Neutral molecules: no charges to carry a current"}>
        {kind !== "lattice" && (
          <>
            <rect x={6} y={10} width={10} height={H - 20} fill="#6c6f76" />
            <rect x={W - 16} y={10} width={10} height={H - 20} fill="#6c6f76" />
            <text x={11} y={8} fontSize={9} textAnchor="middle" fill="#ececec">
              −
            </text>
            <text x={W - 11} y={8} fontSize={9} textAnchor="middle" fill="#ececec">
              +
            </text>
          </>
        )}
        {items.map((p, i) =>
          p.q === 0 ? (
            <g key={i} transform={`translate(${round3(p.x)} ${round3(p.y)}) rotate(${(i * 37) % 180})`}>
              <ellipse rx={10} ry={5} fill="#a78bfa" fillOpacity={0.55} />
              <circle cx={-6} r={3} fill="#ececec" fillOpacity={0.7} />
            </g>
          ) : (
            <g key={i}>
              <circle cx={round3(p.x)} cy={round3(p.y)} r={p.q > 0 ? 6 : 9} fill={p.q > 0 ? "#a78bfa" : "#4ade80"} fillOpacity={0.8} />
              <text x={round3(p.x)} y={round3(p.y + 3)} fontSize={8} textAnchor="middle" fill="#111214" fontWeight={700}>
                {p.q > 0 ? "+" : "−"}
              </text>
            </g>
          ),
        )}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        {kind === "molecules" ? "violet: whole, neutral molecules" : "violet +: Na⁺ (small) · green −: Cl⁻ (larger)"}
      </figcaption>
    </figure>
  );
}

/**
 * Sodium burning in chlorine (an animation; never done in a school lab): a
 * gas jar of yellow-green Cl₂, molten Na on a spoon with a bright yellow flame,
 * and white NaCl smoke that thickens as the green fades.
 */
export function BurnScene({ t }: { t: number }) {
  const W = 220;
  const H = 200;
  const green = 1 - Math.min(1, t * 1.2);
  const smoke = Math.min(1, t * 1.5);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-60" role="img" aria-label={`Sodium burning in a jar of chlorine: ${t < 0.1 ? "the hot sodium is lowered in" : "a bright yellow flame; white smoke of sodium chloride fills the jar as the green chlorine is used up"}`}>
        <path d="M50 30 L50 180 Q50 190 60 190 L160 190 Q170 190 170 180 L170 30" fill="#a3e635" fillOpacity={round3(0.08 + 0.3 * green)} stroke="#9a9ca3" strokeWidth={1.5} />
        <line x1={110} y1={8} x2={110} y2={120} stroke="#9a9ca3" strokeWidth={2} />
        <path d="M96 120 Q110 134 124 120 Z" fill="#6c6f76" />
        {t > 0.05 && (
          <g>
            <ellipse cx={110} cy={110} rx={round3(10 + 6 * Math.sin(t * 50))} ry={round3(20 + 4 * Math.cos(t * 43))} fill="#facc15" fillOpacity={round3(t < 0.9 ? 0.85 : 0.85 * (1 - (t - 0.9) * 10))} />
            <ellipse cx={110} cy={114} rx={5} ry={9} fill="#fffbeb" fillOpacity={t < 0.9 ? 0.9 : 0} />
          </g>
        )}
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={round3(70 + ((i * 53) % 80) + Math.sin(t * 9 + i) * 6)} cy={round3(150 - ((i * 37) % 110) * smoke - t * 10)} r={round3(6 + (i % 4) * 3)} fill="#f5f5f4" fillOpacity={round3(0.25 * smoke)} />
        ))}
        <text x={W / 2} y={H - 0} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          2Na(s) + Cl₂(g) → 2NaCl(s)
        </text>
      </svg>
    </figure>
  );
}

function Atom({ x, y, el, shellsN, outer, charge, scale = 1 }: { x: number; y: number; el: string; shellsN: number; outer: number; charge?: string; scale?: number }) {
  const r = (18 + shellsN * 10) * scale;
  return (
    <g>
      {Array.from({ length: shellsN }, (_, i) => (
        <circle key={i} cx={x} cy={y} r={round3((18 + (i + 1) * 10) * scale - 10 * scale)} fill="none" stroke="#4b4e54" />
      ))}
      <circle cx={x} cy={y} r={11} fill={elementColor(el) === "#ff1493" ? "#9a9ca3" : elementColor(el)} />
      <text x={x} y={y + 3.5} fontSize={9} textAnchor="middle" fill="#111214" fontWeight={700}>
        {el}
      </text>
      {Array.from({ length: outer }, (_, i) => {
        const a = (i / Math.max(outer, 1)) * Math.PI * 2 - Math.PI / 2;
        const ro = r - 10 * scale;
        return <circle key={i} cx={round3(x + Math.cos(a) * ro)} cy={round3(y + Math.sin(a) * ro)} r={3} fill="#38bdf8" />;
      })}
      {charge && (
        <text x={round3(x + r - 2)} y={round3(y - r + 8)} fontSize={11} fill="#facc15" fontWeight={700}>
          {charge}
        </text>
      )}
    </g>
  );
}

/**
 * One electron moving from Na's outer shell (2,8,1) to Cl's (2,8,7): both end
 * with eight in the outer shell. Only the outermost shell's electrons are drawn.
 */
export function TransferScene({ t }: { t: number }) {
  const W = 320;
  const H = 150;
  const moved = t >= 0.6;
  const k = Math.min(1, Math.max(0, (t - 0.15) / 0.45));
  const from = { x: 70, y: 75 - 38 };
  const to = { x: 236, y: 75 - 38 };
  const ex = from.x + (to.x - from.x) * k;
  const ey = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 26;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={moved ? "Na has given its outer electron to Cl: Na⁺ (2,8) and Cl⁻ (2,8,8), each with a noble-gas arrangement" : "Na (2,8,1) and Cl (2,8,7): Na's single outer electron moves to Cl"}>
        {moved ? <Atom x={70} y={75} el="Na" shellsN={2} outer={8} charge="+" /> : <Atom x={70} y={75} el="Na" shellsN={3} outer={0} />}
        <Atom x={236} y={75} el="Cl" shellsN={3} outer={moved ? 8 : 7} charge={moved ? "−" : undefined} />
        {!moved && t > 0.15 && <circle cx={round3(ex)} cy={round3(ey)} r={3.6} fill="#facc15" />}
        {!moved && t <= 0.15 && <circle cx={from.x} cy={from.y} r={3.6} fill="#facc15" />}
        <text x={70} y={H - 4} fontSize={8.5} textAnchor="middle" fill="#ececec">
          {moved ? "Na⁺ 2,8 (like Ne)" : "Na 2,8,1"}
        </text>
        <text x={236} y={H - 4} fontSize={8.5} textAnchor="middle" fill="#ececec">
          {moved ? "Cl⁻ 2,8,8 (like Ar)" : "Cl 2,8,7"}
        </text>
      </svg>
    </figure>
  );
}

/** Running energy levels for each step: where it starts and where it ends. */
function staircase(steps: CycleStep[]) {
  const out: { s: CycleStep; from: number; to: number }[] = [];
  for (const s of steps) {
    const from = out.length ? out[out.length - 1].to : 0;
    out.push({ s, from, to: from + s.kJ });
  }
  return out;
}

/**
 * NaCl's Born–Haber cycle as an energy staircase: each step a bar up (energy
 * in, orange) or down (energy out, blue), starting from the elements; the
 * dashed line is Δ_fH. `shown` steps are drawn.
 */
export function BornHaberChart({ steps, shown = steps.length, formation }: { steps: CycleStep[]; shown?: number; formation: number }) {
  const W = 340;
  const H = 210;
  const top = 18;
  const bottom = 172;
  const levels = staircase(steps);
  const maxE = Math.max(0, ...levels.map((l) => Math.max(l.from, l.to)));
  const minE = Math.min(formation, ...levels.map((l) => Math.min(l.from, l.to)));
  const Y = (e: number) => round3(top + ((maxE - e) / (maxE - minE)) * (bottom - top));
  const colW = (W - 40) / (steps.length + 1);
  const sum = levels.slice(0, shown).reduce((t, l) => t + l.s.kJ, 0);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Born–Haber cycle for NaCl: ${levels.slice(0, shown).map((l) => `${l.s.label} ${l.s.kJ > 0 ? "+" : "−"}${Math.abs(l.s.kJ)}`).join(", ")} kJ mol⁻¹${shown === steps.length ? `; total ${sum}, against Δ_fH ${formation}` : ""}`}>
        <line x1={20} x2={W - 6} y1={Y(0)} y2={Y(0)} stroke="#6c6f76" strokeWidth={0.8} />
        <text x={W - 8} y={Y(0) - 4} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
          Na(s) + ½Cl₂(g): 0
        </text>
        {levels.slice(0, shown).map((l, i) => {
          const x = round3(28 + i * colW);
          const up = l.s.kJ > 0;
          return (
            <g key={l.s.id}>
              <rect x={x} y={Y(Math.max(l.from, l.to))} width={round3(colW - 10)} height={round3(Math.max(1, Math.abs(Y(l.from) - Y(l.to))))} rx={2} fill={up ? "#f97316" : "#38bdf8"} fillOpacity={0.85} />
              <text x={round3(x + (colW - 10) / 2)} y={round3(up ? Y(l.to) - 3 : Y(l.to) - 4)} fontSize={8} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {up ? "+" : "−"}
                {Math.abs(l.s.kJ)}
              </text>
              <text x={round3(x + (colW - 10) / 2)} y={H - 24} fontSize={7} textAnchor="middle" fill="#9a9ca3">
                {l.s.label}
              </text>
              {i < shown - 1 && <line x1={round3(x + colW - 10)} x2={round3(x + colW)} y1={Y(l.to)} y2={Y(l.to)} stroke="#9a9ca3" strokeDasharray="2 2" />}
            </g>
          );
        })}
        {shown === steps.length && (
          <g>
            <line x1={20} x2={W - 6} y1={Y(formation)} y2={Y(formation)} stroke="#facc15" strokeDasharray="4 3" />
            <text x={22} y={Y(formation) - 4} fontSize={8} fill="#facc15">
              NaCl(s): Δ_fH = −{-formation} kJ mol⁻¹
            </text>
          </g>
        )}
        <text x={W / 2} y={H - 6} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          orange: energy in · blue: energy out · kJ mol⁻¹
        </text>
      </svg>
    </figure>
  );
}

/** Two Cl atoms (seven outer electrons each) come together and share one pair. */
export function ShareScene({ t }: { t: number }) {
  const W = 320;
  const H = 140;
  const gap = 150 - Math.min(1, t * 1.4) * 64;
  const xa = W / 2 - gap / 2;
  const xb = W / 2 + gap / 2;
  const r = 40;
  const dots = (x: number, side: 1 | -1) =>
    Array.from({ length: 7 }, (_, i) => {
      // six round the far side, one pointing at the partner
      if (i === 6) return { x: x + side * (r - 4), y: 70, shared: true };
      const a = (side === 1 ? Math.PI : 0) + ((i - 2.5) / 6) * Math.PI * 1.4;
      return { x: x + Math.cos(a) * r, y: 70 + Math.sin(a) * r, shared: false };
    });
  const joined = t > 0.7;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={joined ? "Two chlorine atoms sharing one pair of electrons: each now counts eight around itself" : "Two chlorine atoms, seven outer electrons each, approaching"}>
        {[xa, xb].map((x) => (
          <g key={x}>
            <circle cx={round3(x)} cy={70} r={r} fill="#4ade80" fillOpacity={0.08} stroke="#4ade80" strokeOpacity={0.5} />
            <text x={round3(x)} y={74} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
              Cl
            </text>
          </g>
        ))}
        {[...dots(xa, 1), ...dots(xb, -1)].map((d, i) => (
          <circle key={i} cx={round3(d.shared && joined ? W / 2 + (i < 7 ? -3 : 3) : d.x)} cy={70} r={3} fill={d.shared ? "#facc15" : "#38bdf8"} transform={d.shared ? undefined : `translate(0 ${round3(d.y - 70)})`} />
        ))}
        <text x={W / 2} y={H - 4} fontSize={8.5} textAnchor="middle" fill="#ececec">
          {joined ? "the shared pair (yellow) counts for both: Cl–Cl" : "neither atom can take the other's electron"}
        </text>
      </svg>
    </figure>
  );
}
