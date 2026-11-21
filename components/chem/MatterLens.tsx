"use client";

import { useEffect, useRef } from "react";
import { elementColor } from "@/constants/theme";
import {
  atomRadius,
  spriteExtent,
  spriteFor,
  type SpriteAtom,
} from "./molecules";

export type Arrangement = "lattice" | "open-lattice" | "liquid" | "gas";

export interface LensParticleSpec {
  formula: string;
  count: number;
  /** Drawn as one grain or droplet (many molecules), labelled with this name. */
  clump?: string;
}

interface Particle {
  sprite: SpriteAtom[];
  clump?: string;
  clumpColour: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  home: { x: number; y: number };
  phase: number;
}

const W = 320;
const H = 220;
const PAD = 10;
const CLUMP_R = 16;
const CLUMP_COLOUR: Record<string, string> = {
  "fat droplet": "#fef3c7",
  "sand grain": "#a8a29e",
};

/** Lattice sites from the bottom up; the open lattice (ice) leaves every third site of a hexagonal grid empty, as a honeycomb. */
function latticeSites(
  n: number,
  d: number,
  open: boolean,
): { x: number; y: number }[] {
  const a = open ? d * 1.08 : d;
  const rowH = a * 0.866;
  const cols = Math.floor((W - 2 * PAD - a / 2) / a);
  const sites: { x: number; y: number }[] = [];
  for (let row = 0; sites.length < n && row < 60; row++) {
    for (let col = 0; col < cols && sites.length < n; col++) {
      const q = col - Math.floor(row / 2);
      if (open && (((q - row) % 3) + 3) % 3 === 0) continue;
      sites.push({
        x: PAD + a / 2 + col * a + (row % 2 ? a / 2 : 0),
        y: H - PAD - a / 2 - row * rowH,
      });
    }
  }
  return sites;
}

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A live particle view of a sample: a lattice vibrating in place, a liquid
 * sliding about at the bottom, or a gas flying across the whole box. When
 * `arrangement` changes, the same particles move into the new arrangement;
 * they are never resized or replaced. Illustrative, not a simulation.
 */
export function MatterLens({
  species,
  arrangement,
  zoom = 1,
  ruler,
  caption,
  label,
}: {
  species: LensParticleSpec[];
  arrangement: Arrangement;
  /** Below 1 zooms out (e.g. steam, so a few molecules stay in view). */
  zoom?: number;
  /** Label for a size bar the width of one particle of the first species. */
  ruler?: string;
  caption?: React.ReactNode;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arrangementRef = useRef(arrangement);
  const zoomRef = useRef(zoom);
  const rulerRef = useRef(ruler);
  const key = JSON.stringify(species);

  useEffect(() => {
    arrangementRef.current = arrangement;
    zoomRef.current = zoom;
    rulerRef.current = ruler;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const specs: LensParticleSpec[] = JSON.parse(key);
    const molecular = specs.filter((s) => !s.clump);
    const count = specs.reduce((a, s) => a + s.count, 0);
    const extent = Math.max(
      ...molecular.map((s) =>
        Math.max(spriteExtent(s.formula).w, spriteExtent(s.formula).h),
      ),
      4,
    );
    const baseD = 2 * extent + 3;
    // Scale so a packed arrangement fills a bit under half the box, leaving room for the size bar.
    const scale = Math.min(
      2.2,
      Math.max(
        0.6,
        Math.sqrt(
          (0.42 * (W - 2 * PAD) * (H - 2 * PAD)) / (count * baseD * baseD),
        ),
      ),
    );
    const d = baseD * scale;

    const kinds = shuffle(
      specs.flatMap((s) => Array.from({ length: s.count }, () => s)),
    );
    const sites = latticeSites(
      kinds.length,
      d,
      arrangementRef.current === "open-lattice",
    );
    const particles: Particle[] = kinds.map((s, i) => {
      const home = sites[i] ?? { x: W / 2, y: H / 2 };
      return {
        sprite: spriteFor(s.formula),
        clump: s.clump,
        clumpColour: (s.clump && CLUMP_COLOUR[s.clump]) ?? "#e5e5e7",
        x: home.x,
        y: home.y,
        vx: 0,
        vy: 0,
        angle: arrangementRef.current.includes("lattice")
          ? 0
          : Math.random() * Math.PI * 2,
        spin: 0,
        home,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let current: Arrangement | null = null;
    let last: number | null = null;
    let t = 0;
    let frame: number;

    const enter = (a: Arrangement) => {
      current = a;
      if (a === "lattice" || a === "open-lattice") {
        latticeSites(particles.length, d, a === "open-lattice").forEach(
          (h, i) => (particles[i].home = h),
        );
      }
      for (const p of particles) {
        const speed =
          a === "gas" ? 90 + Math.random() * 60 : a === "liquid" ? 20 : 0;
        const dir = Math.random() * Math.PI * 2;
        p.vx = speed * Math.cos(dir);
        p.vy = speed * Math.sin(dir);
        p.spin =
          a === "gas"
            ? (Math.random() - 0.5) * 4
            : a === "liquid"
              ? (Math.random() - 0.5) * 1.2
              : 0;
      }
    };

    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const a = arrangementRef.current;
      if (a !== current) enter(a);
      const z = zoomRef.current;
      const s = scale * z;
      const dd = d * z;
      // A liquid fills the bottom: about one particle's area each, packed.
      const liquidTop =
        H -
        PAD -
        Math.min(
          H - 2 * PAD,
          (particles.length * dd * dd * 1.25) / (W - 2 * PAD),
        );

      if (a === "lattice" || a === "open-lattice") {
        for (const p of particles) {
          const k = Math.min(1, dt * 3);
          // Homes are laid out at zoom 1; scale them about the bottom centre.
          const hx = W / 2 + (p.home.x - W / 2) * z;
          const hy = H - PAD - (H - PAD - p.home.y) * z;
          p.x += (hx - p.x) * k;
          p.y += (hy - p.y) * k;
          p.angle += (0 - p.angle) * k;
        }
      } else {
        const top = a === "gas" ? PAD : liquidTop;
        for (const p of particles) {
          if (a === "liquid") {
            p.vx += (Math.random() - 0.5) * 60 * dt;
            p.vy += (Math.random() - 0.5) * 60 * dt;
            const sp = Math.hypot(p.vx, p.vy);
            if (sp > 28) {
              p.vx *= 28 / sp;
              p.vy *= 28 / sp;
            }
            if (p.y < top + dd / 2) p.vy += 300 * dt;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.spin * dt;
          const r = p.clump ? CLUMP_R * s : dd / 2;
          // Bounce off the walls (and, for a gas, the lid).
          if (p.x < PAD + r) {
            p.x = PAD + r;
            p.vx = Math.abs(p.vx);
          }
          if (p.x > W - PAD - r) {
            p.x = W - PAD - r;
            p.vx = -Math.abs(p.vx);
          }
          if (p.y > H - PAD - r) {
            p.y = H - PAD - r;
            p.vy = -Math.abs(p.vy);
          }
          if (a === "gas" && p.y < PAD + r) {
            p.y = PAD + r;
            p.vy = Math.abs(p.vy);
          }
        }
        if (a === "liquid") {
          // Soft repulsion keeps a liquid's particles touching but not overlapping.
          for (let pass = 0; pass < 3; pass++)
            for (let i = 0; i < particles.length; i++) {
              for (let j = i + 1; j < particles.length; j++) {
                const p = particles[i];
                const q = particles[j];
                const min =
                  ((p.clump ? CLUMP_R * s : dd / 2) +
                    (q.clump ? CLUMP_R * s : dd / 2)) *
                  0.95;
                const dx = q.x - p.x;
                const dy = q.y - p.y;
                const dist = Math.hypot(dx, dy) || 0.01;
                if (dist < min) {
                  const push = ((min - dist) / dist) * 0.5;
                  p.x -= dx * push;
                  p.y -= dy * push;
                  q.x += dx * push;
                  q.y += dy * push;
                }
              }
            }
        }
      }

      // ── draw ──
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        const jitter = a === "lattice" || a === "open-lattice" ? 1.2 : 0;
        const x = p.x + jitter * Math.sin(t * 9 + p.phase);
        const y = p.y + jitter * Math.cos(t * 11 + p.phase);
        if (p.clump) {
          ctx.fillStyle = p.clumpColour;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(x, y, CLUMP_R * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#0e0f11";
          ctx.font = `${Math.max(7, 7 * s)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(p.clump, x, y + 3);
          continue;
        }
        const cos = Math.cos(p.angle);
        const sin = Math.sin(p.angle);
        for (const at of p.sprite) {
          ctx.fillStyle = elementColor(at.el);
          ctx.strokeStyle = "#0e0f11";
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.arc(
            x + (at.x * cos - at.y * sin) * s,
            y + (at.x * sin + at.y * cos) * s,
            atomRadius(at.el) * s,
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.stroke();
        }
      }
      const rl = rulerRef.current;
      if (rl && molecular[0]) {
        const len = 2 * spriteExtent(molecular[0].formula).w * s;
        ctx.strokeStyle = "#fbbf24";
        ctx.fillStyle = "#fbbf24";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(PAD + 4, PAD + 6);
        ctx.lineTo(PAD + 4 + len, PAD + 6);
        ctx.moveTo(PAD + 4, PAD + 2);
        ctx.lineTo(PAD + 4, PAD + 10);
        ctx.moveTo(PAD + 4 + len, PAD + 2);
        ctx.lineTo(PAD + 4 + len, PAD + 10);
        ctx.stroke();
        ctx.font = "9px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(rl, PAD + 10 + len, PAD + 9);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key]);

  const legend = [
    ...new Set(
      species
        .filter((s) => !s.clump)
        .flatMap((s) => spriteFor(s.formula).map((a) => a.el)),
    ),
  ];
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="w-full max-w-md rounded-lg bg-background/70"
        style={{ aspectRatio: `${W} / ${H}` }}
      />
      {caption && (
        <figcaption className="text-center text-[11px] text-foreground-muted">
          {caption}
        </figcaption>
      )}
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[10px] text-foreground-muted">
        {legend.map((el) => (
          <span key={el} className="flex items-center gap-1">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: elementColor(el) }}
            />
            {el}
          </span>
        ))}
        <span>illustrative: positions and speeds are not to scale</span>
      </div>
    </figure>
  );
}
