"use client";

import { useEffect, useRef } from "react";
import type { Isotope } from "@/chem-data/isotopes";
import { ISOTOPE_COLOURS } from "./lessonScript";

const W = 420;
const H = 260;
const ENTRY = { x: 40, y: 70 };
const STRAIGHT = 58;
const SPEED = 260; // drawing units per second
const SPAWN_PER_S = 34;
const R_MIN = 70;
const R_MAX = 170;

interface Ion {
  iso: number;
  s: number;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[Number(d)]);

/** Path radius for each isotope: heavier → larger radius. Linear in mass and exaggerated so the peaks separate visibly. */
function radii(isotopes: Isotope[]): number[] {
  const masses = isotopes.map((i) => i.mass);
  const lo = Math.min(...masses);
  const hi = Math.max(...masses);
  return masses.map((m) => (hi === lo ? (R_MIN + R_MAX) / 2 : R_MIN + ((m - lo) / (hi - lo)) * (R_MAX - R_MIN)));
}

/**
 * A (schematic) mass spectrometer. Ions of the element are fired down into a
 * magnetic field, curve round, and land on a detector: heavier ions curve
 * less and land further along. The bars count where they land. Each ion's
 * isotope is drawn at random in proportion to the abundances.
 */
export function MassSpectrometer({
  symbol,
  isotopes,
  running,
  resetKey,
  onCounts,
}: {
  symbol: string;
  isotopes: Isotope[];
  running: boolean;
  /** Change to clear the detector (e.g. a new sample). */
  resetKey: string;
  onCounts?: (counts: number[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isoRef = useRef(isotopes);
  const runningRef = useRef(running);
  const onCountsRef = useRef(onCounts);
  const symbolRef = useRef(symbol);

  useEffect(() => {
    symbolRef.current = symbol;
    isoRef.current = isotopes;
    runningRef.current = running;
    onCountsRef.current = onCounts;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    let ions: Ion[] = [];
    const counts = isoRef.current.map(() => 0);
    let spawnDebt = 0;
    let reportTimer = 0;
    let last: number | null = null;
    let frame: number;

    const pick = () => {
      const iso = isoRef.current;
      const total = iso.reduce((a, i) => a + i.abundance, 0);
      let r = Math.random() * total;
      for (let k = 0; k < iso.length; k++) {
        r -= iso[k].abundance;
        if (r < 0) return k;
      }
      return iso.length - 1;
    };

    const position = (s: number, r: number) => {
      if (s < STRAIGHT) return { x: ENTRY.x, y: ENTRY.y - STRAIGHT + s };
      const phi = Math.PI - (s - STRAIGHT) / r;
      return { x: ENTRY.x + r + r * Math.cos(phi), y: ENTRY.y + r * Math.sin(phi) };
    };

    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const iso = isoRef.current;
      const r = radii(iso);

      if (runningRef.current) {
        spawnDebt += dt * SPAWN_PER_S;
        while (spawnDebt >= 1) {
          spawnDebt -= 1;
          ions.push({ iso: pick(), s: 0 });
        }
      }
      ions = ions.filter((ion) => {
        ion.s += SPEED * dt;
        if (ion.s >= STRAIGHT + Math.PI * r[ion.iso]) {
          counts[ion.iso] += 1;
          return false;
        }
        return true;
      });
      reportTimer += dt;
      if (reportTimer > 0.25) {
        reportTimer = 0;
        onCountsRef.current?.(counts.slice());
      }

      // ── draw ──
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(217, 70, 239, 0.07)";
      ctx.fillRect(ENTRY.x - 10, ENTRY.y + 4, W - ENTRY.x, H - ENTRY.y - 8);
      ctx.fillStyle = "#c084fc";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("magnetic field (into the screen): bends the ions", ENTRY.x + 4, H - 10);

      ctx.fillStyle = "#33363b";
      ctx.fillRect(ENTRY.x - 16, 2, 32, 12);
      ctx.fillStyle = "#9a9ca3";
      ctx.fillText("ion source", ENTRY.x + 20, 12);

      ctx.strokeStyle = "#e5e5e7";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ENTRY.x + 2 * R_MIN - 30, ENTRY.y);
      ctx.lineTo(W - 6, ENTRY.y);
      ctx.stroke();
      ctx.fillStyle = "#9a9ca3";


      const max = Math.max(1, ...counts);
      const total = counts.reduce((a, b) => a + b, 0);
      iso.forEach((i, k) => {
        const x = ENTRY.x + 2 * r[k];
        const h = (counts[k] / max) * 46;
        ctx.fillStyle = ISOTOPE_COLOURS[k];
        ctx.fillRect(x - 7, ENTRY.y - 2 - h, 14, h);
        ctx.textAlign = "center";
        ctx.fillStyle = "#e5e5e7";
        ctx.fillText(`${sup(i.massNumber)}${symbolRef.current}`, x, ENTRY.y - 54);
        ctx.fillStyle = "#9a9ca3";
        ctx.fillText(`${i.mass.toFixed(3)} u`, x, ENTRY.y + 16);
        if (total > 0) ctx.fillText(`${((counts[k] / total) * 100).toFixed(0)} %`, x, ENTRY.y + 28);
      });

      for (const ion of ions) {
        const p = position(ion.s, r[ion.iso]);
        ctx.fillStyle = ISOTOPE_COLOURS[ion.iso];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [resetKey]);

  return (
    <figure className="flex flex-col items-center gap-1">
      <canvas ref={canvasRef} style={{ width: W, height: H }} className="max-w-full" role="img" aria-label={`Mass spectrometer sorting ${symbol} atoms by mass`} />
      <figcaption className="text-center text-[10px] text-foreground-muted">
        Ions land on the detector (the white line); the bars count them. Heavier ions curve less and land further along. Schematic, not to
        scale: the separation between peaks is exaggerated so you can see it.
      </figcaption>
    </figure>
  );
}
