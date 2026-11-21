"use client";

import { round3 } from "@/lib/round";

/**
 * Two bottles of C₂H₆O at room temperature. A: a liquid, a piece of sodium
 * fizzing in it (bubbles grow with `fizz`, 0–1). B: a gas in a sealed flask,
 * the sodium sitting unchanged. `names` reveals which is which.
 */
export function TwoBottles({ fizz, sodium, names = false }: { fizz: number; sodium: boolean; names?: boolean }) {
  const bubbles = sodium ? Math.round(fizz * 16) : 0;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 340 200" className="w-full max-w-md" role="img" aria-label={`Two bottles, both C2H6O. A: liquid, boils at 78 °C${sodium ? (fizz > 0.2 ? ", sodium fizzing" : ", sodium added") : ""}. B: a gas, boils at −24 °C${sodium ? ", sodium unchanged" : ""}.`}>
        {/* A: liquid in a tube */}
        <path d="M70 30 L70 150 Q70 166 86 166 L114 166 Q130 166 130 150 L130 30" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={71} y={80} width={58} height={85} rx={6} fill="#cfe3ff" fillOpacity={0.16} />
        {sodium && <rect x={93} y={86 + fizz * 4} width={14} height={8} rx={2} fill="#a8a29e" opacity={round3(1 - fizz * 0.6)} />}
        {Array.from({ length: bubbles }, (_, i) => (
          <circle key={i} cx={80 + ((i * 23) % 42)} cy={round3(160 - ((i * 37 + fizz * 300) % 76))} r={2 + (i % 3)} fill="none" stroke="#e5e7eb" strokeWidth={0.8} />
        ))}
        <text x={100} y={20} fontSize={11} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {names ? "ethanol" : "A"} · C₂H₆O
        </text>
        <text x={100} y={184} fontSize={9.5} textAnchor="middle" fill="#9a9ca3">
          liquid, bp 78 °C
        </text>
        {sodium && (
          <text x={100} y={196} fontSize={9.5} textAnchor="middle" fill={fizz > 0.2 ? "#4ade80" : "#9a9ca3"}>
            {fizz > 0.2 ? "fizzes: H₂ given off" : "sodium added"}
          </text>
        )}
        {/* B: gas in a sealed flask */}
        <circle cx={240} cy={120} r={44} fill="#cfe3ff" fillOpacity={0.05} stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={230} y={56} width={20} height={24} fill="#111214" stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={226} y={50} width={28} height={8} rx={2} fill="#6c6f76" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = i * 2.4 + fizz * 6;
          const r = 12 + ((i * 7) % 26);
          return <circle key={i} cx={round3(240 + r * Math.cos(a))} cy={round3(122 + r * Math.sin(a))} r={2.2} fill="#93c5fd" opacity={0.7} />;
        })}
        {sodium && <rect x={233} y={150} width={14} height={8} rx={2} fill="#a8a29e" />}
        <text x={240} y={20} fontSize={11} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {names ? "methoxymethane" : "B"} · C₂H₆O
        </text>
        <text x={240} y={184} fontSize={9.5} textAnchor="middle" fill="#9a9ca3">
          gas, bp −24 °C
        </text>
        {sodium && (
          <text x={240} y={196} fontSize={9.5} textAnchor="middle" fill="#9a9ca3">
            no reaction
          </text>
        )}
      </svg>
    </figure>
  );
}

/**
 * Methane in wedge-and-dash form: two bonds in the plane of the paper (plain
 * lines), one towards you (solid wedge), one away (hashed wedge).
 */
export function WedgeDash({ labels = true }: { labels?: boolean }) {
  const C = { x: 150, y: 95 };
  const ends = { up: { x: 150, y: 30 }, left: { x: 85, y: 125 }, wedge: { x: 205, y: 140 }, dash: { x: 215, y: 82 } };
  const perp = (a: { x: number; y: number }, b: { x: number; y: number }, w: number) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy);
    return { x: (-dy / L) * w, y: (dx / L) * w };
  };
  const pw = perp(C, ends.wedge, 6);
  const hashes = Array.from({ length: 7 }, (_, i) => {
    const t = 0.2 + (i / 6) * 0.72;
    const p = { x: C.x + (ends.dash.x - C.x) * t, y: C.y + (ends.dash.y - C.y) * t };
    const q = perp(C, ends.dash, 6 * t);
    return { x1: round3(p.x - q.x), y1: round3(p.y - q.y), x2: round3(p.x + q.x), y2: round3(p.y + q.y) };
  });
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 300 175" className="w-full max-w-xs" role="img" aria-label="Methane in wedge-and-dash form: two bonds in the plane of the paper, a solid wedge towards you, a hashed wedge away from you">
        <line x1={C.x} y1={C.y - 8} x2={ends.up.x} y2={ends.up.y + 8} stroke="#c4c4c8" strokeWidth={1.5} />
        <line x1={C.x - 7} y1={C.y + 4} x2={ends.left.x + 7} y2={ends.left.y - 4} stroke="#c4c4c8" strokeWidth={1.5} />
        <polygon points={`${C.x + 6},${C.y + 5} ${round3(ends.wedge.x - 6 + pw.x)},${round3(ends.wedge.y - 5 + pw.y)} ${round3(ends.wedge.x - 6 - pw.x)},${round3(ends.wedge.y - 5 - pw.y)}`} fill="#ececec" />
        {hashes.map((h, i) => (
          <line key={i} {...h} stroke="#c4c4c8" strokeWidth={1.3} />
        ))}
        <text x={C.x} y={C.y + 5} fontSize={15} fontWeight={700} textAnchor="middle" fill="#ececec">
          C
        </text>
        {Object.values(ends).map((e, i) => (
          <text key={i} x={e.x} y={e.y + 5} fontSize={13} textAnchor="middle" fill="#9a9ca3">
            H
          </text>
        ))}
        {labels && (
          <g fontSize={9} fill="#fbbf24">
            <text x={232} y={150}>towards you</text>
            <text x={232} y={80}>away from you</text>
            <text x={30} y={140}>in the plane</text>
            <text x={158} y={40}>in the plane</text>
          </g>
        )}
      </svg>
    </figure>
  );
}
