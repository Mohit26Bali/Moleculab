"use client";

import { ALKANE_BP, BARRIER_KJ, conformationName, ethaneEnergy, stateAt } from "@/chem-engine/hydrocarbons/conformation";
import { round3 } from "@/lib/round";

const FRONT = "#ececec";
const BACK = "#9a9ca3";
const MARK = "#f87171";

/** Back bonds are drawn a few degrees off when exactly eclipsed, so they can be seen. */
const visible = (phi: number) => {
  const m = ((phi % 120) + 120) % 120;
  return m < 6 ? phi + 6 - m : m > 114 ? phi - (m - 114) : phi;
};

/** Newman projection of ethane: looking along C–C, front C as a point, back C as a circle; φ is the H–C–C–H angle of the red pair. */
export function NewmanProjection({ phi, size = 170 }: { phi: number; size?: number }) {
  const C = { x: 100, y: 100 };
  const at = (deg: number, r: number) => ({ x: round3(C.x + r * Math.cos((deg * Math.PI) / 180)), y: round3(C.y - r * Math.sin((deg * Math.PI) / 180)) });
  const front = [90, 210, 330];
  const shown = visible(phi);
  const back = front.map((a) => a - shown);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 200" style={{ width: size, maxWidth: "100%" }} role="img" aria-label={`Newman projection of ethane, dihedral ${Math.round(phi)}°, ${conformationName(phi)}`}>
        {back.map((a, i) => {
          const p = at(a, 30);
          const q = at(a, 68);
          return (
            <g key={`b${i}`}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={i === 0 ? MARK : BACK} strokeWidth={2} />
              <text x={at(a, 80).x} y={at(a, 80).y + 4} fontSize={12} textAnchor="middle" fill={i === 0 ? MARK : BACK}>
                H
              </text>
            </g>
          );
        })}
        <circle cx={C.x} cy={C.y} r={30} fill="#18181b" stroke={BACK} strokeWidth={2} />
        {front.map((a, i) => {
          const q = at(a, 56);
          return (
            <g key={`f${i}`}>
              <line x1={C.x} y1={C.y} x2={q.x} y2={q.y} stroke={i === 0 ? MARK : FRONT} strokeWidth={2.2} />
              <text x={at(a, 68).x} y={at(a, 68).y + 4} fontSize={12} textAnchor="middle" fill={i === 0 ? MARK : FRONT} fontWeight={700}>
                H
              </text>
            </g>
          );
        })}
        <circle cx={C.x} cy={C.y} r={3} fill={FRONT} />
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        Newman · φ = {Math.round(phi)}° · {conformationName(phi)}
      </figcaption>
    </figure>
  );
}

/** Sawhorse projection: the C–C bond drawn at an angle, front carbon lower left. */
export function Sawhorse({ phi, size = 170 }: { phi: number; size?: number }) {
  const c1 = { x: 58, y: 142 };
  const c2 = { x: 142, y: 58 };
  const at = (c: { x: number; y: number }, deg: number, r: number) => ({ x: round3(c.x + r * Math.cos((deg * Math.PI) / 180)), y: round3(c.y - r * Math.sin((deg * Math.PI) / 180) * 0.8) });
  const front = [90, 210, 330];
  const back = front.map((a) => a - phi);
  const bonds = (c: { x: number; y: number }, angles: number[], colour: string, bold: boolean) =>
    angles.map((a, i) => {
      const q = at(c, a, 40);
      const t = at(c, a, 52);
      return (
        <g key={`${c.x}${i}`}>
          <line x1={c.x} y1={c.y} x2={q.x} y2={q.y} stroke={i === 0 ? MARK : colour} strokeWidth={bold ? 2.2 : 1.8} />
          <text x={t.x} y={t.y + 4} fontSize={11} textAnchor="middle" fill={i === 0 ? MARK : colour} fontWeight={bold ? 700 : 400}>
            H
          </text>
        </g>
      );
    });
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 200 200" style={{ width: size, maxWidth: "100%" }} role="img" aria-label={`Sawhorse projection of ethane, dihedral ${Math.round(phi)}°`}>
        {bonds(c2, back, BACK, false)}
        <line x1={c1.x} y1={c1.y} x2={c2.x} y2={c2.y} stroke={FRONT} strokeWidth={2.2} />
        {bonds(c1, front, FRONT, true)}
        <text x={c1.x - 10} y={c1.y + 16} fontSize={10} fill={FRONT}>
          C
        </text>
        <text x={c2.x + 6} y={c2.y - 6} fontSize={10} fill={BACK}>
          C
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">Sawhorse</figcaption>
    </figure>
  );
}

/** Torsional energy of ethane against φ, with the current angle marked; optional RT bar. */
export function EnergyCurve({ phi, rtKJ }: { phi: number; rtKJ?: number }) {
  const L = 34;
  const R = 310;
  const T = 18;
  const B = 130;
  const X = (d: number) => round3(L + (d / 360) * (R - L));
  const Y = (e: number) => round3(B - (e / 14) * (B - T));
  const pts = Array.from({ length: 73 }, (_, i) => i * 5).map((d) => `${X(d)},${Y(ethaneEnergy(d))}`);
  const e = ethaneEnergy(phi);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 160" className="w-full max-w-md" role="img" aria-label={`Torsional energy of ethane: ${e.toFixed(1)} kJ/mol at ${Math.round(phi)}°; barrier ${BARRIER_KJ} kJ/mol${rtKJ ? `; RT = ${rtKJ.toFixed(2)} kJ/mol` : ""}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        {[0, 60, 120, 180, 240, 300, 360].map((d) => (
          <text key={d} x={X(d)} y={B + 11} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {d}°
          </text>
        ))}
        {[0, 5, 10].map((v) => (
          <text key={v} x={L - 4} y={Y(v) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
            {v}
          </text>
        ))}
        <text x={L + 4} y={T - 6} fontSize={7.5} fill="#9a9ca3">
          kJ mol⁻¹ above staggered
        </text>
        <polyline points={pts.join(" ")} fill="none" stroke="#38bdf8" strokeWidth={2} />
        {[0, 120, 240].map((d) => (
          <text key={`e${d}`} x={X(d)} y={Y(BARRIER_KJ) - 4} fontSize={6.5} textAnchor="middle" fill="#f87171">
            eclipsed
          </text>
        ))}
        {[60, 180, 300].map((d) => (
          <text key={`s${d}`} x={X(d)} y={B - 4} fontSize={6.5} textAnchor="middle" fill="#4ade80">
            staggered
          </text>
        ))}
        {rtKJ !== undefined && (
          <g>
            <rect x={R - 16} y={Y(rtKJ)} width={10} height={round3(B - Y(rtKJ))} fill="#f59e0b" opacity={0.7} />
            <text x={R - 11} y={Y(rtKJ) - 3} fontSize={7} textAnchor="middle" fill="#fbbf24">
              RT
            </text>
          </g>
        )}
        <circle cx={X(((phi % 360) + 360) % 360)} cy={Y(e)} r={5} fill="#f59e0b" />
      </svg>
    </figure>
  );
}

/** Boiling points of the straight-chain alkanes, coloured by state at room temperature. */
export function BpChart({ upTo = 20, tC = 25 }: { upTo?: number; tC?: number }) {
  const list = ALKANE_BP.filter((a) => a.n <= upTo);
  const L = 36;
  const R = 312;
  const Y = (t: number) => round3(120 - ((t + 180) / 540) * 100);
  const X = (i: number) => round3(L + 10 + (i * (R - L - 20)) / (ALKANE_BP.length - 1));
  const colour = { gas: "#a78bfa", liquid: "#38bdf8", solid: "#f5f5f4" } as const;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 150" className="w-full max-w-md" role="img" aria-label={`Boiling points: ${list.map((a) => `${a.name} ${a.bpC} °C (${stateAt(a, tC)} at ${tC} °C)`).join(", ")}`}>
        <line x1={L} x2={R} y1={Y(tC)} y2={Y(tC)} stroke="#f59e0b" strokeDasharray="4 3" />
        <text x={R} y={Y(tC) - 3} fontSize={7} textAnchor="end" fill="#fbbf24">
          {tC} °C
        </text>
        {[-150, 0, 150, 300].map((t) => (
          <text key={t} x={L - 4} y={Y(t) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
            {t}
          </text>
        ))}
        {list.map((a, i) => (
          <g key={a.n}>
            <circle cx={X(i)} cy={Y(a.bpC)} r={4.5} fill={colour[stateAt(a, tC)]} />
            <text x={X(i)} y={134} fontSize={7} textAnchor="middle" fill="#9a9ca3">
              C{a.n}
            </text>
          </g>
        ))}
        <text x={L} y={146} fontSize={7} fill="#9a9ca3">
          bp, °C · violet: gas · blue: liquid · white: solid (at {tC} °C)
        </text>
      </svg>
    </figure>
  );
}
