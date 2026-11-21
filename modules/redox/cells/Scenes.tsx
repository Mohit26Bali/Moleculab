"use client";

import { couple, galvanicCell } from "@/chem-engine/redox/electrode";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";

const f = formatFormula;
const solution = (id: string) => couple(id).ionColour ?? "#cfe3ff";
const solOpacity = (id: string) => (couple(id).ionColour ? 0.45 : 0.12);

/**
 * Two half-cells, a wire through a voltmeter, and a salt bridge. Electrons
 * (yellow) run through the wire from anode to cathode; K⁺ and NO₃⁻ drift
 * through the bridge. Without the bridge the meter reads 0.
 */
export function GalvanicCellScene({ left, right, bridge = true, t }: { left: string; right: string; bridge?: boolean; t: number }) {
  const cell = galvanicCell(left, right);
  const volts = cell && bridge ? cell.emf : 0;
  const flowing = cell !== null && bridge && t > 0;
  const leftIsAnode = cell?.anode === left;
  const electrode = (x: number, id: string, isAnode: boolean | null) => (
    <g>
      <rect x={x - 16} y={92} width={92} height={70} fill={solution(id)} fillOpacity={solOpacity(id)} />
      <path d={`M${x - 20} 80 L${x - 16} 162 Q${x - 16} 168 ${x - 10} 168 L${x + 70} 168 Q${x + 76} 168 ${x + 76} 162 L${x + 80} 80`} fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
      <rect x={x + 22} y={50} width={14} height={100} fill={couple(id).metalColour} stroke="#6c6f76" />
      <text x={x + 29} y={182} fontSize={9} textAnchor="middle" fill="#ececec">
        {couple(id).metal} in {f(couple(id).salt)}
      </text>
      {isAnode !== null && (
        <text x={x + 29} y={194} fontSize={8.5} textAnchor="middle" fill={isAnode ? "#fb923c" : "#38bdf8"} fontWeight={700}>
          {isAnode ? "anode (−): oxidation" : "cathode (+): reduction"}
        </text>
      )}
    </g>
  );
  // Electron dots along the wire: up from the anode, across, down to the cathode.
  const path = leftIsAnode
    ? [
        [69, 50],
        [69, 24],
        [251, 24],
        [251, 50],
      ]
    : [
        [251, 50],
        [251, 24],
        [69, 24],
        [69, 50],
      ];
  const along = (u: number) => {
    const segs = path.slice(1).map((p, i) => ({ a: path[i], b: p, len: Math.hypot(p[0] - path[i][0], p[1] - path[i][1]) }));
    const total = segs.reduce((s, x) => s + x.len, 0);
    let d = u * total;
    for (const s of segs) {
      if (d <= s.len) return [s.a[0] + ((s.b[0] - s.a[0]) * d) / s.len, s.a[1] + ((s.b[1] - s.a[1]) * d) / s.len];
      d -= s.len;
    }
    return path[path.length - 1];
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 200" className="w-full max-w-md" role="img" aria-label={`${couple(left).metal} and ${couple(right).metal} half-cells${bridge ? " joined by a salt bridge" : " with no salt bridge"}: voltmeter reads ${volts.toFixed(2)} V${flowing && cell ? `; electrons flow from ${couple(cell.anode).metal} to ${couple(cell.cathode).metal}` : ""}`}>
        {electrode(40, left, cell ? leftIsAnode : null)}
        {electrode(222, right, cell ? !leftIsAnode : null)}
        <polyline points="69,50 69,24 135,24" fill="none" stroke="#d6d3d1" strokeWidth={1.4} />
        <polyline points="185,24 251,24 251,50" fill="none" stroke="#d6d3d1" strokeWidth={1.4} />
        <rect x={135} y={10} width={50} height={28} rx={5} fill="#1f2024" stroke="#6c6f76" />
        <text x={160} y={29} fontSize={12} textAnchor="middle" fill="#4ade80" fontFamily="monospace">
          {volts.toFixed(2)} V
        </text>
        {bridge ? (
          <path d="M100 120 L100 70 L220 70 L220 120" fill="none" stroke="#e7e5e4" strokeOpacity={0.5} strokeWidth={10} strokeLinejoin="round" />
        ) : (
          <text x={160} y={84} fontSize={8} textAnchor="middle" fill="#f87171">
            salt bridge removed
          </text>
        )}
        {bridge && (
          <text x={160} y={64} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            salt bridge (KNO₃)
          </text>
        )}
        {flowing &&
          Array.from({ length: 6 }, (_, i) => {
            const [x, y] = along(((t * 3 + i / 6) % 1));
            // Hidden while passing through the meter.
            if (y < 40 && x > 131 && x < 189) return null;
            return <circle key={i} cx={round3(x)} cy={round3(y)} r={3} fill="#facc15" />;
          })}
        {flowing &&
          Array.from({ length: 3 }, (_, i) => {
            const u = (t * 2 + i / 3) % 1;
            const toAnodeX = leftIsAnode ? 220 - 120 * u : 100 + 120 * u;
            const toCathodeX = leftIsAnode ? 100 + 120 * u : 220 - 120 * u;
            return (
              <g key={i}>
                <text x={round3(toAnodeX)} y={73} fontSize={6.5} textAnchor="middle" fill="#a78bfa">
                  NO₃⁻
                </text>
                <text x={round3(toCathodeX)} y={79} fontSize={6.5} textAnchor="middle" fill="#fca5a5">
                  K⁺
                </text>
              </g>
            );
          })}
        {flowing && (
          <text x={160} y={52} fontSize={8} textAnchor="middle" fill="#facc15">
            e⁻ {leftIsAnode ? "→" : "←"}
          </text>
        )}
      </svg>
    </figure>
  );
}

/** Zinc rod in copper sulfate in a beaker with a thermometer: copper coats the zinc and the beaker warms. */
export function ZincBeaker({ t }: { t: number }) {
  const coat = Math.min(1, t * 1.3);
  const temp = 25 + 6 * t;
  const blue = 0.45 * (1 - 0.6 * t);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 240 190" className="w-full max-w-[15rem]" role="img" aria-label={`Zinc rod in copper sulfate: ${t > 0.3 ? "copper coating, blue fading, thermometer rising" : "zinc rod in blue solution"}; ${temp.toFixed(0)} °C`}>
        <rect x={52} y={80} width={116} height={86} fill="#60a5fa" fillOpacity={round3(blue)} />
        <path d="M48 60 L52 166 Q52 172 58 172 L162 172 Q168 172 168 166 L172 60" fill="none" stroke="#9a9ca3" strokeWidth={1.4} />
        <rect x={86} y={40} width={16} height={120} fill="#cbd5e1" />
        <rect x={85} y={round3(160 - 80 * coat)} width={18} height={round3(80 * coat)} fill="#92400e" fillOpacity={0.9} />
        <rect x={136} y={30} width={8} height={130} rx={4} fill="none" stroke="#9a9ca3" />
        <rect x={138} y={round3(150 - (temp - 20) * 6)} width={4} height={round3((temp - 20) * 6 + 6)} fill="#ef4444" />
        <circle cx={140} cy={160} r={6} fill="#ef4444" />
        <text x={190} y={round3(150 - (temp - 20) * 6 + 3)} fontSize={9} fill="#ececec">
          {temp.toFixed(0)} °C
        </text>
        <text x={110} y={186} fontSize={9} textAnchor="middle" fill="#ececec">
          zinc in copper sulfate
        </text>
      </svg>
    </figure>
  );
}
