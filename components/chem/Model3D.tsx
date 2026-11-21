"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "motion/react";
import type { Vec } from "@/chem-engine/bonding/vsepr";
import { elementColor } from "@/constants/theme";
import { round3 } from "@/lib/round";

export interface Atom3D {
  el: string;
  pos: Vec;
}

export interface Bond3D {
  a: number;
  b: number;
  order: number;
}

/** An orbital lobe (or a balloon): an ellipse centred at `centre`, long axis along `axis`, `halfLength` model units long. */
export interface Lobe3D {
  centre: Vec;
  axis: Vec;
  halfLength: number;
  width: number;
  colour: string;
  opacity?: number;
  dots?: boolean;
  label?: string;
}

export interface Arrow3D {
  origin: Vec;
  dir: Vec;
  length: number;
  label?: string;
}

const W = 240;
const H = 200;
const CX = W / 2;
const CY = H / 2;

function rotate([x, y, z]: Vec, yaw: number, pitch: number): Vec {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  return [x1, y2, z2];
}

const colourOf = (el: string) => {
  const c = elementColor(el);
  return c === "#ff1493" ? "#b0b3b8" : c;
};
const radiusOf = (el: string) => (el === "H" ? 9 : ["F", "O", "N", "C", "B", "Be"].includes(el) ? 12 : 15);
const darkText = new Set(["H", "F", "Cl", "Be", "B", "Si", "S"]);
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/**
 * A small molecule in 3D, drawn in SVG: atoms, bonds (1–3 lines), translucent
 * lobes for orbitals or lone pairs, and an optional arrow. Drag, or focus and use
 * the arrow keys, to turn it; it turns slowly on its own until touched, unless
 * reduced motion is set. Everything is depth-sorted, so near parts hide far ones.
 */
export function Model3D({
  atoms,
  bonds,
  lobes = [],
  arrow,
  scale = 62,
  caption,
  label,
  size = "md",
  initial = { yaw: 0.5, pitch: 0.35 },
}: {
  atoms: Atom3D[];
  bonds: Bond3D[];
  lobes?: Lobe3D[];
  arrow?: Arrow3D | null;
  scale?: number;
  caption?: string;
  label: string;
  size?: "sm" | "md";
  initial?: { yaw: number; pitch: number };
}) {
  const [yaw, setYaw] = useState(initial.yaw);
  const [pitch, setPitch] = useState(initial.pitch);
  const [touched, setTouched] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    if (touched || reduce) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      setYaw((y) => y + Math.max(0, now - last) * 0.00035);
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [touched, reduce]);

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, y: e.clientY };
    setTouched(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    setYaw((y) => y + dx * 0.012);
    setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.012)));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = 0.26;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    setTouched(true);
    setYaw((y) => y + d[0]);
    setPitch((p) => Math.max(-1.4, Math.min(1.4, p + d[1])));
  };

  const project = (v: Vec) => {
    const r = rotate(v, yaw, pitch);
    return { x: CX + r[0] * scale, y: CY - r[1] * scale, z: r[2] };
  };

  type Item = { z: number; node: React.ReactNode };
  const items: Item[] = [];

  lobes.forEach((l, i) => {
    const c = project(l.centre);
    const tip = project(add(l.centre, l.axis, l.halfLength));
    const ang = (Math.atan2(tip.y - c.y, tip.x - c.x) * 180) / Math.PI;
    const rx = Math.max(l.width * 0.85, Math.hypot(tip.x - c.x, tip.y - c.y));
    items.push({
      z: c.z,
      node: (
        <g key={`l${i}`} transform={`translate(${round3(c.x)} ${round3(c.y)}) rotate(${round3(ang)})`}>
          <ellipse rx={round3(rx)} ry={l.width} fill={l.colour} fillOpacity={l.opacity ?? 0.25} stroke={l.colour} strokeOpacity={0.7} />
          {l.dots && (
            <>
              <circle cx={round3(rx * 0.3)} cy={-3} r={1.8} fill="#38bdf8" />
              <circle cx={round3(rx * 0.3)} cy={3} r={1.8} fill="#38bdf8" />
            </>
          )}
        </g>
      ),
    });
  });

  bonds.forEach((b, i) => {
    const p = project(atoms[b.a].pos);
    const q = project(atoms[b.b].pos);
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const l = Math.hypot(dx, dy) || 1;
    const offsets = b.order === 1 ? [0] : b.order === 2 ? [-3, 3] : [-4.5, 0, 4.5];
    items.push({
      z: (p.z + q.z) / 2,
      node: (
        <g key={`b${i}`}>
          {offsets.map((off) => (
            <line key={off} x1={round3(p.x - (dy / l) * off)} y1={round3(p.y + (dx / l) * off)} x2={round3(q.x - (dy / l) * off)} y2={round3(q.y + (dx / l) * off)} stroke="#9a9ca3" strokeWidth={3} strokeLinecap="round" />
          ))}
        </g>
      ),
    });
  });

  atoms.forEach((a, i) => {
    const p = project(a.pos);
    const r = radiusOf(a.el) * (1 + p.z * 0.15);
    items.push({
      z: p.z + 0.001,
      node: (
        <g key={`a${i}`}>
          <circle cx={round3(p.x)} cy={round3(p.y)} r={round3(r)} fill={colourOf(a.el)} fillOpacity={0.9} />
          <circle cx={round3(p.x)} cy={round3(p.y)} r={round3(r)} fill={`url(#shine-${uid})`} />
          <text x={round3(p.x)} y={round3(p.y + 3.5)} fontSize={a.el.length > 1 ? 8.5 : 10} textAnchor="middle" fill={darkText.has(a.el) ? "#111214" : "#ffffff"} fontWeight={700}>
            {a.el}
          </text>
        </g>
      ),
    });
  });
  items.sort((a, b) => a.z - b.z);

  let arrowNode: React.ReactNode = null;
  if (arrow) {
    const tail = project(add(arrow.origin, arrow.dir, -0.35 * arrow.length));
    const head = project(add(arrow.origin, arrow.dir, arrow.length));
    arrowNode = (
      <g>
        <line x1={round3(tail.x)} y1={round3(tail.y)} x2={round3(head.x)} y2={round3(head.y)} stroke="#facc15" strokeWidth={2} markerEnd={`url(#arr-${uid})`} />
        {arrow.label && (
          <text x={round3(head.x)} y={round3(head.y - 8)} fontSize={9} textAnchor="middle" fill="#facc15">
            {arrow.label}
          </text>
        )}
      </g>
    );
  }

  return (
    <figure className="flex flex-col items-center gap-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`${size === "sm" ? "h-40" : "h-52"} w-auto max-w-full cursor-grab touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent active:cursor-grabbing`}
        role="img"
        aria-label={`${label}. Drag or use the arrow keys to turn it.`}
        tabIndex={0}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKey}
      >
        <defs>
          <radialGradient id={`shine-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
            <stop offset="60%" stopColor="#ffffff" stopOpacity={0} />
          </radialGradient>
          <marker id={`arr-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="#facc15" />
          </marker>
        </defs>
        {items.map((it) => it.node)}
        {arrowNode}
      </svg>
      {caption && <figcaption className="text-center text-[11px] text-foreground-muted">{caption}</figcaption>}
    </figure>
  );
}
