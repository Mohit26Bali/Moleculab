"use client";

import { round3 } from "@/lib/round";

/**
 * The smoke-ring tube: cotton wool soaked in ammonia at the left end, in a
 * concentrated acid at the right. The two gases creep along (their fronts drawn
 * as fading clouds) and a white ring of the ammonium salt forms where they meet.
 * `meet` is the fraction of the length from the ammonia end (Graham's law).
 */
export function SmokeRingTube({ progress, meet, acid = "HCl", salt = "NH₄Cl" }: { progress: number; meet: number; acid?: string; salt?: string }) {
  const W = 340;
  const H = 120;
  const x0 = 30;
  const x1 = 310;
  const len = x1 - x0;
  const travel = Math.min(1, progress / 0.7);
  const nh3Front = x0 + len * meet * travel;
  const acidFront = x1 - len * (1 - meet) * travel;
  const ring = progress > 0.7 ? Math.min(1, (progress - 0.7) / 0.3) : 0;
  const mx = round3(x0 + len * meet);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={ring > 0.5 ? `A white ring of ${salt} has formed ${Math.round(meet * 100)} % of the way from the ammonia end, nearer the ${acid} end` : progress > 0 ? "The two gases are diffusing towards each other" : `A glass tube with ammonia at the left end and ${acid} at the right`}>
        <defs>
          <linearGradient id="nh3-cloud" x1="0" x2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="acid-cloud" x1="1" x2="0">
            <stop offset="0%" stopColor="#a3e635" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#a3e635" stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect x={x0 - 8} y={44} width={len + 16} height={28} rx={14} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        {progress > 0 && <rect x={x0} y={47} width={round3(Math.max(0, nh3Front - x0))} height={22} fill="url(#nh3-cloud)" />}
        {progress > 0 && <rect x={round3(acidFront)} y={47} width={round3(Math.max(0, x1 - acidFront))} height={22} fill="url(#acid-cloud)" />}
        <rect x={x0 - 6} y={47} width={14} height={22} rx={4} fill="#f1f1f1" opacity={0.85} />
        <rect x={x1 - 8} y={47} width={14} height={22} rx={4} fill="#f1f1f1" opacity={0.85} />
        {ring > 0 && <ellipse cx={mx} cy={58} rx={round3(3 + 5 * ring)} ry={13} fill="#ffffff" opacity={round3(0.4 + 0.5 * ring)} />}
        <text x={x0} y={34} fontSize={9} textAnchor="middle" fill="#38bdf8">
          NH₃
        </text>
        <text x={x1} y={34} fontSize={9} textAnchor="middle" fill="#a3e635">
          {acid}
        </text>
        {ring > 0.5 && (
          <g>
            <line x1={x0} x2={mx} y1={88} y2={88} stroke="#6c6f76" />
            <text x={round3((x0 + mx) / 2)} y={100} fontSize={8} textAnchor="middle" fill="#9a9ca3">
              {Math.round(meet * 100)} % of the length
            </text>
            <text x={mx} y={30} fontSize={8.5} textAnchor="middle" fill="#ececec">
              white {salt}
            </text>
          </g>
        )}
      </svg>
    </figure>
  );
}
