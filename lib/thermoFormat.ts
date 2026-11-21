import type { ThermoEquation } from "@/chem-engine/thermo/hess";
import { formatFormula } from "./formatFormula";

const STATE = /\((s|l|g|aq|graphite|diamond|rhombic)\)$/;

/** "CO2(g)" → "CO₂(g)"; "Zn^2+(aq)" → "Zn²⁺(aq)"; "C(graphite)" stays. */
export function prettySpecies(id: string): string {
  const m = STATE.exec(id);
  const body = m ? id.slice(0, m.index) : id;
  return `${formatFormula(body)}${m ? m[0] : ""}`;
}

/** A coefficient as written: 1 → "", 0.5 → "½", 3.5 → "7⁄2", 2 → "2". */
export function prettyCoef(n: number): string {
  if (Math.abs(n - 1) < 1e-9) return "";
  if (Math.abs(n - 0.5) < 1e-9) return "½";
  const halves = Math.round(n * 2);
  if (Math.abs(n * 2 - halves) < 1e-9 && halves % 2 !== 0) return `${halves}⁄2`;
  return `${Math.round(n * 1000) / 1000}`;
}

export function prettyEquation(eq: ThermoEquation): string {
  const side = (ts: ThermoEquation["reactants"]) => ts.map((t) => `${prettyCoef(t.n)}${prettyCoef(t.n) ? " " : ""}${prettySpecies(t.id)}`).join(" + ");
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}

/** kJ with a true minus sign and an explicit plus: "−110.5", "+178.3". */
export const kJ = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);

/** A multiplier as a short label: 1 → "×1", −1 → "reversed", 0.5 → "×½", −2 → "reversed ×2". */
export function multiplierLabel(k: number): string {
  if (k === 0) return "not used";
  const mag = prettyCoef(Math.abs(k)) || "1";
  return k < 0 ? `reversed${mag === "1" ? "" : ` ×${mag}`}` : `×${mag}`;
}
