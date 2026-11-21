import type { ReactNode } from "react";
import type { ThreeLevels } from "./types";

const LEVEL = {
  see: { label: "See", colour: "#e5e5e7" },
  particles: { label: "Particles", colour: "#38bdf8" },
  symbols: { label: "Symbols", colour: "#f97316" },
} as const;

export type LevelLabels = Partial<Record<keyof typeof LEVEL, string>>;

export function LevelLine({ level, label: labelOverride, children }: { level: keyof typeof LEVEL; label?: string; children: ReactNode }) {
  const { colour } = LEVEL[level];
  const label = labelOverride ?? LEVEL[level].label;
  return (
    <li className="flex gap-2">
      <span className="mt-0.5 h-fit shrink-0 rounded px-1.5 py-px text-[10px] font-bold uppercase tracking-wide" style={{ color: colour, border: `1px solid ${colour}55` }}>
        {label}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** The same happening explained once per level: see → particles → symbols. */
export function LevelLines({ levels, labels }: { levels: ThreeLevels; labels?: LevelLabels }) {
  return (
    <ul className="space-y-2">
      <LevelLine level="see" label={labels?.see}>
        {levels.see}
      </LevelLine>
      <LevelLine level="particles" label={labels?.particles}>
        {levels.particles}
      </LevelLine>
      <LevelLine level="symbols" label={labels?.symbols}>
        {levels.symbols}
      </LevelLine>
    </ul>
  );
}
