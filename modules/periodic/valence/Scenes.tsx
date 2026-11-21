"use client";

import { burning } from "@/chem-engine/reactions/oxides";
import { round3 } from "@/lib/round";

/**
 * Metal ribbons held in tongs and burned in air: each flares in its own flame
 * colour and burns down to ash. `progress` 0–1 drives the burn.
 */
export function BurningScene({ metals, progress }: { metals: string[]; progress: number }) {
  const W = 340;
  const H = 160;
  const slot = W / metals.length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={metals.map((m) => `${m}: ${progress <= 0 ? "unburnt ribbon" : progress >= 1 ? `burnt to ash (${burning(m).oxide}${burning(m).nitride ? ` and some ${burning(m).nitride}` : ""})` : `burning with a ${burning(m).flameName} flame`}`).join("; ")}>
        <defs>
          <radialGradient id="burn-glow">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </radialGradient>
        </defs>
        {metals.map((m, i) => {
          const b = burning(m);
          const cx = round3(slot * i + slot / 2);
          const len = 70;
          const left = round3(len * (1 - Math.min(1, progress)));
          const burningNow = progress > 0 && progress < 1;
          return (
            <g key={m}>
              {/* tongs */}
              <line x1={round3(cx - 30)} y1={30} x2={cx} y2={44} stroke="#6c6f76" strokeWidth={3} strokeLinecap="round" />
              {/* the ribbon (burns from the bottom up) */}
              {left > 0 && <rect x={round3(cx - 2)} y={44} width={4} height={left} fill="#c9ccd2" />}
              {burningNow && (
                <g>
                  <circle cx={cx} cy={round3(44 + left)} r={22} fill="url(#burn-glow)" opacity={0.6} />
                  <path className="flicker" d={`M${cx - 8} ${round3(44 + left + 4)} Q${cx - 10} ${round3(44 + left - 14)} ${cx} ${round3(44 + left - 26)} Q${cx + 10} ${round3(44 + left - 14)} ${cx + 8} ${round3(44 + left + 4)} Z`} fill={b.flame} opacity={0.9} />
                </g>
              )}
              {/* ash collecting below */}
              {progress > 0.05 && <ellipse cx={cx} cy={140} rx={round3(4 + 14 * Math.min(1, progress))} ry={4} fill="#ececec" opacity={0.85} />}
              <text x={cx} y={14} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
                {m}
              </text>
              <text x={cx} y={156} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                {progress <= 0 ? "ribbon" : progress >= 1 ? "white ash" : b.flameName}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/**
 * The ammonia test: a drop of water on the ash, and damp red litmus held above.
 * Ammonia (from a nitride) turns it blue.
 */
export function LitmusTest({ metals, progress }: { metals: string[]; progress: number }) {
  const W = 340;
  const H = 130;
  const slot = W / metals.length;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={metals.map((m) => `${m} ash with water: red litmus ${progress >= 0.99 && burning(m).nitride ? "turns blue (ammonia)" : "stays red"}`).join("; ")}>
        {metals.map((m, i) => {
          const b = burning(m);
          const cx = round3(slot * i + slot / 2);
          const turn = b.nitride ? Math.min(1, progress) : 0;
          const red = [225, 29, 72];
          const blue = [59, 130, 246];
          const c = red.map((r, k) => Math.round(r + (blue[k] - r) * turn));
          return (
            <g key={m}>
              <rect x={round3(cx - 6)} y={14} width={12} height={46} rx={2} fill={`rgb(${c[0]}, ${c[1]}, ${c[2]})`} />
              {b.nitride && progress > 0.2 && (
                <g opacity={round3(Math.min(1, progress) * 0.7)}>
                  <path d={`M${cx - 10} 100 q 4 -10 0 -20 q -4 -10 0 -20`} stroke="#9a9ca3" fill="none" strokeWidth={1} />
                  <path d={`M${cx + 10} 100 q 4 -10 0 -20 q -4 -10 0 -20`} stroke="#9a9ca3" fill="none" strokeWidth={1} />
                </g>
              )}
              <ellipse cx={cx} cy={108} rx={18} ry={5} fill="#ececec" opacity={0.85} />
              <text x={cx} y={124} fontSize={8} textAnchor="middle" fill="#9a9ca3">
                {m} ash + water
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
