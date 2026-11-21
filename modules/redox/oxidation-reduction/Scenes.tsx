"use client";

import { round3 } from "@/lib/round";

/**
 * Hydrogen passed over heated copper(II) oxide in a horizontal tube: the
 * black powder turns pink-brown (copper) and water condenses at the cool end.
 */
export function CuOTube({ t }: { t: number }) {
  const mix = Math.min(1, t * 1.2);
  const r = Math.round(23 + (180 - 23) * mix);
  const g = Math.round(23 + (83 - 23) * mix);
  const b = Math.round(23 + (9 - 23) * mix);
  const powder = `rgb(${r},${g},${b})`;
  const drops = Math.round(6 * Math.max(0, t - 0.2));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 150" className="w-full max-w-md" role="img" aria-label={`Hydrogen over hot copper oxide: ${t > 0.6 ? "the black powder has turned pink-brown, and water droplets form at the cool end" : t > 0 ? "the powder is changing colour" : "black copper oxide powder in a tube"}`}>
        <rect x={40} y={50} width={240} height={30} rx={15} fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <ellipse cx={150} cy={74} rx={50} ry={6} fill={powder} />
        <path d="M6 65 L40 65" stroke="#93c5fd" strokeWidth={2} markerEnd="url(#h2arrow)" />
        <defs>
          <marker id="h2arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#93c5fd" />
          </marker>
        </defs>
        <text x={8} y={58} fontSize={8} fill="#93c5fd">
          H₂ in
        </text>
        {t > 0 && (
          <g>
            <path d="M138 128 Q150 100 162 128 Z" fill="#60a5fa" opacity={0.85} />
            <path d="M143 128 Q150 110 157 128 Z" fill="#fde68a" opacity={0.9} />
          </g>
        )}
        <rect x={140} y={128} width={20} height={14} fill="#6c6f76" />
        {Array.from({ length: drops }, (_, i) => (
          <circle key={i} cx={round3(240 + i * 6)} cy={round3(56 + (i % 2) * 4)} r={1.8} fill="#bfdbfe" />
        ))}
        <text x={250} y={44} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {drops > 0 ? "water droplets" : "cool end"}
        </text>
        <text x={150} y={100} fontSize={8.5} textAnchor="middle" fill="#ececec">
          {t <= 0 ? "black CuO" : t < 0.8 ? "black → pink-brown" : "pink-brown copper"}
        </text>
      </svg>
    </figure>
  );
}

/**
 * Electrons passing from a donor to an acceptor: two particles, `electrons`
 * yellow dots crossing as t runs, and the charges (or oxidation numbers) after.
 */
export function ElectronHop({ donor, acceptor, electrons, t, caption }: { donor: { before: string; after: string }; acceptor: { before: string; after: string }; electrons: number; t: number; caption?: string }) {
  const crossing = Math.min(1, Math.max(0, (t - 0.15) / 0.6));
  const after = t >= 0.8;
  const dots = Array.from({ length: electrons }, (_, i) => {
    const x = 92 + (228 - 92) * crossing;
    const y = 70 + (i - (electrons - 1) / 2) * 10;
    return { x: round3(x), y: round3(y) };
  });
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 140" className="w-full max-w-md" role="img" aria-label={`${electrons} electrons pass from ${donor.before} to ${acceptor.before}${after ? `, giving ${donor.after} and ${acceptor.after}` : ""}`}>
        <circle cx={60} cy={70} r={after ? 22 : 30} fill="#9ca3af" fillOpacity={0.35} stroke="#ececec" />
        <text x={60} y={74} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {after ? donor.after : donor.before}
        </text>
        <circle cx={260} cy={70} r={after ? 30 : 22} fill="#38bdf8" fillOpacity={0.25} stroke="#ececec" />
        <text x={260} y={74} fontSize={12} textAnchor="middle" fill="#ececec" fontWeight={700}>
          {after ? acceptor.after : acceptor.before}
        </text>
        {t > 0.1 && !after && dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={4} fill="#facc15" />)}
        {t > 0.1 && (
          <text x={160} y={40} fontSize={9} textAnchor="middle" fill="#facc15">
            {electrons} e⁻ →
          </text>
        )}
        <text x={60} y={122} fontSize={8.5} textAnchor="middle" fill="#fb923c">
          loses e⁻: oxidised
        </text>
        <text x={260} y={122} fontSize={8.5} textAnchor="middle" fill="#38bdf8">
          gains e⁻: reduced
        </text>
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
