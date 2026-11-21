"use client";

import { motion } from "motion/react";
import type { ElementIsotopes, Isotope } from "@/chem-data/isotopes";
import { averageAtomicMass, sampleCounts } from "@/chem-engine/basic-concepts/isotopes";
import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { ISOTOPE_COLOURS } from "./lessonScript";
import { round3 } from "@/lib/round";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[Number(d)]);

/** A deterministic shuffle of 0..n-1, so the sample looks mixed but doesn't jump around between renders. */
const SHUFFLE = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100);

/** A nucleus drawn as packed protons (red) and neutrons (grey). */
function Nucleus({ protons, neutrons, size = 40 }: { protons: number; neutrons: number; size?: number }) {
  const total = protons + neutrons;
  const r = Math.max(1.6, Math.min(4, (size * 0.42) / Math.sqrt(total)));
  // Interleave protons and neutrons so neither clumps on one side.
  const kinds = Array.from({ length: total }, (_, i) => (Math.floor((i * protons) / total) !== Math.floor(((i + 1) * protons) / total) ? "p" : "n"));
  return (
    <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} width={size} height={size} aria-hidden="true">
      {kinds.map((k, i) => {
        const d = r * 1.05 * Math.sqrt(i + 0.5);
        const a = i * 2.39996;
        return <circle key={i} cx={round3(d * Math.cos(a))} cy={round3(d * Math.sin(a))} r={r} fill={k === "p" ? "#dc2626" : "#9a9ca3"} stroke="#0e0f11" strokeWidth={0.4} />;
      })}
    </svg>
  );
}

/** Particle view: 100 atoms of the sample coloured by isotope, and what makes each isotope different. */
export function IsotopeSample({ element, isotopes, highlight }: { element: ElementIsotopes; isotopes: Isotope[]; highlight: boolean }) {
  const counts = sampleCounts(
    isotopes.map((i) => i.abundance),
    100,
  );
  const kindOf: number[] = [];
  counts.forEach((c, k) => kindOf.push(...Array.from({ length: c }, () => k)));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-4">
        <svg viewBox="0 0 110 110" className="w-40 shrink-0" role="img" aria-label={`A sample of 100 ${element.name.toLowerCase()} atoms: ${counts.map((c, k) => `${c} of mass number ${isotopes[k].massNumber}`).join(", ")}`}>
          {SHUFFLE.map((slot, i) => (
            <motion.circle key={slot} cx={6 + (slot % 10) * 10.8} cy={6 + Math.floor(slot / 10) * 10.8} r={4.2} initial={false} animate={{ fill: ISOTOPE_COLOURS[kindOf[i]] ?? "#4b4e54" }} transition={{ duration: 0.4 }} />
          ))}
        </svg>
        <div className="space-y-2 text-xs">
          <p className="text-foreground-muted">100 atoms from the sample:</p>
          {isotopes.map((iso, k) => (
            <div key={iso.massNumber} className={`flex items-center gap-2 rounded-md p-1 ${highlight ? "bg-background/60" : ""}`}>
              <Nucleus protons={element.protons} neutrons={iso.massNumber - element.protons} />
              <div>
                <p>
                  <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: ISOTOPE_COLOURS[k] }} />
                  <strong>
                    {sup(iso.massNumber)}
                    {element.symbol}
                  </strong>{" "}
                  · {counts[k]} of 100
                </p>
                <p className="text-foreground-muted">
                  {element.protons} p + {iso.massNumber - element.protons} n · {iso.mass.toFixed(3)} u
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-foreground-muted">
        <span className="text-red-500">●</span> proton · <span className="text-neutral-400">●</span> neutron. Isotopes of an element have the same number of protons (that&apos;s what makes them {element.name.toLowerCase()}) but different numbers of neutrons.
      </p>
    </div>
  );
}

/**
 * Symbolic view: the weighted-average sum with live numbers, and the average
 * shown as the balance point of a lever loaded with each isotope's abundance.
 */
export function AverageWorking({ element, isotopes }: { element: ElementIsotopes; isotopes: Isotope[] }) {
  const avg = averageAtomicMass(isotopes);
  const masses = isotopes.map((i) => i.mass);
  const lo = Math.min(...masses) - 0.6;
  const hi = Math.max(...masses) + 0.6;
  const x = (m: number) => 30 + ((m - lo) / (hi - lo)) * 300;
  const total = isotopes.reduce((a, i) => a + i.abundance, 0);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <p className="font-mono text-sm">
          Ā = ({isotopes.map((i) => `${i.abundance.toFixed(2)} × ${i.mass.toFixed(3)}`).join(" + ")}) / {total.toFixed(0)}
        </p>
        <p className="font-mono text-2xl">
          = <span className="text-amber-400">{avg.toFixed(2)} u</span>
        </p>
        <p className="text-xs text-foreground-muted">
          Table value for {element.name.toLowerCase()}: {ATOMIC_MASS[element.symbol]} u. Each isotope counts in proportion to how common it is: a weighted average, not a plain one (plain average: {(masses.reduce((a, b) => a + b, 0) / masses.length).toFixed(2)} u).
        </p>
      </div>
      <svg viewBox="0 0 360 120" className="w-full" role="img" aria-label={`The average ${avg.toFixed(2)} u is the balance point of the isotopes weighted by abundance`}>
        <line x1={20} x2={340} y1={70} y2={70} stroke="#d0d1d4" strokeWidth={3} />
        {isotopes.map((iso, k) => {
          const h = Math.max(2, (iso.abundance / total) * 55);
          return (
            <g key={iso.massNumber}>
              <motion.rect x={x(iso.mass) - 14} width={28} initial={false} animate={{ y: 68 - h, height: h }} fill={ISOTOPE_COLOURS[k]} rx={2} />
              <text x={x(iso.mass)} y={90} fontSize={10} fill="#9a9ca3" textAnchor="middle">
                {iso.mass.toFixed(3)}
              </text>
            </g>
          );
        })}
        <motion.g initial={false} animate={{ x: x(avg) }} transition={{ type: "spring", stiffness: 120, damping: 18 }}>
          <path d="M0 72 L-9 88 L9 88 Z" fill="#fbbf24" />
          <text x={0} y={104} fontSize={11} fill="#fbbf24" textAnchor="middle" fontWeight={700}>
            {avg.toFixed(2)}
          </text>
        </motion.g>
        <text x={340} y={116} fontSize={9} fill="#6c6f76" textAnchor="end">
          the average is where the lever balances
        </text>
      </svg>
    </div>
  );
}
