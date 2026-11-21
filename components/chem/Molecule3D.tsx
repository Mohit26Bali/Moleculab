"use client";

import type { Vec } from "@/chem-engine/bonding/vsepr";
import { Model3D, type Atom3D, type Bond3D, type Lobe3D } from "./Model3D";

export interface Outer {
  el: string;
  dir: Vec;
  order: number;
}

/**
 * A molecule with one central atom in 3D (ball-and-stick, with lone-pair lobes),
 * built on Model3D. In "domains" mode only the electron domains are drawn, as
 * balloons. `dipole` adds an arrow whose length grows with the dipole's size.
 * `hybrids` draws hybrid-orbital lobes along every bond, and `pOrbitals` the
 * unhybridised p orbitals (as dumbbells) on the central atom.
 */
export function Molecule3D({
  centre,
  outer,
  lonePairs,
  dipole,
  mode = "atoms",
  hybrids = false,
  pOrbitals = [],
  caption,
  label,
  size = "md",
}: {
  centre: string;
  outer: Outer[];
  lonePairs: Vec[];
  dipole?: Vec | null;
  mode?: "atoms" | "domains";
  hybrids?: boolean;
  pOrbitals?: Vec[];
  caption?: string;
  label: string;
  size?: "sm" | "md";
}) {
  const scaled = (d: Vec, k: number): Vec => [d[0] * k, d[1] * k, d[2] * k];
  if (mode === "domains") {
    const lobes: Lobe3D[] = [...outer.map((o) => o.dir), ...lonePairs].map((d) => ({ centre: scaled(d, 0.55), axis: d, halfLength: 0.5, width: 16, colour: "#f472b6", opacity: 0.45 }));
    lobes.push({ centre: [0, 0, 0], axis: [1, 0, 0], halfLength: 0.06, width: 6, colour: "#ececec", opacity: 1 });
    return <Model3D atoms={[]} bonds={[]} lobes={lobes} caption={caption} label={label} size={size} />;
  }
  const atoms: Atom3D[] = [{ el: centre, pos: [0, 0, 0] }, ...outer.map((o) => ({ el: o.el, pos: o.dir }))];
  const bonds: Bond3D[] = outer.map((o, i) => ({ a: 0, b: i + 1, order: o.order }));
  const lobes: Lobe3D[] = lonePairs.map((d) => ({ centre: scaled(d, 0.42), axis: d, halfLength: 0.36, width: 11, colour: "#38bdf8", dots: true }));
  if (hybrids) for (const o of outer) lobes.push({ centre: scaled(o.dir, 0.4), axis: o.dir, halfLength: 0.36, width: 9, colour: "#a78bfa", opacity: 0.35 });
  for (const p of pOrbitals) for (const k of [1, -1]) lobes.push({ centre: scaled(p, 0.45 * k), axis: scaled(p, k), halfLength: 0.4, width: 10, colour: "#f97316", opacity: 0.3 });
  let arrow = null;
  if (dipole && Math.hypot(...dipole) > 0.05) {
    const m = Math.hypot(...dipole);
    // Arrow length grows with the dipole (model units; about 1.8 for NH₃), so a weak dipole looks weak.
    arrow = { origin: [0, 0, 0] as Vec, dir: scaled(dipole, 1 / m), length: 0.25 + 1.0 * Math.min(1, m / 1.8), label: "δ−" };
  }
  return <Model3D atoms={atoms} bonds={bonds} lobes={lobes} arrow={arrow} caption={caption} label={label} size={size} />;
}
