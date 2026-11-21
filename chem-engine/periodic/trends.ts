import { COVALENT_RADIUS_PM, IONIC_RADIUS_PM, NCERT_ATOMIC_RADIUS_PM, VAN_DER_WAALS_RADIUS_PM } from "@/chem-data/radii";
import { ELEMENTS } from "./table";

/**
 * Ordering helpers for periodic trends (lesson 3.3 onwards). Each ordering comes
 * with a reason for every step, and refuses comparisons that mix kinds of radius.
 */

export type RadiusKind = "ncert" | "covalent" | "vanDerWaals" | "ionic";

export const RADIUS_KIND_LABEL: Record<RadiusKind, string> = {
  ncert: "atomic radius (NCERT: metallic for metals, covalent for non-metals)",
  covalent: "covalent radius",
  vanDerWaals: "van der Waals radius",
  ionic: "ionic radius (coordination number 6)",
};

export interface Species {
  /** "Na", "Na+", "O2-" */
  id: string;
  symbol: string;
  charge: number;
  Z: number;
  electrons: number;
  period: number;
  group: number | null;
}

const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.symbol, e]));

export function parseSpecies(id: string): Species {
  const m = /^([A-Z][a-z]?)(\d*)([+-])?$/.exec(id);
  const e = m && BY_SYMBOL.get(m[1]);
  if (!m || !e) throw new Error(`Not a species: '${id}'`);
  const charge = m[3] ? (m[3] === "+" ? 1 : -1) * Number(m[2] || 1) : 0;
  if (!m[3] && m[2]) throw new Error(`Not a species: '${id}'`);
  return { id, symbol: e.symbol, charge, Z: e.Z, electrons: e.Z - charge, period: e.period, group: e.group };
}

/** The radius of a species of a given kind, or null where there is no data. */
export function radiusOf(id: string, kind: RadiusKind): number | null {
  const s = parseSpecies(id);
  if (kind === "ionic") return s.charge === 0 ? null : (IONIC_RADIUS_PM.find((i) => i.id === id)?.pm ?? null);
  if (s.charge !== 0) return null;
  if (kind === "ncert") return NCERT_ATOMIC_RADIUS_PM[s.symbol]?.pm ?? null;
  if (kind === "covalent") return COVALENT_RADIUS_PM[s.symbol] ?? null;
  return VAN_DER_WAALS_RADIUS_PM[s.symbol] ?? null;
}

/** Why `big` is bigger than `small`, in words a learner can check. */
export function sizeReason(big: Species, small: Species): string {
  if (big.symbol === small.symbol) {
    if (small.charge > big.charge && big.charge >= 0) return `${small.id} has lost ${small.charge - big.charge} more electron${small.charge - big.charge > 1 ? "s" : ""}: the same nuclear charge holds fewer, so it is smaller`;
    if (big.charge < small.charge) return `${big.id} has ${small.charge - big.charge} extra electron${small.charge - big.charge > 1 ? "s" : ""}: more repulsion under the same nuclear charge, so it is bigger`;
  }
  if (big.electrons === small.electrons) return `isoelectronic (${big.electrons} electrons each): ${small.id} has more protons (${small.Z} against ${big.Z}), so it pulls the same electrons closer`;
  if (big.charge === 0 && small.charge === 0) {
    if (big.group !== null && big.group === small.group && big.period > small.period) return `same group, one or more shells further out (period ${big.period} against ${small.period})`;
    if (big.period === small.period && big.Z < small.Z) return `same period, same outer shell: ${small.symbol} has the higher Z_eff and pulls it in`;
  }
  return "different period and group: the data decides";
}

export type OrderResult =
  | { ok: true; kind: RadiusKind; order: { id: string; pm: number }[]; steps: { big: string; small: string; reason: string }[] }
  | { ok: false; reason: string };

/**
 * Orders species from largest to smallest radius of one kind, with a reason per step.
 * Refuses a mixture of kinds (pass one kind) and species without data of that kind.
 */
export function orderByRadius(ids: string[], kind: RadiusKind): OrderResult {
  const species = ids.map(parseSpecies);
  const ions = species.filter((s) => s.charge !== 0).length;
  if (kind === "ionic" && ions !== species.length) return { ok: false, reason: "An ionic radius exists only for ions; compare atoms with their ions as NCERT does, but not in one ionic series." };
  if (kind !== "ionic" && ions) return { ok: false, reason: `${/^[aeiou]/.test(RADIUS_KIND_LABEL[kind]) ? "An" : "A"} ${RADIUS_KIND_LABEL[kind]} is for atoms; ions need the ionic radius.` };
  const withPm = species.map((s) => ({ s, pm: radiusOf(s.id, kind) }));
  const missing = withPm.filter((x) => x.pm === null).map((x) => x.s.id);
  if (missing.length) return { ok: false, reason: `No ${RADIUS_KIND_LABEL[kind]} for ${missing.join(", ")}${kind === "vanDerWaals" ? " (only atoms that don't bond, or that we measure touching, have one)" : ""}.` };
  const sorted = (withPm as { s: Species; pm: number }[]).sort((a, b) => b.pm - a.pm);
  return {
    ok: true,
    kind,
    order: sorted.map((x) => ({ id: x.s.id, pm: x.pm })),
    steps: sorted.slice(1).map((x, i) => ({ big: sorted[i].s.id, small: x.s.id, reason: sizeReason(sorted[i].s, x.s) })),
  };
}

/**
 * Compares two radii, refusing to compare different kinds: a van der Waals radius
 * against a covalent one is not a trend, it is two different measurements.
 */
export function compareRadii(a: { id: string; kind: RadiusKind }, b: { id: string; kind: RadiusKind }): { ok: true; bigger: string } | { ok: false; reason: string } {
  if (a.kind !== b.kind) return { ok: false, reason: `${RADIUS_KIND_LABEL[a.kind]} and ${RADIUS_KIND_LABEL[b.kind]} are different measurements; compare like with like.` };
  const ra = radiusOf(a.id, a.kind);
  const rb = radiusOf(b.id, b.kind);
  if (ra === null || rb === null) return { ok: false, reason: "No data of that kind for one of them." };
  return { ok: true, bigger: ra >= rb ? a.id : b.id };
}
