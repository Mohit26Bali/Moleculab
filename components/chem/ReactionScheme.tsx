"use client";

import { iupacName } from "@/chem-engine/organic/iupac";
import { molecularFormula, type Molecule } from "@/chem-engine/organic/molecule";
import { condensedFormula } from "@/chem-engine/organic/representations";
import { formatFormula } from "@/lib/formatFormula";
import { SkeletalDrawing } from "./SkeletalDrawing";

export function nameOf(m: Molecule): string {
  try {
    return iupacName(m).name;
  } catch {
    return formatFormula(molecularFormula(m));
  }
}

/** One molecule as a small card: bond-line drawing, name, an optional tag ("major", "minor"). */
export function MoleculeCard({ molecule, tag, dim = false, highlight }: { molecule: Molecule; tag?: string; dim?: boolean; highlight?: boolean }) {
  // one- and two-carbon molecules read better written out (HC≡CH, CH₂=CHBr) than as a bond-line stub
  const small = molecule.atoms.filter((x) => x.el === "C").length <= 2 ? condensedFormula(molecule) : null;
  return (
    <div className={`flex min-w-0 flex-1 flex-col items-center rounded-lg border p-1.5 transition-opacity duration-500 ${highlight ? "border-amber-400/70 bg-amber-400/5" : "border-panel-border"} ${dim ? "opacity-40" : ""}`}>
      {small ? (
        <p className="flex min-h-[4.5rem] items-center font-mono text-lg">{formatFormula(small)}</p>
      ) : (
        <SkeletalDrawing molecule={molecule} scale={30} maxWidth={150} />
      )}
      <span className="text-center text-[11px] font-semibold">{nameOf(molecule)}</span>
      {tag && <span className="text-center text-[10px] text-amber-300">{tag}</span>}
    </div>
  );
}

/**
 * reactant —reagent→ product(s), each drawn and named. Products fade in
 * when `show` is true.
 */
export function ReactionScheme({ reactant, reagent, products, show = true, tags = [] }: { reactant: Molecule; reagent: string; products: Molecule[]; show?: boolean; tags?: string[] }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-2" role="group" aria-label={`${nameOf(reactant)} with ${reagent}${show ? ` gives ${products.map(nameOf).join(" and ")}` : ""}`}>
      <div className="w-[9.5rem]">
        <MoleculeCard molecule={reactant} />
      </div>
      <div className="flex flex-col items-center px-1 text-[11px] text-foreground-muted">
        <span className="max-w-[7rem] text-center">{reagent}</span>
        <span className="text-xl leading-none text-foreground">→</span>
      </div>
      <div className={`flex gap-2 transition-opacity duration-500 ${show ? "opacity-100" : "opacity-0"}`}>
        {products.map((p, i) => (
          <div key={i} className="w-[9.5rem]">
            <MoleculeCard molecule={p} tag={tags[i]} />
          </div>
        ))}
      </div>
    </div>
  );
}
