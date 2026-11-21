"use client";

import { round3 } from "@/lib/round";

export interface Vessel {
  label: string;
  /** Sub-label under the beaker, e.g. "cold water". */
  sub?: string;
  /** 0 no visible reaction … 5 explosive (cited observation). */
  vigour: number;
  /** How far the reaction has gone, 0–1 (the lesson drives this). */
  extent: number;
  floats: boolean;
  melts: boolean;
  /** Phenolphthalein turns pink as alkali forms. */
  alkali: boolean;
  cloudy: boolean;
  flame?: string;
  demoOnly?: boolean;
}

/** Phenolphthalein's pink in alkali; the water itself is colourless. */
const PINK = "#f0459a";

/** Opacity of the pink layer: grows with the alkali formed. */
const pinkness = (v: Vessel) => (v.alkali ? Math.min(1, v.extent) * 0.8 : 0);

/**
 * A row of beakers on the bench: a metal in water with phenolphthalein. What
 * happens is drawn from cited observations (vigour, floating, melting, flame,
 * cloudiness), and `extent` (from the lesson) says how far each has gone.
 */
export function ReactionRack({ vessels, caption }: { vessels: Vessel[]; caption?: string }) {
  const W = 340;
  const H = 170;
  const n = vessels.length;
  const slot = W / n;
  const bw = Math.min(78, slot - 14);
  const top = 50;
  const bottom = 140;
  const surface = 70;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${caption ?? "Reaction rack"}: ${vessels.map((v) => `${v.label}${v.sub ? ` in ${v.sub}` : ""}, ${v.extent > 0 ? (v.vigour ? `reacting (${Math.round(v.extent * 100)} %)` : "no visible reaction") : "not added yet"}`).join("; ")}`}>
        {vessels.map((v, i) => {
          const cx = round3(slot * i + slot / 2);
          const x0 = round3(cx - bw / 2);
          const started = v.extent > 0;
          const remaining = v.vigour === 0 ? 1 : Math.max(0, 1 - v.extent);
          const lump = round3(7 * Math.sqrt(remaining));
          const active = started && v.vigour > 0 && v.extent < 1;
          const metalY = v.floats ? surface - 2 : bottom - 6;
          const bubbles = active ? Math.min(12, v.vigour * 3) : 0;
          return (
            <g key={v.label + (v.sub ?? "")}>
              <path d={`M${x0} ${top} L${x0} ${bottom} Q${x0} ${bottom + 6} ${x0 + 6} ${bottom + 6} L${x0 + bw - 6} ${bottom + 6} Q${x0 + bw} ${bottom + 6} ${x0 + bw} ${bottom} L${x0 + bw} ${top}`} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
              <rect x={x0 + 1} y={surface} width={bw - 2} height={round3(bottom + 5 - surface)} fill="#cfe3ff" opacity={0.16} />
              <line x1={x0 + 1} x2={x0 + bw - 1} y1={surface} y2={surface} stroke="#cfe3ff" strokeOpacity={0.5} strokeWidth={0.8} />
              {pinkness(v) > 0 && <rect x={x0 + 1} y={surface} width={bw - 2} height={round3(bottom + 5 - surface)} fill={PINK} opacity={round3(pinkness(v))} />}
              {v.cloudy && started && <rect x={x0 + 1} y={surface} width={bw - 2} height={round3(bottom + 5 - surface)} fill="#ffffff" opacity={round3(0.35 * Math.min(1, v.extent))} />}
              {/* the metal: a small lump, skating on the surface when vigorous */}
              {started && remaining > 0.02 && (
                <g className={active && v.floats && v.vigour >= 3 ? "skate" : undefined}>
                  <ellipse cx={cx} cy={metalY} rx={round3(lump * (v.melts && active ? 0.9 : 1.2))} ry={round3(v.melts && active ? lump * 0.9 : lump * 0.55)} fill={v.melts && active ? "#e5e7eb" : "#b8bcc4"} stroke="#6c6f76" strokeWidth={0.6} />
                  {v.flame && active && <path className="flicker" d={`M${cx - 6} ${metalY - 3} Q${cx - 7} ${metalY - 16} ${cx} ${metalY - 26} Q${cx + 7} ${metalY - 16} ${cx + 6} ${metalY - 3} Z`} fill={v.flame} opacity={0.85} />}
                </g>
              )}
              {Array.from({ length: bubbles }, (_, k) => (
                <circle
                  key={k}
                  className="bubble-rise"
                  cx={round3(cx + ((k * 37) % 21) - 10)}
                  cy={v.floats ? surface + 6 : round3(metalY - 4)}
                  r={round3(1.2 + (k % 3) * 0.5)}
                  fill="#ffffff"
                  opacity={0.8}
                  style={{ animationDelay: `${(k * 0.17) % 1.1}s`, animationDuration: `${1.4 - v.vigour * 0.15}s` }}
                />
              ))}
              <text x={cx} y={top - 26} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {v.label}
              </text>
              {v.sub && (
                <text x={cx} y={top - 15} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                  {v.sub}
                </text>
              )}
              {v.demoOnly && (
                <text x={cx} y={top - 4} fontSize={6.5} textAnchor="middle" fill="#f97316">
                  never in a school lab
                </text>
              )}
              <text x={cx} y={H - 6} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                {!started ? "" : v.vigour === 0 ? "no visible reaction" : v.extent >= 1 ? "finished" : ["", "very slow", "steady", "vigorous", "violent", "explosive"][v.vigour]}
              </text>
            </g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}

/** How far a reaction of this vigour has got after a fraction `t` of the round (the very slow ones barely start). */
export function extentAt(vigour: number, t: number): number {
  const rate = [0, 0.12, 0.55, 1, 1.4, 2][vigour] ?? 1;
  return t <= 0 ? 0 : Math.max(0.001, Math.min(1, t * rate));
}
