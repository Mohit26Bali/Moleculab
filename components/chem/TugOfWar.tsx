"use client";

import { motion } from "motion/react";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

export interface TugOfWarProps {
  symbol: string;
  Z: number;
  /** Electrons inside the valence shell (the shielding core). */
  core: number;
  /** Model value (Slater), shown as the arrow's thickness. */
  zeff: number;
  /** Optional calculated value (Clementi–Raimondi), printed beside it. */
  zeffCalc?: number;
  /** Radius used to place the valence electron, pm; and the scale's maximum. */
  radiusPm: number;
  maxPm: number;
  radiusLabel?: string;
}

/**
 * The model behind every trend in Unit 3: the nucleus (+Z) pulls on a valence
 * electron; the core electrons in between cancel most of that pull. What is left,
 * Z_eff, is drawn as the thickness of the arrow; the distance is the radius.
 */
export function TugOfWar({ symbol, Z, core, zeff, zeffCalc, radiusPm, maxPm, radiusLabel }: TugOfWarProps) {
  const W = 340;
  const H = 160;
  const nx = 52;
  const cy = 72;
  const span = W - nx - 40;
  const d = round3((radiusPm / maxPm) * span);
  const coreR = round3(Math.min(d * 0.55, 14 + Math.sqrt(core) * 3.2));
  const stroke = round3(1 + zeff * 1.1);
  const labelY = 22;
  const arrowY = cy - 20;
  const rulerY = cy + 62;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${symbol}: nucleus +${Z}, ${core} core electrons shielding, Z_eff ${zeff.toFixed(2)}, valence electron at ${radiusPm} pm`}>
        <defs>
          <marker id="tow-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={QUANTITY_COLOR.curlyArrow} />
          </marker>
        </defs>
        <text x={6} y={labelY} fontSize={9} fill="#ececec" fontWeight={600}>
          {symbol}: pull on the outer electron
        </text>
        <text x={6} y={labelY + 12} fontSize={8.5} fill="#9a9ca3">
          Z_eff = {zeff.toFixed(2)} (Slater){zeffCalc !== undefined ? ` · ${zeffCalc.toFixed(2)} (Hartree–Fock)` : ""}
        </text>
        <motion.circle cx={nx} cy={cy} initial={false} animate={{ r: coreR }} fill="#9a9ca3" fillOpacity={0.18} stroke="#9a9ca3" strokeOpacity={0.5} strokeDasharray="2 2" />
        <circle cx={nx} cy={cy} r={11} fill={QUANTITY_COLOR.positive} />
        <text x={nx} y={cy + 3} fontSize={Z > 99 ? 6 : 8} textAnchor="middle" fill="#fff" fontWeight={700}>
          +{Z}
        </text>
        <text x={nx} y={round3(cy + Math.max(coreR, 18) + 10)} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
          core: {core} e⁻
        </text>
        <motion.g initial={false} animate={{ x: d }}>
          <circle cx={nx} cy={cy} r={6} fill={QUANTITY_COLOR.electron} />
          <text x={nx} y={cy + 18} fontSize={8} textAnchor="middle" fill="#ececec">
            valence e⁻
          </text>
        </motion.g>
        <motion.line
          x1={round3(nx + coreR + 4)}
          y1={arrowY}
          y2={arrowY}
          initial={false}
          animate={{ x2: Math.max(nx + coreR + 16, nx + d - 4), strokeWidth: stroke }}
          stroke={QUANTITY_COLOR.curlyArrow}
          markerStart="url(#tow-head)"
          strokeLinecap="round"
        />
        <line x1={nx} x2={round3(nx + d)} y1={rulerY} y2={rulerY} stroke="#6c6f76" strokeWidth={0.8} />
        <line x1={nx} x2={nx} y1={rulerY - 3} y2={rulerY + 3} stroke="#6c6f76" strokeWidth={0.8} />
        <line x1={round3(nx + d)} x2={round3(nx + d)} y1={rulerY - 3} y2={rulerY + 3} stroke="#6c6f76" strokeWidth={0.8} />
        <text x={round3(nx + d / 2)} y={rulerY + 11} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {radiusPm} pm{radiusLabel ? ` (${radiusLabel})` : ""}
        </text>
      </svg>
    </figure>
  );
}
