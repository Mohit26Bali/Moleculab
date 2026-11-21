"use client";

import { round3 } from "@/lib/round";

/**
 * Liebig's combustion train: oxygen in, the sample burning over hot CuO, then
 * a U-tube of anhydrous CaCl₂ (catches the water) and bulbs of KOH solution
 * (catch the CO₂), each showing its gain in mass as `t` goes 0 → 1.
 */
export function CombustionTrain({ t, h2oG, co2G, sampleG }: { t: number; h2oG: number; co2G: number; sampleG: number }) {
  const burnt = Math.min(1, t * 1.15);
  const gas = t > 0.05 && t < 0.98;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 340 175" className="w-full max-w-lg" role="img" aria-label={`Combustion train: ${sampleG.toFixed(3)} g sample burning over CuO; CaCl₂ tube gains ${(h2oG * t).toFixed(3)} g of water, KOH bulbs gain ${(co2G * t).toFixed(3)} g of CO₂`}>
        {/* oxygen in */}
        <text x={4} y={66} fontSize={8} fill="#93c5fd">
          O₂ →
        </text>
        {/* combustion tube */}
        <rect x={24} y={56} width={150} height={20} rx={9} fill="#cfe3ff" fillOpacity={0.06} stroke="#9a9ca3" strokeWidth={1.2} />
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={92 + (i % 13) * 6} cy={i < 13 ? 62 : 70} r={2} fill="#3f3f46" stroke="#71717a" strokeWidth={0.4} />
        ))}
        <rect x={42} y={66} width={30} height={7} rx={2} fill="#a8a29e" opacity={0.6} />
        <rect x={45} y={round3(66 - 4 * (1 - burnt))} width={24} height={round3(4 * (1 - burnt) + 0.01)} fill="#fafaf9" />
        <text x={57} y={114} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          sample
        </text>
        <text x={130} y={114} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          hot CuO
        </text>
        {/* flames */}
        {t > 0 &&
          [60, 110, 150].map((x) => (
            <path key={x} d={`M${x - 6} 100 Q${x} ${round3(84 - 3 * Math.sin(t * 40 + x))} ${x + 6} 100 Z`} fill="#f97316" opacity={0.75} />
          ))}
        {/* gas flowing */}
        {gas && [0, 1, 2, 3].map((k) => <circle key={k} cx={round3(30 + ((t * 900 + k * 40) % 140))} cy={66} r={1.6} fill="#e5e7eb" opacity={0.7} />)}
        {/* U-tube CaCl2 */}
        <path d="M174 66 L196 66 L196 120 Q196 136 212 136 Q228 136 228 120 L228 66 L250 66" fill="none" stroke="#9a9ca3" strokeWidth={1.2} />
        <path d="M200 70 L200 120 Q200 132 212 132 Q224 132 224 120 L224 70" fill="none" stroke="#f5f5f4" strokeWidth={6} strokeOpacity={0.35} strokeDasharray="2 2" />
        <text x={212} y={150} fontSize={7.5} textAnchor="middle" fill="#ececec">
          anhydrous CaCl₂
        </text>
        <text x={212} y={161} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          catches H₂O
        </text>
        <text x={212} y={36} fontSize={9} textAnchor="middle" fill="#38bdf8" fontFamily="monospace">
          +{(h2oG * t).toFixed(3)} g
        </text>
        {/* KOH bulbs */}
        {[268, 290, 312].map((x) => (
          <circle key={x} cx={x} cy={round3(76 + (x === 290 ? 10 : 0))} r={10} fill="#a5f3fc" fillOpacity={0.15} stroke="#9a9ca3" strokeWidth={1.1} />
        ))}
        <line x1={250} y1={66} x2={258} y2={70} stroke="#9a9ca3" strokeWidth={1.2} />
        <line x1={322} y1={72} x2={336} y2={60} stroke="#9a9ca3" strokeWidth={1.2} />
        <text x={290} y={116} fontSize={7.5} textAnchor="middle" fill="#ececec">
          KOH solution
        </text>
        <text x={290} y={127} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          catches CO₂
        </text>
        <text x={290} y={36} fontSize={9} textAnchor="middle" fill="#a3e635" fontFamily="monospace">
          +{(co2G * t).toFixed(3)} g
        </text>
        <text x={100} y={36} fontSize={9} textAnchor="middle" fill="#ececec" fontFamily="monospace">
          sample {sampleG.toFixed(3)} g
        </text>
      </svg>
    </figure>
  );
}

/** Dumas: N₂ collected in an inverted graduated tube over KOH solution (which absorbs the CO₂). */
export function Nitrometer({ vML, t, maxML = 60 }: { vML: number; t: number; maxML?: number }) {
  const v = vML * t;
  const top = 20;
  const bottom = 150;
  const h = (bottom - top) * (v / maxML);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 220 175" className="w-full max-w-[14rem]" role="img" aria-label={`Nitrometer: ${v.toFixed(1)} mL of nitrogen collected over KOH solution`}>
        <rect x={80} y={top} width={36} height={bottom - top} fill="#a5f3fc" fillOpacity={0.15} />
        <rect x={80} y={top} width={36} height={round3(h)} fill="#111214" />
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <line x1={116} x2={122} y1={round3(top + ((bottom - top) * i * 10) / maxML)} y2={round3(top + ((bottom - top) * i * 10) / maxML)} stroke="#9a9ca3" />
            <text x={125} y={round3(top + ((bottom - top) * i * 10) / maxML + 3)} fontSize={7} fill="#9a9ca3">
              {i * 10}
            </text>
          </g>
        ))}
        <path d={`M80 ${top} L80 ${bottom} M116 ${top} L116 ${bottom} M78 ${top} L118 ${top}`} stroke="#9a9ca3" strokeWidth={1.3} fill="none" />
        <text x={98} y={round3(top + h / 2 + 3)} fontSize={8} textAnchor="middle" fill="#ececec">
          {v > 6 ? "N₂" : ""}
        </text>
        {t > 0 && t < 1 && [0, 1, 2].map((k) => <circle key={k} cx={98 + (k - 1) * 6} cy={round3(bottom - ((t * 500 + k * 30) % 90))} r={2} fill="none" stroke="#e5e7eb" strokeWidth={0.8} />)}
        <text x={40} y={90} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          KOH(aq)
        </text>
        <text x={98} y={168} fontSize={9} textAnchor="middle" fill="#a3e635" fontFamily="monospace">
          {v.toFixed(1)} mL
        </text>
      </svg>
    </figure>
  );
}
