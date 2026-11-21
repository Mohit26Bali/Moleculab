"use client";

import type { SubstitutionResult } from "@/chem-engine/hydrocarbons/aromatic";
import { BenzeneRing } from "@/components/chem/BenzeneRing";

/** The products of one substitution, the major ones outlined, with shares where the data exist. */
export function Products({ out }: { out: SubstitutionResult }) {
  if (out.blocked) return <p className="text-sm text-amber-300">{out.blocked}</p>;
  return (
    <div className="flex w-full flex-wrap justify-center gap-2">
      {out.products.map((p) => (
        <div key={p.position} className={`rounded-lg border p-1 ${p.major ? "border-amber-400/60" : "border-panel-border opacity-60"}`}>
          <BenzeneRing groups={p.groups as Record<number, string>} size={110} />
          <p className="max-w-[9rem] text-center text-[11px] font-semibold">{p.name}</p>
          <p className="text-center text-[10px] text-amber-300">
            {out.substituent.id === "H" ? "" : p.position}
            {p.share !== undefined && out.substituent.id !== "H" ? ` · ${p.share} %` : ""}
            {p.share === undefined && p.major ? " · major" : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
