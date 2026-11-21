"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { molarMassWorking } from "@/chem-engine/basic-concepts/formula";
import { molarVolumeL } from "@/chem-engine/basic-concepts/mole";
import { QUANTITY_COLOR } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import type { CountMode, SampleReading } from "./useMoleBench";

const UNIT_WORD = { atom: "atoms", molecule: "molecules", "formula unit": "formula units" } as const;
const VM = molarVolumeL();

/**
 * Symbolic view: the "mole bridge" — mass ÷ M → moles × N_A → particles
 * (× atoms per particle → atoms), and for gases moles × V_m → volume — with
 * every number live, and M worked out atom by atom underneath.
 */
export function MoleBridge({ readings, countMode }: { readings: SampleReading[]; countMode: CountMode }) {
  return (
    <div className="space-y-4">
      {readings.map((r, i) => (
        <div key={`${r.substance.id}-${i}`} className="space-y-1.5">
          <p className="text-xs font-semibold">
            {r.substance.name} <span className="font-mono">{formatFormula(r.substance.formula)}</span>
          </p>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <Box label="mass" value={`${r.massG.toFixed(3)} g`} />
            <Arrow op={`÷ M = ${r.molarMass.toFixed(3)} g mol⁻¹`} />
            <Box label="amount" value={`${r.moles < 0.01 && r.moles > 0 ? sci(r.moles, 3) : r.moles.toFixed(3)} mol`} highlight />
            <Arrow op="× Nₐ = 6.022×10²³ mol⁻¹" />
            <Box label={UNIT_WORD[r.substance.particle]} value={sci(r.units, 3)} />
            {r.atomsPerUnit > 1 && (
              <>
                <Arrow op={`× ${r.atomsPerUnit} atoms each`} dim={countMode !== "atoms"} />
                <Box label="atoms" value={sci(r.atoms, 3)} dim={countMode !== "atoms"} />
              </>
            )}
            {r.volumeL !== null && (
              <>
                <span className="mx-1 text-foreground-muted">|</span>
                <span className="text-foreground-muted">amount</span>
                <Arrow op={`× Vₘ = ${VM.toFixed(1)} L mol⁻¹`} />
                <Box label="volume at STP" value={`${r.volumeL.toFixed(2)} L`} />
              </>
            )}
          </div>
          <MolarMassLine reading={r} />
        </div>
      ))}
    </div>
  );
}

function Box({ label, value, highlight, dim }: { label: string; value: string; highlight?: boolean; dim?: boolean }) {
  return (
    <motion.div
      layout
      className="rounded-md border px-2 py-1 text-center"
      style={{
        borderColor: highlight ? QUANTITY_COLOR.Q : "var(--panel-border)",
        background: highlight ? `${QUANTITY_COLOR.Q}14` : "transparent",
        opacity: dim ? 0.4 : 1,
      }}
    >
      <div className="text-[9px] uppercase tracking-wide text-foreground-muted">{label}</div>
      <motion.div key={value} initial={{ color: "#a5b4fc" }} animate={{ color: "#ececec" }} transition={{ duration: 0.6 }}>
        {value}
      </motion.div>
    </motion.div>
  );
}

function Arrow({ op, dim }: { op: ReactNode; dim?: boolean }) {
  return (
    <span className="flex flex-col items-center px-0.5 text-[10px] text-foreground-muted" style={{ opacity: dim ? 0.4 : 1 }}>
      <span>{op}</span>
      <span className="text-base leading-none">→</span>
    </span>
  );
}

function MolarMassLine({ reading }: { reading: SampleReading }) {
  const { terms, total } = molarMassWorking(reading.substance.formula);
  const sum = terms.map((t) => (t.count > 1 ? `${t.count} × ${t.mass}` : `${t.mass}`)).join(" + ");
  return (
    <p className="font-mono text-[11px] text-foreground-muted">
      M({formatFormula(reading.substance.formula)}) = {terms.length > 1 || terms[0].count > 1 ? `${sum} = ` : ""}
      <span className="text-foreground">{total.toFixed(3)} g mol⁻¹</span>
      <span className="ml-2 font-sans">(atomic masses: IUPAC table)</span>
    </p>
  );
}
