"use client";

import { BOND_PM, H_HYDROGENATION, huckel, type Ring, type Verdict } from "@/chem-engine/hydrocarbons/aromaticity";
import { round3 } from "@/lib/round";

const VERDICT_COLOUR: Record<Verdict, string> = { aromatic: "#4ade80", antiaromatic: "#f87171", "non-aromatic": "#9a9ca3" };

/**
 * Enthalpies of hydrogenation to cyclohexane (the zero line): cyclohexene,
 * benzene, and the hypothetical Kekulé cyclohexatriene. `stage` 0–3 reveals
 * them in turn; at 3 the resonance-energy gap is drawn.
 */
export function HydrogenationLadder({ stage }: { stage: number }) {
  const L = 60;
  const B = 175;
  const Y = (h: number) => round3(B + h * 0.42);
  const level = (h: number, x: number, label: string, colour: string, dashed = false) => (
    <g>
      <line x1={x} x2={x + 70} y1={Y(h)} y2={Y(h)} stroke={colour} strokeWidth={2.2} strokeDasharray={dashed ? "5 3" : undefined} />
      <line x1={x + 35} x2={x + 35} y1={Y(h) + 3} y2={B - 3} stroke={colour} strokeWidth={1} opacity={0.6} markerEnd="url(#hl-arrow)" />
      <text x={x + 35} y={Y(h) - 14} fontSize={8} textAnchor="middle" fill="#ececec">
        {label}
      </text>
      <text x={x + 35} y={Y(h) - 4} fontSize={8} textAnchor="middle" fill={colour}>
        {h} kJ mol⁻¹
      </text>
    </g>
  );
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 330 200" className="w-full max-w-md" role="img" aria-label={`Enthalpy of hydrogenation: cyclohexene ${H_HYDROGENATION.cyclohexene}, benzene ${H_HYDROGENATION.benzene}${stage >= 2 ? `, Kekulé structure expected ${3 * H_HYDROGENATION.cyclohexene}` : ""} kJ/mol${stage >= 3 ? `; resonance energy ${3 * H_HYDROGENATION.cyclohexene - H_HYDROGENATION.benzene} kJ/mol` : ""}`}>
        <defs>
          <marker id="hl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#9a9ca3" />
          </marker>
        </defs>
        <line x1={20} x2={320} y1={B} y2={B} stroke="#6c6f76" />
        <text x={22} y={B + 12} fontSize={8} fill="#9a9ca3">
          cyclohexane (all add H₂ to reach it)
        </text>
        {stage >= 0 && level(H_HYDROGENATION.cyclohexene, L - 30, "cyclohexene + H₂", "#38bdf8")}
        {stage >= 1 && level(H_HYDROGENATION.benzene, L + 60, "benzene + 3H₂", "#4ade80")}
        {stage >= 2 && level(3 * H_HYDROGENATION.cyclohexene, L + 160, "Kekulé (3 C=C) + 3H₂", "#f59e0b", true)}
        {stage >= 3 && (
          <g>
            <line x1={L + 130} x2={L + 230} y1={Y(H_HYDROGENATION.benzene)} y2={Y(H_HYDROGENATION.benzene)} stroke="#4ade80" strokeDasharray="2 2" />
            <line x1={L + 245} x2={L + 245} y1={Y(3 * H_HYDROGENATION.cyclohexene)} y2={Y(H_HYDROGENATION.benzene)} stroke="#f87171" strokeWidth={2} markerEnd="url(#hl-arrow)" markerStart="url(#hl-arrow)" />
            <text x={L + 250} y={round3((Y(3 * H_HYDROGENATION.cyclohexene) + Y(H_HYDROGENATION.benzene)) / 2)} fontSize={9} fill="#f87171">
              152
            </text>
          </g>
        )}
        <text x={316} y={B + 12} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
          higher = more energy released
        </text>
      </svg>
    </figure>
  );
}

/**
 * A ring with `size` atoms, `piBonds` double bonds drawn on alternate edges,
 * a charge or heteroatom label, and (when `judge`) Hückel's verdict.
 */
export function RingCard({ ring, title, hetero, judge = true, size = 120 }: { ring: Ring; title: string; hetero?: string; judge?: boolean; size?: number }) {
  const n = ring.size;
  const C = { x: 60, y: 58 };
  const R = 34;
  const v = (k: number) => {
    const a = ((90 - (360 / n) * k) * Math.PI) / 180;
    return { x: round3(C.x + R * Math.cos(a)), y: round3(C.y - R * Math.sin(a)) };
  };
  const r = huckel(ring);
  // double bonds on edges 0, 2, 4 … starting after the special atom (vertex n/2, the bottom)
  const special = Math.floor(n / 2);
  const edges = Array.from({ length: n }, (_, k) => k);
  const doubles = new Set<number>();
  // with a special atom (heteroatom, charge, CH₂) the double bonds start after it, not on it
  const first = 2 * ring.piBonds < n ? special + 1 : special;
  for (let i = 0, e = first; i < ring.piBonds; i++, e += 2) doubles.add(e % n);
  const sp3 = !r.fullyConjugated && !ring.charge && !ring.heteroLonePair;
  const s = v(special);
  return (
    <div className="flex flex-col items-center rounded-lg border border-panel-border p-1" style={{ width: size }}>
      <svg viewBox="0 0 120 112" className="w-full" role="img" aria-label={`${title}: ${r.piElectrons} π electrons${judge ? `, ${r.verdict}` : ""}`}>
        {edges.map((k) => {
          const a = v(k);
          const b = v((k + 1) % n);
          const ip = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const toC = { x: C.x - ip.x, y: C.y - ip.y };
          const L = Math.hypot(toC.x, toC.y);
          const off = { x: (toC.x / L) * 5, y: (toC.y / L) * 5 };
          const shrink = 0.18;
          return (
            <g key={k}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c4c4c8" strokeWidth={1.5} />
              {doubles.has(k) && <line x1={round3(a.x + (b.x - a.x) * shrink + off.x)} y1={round3(a.y + (b.y - a.y) * shrink + off.y)} x2={round3(b.x - (b.x - a.x) * shrink + off.x)} y2={round3(b.y - (b.y - a.y) * shrink + off.y)} stroke="#c4c4c8" strokeWidth={1.5} />}
            </g>
          );
        })}
        {hetero && (
          <g>
            <circle cx={s.x} cy={s.y} r={8} fill="#18181b" />
            <text x={s.x} y={s.y + 4} fontSize={10} fontWeight={700} textAnchor="middle" fill="#60a5fa">
              {hetero}
            </text>
          </g>
        )}
        {ring.charge !== 0 && (
          <text x={s.x} y={s.y + 15} fontSize={13} fontWeight={700} textAnchor="middle" fill={ring.charge > 0 ? "#f87171" : "#60a5fa"}>
            {ring.charge > 0 ? "+" : "−"}
          </text>
        )}
        {sp3 && (
          <text x={s.x} y={s.y + 14} fontSize={8} textAnchor="middle" fill="#fbbf24">
            CH₂
          </text>
        )}
        {!ring.planar && (
          <text x={C.x} y={C.y + 3} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            tub-shaped
          </text>
        )}
      </svg>
      <span className="text-center text-[11px] font-semibold">{title}</span>
      <span className="text-[10px] text-foreground-muted">{r.piElectrons} π electrons</span>
      {judge && (
        <span className="text-[10px] font-semibold" style={{ color: VERDICT_COLOUR[r.verdict] }}>
          {r.verdict}
        </span>
      )}
    </div>
  );
}

/** Benzene's bonds: Kekulé's alternating 154 / 134 pm against the measured 139 pm all round. */
export function BondLengths({ real }: { real: boolean }) {
  const C = { x: 100, y: 95 };
  const R = 52;
  const v = (k: number) => {
    const a = ((90 - 60 * k) * Math.PI) / 180;
    return { x: round3(C.x + R * Math.cos(a)), y: round3(C.y - R * Math.sin(a)) };
  };
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 190" className="w-full max-w-[13rem]" role="img" aria-label={real ? "Benzene: all six C–C bonds 139 pm, π electrons delocalised" : "Kekulé structure: alternating 154 pm single and 134 pm double bonds"}>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const a = v(k);
          const b = v((k + 1) % 6);
          const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const out = { x: (m.x - C.x) * 0.38, y: (m.y - C.y) * 0.38 };
          const dbl = !real && k % 2 === 0;
          const inn = { x: (C.x - m.x) * 0.12, y: (C.y - m.y) * 0.12 };
          return (
            <g key={k}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c4c4c8" strokeWidth={1.6} />
              {dbl && <line x1={round3(a.x + inn.x + (b.x - a.x) * 0.15)} y1={round3(a.y + inn.y + (b.y - a.y) * 0.15)} x2={round3(b.x + inn.x - (b.x - a.x) * 0.15)} y2={round3(b.y + inn.y - (b.y - a.y) * 0.15)} stroke="#c4c4c8" strokeWidth={1.6} />}
              <text x={round3(m.x + out.x)} y={round3(m.y + out.y + 3)} fontSize={9} textAnchor="middle" fill={real ? "#4ade80" : dbl ? "#f59e0b" : "#38bdf8"}>
                {real ? BOND_PM.benzene : dbl ? BOND_PM.double : BOND_PM.single}
              </text>
            </g>
          );
        })}
        {real && <circle cx={C.x} cy={C.y} r={R * 0.58} fill="none" stroke="#c4c4c8" strokeWidth={1.4} />}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">{real ? "measured: all 139 pm" : "Kekulé: 154 and 134 pm"}</figcaption>
    </figure>
  );
}
