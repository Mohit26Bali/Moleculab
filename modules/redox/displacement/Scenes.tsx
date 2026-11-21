"use client";

import { couple, willDisplace } from "@/chem-engine/redox/electrode";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

const f = formatFormula;
const COLOURLESS = "#cfe3ff";

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Solution colour between two ion colours (null = colourless), with its opacity. */
export function blendSolution(a: string | null, b: string | null, t: number) {
  const ca = hexToRgb(a ?? COLOURLESS);
  const cb = hexToRgb(b ?? COLOURLESS);
  const oa = a ? 0.55 : 0.12;
  const ob = b ? 0.55 : 0.12;
  const rgb = ca.map((v, k) => Math.round(v + (cb[k] - v) * t));
  return { colour: `rgb(${rgb.join(",")})`, opacity: round3(oa + (ob - oa) * t) };
}

/**
 * A spotting tile: each row a metal strip, each column a salt solution.
 * `progress(r, c)` (0–1) is how far each well has gone; wells that react
 * coat their strip with the deposited metal and shift the solution colour.
 */
export function MetalTile({ metals, ions, progress, caption }: { metals: string[]; ions: string[]; progress: (r: number, c: number) => number; caption?: string }) {
  const left = 40;
  const top = 26;
  const cell = 52;
  const W = left + ions.length * cell + 6;
  const H = top + metals.length * cell + 4;
  const results = metals.map((m, r) => ions.map((i, c) => ({ m, i, same: m === i, reacts: willDisplace(m, i), p: progress(r, c) })));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: Math.min(448, W * 1.7) }} role="img" aria-label={`${caption ?? "Spotting tile"}: ${results.flat().filter((x) => !x.same && x.p > 0).map((x) => `${x.m} in ${couple(x.i).salt}: ${x.reacts ? "reacts" : "no change"}`).join("; ")}`}>
        {ions.map((i, c) => (
          <text key={i} x={left + c * cell + cell / 2} y={14} fontSize={8.5} textAnchor="middle" fill="#ececec" fontWeight={600}>
            {f(couple(i).salt)}
          </text>
        ))}
        {metals.map((m, r) => (
          <text key={m} x={6} y={top + r * cell + cell / 2 + 3} fontSize={9} fill="#ececec" fontWeight={700}>
            {m}
          </text>
        ))}
        {results.flat().map((x, k) => {
          const r = Math.floor(k / ions.length);
          const c = k % ions.length;
          const cx = left + c * cell + cell / 2;
          const cy = top + r * cell + cell / 2;
          const metal = couple(x.m);
          const ion = couple(x.i);
          if (x.same) {
            return (
              <g key={k} opacity={0.3}>
                <circle cx={cx} cy={cy} r={20} fill="none" stroke="#6c6f76" />
                <text x={cx} y={cy + 3} fontSize={9} textAnchor="middle" fill="#9a9ca3">
                  —
                </text>
              </g>
            );
          }
          const shift = x.reacts ? x.p : 0;
          const sol = blendSolution(ion.ionColour, metal.ionColour, shift * 0.8);
          return (
            <g key={k}>
              <circle cx={cx} cy={cy} r={20} fill={sol.colour} fillOpacity={sol.opacity} stroke="#9a9ca3" strokeWidth={1} />
              <rect x={cx - 3.5} y={cy - 15} width={7} height={30} rx={1.5} fill={metal.metalColour} />
              {x.reacts && <rect x={cx - 4.5} y={round3(cy + 15 - 30 * Math.min(1, x.p * 1.2))} width={9} height={round3(30 * Math.min(1, x.p * 1.2))} rx={2} fill={ion.depositColour} fillOpacity={0.9} />}
              {x.p >= 1 && (
                <text x={cx + 13} y={cy - 12} fontSize={8} fill={x.reacts ? "#4ade80" : "#6c6f76"}>
                  {x.reacts ? "✓" : "✗"}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}

/** A coil of copper wire in silver nitrate: silver crystals branch out and the solution turns blue as t rises. */
export function SilverTree({ t }: { t: number }) {
  const sol = blendSolution(null, couple("Cu").ionColour, Math.min(1, t * 1.1));
  const coil = Array.from({ length: 9 }, (_, i) => `${i % 2 ? 136 : 184} ${46 + i * 12}`).join(" L");
  const spots = Array.from({ length: 9 }, (_, i) => ({ x: i % 2 ? 136 : 184, y: 46 + i * 12, dir: i % 2 ? -1 : 1 }));
  const len = 26 * Math.min(1, t * 1.2);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-sm" role="img" aria-label={`Copper coil in silver nitrate: ${t > 0.2 ? "silver crystals growing, solution turning blue" : "clean copper, colourless solution"}`}>
        <rect x={94} y={34} width={132} height={116} fill={sol.colour} fillOpacity={sol.opacity} />
        <path d="M90 22 L94 150 Q94 156 100 156 L220 156 Q226 156 226 150 L230 22" fill="none" stroke="#9a9ca3" strokeWidth={1.6} />
        <line x1={160} x2={160} y1={8} y2={46} stroke="#d97706" strokeWidth={2.4} />
        <path d={`M160 46 L${coil}`} fill="none" stroke="#d97706" strokeWidth={2.4} strokeLinejoin="round" />
        {len > 0.5 &&
          spots.map((s, i) => {
            const tilt = ((i * 37) % 9) - 4;
            const x2 = round3(s.x + s.dir * len);
            const y2 = round3(s.y + tilt);
            const twigs = [0.3, 0.5, 0.7, 0.9];
            return (
              <g key={i} stroke="#e5e7eb" strokeWidth={1} strokeLinecap="round">
                <line x1={s.x} y1={s.y} x2={x2} y2={y2} />
                {twigs.map((f, j) => {
                  const bx = s.x + s.dir * len * f;
                  const by = s.y + tilt * f;
                  const tl = len * 0.28 * (1 - f * 0.5);
                  const up = j % 2 ? 1 : -1;
                  return <line key={j} x1={round3(bx)} y1={round3(by)} x2={round3(bx + s.dir * tl * 0.6)} y2={round3(by + up * tl)} />;
                })}
                <circle cx={x2} cy={y2} r={1.4} fill="#f5f5f5" stroke="none" />
              </g>
            );
          })}
        <text x={160} y={168} fontSize={9} textAnchor="middle" fill="#ececec">
          copper in silver nitrate{t > 0.5 ? ": silver crystals, blue solution" : ""}
        </text>
      </svg>
    </figure>
  );
}

/**
 * A metal surface (left) and ions in solution (right). Where the transfer
 * goes, each ion drifts to the surface, an electron hops across, the ion
 * deposits as metal and a surface atom leaves as an ion. Where it doesn't,
 * the ions bump the surface and drift away unchanged.
 */
export function ElectronTransfer({ metalId, ionId, t }: { metalId: string; ionId: string; t: number }) {
  const m = couple(metalId);
  const n = couple(ionId);
  const reacts = willDisplace(metalId, ionId);
  const rows = [0, 1, 2, 3, 4];
  const y = (k: number) => 28 + k * 26;
  const pk = (k: number) => Math.min(1, Math.max(0, t * 6 - k));
  // Electrons each ion takes ÷ electrons each metal atom gives: Cu + 2Ag⁺ means one Cu leaves per two Ag deposited.
  const ratio = n.n / m.n;
  const leaves = (k: number) => Math.floor((k + 1) * ratio + 1e-9) > Math.floor(k * ratio + 1e-9);
  const eLabel = n.n === 1 ? "e⁻" : `${n.n}e⁻`;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 170" className="w-full max-w-md" role="img" aria-label={`${m.name} surface in ${n.name} ions: ${reacts ? "electrons move from metal atoms to the ions" : "no electrons move"}`}>
        <rect x={10} y={14} width={62} height={134} fill={m.metalColour} fillOpacity={0.35} />
        <text x={40} y={162} fontSize={8} textAnchor="middle" fill="#ececec">
          {m.name}
        </text>
        <text x={240} y={162} fontSize={8} textAnchor="middle" fill="#ececec">
          solution of {f(n.ion)}
        </text>
        {rows.map((k) => {
          const p = pk(k);
          const yy = y(k);
          if (!reacts) {
            const bump = Math.sin(Math.min(1, p) * Math.PI);
            const ix = round3(240 - 120 * bump);
            return (
              <g key={k}>
                <circle cx={78} cy={yy} r={9} fill={m.metalColour} stroke="#6c6f76" />
                <text x={78} y={yy + 3} fontSize={7} textAnchor="middle" fill="#0f0f10">
                  {m.metal}
                </text>
                <circle cx={ix} cy={yy} r={9} fill={n.ionColour ?? "#9ca3af"} fillOpacity={0.8} />
                <text x={ix} y={yy + 3} fontSize={6.5} textAnchor="middle" fill="#0f0f10">
                  {f(n.ion)}
                </text>
              </g>
            );
          }
          const ionX = p < 0.4 ? 240 - 140 * (p / 0.4) : 100;
          const atomX = p < 0.6 || !leaves(k) ? 78 : 78 + 160 * ((p - 0.6) / 0.4);
          const eX = 78 + 22 * ((p - 0.4) / 0.2);
          const deposited = p >= 0.6;
          const left = p >= 0.6 && leaves(k);
          return (
            <g key={k}>
              <circle cx={round3(atomX)} cy={yy + (left ? 6 : 0)} r={9} fill={left ? (m.ionColour ?? "#9ca3af") : m.metalColour} fillOpacity={left ? 0.85 : 1} stroke="#6c6f76" />
              <text x={round3(atomX)} y={yy + (left ? 6 : 0) + 3} fontSize={6.5} textAnchor="middle" fill="#0f0f10">
                {left ? f(m.ion) : m.metal}
              </text>
              <circle cx={round3(ionX)} cy={yy - (deposited ? 6 : 0)} r={9} fill={deposited ? n.depositColour : (n.ionColour ?? "#9ca3af")} stroke={deposited ? "#ececec" : "none"} fillOpacity={0.9} />
              <text x={round3(ionX)} y={yy - (deposited ? 6 : 0) + 3} fontSize={6.5} textAnchor="middle" fill={deposited ? "#ececec" : "#0f0f10"}>
                {deposited ? n.metal : f(n.ion)}
              </text>
              {p > 0.4 && p < 0.6 && (
                <g>
                  <circle cx={round3(eX)} cy={yy - 12} r={3} fill="#facc15" />
                  <text x={round3(eX)} y={yy - 17} fontSize={6.5} textAnchor="middle" fill="#facc15">
                    {eLabel}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {!reacts && t > 0.3 && (
          <text x={200} y={12} fontSize={8.5} textAnchor="middle" fill="#f87171">
            no electron transfer: the ions bounce off
          </text>
        )}
      </svg>
    </figure>
  );
}

/** Metals ranked by how readily they give electrons (most negative E° at the top). */
export function ActivityLadder({ ids, showE = false, highlight = [] }: { ids: string[]; showE?: boolean; highlight?: string[] }) {
  const rows = [...ids].sort((a, b) => couple(a).E0 - couple(b).E0);
  const rowH = 22;
  const H = 26 + rows.length * rowH;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 320 ${H}`} className="w-full max-w-sm" role="img" aria-label={`Activity series: ${rows.map((id) => `${couple(id).metal}${showE ? ` ${couple(id).E0} V` : ""}`).join(", ")}`}>
        <text x={8} y={12} fontSize={8} fill="#fb923c">
          ↑ gives electrons most readily (strongest reducing agent)
        </text>
        {rows.map((id, i) => {
          const c = couple(id);
          const yy = 22 + i * rowH;
          const isH = id === "H";
          const hi = highlight.includes(id);
          return (
            <g key={id}>
              <rect x={30} y={yy} width={180} height={rowH - 4} rx={4} fill={isH ? "none" : c.metalColour} fillOpacity={isH ? 0 : 0.25} stroke={hi ? "#facc15" : isH ? "#ececec" : "none"} strokeDasharray={isH ? "4 3" : undefined} />
              <text x={40} y={yy + 13} fontSize={9.5} fill="#ececec" fontWeight={700}>
                {isH ? "H₂" : c.metal}
              </text>
              <text x={70} y={yy + 13} fontSize={8.5} fill="#9a9ca3">
                {c.name}
              </text>
              {showE && (
                <text x={300} y={yy + 13} fontSize={8.5} textAnchor="end" fill="#ececec" fontFamily="monospace">
                  E° {c.E0 > 0 ? "+" : c.E0 < 0 ? "−" : ""}
                  {Math.abs(c.E0).toFixed(2)} V
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
