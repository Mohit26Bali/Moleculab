"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BohrCalculator } from "../tools/BohrCalculator";
import { ConfigurationWriter } from "../tools/ConfigurationWriter";
import { DeBroglieCalculator } from "../tools/DeBroglieCalculator";
import { LightConverter } from "../tools/LightConverter";
import { PhotoelectricCalculator } from "../tools/PhotoelectricCalculator";
import { QuantumNumberChecker } from "../tools/QuantumNumberChecker";

function Tool({ title, lesson, children }: { title: string; lesson: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-panel-border bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <Link href={`/modules/structure/${lesson.replace(".", "-")}`} className="text-xs text-foreground-muted hover:text-foreground">
          from lesson {lesson} →
        </Link>
      </div>
      {children}
    </section>
  );
}

/** Unit 2 Toolbox: the lessons' calculators on one page, for revision. */
export function Toolbox() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <div>
        <nav className="text-xs text-foreground-muted">
          <Link href="/" className="hover:text-foreground">
            Chemistry
          </Link>{" "}
          › Unit 2 › Toolbox
        </nav>
        <h1 className="mt-1 text-2xl font-bold">Unit 2 Toolbox</h1>
        <p className="text-sm text-foreground-muted">
          Exact SI constants, with NCERT&apos;s R_H = 109 677 cm⁻¹ and a₀ = 52.9 pm. Numbers can be typed in e-notation, e.g. 6.6e-34.
        </p>
      </div>

      <Tool title="Light: λ ↔ ν ↔ ṽ ↔ E" lesson="2.3">
        <LightConverter />
      </Tool>
      <Tool title="Photoelectric effect" lesson="2.3">
        <PhotoelectricCalculator />
      </Tool>
      <Tool title="Bohr's model: levels and jumps" lesson="2.4">
        <BohrCalculator />
      </Tool>
      <Tool title="de Broglie wavelength and uncertainty" lesson="2.5">
        <DeBroglieCalculator />
      </Tool>
      <Tool title="Quantum-number checker" lesson="2.6">
        <QuantumNumberChecker />
      </Tool>
      <Tool title="Electronic configuration (Z = 1–36, atoms and ions)" lesson="2.7">
        <ConfigurationWriter />
      </Tool>
    </main>
  );
}
