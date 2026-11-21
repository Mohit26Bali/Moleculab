import { FIRST_IONISATION_EV, SUCCESSIVE_IONISATION_EV } from "@/chem-data/ionisation";
import { AVOGADRO, EV } from "../structure/constants";
import { ELEMENTS } from "./table";

/** kJ mol⁻¹ per eV per atom (= e × N_A / 1000 ≈ 96.485). */
export const KJ_PER_MOL_PER_EV = (EV * AVOGADRO) / 1000;

export const evToKJ = (ev: number) => ev * KJ_PER_MOL_PER_EV;
export const kJToEv = (kj: number) => kj / KJ_PER_MOL_PER_EV;

/** First ionisation enthalpy Δ_i₁H, kJ mol⁻¹ (H to Ba). */
export function firstIonisation(symbol: string): number {
  const v = FIRST_IONISATION_EV[symbol];
  if (!v) throw new RangeError(`No first ionisation energy for '${symbol}' (data covers H to Ba)`);
  return evToKJ(v.ev);
}

/** Successive ionisation enthalpies, kJ mol⁻¹ (H to Ca): [Δ_i₁H, Δ_i₂H, …]. */
export function successiveIonisation(symbol: string): number[] {
  const v = SUCCESSIVE_IONISATION_EV[symbol];
  if (!v) throw new RangeError(`No successive ionisation energies for '${symbol}' (data covers H to Ca)`);
  return v.map((x) => evToKJ(x.ev));
}

/**
 * How many electrons come off before the first big jump: the largest ratio
 * between neighbouring successive values, searched only among the first 8
 * removals (one s + p shell). Searching further would find the jump from the
 * n = 2 shell into 1s instead: for Al that ratio (≈ 4.7) beats the valence
 * jump (≈ 4.2).
 */
export function electronsBeforeJump(symbol: string): number {
  const ie = successiveIonisation(symbol);
  if (ie.length < 3) throw new RangeError(`${symbol} has too few electrons for a jump to mean anything`);
  let best = 0;
  let at = 1;
  for (let i = 0; i < Math.min(8, ie.length - 1); i++) {
    const r = ie[i + 1] / ie[i];
    if (r > best) {
      best = r;
      at = i + 1;
    }
  }
  return at;
}

/**
 * The group read from the jump: the count itself for groups 1–2, count + 10 for
 * groups 13–18. Valid only for s- and p-block elements with data (Li to Ca);
 * throws, with the reason, for anything else.
 */
export function groupFromJump(symbol: string): number {
  const e = ELEMENTS.find((x) => x.symbol === symbol);
  if (!e) throw new Error(`Unknown element '${symbol}'`);
  if (e.block === "d" || e.block === "f") throw new RangeError(`${symbol} is a ${e.block}-block element: its valence electrons come from two subshells, so one jump can't give its group`);
  if (e.Z <= 2) throw new RangeError(`${symbol} has too few electrons for a jump to mean anything`);
  const n = electronsBeforeJump(symbol);
  return n >= 3 ? n + 10 : n;
}

/** Elements in a row whose value is lower than the one before it (a dip against the trend). */
export function dips(symbols: string[], value: (s: string) => number): string[] {
  return symbols.filter((s, i) => i > 0 && value(s) < value(symbols[i - 1]));
}
