"use client";

import { useId } from "react";
import { H2, h2Energy } from "@/chem-engine/bonding/hybrid";
import { round3 } from "@/lib/round";

/**
 * The H₂ potential-energy curve (a Morse curve fixed by the measured bond length
 * and enthalpy), with a point at the current separation.
 */
export function EnergyCurve({ rPm }: { rPm: number }) {
  const W = 340;
  const H = 180;
  const L = 44;
  const R = 330;
  const T = 14;
  const B = 150;
  const rMin = 30;
  const rMax = 300;
  const eMin = -520;
  const eMax = 320;
  const X = (r: number) => round3(L + ((r - rMin) / (rMax - rMin)) * (R - L));
  const Y = (e: number) => round3(B - ((Math.min(eMax, Math.max(eMin, e)) - eMin) / (eMax - eMin)) * (B - T));
  const pts = Array.from({ length: 136 }, (_, i) => rMin + i * 2).map((r) => `${r === rMin ? "M" : "L"}${X(r)} ${Y(h2Energy(r))}`);
  const e = h2Energy(rPm);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Energy of two hydrogen atoms ${Math.round(rPm)} pm apart: ${Math.round(e)} kJ mol⁻¹. Minimum at ${H2.rePm} pm, −${H2.deKJ} kJ mol⁻¹.`}>
        <line x1={L} x2={R} y1={Y(0)} y2={Y(0)} stroke="#6c6f76" strokeDasharray="3 3" />
        <text x={R} y={Y(0) - 4} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
          two separate H atoms (0)
        </text>
        {[-400, -200, 0, 200].map((t) => (
          <text key={t} x={L - 4} y={Y(t) + 3} fontSize={7} textAnchor="end" fill="#9a9ca3">
            {t > 0 ? `+${t}` : t < 0 ? `−${-t}` : 0}
          </text>
        ))}
        <path d={pts.join(" ")} fill="none" stroke="#38bdf8" strokeWidth={2} />
        <line x1={X(H2.rePm)} x2={X(H2.rePm)} y1={Y(-H2.deKJ)} y2={B} stroke="#6c6f76" strokeDasharray="2 3" />
        <text x={X(H2.rePm) + 4} y={Y(-H2.deKJ) + 12} fontSize={7.5} fill="#ececec">
          {H2.rePm} pm, −{H2.deKJ} kJ mol⁻¹
        </text>
        <circle cx={X(rPm)} cy={Y(e)} r={5} fill="#facc15" />
        {[50, 100, 150, 200, 250, 300].map((r) => (
          <text key={r} x={X(r)} y={B + 11} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            {r}
          </text>
        ))}
        <text x={(L + R) / 2} y={H - 3} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          distance between the nuclei, pm (energy in kJ mol⁻¹)
        </text>
      </svg>
    </figure>
  );
}

export type OverlapKind = "ss" | "sigma" | "pi";

/**
 * Two orbitals meeting, in 2D: s with s, p with p end-on (both σ), or p with p
 * side-on (π). `gap` (0–1) closes the distance; the shared region glows yellow.
 */
export function OverlapScene({ kind, gap }: { kind: OverlapKind; gap: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const W = 340;
  const H = 140;
  const cy = 70;
  const sep = round3(kind === "pi" ? 120 - gap * 88 : 170 - gap * 110);
  const xa = round3(W / 2 - sep / 2);
  const xb = round3(W / 2 + sep / 2);
  const shapes = (x: number, mirror: boolean) => {
    if (kind === "ss") return [<circle key="s" cx={x} cy={cy} r={42} />];
    if (kind === "sigma") {
      const dir = mirror ? -1 : 1;
      return [<ellipse key="a" cx={round3(x + dir * 30)} cy={cy} rx={30} ry={18} />, <ellipse key="b" cx={round3(x - dir * 24)} cy={cy} rx={22} ry={14} />];
    }
    return [<ellipse key="a" cx={x} cy={cy - 30} rx={21} ry={30} />, <ellipse key="b" cx={x} cy={cy + 30} rx={21} ry={30} />];
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${kind === "ss" ? "Two s orbitals" : kind === "sigma" ? "Two p orbitals end-on (σ)" : "Two p orbitals side by side (π)"}, ${gap > 0.6 ? "overlapping" : "approaching"}`}>
        <defs>
          <clipPath id={`ov-${uid}`}>{shapes(xa, false)}</clipPath>
        </defs>
        <g fill="#38bdf8" fillOpacity={0.22} stroke="#38bdf8" strokeOpacity={0.7}>
          {shapes(xa, false)}
        </g>
        <g fill="#a78bfa" fillOpacity={0.22} stroke="#a78bfa" strokeOpacity={0.7}>
          {shapes(xb, true)}
        </g>
        <g clipPath={`url(#ov-${uid})`} fill="#facc15" fillOpacity={0.65}>
          {shapes(xb, true)}
        </g>
        <circle cx={xa} cy={cy} r={3} fill="#ececec" />
        <circle cx={xb} cy={cy} r={3} fill="#ececec" />
        {kind === "pi" && <line x1={xa} x2={xb} y1={cy} y2={cy} stroke="#6c6f76" strokeDasharray="3 3" />}
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {kind === "pi" ? "side-on overlap, above and below the axis: π" : "head-on overlap, along the axis: σ"} · yellow = shared region
        </text>
      </svg>
    </figure>
  );
}
