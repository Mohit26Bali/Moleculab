"use client";

import { allArrangements, distribution, lnArrangements, waterEntropy } from "@/chem-engine/thermo/entropy";
import { seededRng } from "@/chem-engine/structure/noise";
import { round3 } from "@/lib/round";

/**
 * Barium hydroxide octahydrate stirred with ammonium chloride in a beaker that
 * stands in a puddle on a wooden board (a fume-cupboard demonstration). The
 * solids turn slushy, ammonia rises, the temperature drops to about −20 °C,
 * the puddle freezes, and the board lifts with the beaker.
 * FLAG: the temperature reached (−20 °C is often quoted). VERIFY.
 */
export function FreezeScene({ t }: { t: number }) {
  const W = 300;
  const H = 200;
  const temp = 22 - 42 * Math.min(1, t / 0.75);
  const frozen = Math.min(1, Math.max(0, (t - 0.45) / 0.3));
  const lift = Math.max(0, (t - 0.82) / 0.18);
  const tilt = -6 * lift;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`Barium hydroxide and ammonium chloride stirred together: ${t < 0.1 ? "two white solids in a beaker on a wet board" : `slushy, smelling of ammonia, at ${Math.round(temp) < 0 ? `−${-Math.round(temp)}` : Math.round(temp)} °C${frozen > 0.8 ? "; the water under the beaker has frozen" : ""}${lift > 0.5 ? " and the board lifts with the beaker" : ""}`}`}>
        <g transform={`rotate(${round3(tilt)} 150 150) translate(0 ${round3(-lift * 30)})`}>
          {/* board and puddle */}
          <rect x={60} y={150} width={180} height={14} rx={2} fill="#92400e" />
          <ellipse cx={150} cy={150} rx={52} ry={5} fill={frozen > 0.3 ? "#e0f2fe" : "#7dd3fc"} fillOpacity={0.4 + 0.5 * frozen} />
          {/* beaker */}
          <path d="M115 70 L118 148 L182 148 L185 70" fill="#f5f5f4" fillOpacity={0.06} stroke="#d6d3d1" strokeWidth={1.5} />
          {frozen > 0 && <path d="M115 70 L118 148 L182 148 L185 70" fill="none" stroke="#f0f9ff" strokeWidth={round3(1 + 3 * frozen)} strokeOpacity={0.6} strokeDasharray="2 3" />}
          <path d={`M117 ${round3(120 - 6 * Math.min(1, t * 2))} L118 147 L182 147 L183 ${round3(120 - 6 * Math.min(1, t * 2))} Z`} fill={t < 0.2 ? "#f5f5f4" : "#e7e5e4"} fillOpacity={t < 0.2 ? 0.9 : 0.75} />
          {t < 0.2 &&
            Array.from({ length: 14 }, (_, i) => (
              <circle key={i} cx={124 + (i % 7) * 8} cy={126 + Math.floor(i / 7) * 8} r={3} fill={i % 2 ? "#ffffff" : "#d6d3d1"} />
            ))}
          <line x1={round3(150 + Math.sin(t * 40) * 12)} y1={40} x2={150} y2={140} stroke="#9a9ca3" strokeWidth={2.5} />
        </g>
        {t > 0.15 &&
          [0, 1, 2].map((i) => (
            <path key={i} d={`M${135 + i * 15} ${round3(62 - ((t * 60 + i * 10) % 30))} q 4 -6 0 -12`} stroke="#a3e635" strokeOpacity={0.5} fill="none" />
          ))}
        <rect x={210} y={20} width={70} height={26} rx={3} fill="#111214" stroke="#4b4e54" />
        <text x={245} y={38} fontSize={13} textAnchor="middle" fill={temp < 0 ? "#7dd3fc" : "#ececec"} fontFamily="monospace">
          {Math.round(temp) < 0 ? `−${-Math.round(temp)}` : Math.round(temp)} °C
        </text>
        <text x={W / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          Ba(OH)₂·8H₂O + 2NH₄Cl · fume cupboard: ammonia is given off
        </text>
      </svg>
    </figure>
  );
}

/** A gas jar of brown bromine vapour under a jar of air; the lid slides away and the colour spreads. */
export function GasJarScene({ t }: { t: number }) {
  const W = 200;
  const H = 210;
  const open = t > 0.08;
  const spread = open ? 1 - Math.exp(-((t - 0.08) / 0.92) * 3) : 0;
  const upper = 0.5 * spread;
  const lower = 1 - upper;
  const band = (y: number, h: number, a: number) => <rect key={y} x={62} y={y} width={76} height={h} fill="#b45309" fillOpacity={round3(0.7 * a)} />;
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[12rem]" role="img" aria-label={`Bromine vapour in the lower gas jar${open ? `, spreading into the upper jar: ${Math.round(spread * 100)} % of the way to even` : "; a lid separates it from the air above"}`}>
        {Array.from({ length: 8 }, (_, i) => band(12 + i * 11, 11, upper * (1 - (i / 8) * 0.5 * (1 - spread))))}
        {Array.from({ length: 8 }, (_, i) => band(104 + i * 11, 11, lower))}
        <rect x={60} y={10} width={80} height={90} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <rect x={60} y={104} width={80} height={90} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        {!open && <rect x={54} y={99} width={92} height={6} fill="#d6d3d1" />}
        {open && <rect x={round3(54 + 80 * Math.min(1, (t - 0.08) * 10))} y={99} width={92} height={6} fill="#d6d3d1" fillOpacity={round3(Math.max(0, 1 - (t - 0.08) * 8))} />}
        <text x={W / 2} y={H - 2} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          air above, bromine below · fume cupboard
        </text>
      </svg>
    </figure>
  );
}

/** All 2ᴺ arrangements of N particles between two halves, grouped by how many are on the left. */
export function ArrangementGrid({ N, highlight }: { N: number; highlight?: number }) {
  const groups = Array.from({ length: N + 1 }, (_, k) => allArrangements(N).filter((a) => a.split("L").length - 1 === N - k));
  return (
    <div className="flex w-full flex-wrap justify-center gap-3" role="img" aria-label={`All ${2 ** N} arrangements of ${N} particles in a box of two halves, grouped by how many are on the left: ${groups.map((g, k) => `${N - k} left: ${g.length}`).join(", ")}`}>
      {groups.map((g, k) => (
        <div key={k} className={`flex flex-col items-center gap-1 rounded p-1 ${highlight === N - k ? "bg-accent/10 ring-1 ring-accent" : ""}`}>
          <span className="text-[10px] text-foreground-muted">
            {N - k} left · W = {g.length}
          </span>
          {g.map((a) => (
            <svg key={a} viewBox="0 0 44 16" className="w-16">
              <rect x={0.5} y={0.5} width={43} height={15} fill="none" stroke="#4b4e54" />
              <line x1={22} x2={22} y1={0} y2={16} stroke="#4b4e54" strokeDasharray="2 2" />
              {a.split("").map((side, i) => (
                <circle key={i} cx={side === "L" ? 5 + i * 4 : 27 + i * 4} cy={8} r={1.8} fill={["#38bdf8", "#f97316", "#a78bfa", "#4ade80"][i % 4]} />
              ))}
            </svg>
          ))}
        </div>
      ))}
    </div>
  );
}

/** W against the number on the left, scaled to its peak: wide for 4 particles, needle-sharp for 100. */
export function WBars({ N, title }: { N: number; title: string }) {
  const W = 300;
  const H = 130;
  const L = 20;
  const R = 290;
  const B = 106;
  const ln = Array.from({ length: N + 1 }, (_, k) => lnArrangements(N, k));
  const max = Math.max(...ln);
  const bars = ln.map((v) => Math.exp(v - max));
  const bw = (R - L) / (N + 1);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <figcaption className="text-xs font-semibold">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm" role="img" aria-label={`${title}: the number of arrangements is greatest for an even split${N <= 8 ? `: ${distribution(N).join(", ")}` : "; all on one side is about 10 to the minus " + Math.round((max / Math.LN10)) + " of the peak"}`}>
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        {bars.map((b, k) => (
          <rect key={k} x={round3(L + k * bw + bw * 0.1)} y={round3(B - b * 80)} width={round3(bw * 0.8)} height={round3(Math.max(0.5, b * 80))} fill="#38bdf8" fillOpacity={0.8} />
        ))}
        <text x={L} y={B + 12} fontSize={8} fill="#9a9ca3">
          0 left
        </text>
        <text x={R} y={B + 12} fontSize={8} textAnchor="end" fill="#9a9ca3">
          all {N} left
        </text>
        <text x={(L + R) / 2} y={B + 12} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          half
        </text>
        {N <= 8 &&
          distribution(N).map((w, k) => (
            <text key={k} x={round3(L + k * bw + bw / 2)} y={round3(B - bars[k] * 80 - 4)} fontSize={9} textAnchor="middle" fill="#ececec">
              {w}
            </text>
          ))}
      </svg>
    </figure>
  );
}

/** Solid, liquid and gas as particle pictures, with water's standard entropies. */
export function PhaseBoxes({ values }: { values: { label: string; S: number }[] }) {
  const rng = seededRng(4);
  const W = 330;
  const H = 150;
  const box = (x: number, kind: number) => {
    const dots: { x: number; y: number }[] = [];
    if (kind === 0) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) dots.push({ x: x + 18 + c * 20, y: 30 + r * 20 });
    else if (kind === 1) for (let i = 0; i < 16; i++) dots.push({ x: x + 14 + rng() * 72, y: 60 + rng() * 44 });
    else for (let i = 0; i < 6; i++) dots.push({ x: x + 10 + rng() * 80, y: 20 + rng() * 84 });
    return (
      <g key={x}>
        <rect x={x} y={14} width={100} height={98} fill="none" stroke="#6c6f76" />
        {dots.map((d, i) => (
          <circle key={i} cx={round3(d.x)} cy={round3(d.y)} r={5} fill="#38bdf8" fillOpacity={0.8} />
        ))}
        <text x={x + 50} y={128} fontSize={9} textAnchor="middle" fill="#ececec">
          {values[kind].label}
        </text>
        <text x={x + 50} y={142} fontSize={9} textAnchor="middle" fill="#facc15" fontWeight={700}>
          S = {values[kind].S}
        </text>
      </g>
    );
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={values.map((v) => `${v.label}: S = ${v.S} J K⁻¹ mol⁻¹`).join("; ")}>
        {[0, 1, 2].map((k) => box(5 + k * 110, k))}
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">J K⁻¹ mol⁻¹</figcaption>
    </figure>
  );
}

/** The entropy of a mole of water from 0 to 400 K: rises, with jumps at melting and boiling. */
export function EntropyCurve({ upTo = 400 }: { upTo?: number }) {
  const W = 330;
  const H = 190;
  const L = 36;
  const R = 320;
  const T = 12;
  const B = 160;
  const X = (k: number) => round3(L + (k / 400) * (R - L));
  const Y = (s: number) => round3(B - (s / 220) * (B - T));
  const pts: string[] = [];
  for (let k = 0; k <= Math.min(400, upTo); k += 1) pts.push(`${pts.length ? "L" : "M"}${X(k)} ${Y(waterEntropy(k))}`);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Entropy of a mole of water against temperature: zero at 0 K, ${Math.round(waterEntropy(273.15))} for ice at 273 K, jumping to ${Math.round(waterEntropy(273.16))} on melting, ${Math.round(waterEntropy(373.15))} at 373 K, jumping to ${Math.round(waterEntropy(373.16))} on boiling`}>
        {[0, 50, 100, 150, 200].map((s) => (
          <g key={s}>
            <line x1={L} x2={R} y1={Y(s)} y2={Y(s)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(s) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {s}
            </text>
          </g>
        ))}
        {[0, 100, 200, 273, 373].map((k) => (
          <text key={k} x={X(k)} y={B + 12} fontSize={7.5} textAnchor="middle" fill="#9a9ca3">
            {k}
          </text>
        ))}
        <path d={pts.join(" ")} fill="none" stroke="#facc15" strokeWidth={2} />
        {upTo >= 273 && (
          <text x={X(273) - 4} y={Y(55)} fontSize={8} textAnchor="end" fill="#ececec">
            melts: +22
          </text>
        )}
        {upTo >= 373 && (
          <text x={X(373) - 4} y={Y(150)} fontSize={8} textAnchor="end" fill="#ececec">
            boils: +109
          </text>
        )}
        <text x={X(8)} y={Y(34)} fontSize={8} fill="#ececec">
          S = 0 at 0 K (third law)
        </text>
        <text x={(L + R) / 2} y={H - 4} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          temperature, K · S, J K⁻¹ mol⁻¹ (solid curve sketched; jumps and liquid from data)
        </text>
      </svg>
    </figure>
  );
}

/** N particles in a box of two halves, `left` of them on the left (placed at seeded spots), with a trace of the left count over time. */
export function ParticleBox({ N, history }: { N: number; history: number[] }) {
  const W = 320;
  const H = 210;
  const left = history[history.length - 1];
  const rng = seededRng(N * 7 + 3);
  const spots = Array.from({ length: N }, () => ({ x: rng(), y: rng() }));
  const tx = (i: number) => round3(20 + (i / Math.max(1, history.length - 1)) * 280);
  const ty = (v: number) => round3(198 - (v / N) * 60);
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${N} particles: ${left} on the left, ${N - left} on the right`}>
        <rect x={20} y={8} width={280} height={110} fill="none" stroke="#6c6f76" />
        <line x1={160} x2={160} y1={8} y2={118} stroke="#6c6f76" strokeDasharray="3 3" />
        {spots.map((s, i) => (
          <circle key={i} cx={round3((i < left ? 26 : 166) + s.x * 128)} cy={round3(14 + s.y * 98)} r={3.5} fill={i < left ? "#38bdf8" : "#f97316"} />
        ))}
        <text x={90} y={130} fontSize={9} textAnchor="middle" fill="#38bdf8">
          left {left}
        </text>
        <text x={230} y={130} fontSize={9} textAnchor="middle" fill="#f97316">
          right {N - left}
        </text>
        <line x1={20} x2={300} y1={ty(N / 2)} y2={ty(N / 2)} stroke="#4b4e54" strokeDasharray="2 3" />
        <path d={history.map((v, i) => `${i ? "L" : "M"}${tx(i)} ${ty(v)}`).join(" ")} fill="none" stroke="#38bdf8" strokeWidth={1.5} />
        <text x={20} y={H - 2} fontSize={7.5} fill="#9a9ca3">
          number on the left over time (dashed: half)
        </text>
      </svg>
    </figure>
  );
}
