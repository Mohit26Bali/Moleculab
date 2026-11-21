"use client";

import { CH_ACIDS } from "@/chem-engine/hydrocarbons/alkyne";
import { round3 } from "@/lib/round";

/**
 * Calcium carbide dropped into water in a flask; the gas bubbles across into
 * an inverted gas jar over water, which fills as `t` goes 0 → 1.
 */
export function CarbideScene({ t }: { t: number }) {
  const lump = Math.max(0, 1 - t * 0.9);
  const gas = Math.min(1, t * 1.15);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 180" className="w-full max-w-md" role="img" aria-label={`Calcium carbide in water: ${t > 0.1 ? "fizzing, ethyne collecting in the gas jar" : "not yet added"}; jar ${Math.round(gas * 100)} % full of gas`}>
        {/* flask */}
        <path d="M60 40 L60 70 L30 150 Q28 160 40 160 L120 160 Q132 160 130 150 L100 70 L100 40" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <path d="M45 115 L115 115 L130 150 Q132 160 120 160 L40 160 Q28 160 30 150 Z" fill="#cfe3ff" fillOpacity={0.15} />
        {t > 0 && <rect x={round3(72 + (1 - lump) * 6)} y={round3(148 - 10 * lump)} width={round3(16 * lump + 0.1)} height={round3(10 * lump + 0.1)} rx={2} fill="#57534e" />}
        {t > 0.05 &&
          t < 0.98 &&
          [0, 1, 2, 3, 4].map((k) => <circle key={k} cx={70 + k * 6} cy={round3(150 - ((t * 400 + k * 23) % 35))} r={2} fill="none" stroke="#e5e7eb" strokeWidth={0.8} />)}
        {/* delivery tube */}
        <path d="M80 40 L80 20 L230 20 L230 120" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        {/* trough and jar */}
        <rect x={180} y={110} width={120} height={50} fill="#cfe3ff" fillOpacity={0.15} stroke="#9a9ca3" strokeWidth={1.2} />
        <rect x={210} y={50} width={44} height={90} fill="#cfe3ff" fillOpacity={0.15} />
        <rect x={210} y={50} width={44} height={round3(90 * gas * 0.85)} fill="#111214" />
        <path d="M210 140 L210 50 L254 50 L254 140" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        {gas > 0.2 && (
          <text x={232} y={round3(52 + 90 * gas * 0.42)} fontSize={9} textAnchor="middle" fill="#ececec">
            C₂H₂
          </text>
        )}
        <text x={80} y={176} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          CaC₂ + water
        </text>
        <text x={240} y={176} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          collected over water
        </text>
      </svg>
    </figure>
  );
}

/** Two flames: methane (clean, blue) and ethyne (bright, smoky). */
export function Flames({ t }: { t: number }) {
  const smoke = Math.min(1, t * 1.5);
  const flame = (x: number, sooty: boolean, label: string) => (
    <g>
      <rect x={x - 5} y={120} width={10} height={30} fill="#6c6f76" />
      {t > 0 && (
        <>
          <path d={`M${x - 14} 120 Q${x} ${sooty ? 40 : 70} ${x + 14} 120 Z`} fill={sooty ? "#fbbf24" : "#60a5fa"} opacity={0.85} />
          <path d={`M${x - 6} 120 Q${x} ${sooty ? 75 : 90} ${x + 6} 120 Z`} fill={sooty ? "#fef3c7" : "#bfdbfe"} opacity={0.9} />
        </>
      )}
      {sooty &&
        t > 0.2 &&
        [0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={round3(x - 8 + ((k * 7) % 18) + Math.sin(t * 9 + k) * 4)} cy={round3(74 - k * 7 - smoke * 8)} r={round3(4 + k * 1.2)} fill="#27272a" opacity={round3(0.75 * smoke)} />)}
      <text x={x} y={166} fontSize={9} textAnchor="middle" fill="#ececec">
        {label}
      </text>
    </g>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 260 175" className="w-full max-w-sm" role="img" aria-label={`Flames: methane burns clean and blue; ethyne ${t > 0.2 ? "burns bright yellow with black smoke" : "unlit"}`}>
        {flame(75, false, "methane, CH₄")}
        {flame(185, true, "ethyne, C₂H₂")}
      </svg>
    </figure>
  );
}

/** pKa of the C–H bond against the s character of the carbon's hybrid. */
export function AcidityBars({ upTo = 3 }: { upTo?: number }) {
  const L = 92;
  const W = 300 - L - 40;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 300 110" className="w-full max-w-md" role="img" aria-label={`C–H acidity: ${CH_ACIDS.map((a) => `${a.name} ${a.hybrid} ${a.sChar}% s, pKa ${a.pKa}`).join("; ")}`}>
        {CH_ACIDS.slice(0, upTo).map((a, i) => {
          const y = 10 + i * 30;
          return (
            <g key={a.name}>
              <text x={L - 4} y={y + 10} fontSize={8.5} textAnchor="end" fill="#ececec">
                {a.name} ({a.hybrid}, {a.sChar}% s)
              </text>
              <rect x={L} y={y} width={round3((W * a.pKa) / 50)} height={13} rx={2} fill={a.pKa < 30 ? "#4ade80" : "#9a9ca3"} opacity={0.8} />
              <text x={round3(L + (W * a.pKa) / 50 + 4)} y={y + 10} fontSize={8.5} fill="#ececec">
                pKa {a.pKa}
              </text>
            </g>
          );
        })}
        <text x={L} y={104} fontSize={7.5} fill="#9a9ca3">
          shorter bar = stronger acid
        </text>
      </svg>
    </figure>
  );
}
