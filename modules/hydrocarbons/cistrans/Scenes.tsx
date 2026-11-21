"use client";

import { round3 } from "@/lib/round";

const COLOUR = (label: string) => (label === "H" ? "#9a9ca3" : /Cl|Br|I|F/.test(label) ? "#4ade80" : /O/.test(label) ? "#f87171" : "#ececec");

/**
 * A C=C drawn flat with its four groups at 120°: `left` and `right` give
 * [top, bottom] for each carbon. `dipoles` draws a bond-dipole arrow on
 * each non-H group; `ring` circles two groups (e.g. the COOH pair).
 */
export function AlkeneDrawing({ left, right, caption, dipoles = false, ring, size = 220, rotate = 0 }: { left: [string, string]; right: [string, string]; caption?: string; dipoles?: boolean; ring?: "top" | "none"; size?: number; rotate?: number }) {
  const A = { x: 95, y: 80 };
  const B = { x: 145, y: 80 };
  const arm = (c: { x: number; y: number }, deg: number, r: number) => ({ x: round3(c.x + r * Math.cos((deg * Math.PI) / 180)), y: round3(c.y - r * Math.sin((deg * Math.PI) / 180)) });
  const slots: { c: { x: number; y: number }; deg: number; label: string; spin: number }[] = [
    { c: A, deg: 120, label: left[0], spin: 0 },
    { c: A, deg: 240, label: left[1], spin: 0 },
    { c: B, deg: 60 + rotate, label: right[0], spin: rotate },
    { c: B, deg: 300 + rotate, label: right[1], spin: rotate },
  ];
  const piBroken = Math.abs(rotate) > 20 && Math.abs(rotate) < 160;
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="28 14 184 132" style={{ width: size, maxWidth: "100%" }} role="img" aria-label={`${caption ?? "Alkene"}: ${left[0]} and ${left[1]} on one carbon, ${right[0]} and ${right[1]} on the other${piBroken ? "; twisted, π bond broken" : ""}`}>
        <line x1={A.x + 6} y1={A.y} x2={B.x - 6} y2={B.y} stroke="#c4c4c8" strokeWidth={1.8} />
        <line x1={A.x + 8} y1={A.y - 5} x2={B.x - 8} y2={B.y - 5} stroke={piBroken ? "#f87171" : "#c4c4c8"} strokeWidth={1.8} strokeDasharray={piBroken ? "3 3" : undefined} />
        <text x={A.x} y={A.y + 4} fontSize={11} textAnchor="middle" fill="#ececec" fontWeight={700}>
          C
        </text>
        <text x={B.x} y={B.y + 4} fontSize={11} textAnchor="middle" fill="#ececec" fontWeight={700}>
          C
        </text>
        {ring === "top" && <ellipse cx={120} cy={round3(arm(A, 120, 46).y)} rx={70} ry={16} fill="none" stroke="#f59e0b" strokeDasharray="4 3" />}
        {slots.map((s, i) => {
          const p = arm(s.c, s.deg, 10);
          const q = arm(s.c, s.deg, 30);
          const t = arm(s.c, s.deg, 46);
          return (
            <g key={i}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#c4c4c8" strokeWidth={1.6} />
              <text x={t.x} y={t.y + 4} fontSize={12} fontWeight={600} textAnchor="middle" fill={COLOUR(s.label)}>
                {s.label}
              </text>
              {dipoles && s.label !== "H" && (
                <line x1={arm(s.c, s.deg, 14).x} y1={arm(s.c, s.deg, 14).y} x2={arm(s.c, s.deg, 28).x} y2={arm(s.c, s.deg, 28).y} stroke="#f59e0b" strokeWidth={3} markerEnd="url(#ct-dip)" />
              )}
            </g>
          );
        })}
        <defs>
          <marker id="ct-dip" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#f59e0b" />
          </marker>
        </defs>
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}

/** Melting-point tubes: each solid turns to liquid once T passes its melting point. */
export function MeltScene({ tC, items }: { tC: number; items: { label: string; mpC: number }[] }) {
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 260 170" className="w-full max-w-sm" role="img" aria-label={`Heating to ${Math.round(tC)} °C: ${items.map((i) => `${i.label} ${tC >= i.mpC ? "melted" : "solid"}`).join(", ")}`}>
        <rect x={20} y={20} width={10} height={130} rx={5} fill="none" stroke="#9a9ca3" />
        <rect x={22} y={round3(148 - (Math.min(300, tC) / 300) * 126)} width={6} height={round3((Math.min(300, tC) / 300) * 126)} rx={3} fill="#ef4444" />
        <text x={36} y={round3(150 - (Math.min(300, tC) / 300) * 126)} fontSize={9} fill="#fca5a5">
          {Math.round(tC)} °C
        </text>
        {items.map((it, i) => {
          const x = 110 + i * 80;
          const molten = tC >= it.mpC;
          return (
            <g key={it.label}>
              <rect x={x} y={30} width={14} height={100} rx={7} fill="none" stroke="#9a9ca3" />
              <rect x={x + 2} y={100} width={10} height={28} rx={4} fill={molten ? "#cfe3ff" : "#f5f5f4"} opacity={molten ? 0.35 : 0.95} style={{ transition: "all 500ms" }} />
              <text x={x + 7} y={146} fontSize={9} textAnchor="middle" fill="#ececec">
                {it.label}
              </text>
              <text x={x + 7} y={158} fontSize={8} textAnchor="middle" fill={molten ? "#38bdf8" : "#9a9ca3"}>
                {molten ? `melted (${it.mpC} °C)` : "solid"}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
