"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { VISIBLE, visibleColour } from "@/chem-engine/structure/light";
import { round3 } from "@/lib/round";

export interface SpectrumLine {
  nm: number;
  key?: string;
  label?: string;
  highlight?: boolean;
}

export interface SpectrumBand {
  from: number;
  to: number;
  label?: string;
}

const W = 440;
const X0 = 20;
const X1 = W - 20;
const TOP = 22;
const BOT = 70;
const FULL = { min: 90, max: 2100 };

/**
 * A spectrum as it would appear on a screen after a prism: a continuous
 * rainbow, bright lines on black (emission), or dark lines on a rainbow
 * (absorption). `scale="full"` uses a log axis from the UV to the IR, with the
 * visible band in colour and the invisible regions marked.
 */
export function SpectrumStrip({
  mode,
  lines = [],
  bands = [],
  scale = "visible",
  caption,
}: {
  mode: "continuous" | "emission" | "absorption";
  lines?: SpectrumLine[];
  bands?: SpectrumBand[];
  scale?: "visible" | "full";
  caption?: React.ReactNode;
}) {
  const gid = `spec${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const lo = scale === "full" ? FULL.min : VISIBLE.min;
  const hi = scale === "full" ? FULL.max : VISIBLE.max;
  const x = (nm: number) =>
    round3(scale === "full" ? X0 + ((Math.log(nm) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (X1 - X0) : X0 + ((nm - lo) / (hi - lo)) * (X1 - X0));
  const vx0 = x(VISIBLE.min);
  const vx1 = x(VISIBLE.max);
  const stops = Array.from({ length: 38 }, (_, i) => VISIBLE.min + (i * (VISIBLE.max - VISIBLE.min)) / 37);
  const rainbow = mode !== "emission";
  const ticks = scale === "full" ? [100, 200, 400, 700, 1000, 2000] : [400, 450, 500, 550, 600, 650, 700, 750];
  const shown = lines.filter((l) => l.nm >= lo && l.nm <= hi);
  const describe = shown.map((l) => `${l.nm.toFixed(1)} nm`).join(", ");

  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox={`0 0 ${W} 100`} className="w-full max-w-lg" role="img" aria-label={`${mode} spectrum${describe ? `: lines at ${describe}` : ""}`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
            {stops.map((nm) => (
              <stop key={nm} offset={(nm - VISIBLE.min) / (VISIBLE.max - VISIBLE.min)} stopColor={visibleColour(nm) ?? "#000"} />
            ))}
          </linearGradient>
        </defs>
        {/* Invisible regions: black for emission; for absorption, a grey "detector reading" so dark lines still show. */}
        <rect x={X0} y={TOP} width={X1 - X0} height={BOT - TOP} fill={mode === "absorption" && scale === "full" ? "#33363b" : "#05070d"} stroke="#33363b" />
        {scale === "full" && (
          <>
            <text x={(X0 + vx0) / 2} y={TOP + 28} fontSize={9} textAnchor="middle" fill="#4b4e54">
              ultraviolet (invisible)
            </text>
            <text x={(vx1 + X1) / 2} y={TOP + 28} fontSize={9} textAnchor="middle" fill="#4b4e54">
              infrared (invisible)
            </text>
          </>
        )}
        {rainbow && <rect x={vx0} y={TOP} width={vx1 - vx0} height={BOT - TOP} fill={`url(#${gid})`} />}
        {mode === "emission" &&
          bands.map((b) => {
            const c = visibleColour((b.from + b.to) / 2) ?? "#6c6f76";
            return <motion.rect key={`${b.from}-${b.to}`} x={x(b.from)} y={TOP} width={Math.max(2, x(b.to) - x(b.from))} height={BOT - TOP} fill={c} opacity={0.55} initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} />;
          })}
        {shown.map((l) => {
          const visible = l.nm >= VISIBLE.min && l.nm <= VISIBLE.max;
          const colour = mode === "absorption" ? "#000" : visible ? visibleColour(l.nm)! : "#9a9ca3";
          return (
            <motion.g key={l.key ?? l.nm} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
              {l.highlight && <rect x={x(l.nm) - 4} y={TOP - 4} width={8} height={BOT - TOP + 8} fill="none" stroke="#fbbf24" strokeWidth={1.2} rx={2} />}
              <line x1={x(l.nm)} x2={x(l.nm)} y1={TOP} y2={BOT} stroke={colour} strokeWidth={visible ? 3 : 2} strokeDasharray={!visible && mode === "emission" ? "3 2" : undefined} />
              {l.label !== undefined && (
                <text x={x(l.nm)} y={TOP - 7} fontSize={8} textAnchor="middle" fill={l.highlight ? "#fbbf24" : "#d0d1d4"}>
                  {l.label}
                </text>
              )}
            </motion.g>
          );
        })}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={BOT} y2={BOT + 4} stroke="#6c6f76" />
            <text x={x(t)} y={BOT + 14} fontSize={8} textAnchor="middle" fill="#9a9ca3">
              {t}
            </text>
          </g>
        ))}
        <text x={X1} y={BOT + 26} fontSize={8} textAnchor="end" fill="#6c6f76">
          wavelength, nm (vacuum){scale === "full" ? ", log scale" : ""}
        </text>
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
