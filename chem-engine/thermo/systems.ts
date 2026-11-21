import { C_WATER } from "@/chem-data/thermo";

/**
 * Systems and surroundings (NCERT XI §5.1). Which things cross the boundary
 * of an open, closed or isolated system, a simple model of how a reaction's
 * temperature and mass change in each, and extensive against intensive
 * properties.
 */

export type SystemKind = "open" | "closed" | "isolated";

export const FLOWS: Record<SystemKind, { matter: boolean; energy: boolean }> = {
  open: { matter: true, energy: true },
  closed: { matter: false, energy: true },
  isolated: { matter: false, energy: false },
};

/**
 * Newton's-law cooling constants, s⁻¹ (model values, stated on the page): an
 * open beaker loses heat fastest (and by evaporation), a stoppered flask a little
 * slower, a vacuum flask hardly at all (not quite zero: no real flask is perfect).
 */
export const COOLING: Record<SystemKind, number> = { open: 0.006, closed: 0.004, isolated: 0.0002 };

export interface BenchReaction {
  id: string;
  label: string;
  /** Heat released, J (negative: absorbed). */
  heatJ: number;
  /** Mass of gas given off, g (lost only from an open container). */
  gasG: number;
  /** Mass of the solution, g (sets how far the temperature moves). */
  solutionG: number;
}

/** Time for the reaction itself to run (most of it within ~60 s), s. */
const TAU_REACTION = 20;

export interface Trace {
  t: number[];
  T: number[];
  /** Mass on the balance, g, relative to the start. */
  dm: number[];
}

/** Temperature and mass against time, 1 s steps, starting at `room` °C. */
export function simulate(kind: SystemKind, r: BenchReaction, seconds = 600, room = 25): Trace {
  const C = r.solutionG * C_WATER;
  const k = COOLING[kind];
  const t: number[] = [];
  const T: number[] = [];
  const dm: number[] = [];
  let temp = room;
  let released = 0;
  for (let s = 0; s <= seconds; s++) {
    const extent = 1 - Math.exp(-s / TAU_REACTION);
    const heatNow = r.heatJ * extent - released;
    released = r.heatJ * extent;
    temp += heatNow / C - k * (temp - room);
    t.push(s);
    T.push(Math.round(temp * 100) / 100);
    dm.push(FLOWS[kind].matter ? -r.gasG * extent : 0);
  }
  return { t, T, dm };
}

export type PropertyKind = "extensive" | "intensive";

/** Properties of a sample, and whether they depend on how much there is. */
export const PROPERTIES: { name: string; kind: PropertyKind; unit: string }[] = [
  { name: "mass", kind: "extensive", unit: "g" },
  { name: "volume", kind: "extensive", unit: "mL" },
  { name: "heat capacity", kind: "extensive", unit: "J K⁻¹" },
  { name: "enthalpy content", kind: "extensive", unit: "J" },
  { name: "amount of solute", kind: "extensive", unit: "mol" },
  { name: "temperature", kind: "intensive", unit: "°C" },
  { name: "density", kind: "intensive", unit: "g mL⁻¹" },
  { name: "concentration", kind: "intensive", unit: "mol L⁻¹" },
  { name: "molar heat capacity", kind: "intensive", unit: "J K⁻¹ mol⁻¹" },
  { name: "pressure", kind: "intensive", unit: "bar" },
];

/** Split a sample: extensive values scale by `fraction`, intensive ones don't. */
export function split(values: Record<string, number>, fraction: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [name, v] of Object.entries(values)) {
    const p = PROPERTIES.find((x) => x.name === name);
    if (!p) throw new Error(`Unknown property '${name}'`);
    out[name] = p.kind === "extensive" ? v * fraction : v;
  }
  return out;
}

/**
 * Warming water by two routes (Joule): with a burner (heat, no work) or with a
 * paddle turned by a falling weight in an insulated can (work, no heat).
 * Returns q, w and ΔU in J; ΔU is the same both ways.
 */
export function twoRoutes(massG: number, dT: number): { burner: { q: number; w: number; dU: number }; paddle: { q: number; w: number; dU: number } } {
  const dU = massG * C_WATER * dT;
  return { burner: { q: dU, w: 0, dU }, paddle: { q: 0, w: dU, dU } };
}
