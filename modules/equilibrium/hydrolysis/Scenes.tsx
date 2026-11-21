"use client";

import type { HydrolysingSalt } from "@/chem-data/acidBase";
import { sci } from "@/lib/formatScientific";

/**
 * Where a salt comes from: its parent acid and base, each strong or weak,
 * and what that means for the solution.
 */
export function SaltParents({ salt, verdict }: { salt: HydrolysingSalt; verdict?: string }) {
  const card = (title: string, formula: string, K: number | null, kName: string) => (
    <div className={`rounded-lg border px-2 py-1.5 text-center ${K === null ? "border-panel-border" : "border-amber-400/60 bg-amber-400/10"}`}>
      <div className="text-[11px] text-foreground-muted">{title}</div>
      <div className="font-semibold">{formula}</div>
      <div className="text-[11px]">{K === null ? "strong" : `weak (${kName} ${sci(K, 1)})`}</div>
    </div>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-2 text-sm" aria-label={`${salt.formula} comes from ${salt.acid.formula} (${salt.acid.Ka === null ? "strong" : "weak"} acid) and ${salt.base.formula} (${salt.base.Kb === null ? "strong" : "weak"} base)${verdict ? `: ${verdict}` : ""}`}>
      <div className="grid w-full max-w-sm grid-cols-2 gap-2">
        {card("parent acid", salt.acid.formula, salt.acid.Ka, "Ka")}
        {card("parent base", salt.base.formula, salt.base.Kb, "Kb")}
      </div>
      <div className="text-foreground-muted">↘ ↙</div>
      <div className="rounded-lg border border-accent px-3 py-1 font-semibold">{salt.formula}</div>
      <div className="text-center text-xs">{salt.hydrolysis}</div>
      {verdict && <div className="text-center text-xs font-semibold text-amber-300">{verdict}</div>}
    </figure>
  );
}
