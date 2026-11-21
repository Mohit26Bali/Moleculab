/**
 * Electrophilic substitution of benzene and its derivatives (NCERT 9.5.4–9.5.5).
 *
 * A monosubstituted benzene C₆H₅–G reacts at the ortho (2, 6), meta (3, 5)
 * or para (4) positions depending on G: electron-releasing groups (and the
 * halogens, through their lone pairs) direct ortho/para; electron-withdrawing
 * groups direct meta.
 *
 * FLAG: isomer percentages and relative rates for nitration are typical
 * textbook values (they vary with conditions).
 */

export type Group = "H" | "CH3" | "OH" | "NH2" | "OCH3" | "Cl" | "Br" | "NO2" | "CN" | "CHO" | "COOH" | "SO3H" | "COCH3";
export type ReactionId = "nitration" | "chlorination" | "bromination" | "sulphonation" | "alkylation" | "acylation";
export type Position = "ortho" | "meta" | "para";

export interface Substituent {
  id: Group;
  formula: string;
  directs: "ortho/para" | "meta" | "—";
  effect: "strongly activating" | "activating" | "weakly deactivating" | "deactivating" | "strongly deactivating" | "—";
  why: string;
  /** Relative rate of nitration (benzene = 1), where a value is quoted. */
  rate?: number;
  /** Nitration isomer percentages, where quoted. */
  ratio?: Record<Position, number>;
}

export const SUBSTITUENTS: Substituent[] = [
  { id: "H", formula: "–H", directs: "—", effect: "—", why: "benzene itself: all six positions alike", rate: 1 },
  { id: "OH", formula: "–OH", directs: "ortho/para", effect: "strongly activating", why: "a lone pair on O feeds the ring by resonance (+R), outweighing O's −I", rate: 1000 },
  { id: "NH2", formula: "–NH₂", directs: "ortho/para", effect: "strongly activating", why: "N's lone pair feeds the ring (+R)" },
  { id: "OCH3", formula: "–OCH₃", directs: "ortho/para", effect: "activating", why: "O's lone pair feeds the ring (+R)" },
  { id: "CH3", formula: "–CH₃", directs: "ortho/para", effect: "activating", why: "+I and hyperconjugation push electron density into the ring", rate: 25, ratio: { ortho: 58, meta: 4, para: 38 } },
  { id: "Cl", formula: "–Cl", directs: "ortho/para", effect: "weakly deactivating", why: "−I (electronegative) slows the reaction, but its lone pairs (+R) still favour ortho/para", rate: 0.033, ratio: { ortho: 30, meta: 1, para: 69 } },
  { id: "Br", formula: "–Br", directs: "ortho/para", effect: "weakly deactivating", why: "like Cl: −I slows it, +R steers ortho/para", rate: 0.03, ratio: { ortho: 37, meta: 1, para: 62 } },
  { id: "CHO", formula: "–CHO", directs: "meta", effect: "deactivating", why: "the C=O pulls electrons out of the ring (−I, −R)" },
  { id: "COCH3", formula: "–COCH₃", directs: "meta", effect: "deactivating", why: "the C=O pulls electrons out of the ring (−I, −R)" },
  { id: "COOH", formula: "–COOH", directs: "meta", effect: "deactivating", why: "the C=O pulls electrons out of the ring (−I, −R)", ratio: { ortho: 19, meta: 80, para: 1 } },
  { id: "SO3H", formula: "–SO₃H", directs: "meta", effect: "strongly deactivating", why: "strongly electron-withdrawing (−I, −R)" },
  { id: "CN", formula: "–CN", directs: "meta", effect: "strongly deactivating", why: "C≡N pulls electrons out (−I, −R)" },
  { id: "NO2", formula: "–NO₂", directs: "meta", effect: "strongly deactivating", why: "the most powerful withdrawer here (−I, −R): the ring is starved of electrons", rate: 6e-8, ratio: { ortho: 6, meta: 93, para: 1 } },
];

export const substituent = (g: Group) => SUBSTITUENTS.find((s) => s.id === g)!;

export interface Reaction {
  id: ReactionId;
  name: string;
  reagents: string;
  /** The group that goes onto the ring. */
  adds: Group;
  electrophile: string;
  generation: string;
}

export const REACTIONS: Reaction[] = [
  { id: "nitration", name: "Nitration", reagents: "conc. HNO₃ + conc. H₂SO₄, 323–333 K", adds: "NO2", electrophile: "NO₂⁺ (nitronium ion)", generation: "HNO₃ + 2H₂SO₄ → NO₂⁺ + H₃O⁺ + 2HSO₄⁻" },
  { id: "chlorination", name: "Chlorination", reagents: "Cl₂, anhydrous FeCl₃ (or AlCl₃), dark", adds: "Cl", electrophile: "Cl⁺", generation: "Cl₂ + FeCl₃ → Cl⁺ + FeCl₄⁻" },
  { id: "bromination", name: "Bromination", reagents: "Br₂, anhydrous FeBr₃", adds: "Br", electrophile: "Br⁺", generation: "Br₂ + FeBr₃ → Br⁺ + FeBr₄⁻" },
  { id: "sulphonation", name: "Sulphonation", reagents: "fuming H₂SO₄ (oleum), heat", adds: "SO3H", electrophile: "SO₃", generation: "2H₂SO₄ → SO₃ + H₃O⁺ + HSO₄⁻" },
  { id: "alkylation", name: "Friedel–Crafts alkylation", reagents: "CH₃Cl, anhydrous AlCl₃", adds: "CH3", electrophile: "CH₃⁺", generation: "CH₃Cl + AlCl₃ → CH₃⁺ + AlCl₄⁻" },
  { id: "acylation", name: "Friedel–Crafts acylation", reagents: "CH₃COCl, anhydrous AlCl₃", adds: "COCH3", electrophile: "CH₃CO⁺ (acylium ion)", generation: "CH₃COCl + AlCl₃ → CH₃CO⁺ + AlCl₄⁻" },
];

export const reaction = (id: ReactionId) => REACTIONS.find((r) => r.id === id)!;

// ── names ──

const PREFIX: Record<Group, string> = { H: "", CH3: "methyl", OH: "hydroxy", NH2: "amino", OCH3: "methoxy", Cl: "chloro", Br: "bromo", NO2: "nitro", CN: "cyano", CHO: "formyl", COOH: "carboxy", SO3H: "sulfo", COCH3: "acetyl" };
/** Groups named as the parent (principal group), highest priority first. */
const PARENT: Partial<Record<Group, string>> = { COOH: "benzoic acid", SO3H: "benzenesulfonic acid", CHO: "benzaldehyde", CN: "benzonitrile", COCH3: "ethan-1-one", OH: "phenol", NH2: "aniline" };
const PARENT_ORDER: Group[] = ["COOH", "SO3H", "CHO", "CN", "COCH3", "OH", "NH2"];
const MONO: Partial<Record<Group, string>> = { H: "benzene", CH3: "methylbenzene", OCH3: "methoxybenzene", Cl: "chlorobenzene", Br: "bromobenzene", NO2: "nitrobenzene", COCH3: "1-phenylethan-1-one" };
const COMMON: Partial<Record<Group, string>> = { CH3: "toluene", OCH3: "anisole", COCH3: "acetophenone", NH2: "benzenamine" };
const MULT = ["", "", "di", "tri"];

/** IUPAC name of a benzene with groups at ring positions 1–6 (at most two here). */
export function benzeneName(groups: Partial<Record<number, Group>>): string {
  const list = Object.entries(groups).filter(([, g]) => g && g !== "H").map(([p, g]) => ({ pos: Number(p), g: g as Group }));
  if (list.length === 0) return "benzene";
  if (list.length === 1) return MONO[list[0].g] ?? PARENT[list[0].g]!;
  const principal = PARENT_ORDER.find((p) => list.some((x) => x.g === p));
  // number from the principal group (or so the prefixes get the lowest locants, alphabetical first)
  const at = (start: number, dir: 1 | -1) => list.map((x) => ({ ...x, loc: ((((x.pos - start) * dir) % 6) + 6) % 6 + 1 }));
  const options: ReturnType<typeof at>[] = [];
  for (const x of list) for (const d of [1, -1] as const) options.push(at(x.pos, d));
  const valid = options.filter((o) => !principal || o.find((x) => x.loc === 1)!.g === principal);
  const key = (o: ReturnType<typeof at>) => {
    const pre = o.filter((x) => x.g !== principal);
    const locs = pre.map((x) => x.loc).sort((a, b) => a - b).join(",");
    const alpha = [...pre].sort((a, b) => PREFIX[a.g].localeCompare(PREFIX[b.g]))[0];
    return `${locs}|${alpha ? alpha.loc : 0}`;
  };
  const best = [...valid].sort((a, b) => key(a).localeCompare(key(b)))[0];
  const prefixes = best.filter((x) => x.g !== principal);
  const byGroup = new Map<Group, number[]>();
  for (const x of prefixes) byGroup.set(x.g, [...(byGroup.get(x.g) ?? []), x.loc].sort((a, b) => a - b));
  const parts = [...byGroup].sort((a, b) => PREFIX[a[0]].localeCompare(PREFIX[b[0]])).map(([g, locs]) => `${locs.join(",")}-${MULT[locs.length]}${PREFIX[g]}`);
  if (principal === "COCH3") return `1-(${parts.join("-")}phenyl)ethan-1-one`;
  if (principal) return `${parts.join("-")}${PARENT[principal]}`;
  return `${parts.join("-")}benzene`;
}

export const commonName = (g: Group) => COMMON[g];

// ── substitution ──

export interface SubstitutionProduct {
  position: Position;
  /** Ring positions of the two groups (the old one at 1). */
  groups: Partial<Record<number, Group>>;
  name: string;
  /** Percentage where the data exist, else undefined. */
  share?: number;
  major: boolean;
}

export interface SubstitutionResult {
  products: SubstitutionProduct[];
  reaction: Reaction;
  substituent: Substituent;
  /** Set when the reaction doesn't go (e.g. Friedel–Crafts on a deactivated ring). */
  blocked?: string;
  note?: string;
}

const POS_INDEX: Record<Position, number> = { ortho: 2, meta: 3, para: 4 };

/** The products of one electrophilic substitution on C₆H₅–G. */
export function substitute(g: Group, r: ReactionId): SubstitutionResult {
  const s = substituent(g);
  const rx = reaction(r);
  if ((r === "alkylation" || r === "acylation") && (s.effect === "deactivating" || s.effect === "strongly deactivating"))
    return { products: [], reaction: rx, substituent: s, blocked: `Friedel–Crafts reactions fail on a strongly deactivated ring: ${s.formula} has drawn too much electron density out.` };
  if ((r === "alkylation" || r === "acylation") && g === "NH2") return { products: [], reaction: rx, substituent: s, blocked: "–NH₂ is a base: it bonds to the AlCl₃, and the ring is deactivated." };
  if (g === "H") return { products: [{ position: "ortho", groups: { 1: rx.adds }, name: benzeneName({ 1: rx.adds }), major: true, share: 100 }], reaction: rx, substituent: s };
  const positions: Position[] = s.directs === "meta" ? ["meta"] : ["ortho", "para"];
  const ratio = r === "nitration" ? s.ratio : undefined;
  const all: Position[] = ["ortho", "meta", "para"];
  const products = (ratio ? all : positions).map((p): SubstitutionProduct => {
    const groups = { 1: g, [POS_INDEX[p]]: rx.adds } as Partial<Record<number, Group>>;
    return { position: p, groups, name: benzeneName(groups), share: ratio?.[p], major: positions.includes(p) };
  });
  const note = s.directs === "meta" ? `${s.formula} directs meta and slows the reaction.` : s.effect.includes("deactivating") ? `${s.formula} slows the reaction but still directs ortho/para.` : `${s.formula} speeds the reaction and directs ortho/para (two ortho positions to one para, but para is less crowded, so it wins position for position).`;
  return { products, reaction: rx, substituent: s, note };
}
