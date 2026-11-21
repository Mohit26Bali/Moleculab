"use client";

import { COMPOUNDS, STEPS, compound, type Step } from "@/chem-engine/hydrocarbons/preparation";
import { round3 } from "@/lib/round";

/** Sodium ethanoate + soda lime heated in a test tube; methane collected over water, then lit. */
export function SodaLimeScene({ t }: { t: number }) {
  const gas = Math.min(1, t * 1.2);
  const lit = t > 0.8;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 180" className="w-full max-w-md" role="img" aria-label={`Sodium ethanoate and soda lime heated; methane collecting over water${lit ? ", and burning with a blue flame" : ""}`}>
        {/* tilted test tube */}
        <g transform="rotate(-12 80 100)">
          <rect x={30} y={88} width={110} height={24} rx={12} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
          <rect x={36} y={98} width={60} height={12} rx={6} fill="#e7e5e4" opacity={0.8} />
        </g>
        {t > 0 && <path d="M60 150 Q68 122 76 150 Z" fill="#f97316" opacity={0.85} />}
        <rect x={64} y={150} width={8} height={20} fill="#6c6f76" />
        <path d="M140 88 L230 88 L230 120" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={180} y={110} width={120} height={50} fill="#cfe3ff" fillOpacity={0.15} stroke="#9a9ca3" strokeWidth={1.2} />
        <rect x={210} y={50} width={44} height={90} fill="#cfe3ff" fillOpacity={0.15} />
        <rect x={210} y={50} width={44} height={round3(90 * gas * 0.85)} fill="#111214" />
        <path d="M210 140 L210 50 L254 50 L254 140" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        {gas > 0.3 && (
          <text x={232} y={round3(52 + 90 * gas * 0.42)} fontSize={9} textAnchor="middle" fill="#ececec">
            CH₄
          </text>
        )}
        {lit && <path d="M222 48 Q232 18 242 48 Z" fill="#60a5fa" opacity={0.85} />}
        <text x={85} y={176} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          CH₃COONa + soda lime, heated
        </text>
        <text x={240} y={176} fontSize={9} textAnchor="middle" fill="#9a9ca3">
          {lit ? "burns with a blue flame" : "collected over water"}
        </text>
      </svg>
    </figure>
  );
}

/** The route map: compounds as boxes, preparations as arrows; `path` is highlighted. */
export function RouteMap({ path = [], from, to }: { path?: Step[]; from?: string; to?: string }) {
  const onPath = new Set(path.map((s) => `${s.from}>${s.to}`));
  const W = 52;
  const H = 18;
  const edge = (s: Step) => {
    const a = compound(s.from);
    const b = compound(s.to);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy);
    const ux = dx / L;
    const uy = dy / L;
    const trim = (u: number, v: number) => Math.min(Math.abs(u) > 1e-6 ? (W + 4) / Math.abs(u) : 1e9, Math.abs(v) > 1e-6 ? (H + 4) / Math.abs(v) : 1e9);
    const t = trim(ux, uy);
    // offset two-way pairs so both arrows show
    const back = STEPS.some((x) => x.from === s.to && x.to === s.from);
    const off = back ? 4 : 0;
    return { x1: round3(a.x + ux * t - uy * off), y1: round3(a.y + uy * t + ux * off), x2: round3(b.x - ux * t - uy * off), y2: round3(b.y - uy * t + ux * off) };
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="-20 10 480 380" className="w-full max-w-lg" role="img" aria-label={`Map of preparations${path.length ? `: route ${[path[0].from, ...path.map((s) => s.to)].map((id) => compound(id).name).join(" → ")}` : ""}`}>
        <defs>
          <marker id="rm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#6c6f76" />
          </marker>
          <marker id="rm-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#f59e0b" />
          </marker>
        </defs>
        {STEPS.map((s) => {
          const hot = onPath.has(`${s.from}>${s.to}`);
          const e = edge(s);
          return <line key={`${s.from}>${s.to}`} {...e} stroke={hot ? "#f59e0b" : "#52525b"} strokeWidth={hot ? 2.4 : 1.1} markerEnd={`url(#${hot ? "rm-arrow-hot" : "rm-arrow"})`} />;
        })}
        {COMPOUNDS.map((c) => {
          const hot = c.id === from || c.id === to || path.some((s) => s.to === c.id);
          return (
            <g key={c.id}>
              <rect x={c.x - W} y={c.y - H} width={2 * W} height={2 * H} rx={6} fill="#18181b" stroke={hot ? "#f59e0b" : "#3f3f46"} strokeWidth={hot ? 1.8 : 1} />
              <text x={c.x} y={c.y - 2} fontSize={9.5} textAnchor="middle" fill="#ececec" fontWeight={600}>
                {c.formula}
              </text>
              <text x={c.x} y={c.y + 10} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
                {c.name}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
