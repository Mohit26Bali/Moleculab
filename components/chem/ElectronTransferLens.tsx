"use client";

import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";

export interface ElectronTransferProps {
  /** Metal symbol, e.g. "Na". */
  metal: string;
  /** Electrons each metal atom gives (1 or 2 here; 2 electrons make one H₂). */
  electrons: number;
  /** Radii used to draw the atom before and the ion after, pm (3.3's data). */
  atomPm: number;
  ionPm: number;
  /** 0–1: electrons travel in the first half, products form in the second. */
  progress: number;
  /** When the metal doesn't react (e.g. Al with its oxide layer). */
  blocked?: string;
}

const SCALE = 0.13;
const ION_SUP = ["", "⁺", "²⁺", "³⁺"];

/**
 * Electron transfer from a metal to water at the particle level:
 * M → Mⁿ⁺ + n e⁻;  2H₂O + 2e⁻ → H₂ + 2OH⁻.
 * Drawn for exactly two electrons (two Na atoms, or one Mg atom), so one H₂ forms.
 */
export function ElectronTransferLens({ metal, electrons, atomPm, ionPm, progress, blocked }: ElectronTransferProps) {
  const W = 340;
  const H = 160;
  const atoms = Math.max(1, Math.round(2 / electrons));
  const travel = Math.min(1, progress / 0.5);
  const formed = progress > 0.5 ? Math.min(1, (progress - 0.5) / 0.4) : 0;
  const metalX = 70;
  const ys = atoms === 1 ? [80] : [50, 112];
  const water = [
    { x: 236, y: 52 },
    { x: 236, y: 110 },
  ];
  const rAtom = round3(atomPm * SCALE);
  const rIon = round3(ionPm * SCALE);
  const r = round3(rAtom + (rIon - rAtom) * formed);

  // Electron paths: from each metal atom's surface to a water molecule.
  const paths = Array.from({ length: 2 }, (_, k) => {
    const from = { x: metalX + rAtom * 0.8, y: ys[Math.min(k, ys.length - 1)] + (atoms === 1 ? (k ? 10 : -10) : 0) };
    const to = { x: water[k].x - 14, y: water[k].y };
    return { from, to };
  });

  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={blocked ? `${metal}: ${blocked}` : `${atoms} ${metal} atom${atoms > 1 ? "s" : ""} give${atoms > 1 ? "" : "s"} 2 electrons to 2 water molecules: ${formed > 0.99 ? `${atoms} ${metal}${ION_SUP[electrons]} ions, H₂ and 2 OH⁻` : "electrons moving"}`}>
        {ys.map((y, i) => (
          <g key={i}>
            <circle cx={metalX} cy={y} r={blocked ? rAtom : r} fill="#b8bcc4" fillOpacity={0.35} stroke="#b8bcc4" />
            <text x={metalX} y={y + 4} fontSize={10} textAnchor="middle" fill="#ececec" fontWeight={700}>
              {metal}
              {formed > 0.5 && !blocked ? ION_SUP[electrons] : ""}
            </text>
          </g>
        ))}
        {blocked && <rect x={round3(metalX + rAtom + 4)} y={20} width={6} height={120} fill="#9a9ca3" opacity={0.5} />}
        {/* water molecules → products */}
        {water.map((w, k) => (
          <g key={k} opacity={1}>
            <circle cx={w.x} cy={w.y} r={9} fill={QUANTITY_COLOR.positive} fillOpacity={0.8} />
            <text x={w.x} y={w.y + 3} fontSize={7} textAnchor="middle" fill="#fff" fontWeight={700}>
              O
            </text>
            <circle cx={round3(w.x + 11)} cy={round3(w.y - 7)} r={5} fill="#f1f1f1" />
            {/* the second H leaves to make H₂ */}
            <circle cx={round3(w.x + 11 + formed * (k === 0 ? 40 : 40))} cy={round3(w.y + 7 + formed * (k === 0 ? 17 : -17))} r={5} fill="#f1f1f1" />
            {formed > 0.6 && (
              <text x={w.x - 2} y={w.y + 24} fontSize={7.5} textAnchor="middle" fill="#ececec">
                OH⁻
              </text>
            )}
          </g>
        ))}
        {formed > 0.95 && (
          <text x={296} y={85} fontSize={8} textAnchor="middle" fill="#ececec">
            H₂
          </text>
        )}
        {/* electrons */}
        {!blocked &&
          paths.map((p, k) => {
            const t = travel;
            const x = round3(p.from.x + (p.to.x - p.from.x) * t);
            const y = round3(p.from.y + (p.to.y - p.from.y) * t - Math.sin(Math.PI * t) * 18);
            return progress > 0 && formed < 1 ? <circle key={k} cx={x} cy={y} r={3.5} fill={QUANTITY_COLOR.electron} stroke="#0e0f11" strokeWidth={0.6} /> : null;
          })}
        <text x={W / 2} y={H - 6} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {blocked ?? (formed > 0.99 ? `${metal} → ${metal}${ION_SUP[electrons]} + ${electrons === 1 ? "" : electrons} e⁻   ·   2H₂O + 2e⁻ → H₂ + 2OH⁻` : progress > 0 ? "electrons move from metal to water" : "a metal atom next to water molecules")}
        </text>
      </svg>
    </figure>
  );
}
