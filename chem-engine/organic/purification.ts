import { BENZOIC_SOLUBILITY } from "@/chem-data/organic";

/** Rf = distance moved by the spot / distance moved by the solvent front. */
export const rf = (spot: number, front: number) => spot / front;

/**
 * Solvent front height (mm) after time t (min) on a strip of given height:
 * capillary rise slows as it climbs, distance ∝ √t (Washburn). Illustrative: the rate
 * constant is illustrative (about 80 mm in 20 min).
 */
export function frontAt(tMin: number, maxMm = 90, k = 18) {
  return Math.min(maxMm, k * Math.sqrt(Math.max(0, tMin)));
}

/** A spot centred at rf × front; it spreads a little as it travels. */
export const spot = (rfValue: number, front: number) => ({ centre: rfValue * front, halfHeight: 2.5 + 0.04 * rfValue * front });

/** Two spots are resolved when their edges don't overlap. */
export function resolved(rfA: number, rfB: number, front: number) {
  const a = spot(rfA, front);
  const b = spot(rfB, front);
  return Math.abs(a.centre - b.centre) > a.halfHeight + b.halfHeight;
}

/** Benzoic acid solubility (g / 100 g water) at T °C, by linear interpolation of the table. */
export function benzoicSolubility(T: number) {
  const pts = BENZOIC_SOLUBILITY;
  if (T <= pts[0].T) return pts[0].s;
  for (let i = 1; i < pts.length; i++)
    if (T <= pts[i].T) {
      const a = pts[i - 1];
      const b = pts[i];
      return a.s + ((b.s - a.s) * (T - a.T)) / (b.T - a.T);
    }
  return pts[pts.length - 1].s;
}

/**
 * Recrystallisation: dissolve `massG` of benzoic acid in `waterG` of water at
 * `hotC`, cool to `coldC`. Returns what dissolves hot, what crystallises cold,
 * and the percentage recovered (some always stays in the cold solution).
 */
export function recrystallise(massG: number, waterG: number, hotC = 100, coldC = 20) {
  const hotMax = (benzoicSolubility(hotC) * waterG) / 100;
  const coldMax = (benzoicSolubility(coldC) * waterG) / 100;
  const dissolved = Math.min(massG, hotMax);
  const crystals = Math.max(0, dissolved - coldMax);
  return { hotMax, coldMax, dissolved, undissolved: massG - dissolved, crystals, recovery: (crystals / massG) * 100 };
}
