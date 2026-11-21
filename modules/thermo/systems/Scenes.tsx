"use client";

import type { SystemKind, Trace } from "@/chem-engine/thermo/systems";
import { round3 } from "@/lib/round";

const KINDS: SystemKind[] = ["open", "closed", "isolated"];
export const KIND_COLOUR: Record<SystemKind, string> = { open: "#f97316", closed: "#38bdf8", isolated: "#4ade80" };
export const KIND_NAME: Record<SystemKind, string> = { open: "open beaker", closed: "stoppered flask", isolated: "vacuum flask" };

/**
 * The same reaction in an open beaker, a stoppered flask and a vacuum flask,
 * each on a balance with a thermometer. `i` indexes into the traces (seconds).
 */
export function ContainersScene({ traces, i, gas, startMass = 150 }: { traces: Record<SystemKind, Trace>; i: number; gas: string | null; startMass?: number }) {
  const W = 340;
  const H = 200;
  const going = i > 0 && i < 120;
  const bubble = (cx: number, top: number, escape: boolean) =>
    gas && going
      ? [0, 1, 2, 3].map((k) => {
          const y = 150 - ((i * 3 + k * 17) % (escape ? 120 : 60));
          return y > top - (escape ? 40 : 0) ? <circle key={k} cx={cx - 6 + k * 4} cy={round3(y)} r={2} fill="#ececec" fillOpacity={0.7} /> : null;
        })
      : null;
  const reading = (k: SystemKind) => traces[k].T[Math.min(i, traces[k].T.length - 1)];
  const mass = (k: SystemKind) => startMass + traces[k].dm[Math.min(i, traces[k].dm.length - 1)];
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={KINDS.map((k) => `${KIND_NAME[k]}: ${reading(k).toFixed(1)} °C, balance ${mass(k).toFixed(3)} g`).join("; ")}>
        {KINDS.map((k, n) => {
          const cx = 60 + n * 110;
          return (
            <g key={k}>
              {k === "open" && <path d={`M${cx - 30} 80 L${cx - 30} 160 L${cx + 30} 160 L${cx + 30} 80`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />}
              {k === "closed" && (
                <g>
                  <path d={`M${cx - 8} 80 L${cx - 8} 100 L${cx - 32} 155 Q${cx - 33} 160 ${cx - 28} 160 L${cx + 28} 160 Q${cx + 33} 160 ${cx + 32} 155 L${cx + 8} 100 L${cx + 8} 80`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
                  <rect x={cx - 10} y={72} width={20} height={10} rx={2} fill="#78716c" />
                </g>
              )}
              {k === "isolated" && (
                <g>
                  <rect x={cx - 32} y={70} width={64} height={92} rx={8} fill="none" stroke="#d6d3d1" strokeWidth={1.5} />
                  <rect x={cx - 26} y={76} width={52} height={80} rx={6} fill="none" stroke="#a8a29e" strokeDasharray="2 2" />
                  <rect x={cx - 14} y={64} width={28} height={10} rx={2} fill="#78716c" />
                </g>
              )}
              <rect x={cx - 26} y={128} width={52} height={30} fill="#7dd3fc" fillOpacity={0.3} />
              {bubble(cx, k === "open" ? 80 : 100, k === "open")}
              <rect x={cx - 38} y={163} width={76} height={14} rx={2} fill="#2a2d32" stroke="#4b4e54" />
              <text x={cx} y={173} fontSize={8} textAnchor="middle" fill="#ececec" fontFamily="monospace">
                {mass(k).toFixed(3)} g
              </text>
              <text x={cx} y={58} fontSize={11} textAnchor="middle" fill={KIND_COLOUR[k]} fontFamily="monospace">
                {reading(k).toFixed(1)} °C
              </text>
              <text x={cx} y={193} fontSize={8} textAnchor="middle" fill="#9a9ca3">
                {KIND_NAME[k]}
              </text>
            </g>
          );
        })}
        <text x={W / 2} y={14} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {i}s after adding · room 25 °C
        </text>
      </svg>
    </figure>
  );
}

/** Temperature (and, beneath it, mass change) against time for the three containers, up to `i` seconds. */
export function TraceChart({ traces, i, showMass = true }: { traces: Record<SystemKind, Trace>; i: number; showMass?: boolean }) {
  const W = 340;
  const L = 36;
  const R = 330;
  const n = traces.open.t.length - 1;
  const X = (s: number) => round3(L + (s / n) * (R - L));
  const all = KINDS.flatMap((k) => traces[k].T);
  const lo = Math.min(25, ...all) - 1;
  const hi = Math.max(25, ...all) + 1;
  const T1 = 12;
  const B1 = 112;
  const Y = (v: number) => round3(B1 - ((v - lo) / (hi - lo)) * (B1 - T1));
  const minDm = Math.min(-0.001, ...KINDS.flatMap((k) => traces[k].dm));
  const T2 = 140;
  const B2 = 190;
  const Ym = (v: number) => round3(T2 + (v / minDm) * (B2 - T2));
  const path = (vals: number[], f: (v: number) => number) => vals.slice(0, i + 1).map((v, s) => `${s ? "L" : "M"}${X(s)} ${f(v)}`).join(" ");
  const H = showMass ? 214 : 132;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Temperature against time: ${KINDS.map((k) => `${KIND_NAME[k]} ${traces[k].T[i].toFixed(1)} °C at ${i} s`).join(", ")}`}>
        <text x={4} y={9} fontSize={7.5} fill="#9a9ca3">
          °C
        </text>
        {[...new Set([Math.ceil(lo / 5) * 5, Math.round((lo + hi) / 10) * 5, Math.floor(hi / 5) * 5])].filter((v) => v >= lo && v <= hi).map((v) => (
          <g key={v}>
            <line x1={L} x2={R} y1={Y(v)} y2={Y(v)} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={Y(v) + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {v}
            </text>
          </g>
        ))}
        {KINDS.map((k) => (
          <path key={k} d={path(traces[k].T, Y)} fill="none" stroke={KIND_COLOUR[k]} strokeWidth={1.8} />
        ))}
        <text x={R} y={B1 + 11} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
          time: 0–{n} s
        </text>
        {showMass && (
          <g>
            <text x={4} y={T2 - 4} fontSize={7.5} fill="#9a9ca3">
              mass change, g
            </text>
            <line x1={L} x2={R} y1={T2} y2={T2} stroke="#2a2d32" strokeWidth={0.6} />
            <text x={L - 4} y={T2 + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              0
            </text>
            <text x={L - 4} y={B2 + 3} fontSize={7.5} textAnchor="end" fill="#9a9ca3">
              {minDm < -0.001 ? `−${(-minDm).toFixed(minDm > -0.1 ? 3 : 2)}` : ""}
            </text>
            {KINDS.map((k) => (
              <path key={k} d={path(traces[k].dm, Ym)} fill="none" stroke={KIND_COLOUR[k]} strokeWidth={1.8} strokeDasharray={k === "closed" ? "4 3" : undefined} />
            ))}
          </g>
        )}
        <g>
          {KINDS.map((k, n2) => (
            <text key={k} x={L + 6 + n2 * 96} y={H - 3} fontSize={8} fill={KIND_COLOUR[k]}>
              ■ {KIND_NAME[k]}
            </text>
          ))}
        </g>
      </svg>
    </figure>
  );
}

/** A beaker of solution poured into two equal halves (`t` 0–1), with what does and doesn't halve. */
export function SplitScene({ t }: { t: number }) {
  const W = 320;
  const H = 170;
  const k = Math.min(1, t * 1.3);
  const level = (frac: number) => 140 - 70 * frac;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`A beaker of blue solution ${k > 0.5 ? "split into two equal halves: each has half the mass and volume, but the same temperature and concentration" : "about to be split"}`}>
        {[{ x: 70, f: 1 - 0.5 * k }, { x: 230, f: 0.5 * k }].map((b, n) => (
          <g key={n}>
            <path d={`M${b.x - 40} 60 L${b.x - 40} 140 L${b.x + 40} 140 L${b.x + 40} 60`} fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
            {b.f > 0.01 && <rect x={b.x - 39} y={round3(level(b.f))} width={78} height={round3(140 - level(b.f))} fill="#3b82f6" fillOpacity={0.45} />}
            <text x={b.x} y={158} fontSize={8.5} textAnchor="middle" fill="#ececec">
              {Math.round(100 * b.f)} mL · 25.0 °C
            </text>
          </g>
        ))}
        {k > 0.1 && k < 0.95 && <path d="M110 70 Q150 30 190 70" fill="none" stroke="#3b82f6" strokeOpacity={0.6} strokeWidth={3} />}
        <text x={W / 2} y={20} fontSize={8.5} textAnchor="middle" fill="#9a9ca3">
          0.10 M CuSO₄ solution, poured into two
        </text>
      </svg>
    </figure>
  );
}

/**
 * Joule's two routes to warm water by the same amount: a burner (heat in, no
 * work) and a paddle turned by a falling weight inside an insulated can (work
 * in, no heat). `t` 0–1 runs both.
 */
export function JouleScene({ t, dT = 10 }: { t: number; dT?: number }) {
  const W = 340;
  const H = 200;
  const k = Math.min(1, t);
  const temp = 25 + dT * k;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`Warming 100 g of water from 25 to ${25 + dT} °C two ways: a burner (heat), and a falling weight turning a paddle in an insulated can (work). Both now at ${temp.toFixed(1)} °C`}>
        {/* burner route */}
        <path d="M30 70 L30 140 L110 140 L110 70" fill="none" stroke="#9a9ca3" strokeWidth={1.5} />
        <rect x={31} y={95} width={78} height={44} fill="#7dd3fc" fillOpacity={0.35} />
        <path d={`M60 175 Q70 ${round3(150 - 8 * Math.sin(t * 40))} 70 150 Q72 ${round3(160 + 6 * Math.cos(t * 33))} 80 175 Z`} fill="#38bdf8" fillOpacity={t > 0 && t < 1 ? 0.8 : 0.25} />
        <text x={70} y={60} fontSize={11} textAnchor="middle" fill="#fb923c" fontFamily="monospace">
          {temp.toFixed(1)} °C
        </text>
        <text x={70} y={194} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          burner: q in, w = 0
        </text>
        {/* paddle route */}
        <rect x={190} y={70} width={84} height={74} rx={6} fill="none" stroke="#d6d3d1" strokeWidth={1.5} />
        <rect x={195} y={95} width={74} height={44} fill="#7dd3fc" fillOpacity={0.35} />
        <line x1={232} x2={232} y1={50} y2={130} stroke="#9a9ca3" strokeWidth={2} />
        <g transform={`rotate(${round3(t * 720)} 232 120)`}>
          <rect x={218} y={117} width={28} height={6} fill="#a8a29e" />
        </g>
        <path d="M232 50 L300 50" fill="none" stroke="#9a9ca3" />
        <circle cx={300} cy={50} r={6} fill="none" stroke="#9a9ca3" />
        <line x1={306} x2={306} y1={50} y2={round3(70 + 90 * k)} stroke="#9a9ca3" />
        <rect x={298} y={round3(70 + 90 * k)} width={16} height={16} fill="#78716c" />
        <text x={196} y={60} fontSize={11} textAnchor="middle" fill="#fb923c" fontFamily="monospace">
          {temp.toFixed(1)} °C
        </text>
        <text x={240} y={194} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          falling weight, paddle: w in, q = 0
        </text>
      </svg>
    </figure>
  );
}
