"use client";

import type { Tube } from "@/components/chem/TestTubes";
import type { ExtractIon, TestResult } from "@/chem-engine/organic/analysis";

/** Short tube labels for each test. */
export const TEST_LABEL: Record<TestResult["id"], string> = {
  limewater: "limewater",
  cuso4: "CuSO₄",
  prussian: "FeSO₄/Fe³⁺",
  nitroprusside: "nitroprusside",
  leadAcetate: "Pb(OAc)₂",
  thiocyanate: "FeCl₃",
  silver: "AgNO₃",
};

/**
 * A test tube showing a test's outcome, `amount` (0–1) of the way there.
 * Colours only appear past halfway, so the tube is seen to change.
 */
export function tubeFor(test: TestResult, amount: number, label = TEST_LABEL[test.id], sub?: string): Tube {
  const on = amount > 0.5;
  return {
    label,
    sub,
    water: on ? test.colour : test.id === "cuso4" ? test.colour : null,
    precipitate: test.precipitate,
    precipitateAmount: on && test.precipitate ? Math.min(1, (amount - 0.5) * 2) : 0,
  };
}

const ION_COLOUR: Record<ExtractIon, string> = {
  "CN⁻": "#60a5fa",
  "S²⁻": "#facc15",
  "SCN⁻": "#f87171",
  "Cl⁻": "#4ade80",
  "Br⁻": "#fb923c",
  "I⁻": "#c084fc",
};

/** The ions in a fusion extract, as chips (plus Na⁺ and OH⁻ always there). */
export function ExtractIons({ ions, caption }: { ions: ExtractIon[]; caption?: string }) {
  return (
    <div className="flex w-full flex-col items-center gap-2" role="img" aria-label={`Fusion extract ions: ${ions.length ? ions.join(", ") : "none from the compound"}`}>
      <div className="flex flex-wrap justify-center gap-1.5">
        {ions.map((i) => (
          <span key={i} className="rounded-full border px-3 py-1 font-mono text-sm" style={{ borderColor: ION_COLOUR[i], color: ION_COLOUR[i] }}>
            {i}
          </span>
        ))}
        {ions.length === 0 && <span className="text-sm text-foreground-muted">no N, S or halogen ions</span>}
        <span className="rounded-full border border-panel-border px-3 py-1 font-mono text-sm text-foreground-muted">Na⁺</span>
        <span className="rounded-full border border-panel-border px-3 py-1 font-mono text-sm text-foreground-muted">OH⁻</span>
      </div>
      {caption && <p className="text-center text-[11px] text-foreground-muted">{caption}</p>}
    </div>
  );
}
