import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

const C = 80;

/**
 * A shell picture of an atom: nucleus, and the electrons of each shell n = 1, 2, …
 * spread round a ring. Rings turn slowly (outer ones slower); the valence shell is
 * drawn brighter. A counting picture only: Unit 2 explains why real electrons
 * are clouds, not rings.
 */
export function ShellAtom({ Z, shells, className }: { Z: number; shells: number[]; className?: string }) {
  const step = 64 / Math.max(shells.length, 3);
  return (
    <svg viewBox="0 0 160 160" className={className} role="img" aria-label={`Shell picture: ${shells.join(", ")} electrons from the innermost shell out`}>
      <defs>
        <radialGradient id="nucleus-glow">
          <stop offset="0%" stopColor={QUANTITY_COLOR.positive} stopOpacity={0.55} />
          <stop offset="100%" stopColor={QUANTITY_COLOR.positive} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={18} fill="url(#nucleus-glow)" />
      {shells.map((count, i) => {
        const r = round3(12 + (i + 1) * step);
        const valence = i === shells.length - 1;
        const dot = Math.min(3.2, Math.max(1.4, ((2 * Math.PI * r) / Math.max(count, 1)) * 0.28));
        return (
          <g key={i}>
            <circle cx={C} cy={C} r={r} fill="none" stroke="#4b4e54" strokeOpacity={valence ? 0.9 : 0.5} strokeWidth={0.6} />
            <g className="orbit-spin" style={{ animationDuration: `${8 + i * 5}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
              {Array.from({ length: count }, (_, k) => {
                const t = (2 * Math.PI * k) / count + i * 0.6;
                return <circle key={k} className="electron-in" cx={round3(C + r * Math.cos(t))} cy={round3(C + r * Math.sin(t))} r={round3(dot)} fill={valence ? QUANTITY_COLOR.electron : "#93c5fd"} fillOpacity={valence ? 1 : 0.6} />;
              })}
            </g>
          </g>
        );
      })}
      <circle cx={C} cy={C} r={8} fill={QUANTITY_COLOR.positive} />
      <text x={C} y={C + 3} fontSize={Z > 99 ? 6 : 7.5} textAnchor="middle" fill="#fff" fontWeight={700}>
        {Z}+
      </text>
    </svg>
  );
}
