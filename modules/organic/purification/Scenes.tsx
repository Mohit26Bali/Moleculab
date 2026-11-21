"use client";

import { spot } from "@/chem-engine/organic/purification";
import { round3 } from "@/lib/round";

/**
 * A strip of chromatography paper: the pencil start line, the solvent front
 * (shaded) at `frontMm`, and a spot for each component at Rf × front.
 * `maxMm` is the strip's usable height.
 */
export function ChromaPaper({
  components,
  frontMm,
  maxMm = 90,
  label,
  showRf = false,
}: {
  components: { name: string; colour: string; rf: number }[];
  frontMm: number;
  maxMm?: number;
  label: string;
  showRf?: boolean;
}) {
  const W = 120;
  const H = 230;
  const base = 200;
  const scale = (base - 20) / maxMm;
  const y = (mm: number) => round3(base - mm * scale);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-[9rem]"
        role="img"
        aria-label={`${label}: solvent front ${frontMm.toFixed(0)} mm; ${components.map((c) => `${c.name} at ${(c.rf * frontMm).toFixed(0)} mm (Rf ${c.rf.toFixed(2)})`).join("; ")}`}
      >
        <rect
          x={30}
          y={10}
          width={60}
          height={205}
          fill="#f5f5f4"
          fillOpacity={0.9}
        />
        <rect
          x={30}
          y={y(frontMm)}
          width={60}
          height={round3(215 - y(frontMm))}
          fill="#93c5fd"
          fillOpacity={0.25}
        />
        <line
          x1={30}
          x2={90}
          y1={y(frontMm)}
          y2={y(frontMm)}
          stroke="#2563eb"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
        <line
          x1={30}
          x2={90}
          y1={base}
          y2={base}
          stroke="#52525b"
          strokeWidth={0.8}
        />
        <rect
          x={22}
          y={212}
          width={76}
          height={14}
          fill="#93c5fd"
          fillOpacity={0.35}
        />
        {components.map((c, i) => {
          const s = spot(c.rf, frontMm);
          const cx =
            60 +
            (components.length > 1 ? (i - (components.length - 1) / 2) * 3 : 0);
          return (
            <ellipse
              key={c.name}
              cx={cx}
              cy={y(s.centre)}
              rx={9}
              ry={round3(Math.max(2.5, s.halfHeight * scale))}
              fill={c.colour}
              fillOpacity={0.75}
            />
          );
        })}
        {showRf &&
          [...components]
            .sort((a, b) => b.rf - a.rf)
            .map((c, i) => (
              <text
                key={`t${c.name}`}
                x={i % 2 ? 105 : 93}
                y={round3(y(c.rf * frontMm) + 3)}
                fontSize={7}
                fill="#ececec"
              >
                {c.rf.toFixed(2)}
              </text>
            ))}
        <text
          x={26}
          y={round3(y(frontMm) + 3)}
          fontSize={6.5}
          textAnchor="end"
          fill="#60a5fa"
        >
          front
        </text>
        <text
          x={26}
          y={base + 3}
          fontSize={6.5}
          textAnchor="end"
          fill="#9a9ca3"
        >
          start
        </text>
      </svg>
      <figcaption className="text-center text-[11px] text-foreground-muted">
        {label}
      </figcaption>
    </figure>
  );
}

/** Solubility (g per 100 g water) against temperature, with markers at chosen temperatures. */
export function SolubilityCurve({
  points,
  marks = [],
  loading,
}: {
  points: { T: number; s: number }[];
  marks?: number[];
  loading?: number;
}) {
  const W = 320;
  const H = 170;
  const L = 34;
  const R = 308;
  const T = 12;
  const B = 136;
  const sMax = 6.5;
  const X = (t: number) => round3(L + (t / 100) * (R - L));
  const Y = (s: number) => round3(B - (Math.min(sMax, s) / sMax) * (B - T));
  const interp = (t: number) => {
    for (let i = 1; i < points.length; i++)
      if (t <= points[i].T)
        return (
          points[i - 1].s +
          ((points[i].s - points[i - 1].s) * (t - points[i - 1].T)) /
            (points[i].T - points[i - 1].T)
        );
    return points[points.length - 1].s;
  };
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-md"
        role="img"
        aria-label={`Benzoic acid solubility: ${points.map((p) => `${p.s} g at ${p.T} °C`).join(", ")}`}
      >
        <line x1={L} x2={R} y1={B} y2={B} stroke="#6c6f76" />
        <line x1={L} x2={L} y1={T} y2={B} stroke="#6c6f76" />
        {[0, 20, 40, 60, 80, 100].map((t) => (
          <text
            key={t}
            x={X(t)}
            y={B + 11}
            fontSize={7.5}
            textAnchor="middle"
            fill="#9a9ca3"
          >
            {t}
          </text>
        ))}
        {[0, 2, 4, 6].map((s) => (
          <text
            key={s}
            x={L - 4}
            y={Y(s) + 3}
            fontSize={7.5}
            textAnchor="end"
            fill="#9a9ca3"
          >
            {s}
          </text>
        ))}
        <text
          x={(L + R) / 2}
          y={H - 6}
          fontSize={8}
          textAnchor="middle"
          fill="#9a9ca3"
        >
          temperature, °C
        </text>
        <text x={L + 4} y={T + 6} fontSize={8} fill="#9a9ca3">
          g per 100 g water
        </text>
        <path
          d={`M${points.map((p) => `${X(p.T)} ${Y(p.s)}`).join(" L")}`}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2}
        />
        {loading !== undefined && (
          <g>
            <line
              x1={L}
              x2={R}
              y1={Y(loading)}
              y2={Y(loading)}
              stroke="#f59e0b"
              strokeDasharray="4 3"
              strokeWidth={0.9}
            />
            <text
              x={R}
              y={Y(loading) - 3}
              fontSize={7.5}
              textAnchor="end"
              fill="#fbbf24"
            >
              your sample: {loading.toFixed(1)} g per 100 g
            </text>
          </g>
        )}
        {marks.map((t) => (
          <g key={t}>
            <circle cx={X(t)} cy={Y(interp(t))} r={3.5} fill="#38bdf8" />
            <text x={X(t) + 4} y={Y(interp(t)) - 5} fontSize={8} fill="#ececec">
              {interp(t).toFixed(2)} g at {t} °C
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** A beaker of solution at T °C with `crystals` needle crystals forming as it cools. */
export function CrystalBeaker({
  T,
  crystals,
  solid = 0,
}: {
  T: number;
  crystals: number;
  solid?: number;
}) {
  const n = Math.round(crystals);
  const hot = T > 60;
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg
        viewBox="0 0 240 170"
        className="w-full max-w-[15rem]"
        role="img"
        aria-label={`Benzoic acid solution at ${Math.round(T)} °C: ${n > 0 ? "needle crystals forming" : solid > 0 ? "some solid not dissolved" : "clear"}`}
      >
        <rect
          x={52}
          y={60}
          width={136}
          height={86}
          fill={hot ? "#fdba74" : "#cfe3ff"}
          fillOpacity={hot ? 0.18 : 0.12}
        />
        <path
          d="M48 40 L52 146 Q52 152 58 152 L182 152 Q188 152 188 146 L192 40"
          fill="none"
          stroke="#9a9ca3"
          strokeWidth={1.4}
        />
        {Array.from({ length: n }, (_, i) => {
          const x = 60 + ((i * 37) % 118);
          const y = 146 - ((i * 13) % 40);
          const a = ((i * 53) % 180) - 90;
          const r = (a * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={round3(x + 9 * Math.cos(r))}
              y2={round3(y + 9 * Math.sin(r))}
              stroke="#f5f5f4"
              strokeWidth={1.4}
              strokeLinecap="round"
            />
          );
        })}
        {solid > 0 && (
          <ellipse
            cx={120}
            cy={147}
            rx={round3(10 + 30 * solid)}
            ry={4}
            fill="#e7e5e4"
          />
        )}
        <text
          x={120}
          y={166}
          fontSize={9}
          textAnchor="middle"
          fill={hot ? "#fb923c" : "#93c5fd"}
        >
          {Math.round(T)} °C
        </text>
      </svg>
    </figure>
  );
}
