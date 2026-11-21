"use client";

import { useEffect, useRef } from "react";
import { seededRng } from "@/chem-engine/structure/noise";
import { orbitalName, psi, realOrbital, toPm } from "@/chem-engine/structure/orbitals";

/** Colours for the sign of ψ: these mark phase, not charge. */
export const PHASE_COLOUR = { plus: "#38bdf8", minus: "#f97316" } as const;

const GRID = 140;

/** Half-width of the view, a₀: enough to hold almost all of an orbital of shell n. */
export const cloudExtent = (n: number) => 1.6 * n * n + 4;

/**
 * A dot picture of an orbital: each dot is one "where was the electron?"
 * snapshot, sampled from ψ² in one plane through the nucleus, and coloured by
 * the sign of ψ. A true sampling, but of a 2-D slice of a 3-D cloud.
 */
export function OrbitalCloud({
  n,
  orbital,
  extent,
  dots = 3500,
  boundaryA0,
  size = 260,
  caption,
  showPlane = true,
}: {
  n: number;
  orbital: string;
  /** Half-width of the view, a₀ (defaults to fit the shell). */
  extent?: number;
  dots?: number;
  /** Radius of a boundary circle to draw, a₀. */
  boundaryA0?: number;
  size?: number;
  caption?: React.ReactNode;
  showPlane?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const o = realOrbital(orbital);
  const half = extent ?? cloudExtent(n);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // ψ on a grid in the drawing plane.
    const { u, v } = o.plane;
    const vals = new Float64Array(GRID * GRID);
    let total = 0;
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const a = ((i + 0.5) / GRID - 0.5) * 2 * half;
        const b = (0.5 - (j + 0.5) / GRID) * 2 * half;
        const p = psi(n, o, a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]);
        vals[j * GRID + i] = p;
        total += p * p;
      }
    }
    // Sample cells in proportion to ψ², with a seeded generator so the picture is stable.
    const rng = seededRng(n * 1000 + orbital.length * 37 + orbital.charCodeAt(0));
    const cell = size / GRID;
    const cumulative = new Float64Array(GRID * GRID);
    let acc = 0;
    for (let k = 0; k < vals.length; k++) {
      acc += (vals[k] * vals[k]) / total;
      cumulative[k] = acc;
    }
    for (let d = 0; d < dots; d++) {
      const target = rng();
      let lo = 0;
      let hi = cumulative.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cumulative[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      const i = lo % GRID;
      const j = Math.floor(lo / GRID);
      ctx.fillStyle = vals[lo] >= 0 ? PHASE_COLOUR.plus : PHASE_COLOUR.minus;
      ctx.globalAlpha = 0.75;
      ctx.fillRect((i + rng()) * cell, (j + rng()) * cell, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
    // Nucleus, boundary and scale bar.
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (boundaryA0) {
      ctx.strokeStyle = "#fbbf24";
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, (boundaryA0 / half) * (size / 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const pmPerPx = toPm(2 * half) / size;
    const barPm = pmPerPx * size > 1500 ? 500 : pmPerPx * size > 600 ? 200 : 100;
    const barPx = barPm / pmPerPx;
    ctx.strokeStyle = "#e5e5e7";
    ctx.fillStyle = "#e5e5e7";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, size - 10);
    ctx.lineTo(8 + barPx, size - 10);
    ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.fillText(`${barPm} pm`, 10, size - 14);
  }, [n, orbital, o, half, dots, boundaryA0, size]);

  return (
    <figure className="flex flex-col items-center gap-1">
      <canvas
        ref={ref}
        role="img"
        aria-label={`${orbitalName(n, o.l)}${o.l > 0 ? ` ${o.label}` : ""} orbital: dot picture in the ${o.plane.name}`}
        className="rounded-lg bg-background/80"
        style={{ width: size, maxWidth: "100%", aspectRatio: "1 / 1" }}
      />
      <figcaption className="text-center text-[11px] text-foreground-muted">
        {caption ?? (
          <>
            <span className="font-semibold text-foreground">
              {n}
              {o.l === 0 ? "s" : o.label}
            </span>
            {showPlane && ` · ${o.plane.name}`}
          </>
        )}
      </figcaption>
    </figure>
  );
}

export function PhaseKey() {
  return (
    <div className="flex justify-center gap-3 text-[10px] text-foreground-muted">
      <span className="flex items-center gap-1">
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: PHASE_COLOUR.plus }} /> ψ positive
      </span>
      <span className="flex items-center gap-1">
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: PHASE_COLOUR.minus }} /> ψ negative
      </span>
      <span>dot density ∝ ψ²</span>
    </div>
  );
}
