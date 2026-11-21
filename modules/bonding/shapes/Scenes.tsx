"use client";

import { Molecule3D } from "@/components/chem/Molecule3D";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";
import { modelFor } from "./model";

const pretty = (f: string) => formatFormula(f.replace("^", ""));

/**
 * Two burettes letting thin streams run down: water on the left, hexane on the
 * right, and a charged plastic rod brought up beside each. `progress` (0–1) brings
 * the rod closer. Water's stream bends strongly towards the rod; hexane's hardly.
 */
export function StreamScene({ progress }: { progress: number }) {
  const W = 340;
  const H = 170;
  const streams = [
    { x: 85, label: "water", bend: 34 },
    { x: 245, label: "hexane", bend: 3 },
  ];
  const rodGap = 70 - 46 * Math.min(1, progress);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={progress > 0.5 ? "A charged rod beside each stream: the water stream bends strongly towards it, the hexane stream hardly at all" : "Two thin streams falling from burettes: water and hexane"}>
        {streams.map((s) => {
          const d = round3(s.bend * Math.min(1, progress));
          const rodX = round3(s.x + rodGap);
          return (
            <g key={s.label}>
              <rect x={s.x - 8} y={4} width={16} height={26} rx={3} fill="none" stroke="#9a9ca3" />
              <rect x={s.x - 2} y={30} width={4} height={8} fill="#9a9ca3" />
              <path d={`M${s.x} 38 Q${s.x} 90 ${round3(s.x + d)} 150`} stroke="#7dd3fc" strokeOpacity={0.8} strokeWidth={2.4} fill="none" />
              {progress > 0 && (
                <g>
                  <rect x={rodX} y={70} width={8} height={70} rx={3} fill="#f472b6" opacity={0.8} />
                  <text x={rodX + 4} y={66} fontSize={9} textAnchor="middle" fill="#f472b6">
                    − − −
                  </text>
                </g>
              )}
              <text x={s.x} y={166} fontSize={9} textAnchor="middle" fill="#ececec">
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** A molecule in 3D, ready to turn, with an optional dipole arrow. */
export function Model({ f, dipole = false, size = "md", caption }: { f: string; dipole?: boolean; size?: "sm" | "md"; caption?: string }) {
  const m = modelFor(f);
  return (
    <Molecule3D
      centre={m.centre}
      outer={m.outer}
      lonePairs={m.lonePairs}
      dipole={dipole ? m.dipole.vector : null}
      size={size}
      caption={caption ?? `${pretty(f)}: ${m.shape.shape}`}
      label={`${pretty(f)}, ${m.shape.shape} (${m.shape.notation}), ${m.lonePairs.length} lone pair${m.lonePairs.length === 1 ? "" : "s"} on ${m.centre}${dipole ? `; ${m.dipole.polar ? "net dipole shown as an arrow" : "no net dipole"}` : ""}`}
    />
  );
}
