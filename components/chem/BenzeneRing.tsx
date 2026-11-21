"use client";

import { round3 } from "@/lib/round";

const COLOUR: Record<string, string> = { NO2: "#fb923c", Cl: "#4ade80", Br: "#f97316", OH: "#f87171", NH2: "#60a5fa", CH3: "#ececec", OCH3: "#f87171", CHO: "#f87171", COOH: "#f87171", SO3H: "#facc15", CN: "#60a5fa", COCH3: "#f87171" };
const LABEL: Record<string, string> = { NO2: "NO₂", NH2: "NH₂", CH3: "CH₃", OCH3: "OCH₃", SO3H: "SO₃H", COCH3: "COCH₃" };

/**
 * A benzene ring (delocalised circle) with groups at positions 1–6 (1 at the
 * top, numbered clockwise). `marks` writes a label (a percentage, "o", "m")
 * just outside the empty positions; `hot` positions glow.
 */
export function BenzeneRing({ groups, marks = {}, hot = [], size = 170, caption, label }: { groups: Partial<Record<number, string>>; marks?: Partial<Record<number, string>>; hot?: number[]; size?: number; caption?: string; label?: string }) {
  const C = { x: 100, y: 100 };
  const R = 40;
  const v = (k: number, r = R) => {
    const a = ((90 - 60 * (k - 1)) * Math.PI) / 180;
    return { x: round3(C.x + r * Math.cos(a)), y: round3(C.y - r * Math.sin(a)) };
  };
  const ks = [1, 2, 3, 4, 5, 6];
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 200" style={{ width: size, maxWidth: "100%" }} role="img" aria-label={label ?? `Benzene ring with ${Object.entries(groups).map(([k, g]) => `${g} at ${k}`).join(", ") || "no substituents"}${Object.keys(marks).length ? `; ${Object.entries(marks).map(([k, m]) => `position ${k}: ${m}`).join(", ")}` : ""}`}>
        {hot.map((k) => {
          const p = v(k);
          return <circle key={`h${k}`} cx={p.x} cy={p.y} r={11} fill="#f59e0b" opacity={0.3} />;
        })}
        <polygon points={ks.map((k) => `${v(k).x},${v(k).y}`).join(" ")} fill="none" stroke="#c4c4c8" strokeWidth={1.6} />
        <circle cx={C.x} cy={C.y} r={R * 0.6} fill="none" stroke="#c4c4c8" strokeWidth={1.3} />
        {ks.map((k) => {
          const g = groups[k];
          if (g) {
            const a = v(k);
            const b = v(k, R + 22);
            const t = v(k, R + 38);
            return (
              <g key={k}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c4c4c8" strokeWidth={1.6} />
                <text x={t.x} y={t.y + 5} fontSize={15} fontWeight={700} textAnchor="middle" fill={COLOUR[g] ?? "#ececec"}>
                  {LABEL[g] ?? g}
                </text>
              </g>
            );
          }
          const m = marks[k];
          if (!m) return null;
          const t = v(k, R + 20);
          return (
            <text key={k} x={t.x} y={t.y + 4} fontSize={12} textAnchor="middle" fill="#fbbf24" fontWeight={600}>
              {m}
            </text>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
