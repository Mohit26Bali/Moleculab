"use client";

import type { Bottle } from "@/chem-data/organic";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";

/** Each bottle's molecule, with its functional group highlighted. */
export function BottleCards({ bottles, focus }: { bottles: Bottle[]; focus?: string }) {
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3" role="list" aria-label="The five molecules and their functional groups">
      {bottles.map((b) => (
        <div key={b.id} role="listitem" className={`rounded-lg border p-1.5 text-center text-xs ${focus === b.id ? "border-amber-400/70 bg-amber-400/5" : "border-panel-border"}`}>
          <SkeletalDrawing smiles={b.smiles} highlight={b.groupAtoms} scale={30} maxWidth={150} />
          <div className="font-semibold">{b.name}</div>
          <div className="text-foreground-muted">{b.group}</div>
        </div>
      ))}
    </div>
  );
}
