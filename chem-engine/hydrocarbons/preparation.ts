import { neighbours, withHydrogens, type Molecule } from "@/chem-engine/organic/molecule";
import { canonicalForm } from "@/chem-engine/organic/isomers";

/**
 * Preparing hydrocarbons (NCERT 9.2.2, 9.3.4, 9.4.3, 9.5.3) as edits on the
 * molecule graph, and a map of preparations for finding routes.
 *
 * FLAG: elimination follows Saytzeff's rule (the more substituted alkene is
 * the major product); conditions as given in NCERT.
 */

export class PreparationError extends Error {}

const clone = (m: Molecule): Molecule => ({ atoms: m.atoms.map((a) => ({ ...a })), bonds: m.bonds.map((b) => ({ ...b })) });
const HALOGENS = new Set(["F", "Cl", "Br", "I"]);

/** Remove atoms (and their bonds), renumbering the rest. */
function without(m: Molecule, drop: Set<number>): Molecule {
  const keep = m.atoms.map((_, i) => i).filter((i) => !drop.has(i));
  const idx = new Map(keep.map((k, i) => [k, i]));
  return { atoms: keep.map((k) => ({ ...m.atoms[k] })), bonds: m.bonds.filter((b) => idx.has(b.a) && idx.has(b.b)).map((b) => ({ a: idx.get(b.a)!, b: idx.get(b.b)!, order: b.order })) };
}

/** Join two molecules with a C–C bond between atom `a` of the first and atom `b` of the second. */
function join(x: Molecule, a: number, y: Molecule, b: number): Molecule {
  const off = x.atoms.length;
  return { atoms: [...x.atoms.map((p) => ({ ...p })), ...y.atoms.map((p) => ({ ...p }))], bonds: [...x.bonds.map((p) => ({ ...p })), ...y.bonds.map((p) => ({ a: p.a + off, b: p.b + off, order: p.order })), { a, b: b + off, order: 1 }] };
}

/** The –COOH carbon of a carboxylic acid and the carbon it is attached to. */
function carboxyl(m: Molecule): { c: number; r: number; o: number[] } {
  for (let c = 0; c < m.atoms.length; c++) {
    if (m.atoms[c].el !== "C") continue;
    const ns = neighbours(m, c);
    const dbl = ns.find((n) => n.order === 2 && m.atoms[n.atom].el === "O");
    const oh = ns.find((n) => n.order === 1 && m.atoms[n.atom].el === "O" && m.atoms[n.atom].h === 1);
    const r = ns.find((n) => m.atoms[n.atom].el === "C");
    if (dbl && oh && r) return { c, r: r.atom, o: [dbl.atom, oh.atom] };
  }
  throw new PreparationError("Give a carboxylic acid with at least two carbons (R–COOH), e.g. CC(=O)O for ethanoic acid.");
}

/** RCOONa + NaOH (soda lime, heat) → R–H + Na₂CO₃: one carbon fewer. */
export function decarboxylate(acid: Molecule): Molecule {
  const { c, o } = carboxyl(acid);
  return withHydrogens(without(acid, new Set([c, ...o])));
}

/** Kolbe electrolysis: 2RCOONa + 2H₂O → R–R + 2CO₂ + H₂ + 2NaOH (R–R appears at the anode). */
export function kolbe(acid: Molecule): Molecule {
  const { c, r, o } = carboxyl(acid);
  const drop = new Set([c, ...o]);
  const rest = without(acid, drop);
  const shift = [...drop].filter((d) => d < r).length;
  return withHydrogens(join(rest, r - shift, rest, r - shift));
}

function halogenSite(m: Molecule): { x: number; c: number } {
  for (let x = 0; x < m.atoms.length; x++)
    if (HALOGENS.has(m.atoms[x].el)) {
      const c = neighbours(m, x).find((n) => m.atoms[n.atom].el === "C");
      if (c) return { x, c: c.atom };
    }
  throw new PreparationError("Give a haloalkane, e.g. CCBr for bromoethane.");
}

/**
 * Wurtz: 2RX + 2Na → R–R + 2NaX (dry ether). With two different halides
 * all three couplings happen, which is why it is used for symmetrical alkanes.
 */
export function wurtz(rx: Molecule, ry: Molecule = rx): Molecule[] {
  const cut = (m: Molecule) => {
    const { x, c } = halogenSite(m);
    return { m: without(m, new Set([x])), c: c - (x < c ? 1 : 0) };
  };
  const A = cut(rx);
  const B = cut(ry);
  const pairs = canonicalForm(rx) === canonicalForm(ry) ? [[A, A]] : [[A, A], [A, B], [B, B]];
  return pairs.map(([p, q]) => withHydrogens(join(p.m, p.c, q.m, q.c)));
}

/**
 * β-Elimination: an alcohol (conc. H₂SO₄, heat) or a haloalkane (alcoholic
 * KOH, heat) loses H₂O or HX from neighbouring carbons. Every possible alkene
 * is returned, the most substituted (Saytzeff) first.
 */
export function eliminate(m: Molecule): { alkene: Molecule; substituted: number }[] {
  let leaving = -1;
  let alpha = -1;
  for (let i = 0; i < m.atoms.length && leaving < 0; i++) {
    const a = m.atoms[i];
    if (HALOGENS.has(a.el) || (a.el === "O" && a.h === 1)) {
      const c = neighbours(m, i).find((n) => m.atoms[n.atom].el === "C" && n.order === 1);
      if (c) {
        leaving = i;
        alpha = c.atom;
      }
    }
  }
  if (leaving < 0) throw new PreparationError("Give an alcohol (–OH) or a haloalkane (–X) to eliminate from.");
  const betas = neighbours(m, alpha).filter((n) => m.atoms[n.atom].el === "C" && m.atoms[n.atom].h > 0 && n.order === 1);
  if (!betas.length) throw new PreparationError("No hydrogen on a neighbouring (β) carbon: elimination isn't possible.");
  const seen = new Set<string>();
  const out: { alkene: Molecule; substituted: number }[] = [];
  for (const b of betas) {
    const e = clone(m);
    e.bonds.find((x) => (x.a === alpha && x.b === b.atom) || (x.b === alpha && x.a === b.atom))!.order = 2;
    const product = withHydrogens(without(e, new Set([leaving])));
    const key = canonicalForm(product) + product.bonds.map((x) => x.order).join("");
    if (seen.has(key)) continue;
    seen.add(key);
    // substitution: carbon neighbours of the two alkene carbons, not counting each other
    const cn = (i: number) => neighbours(m, i).filter((n) => m.atoms[n.atom].el === "C").length - 1;
    out.push({ alkene: product, substituted: cn(alpha) + cn(b.atom) });
  }
  return out.sort((x, y) => y.substituted - x.substituted);
}

// ── the route map ──

export interface Compound {
  id: string;
  name: string;
  smiles?: string;
  formula: string;
  x: number;
  y: number;
}

export interface Step {
  from: string;
  to: string;
  reagent: string;
  kind: string;
}

export const COMPOUNDS: Compound[] = [
  { id: "cac2", name: "calcium carbide", formula: "CaC₂", x: 40, y: 40 },
  { id: "ethyne", name: "ethyne", smiles: "C#C", formula: "HC≡CH", x: 150, y: 40 },
  { id: "benzene", name: "benzene", formula: "C₆H₆", x: 290, y: 40 },
  { id: "nitrobenzene", name: "nitrobenzene", formula: "C₆H₅NO₂", x: 400, y: 40 },
  { id: "ethanal", name: "ethanal", smiles: "CC=O", formula: "CH₃CHO", x: 150, y: 120 },
  { id: "phenol", name: "phenol", formula: "C₆H₅OH", x: 290, y: 120 },
  { id: "cyclohexane", name: "cyclohexane", smiles: "C1CCCCC1", formula: "C₆H₁₂", x: 400, y: 120 },
  { id: "dibromo", name: "1,2-dibromoethane", smiles: "BrCCBr", formula: "BrCH₂CH₂Br", x: 40, y: 200 },
  { id: "ethene", name: "ethene", smiles: "C=C", formula: "CH₂=CH₂", x: 150, y: 200 },
  { id: "ethanol", name: "ethanol", smiles: "CCO", formula: "CH₃CH₂OH", x: 290, y: 200 },
  { id: "benzoate", name: "sodium benzoate", formula: "C₆H₅COONa", x: 400, y: 200 },
  { id: "bromoethane", name: "bromoethane", smiles: "CCBr", formula: "CH₃CH₂Br", x: 40, y: 280 },
  { id: "ethane", name: "ethane", smiles: "CC", formula: "CH₃CH₃", x: 150, y: 280 },
  { id: "ethanoate", name: "sodium ethanoate", formula: "CH₃COONa", x: 290, y: 280 },
  { id: "butane", name: "butane", smiles: "CCCC", formula: "C₄H₁₀", x: 40, y: 360 },
  { id: "chloromethane", name: "chloromethane", smiles: "CCl", formula: "CH₃Cl", x: 150, y: 360 },
  { id: "methane", name: "methane", smiles: "C", formula: "CH₄", x: 290, y: 360 },
];

export const STEPS: Step[] = [
  { from: "cac2", to: "ethyne", reagent: "H₂O", kind: "hydrolysis" },
  { from: "ethyne", to: "benzene", reagent: "red-hot iron tube, 873 K", kind: "cyclic polymerisation" },
  { from: "ethyne", to: "ethene", reagent: "H₂, Pd/BaSO₄ (Lindlar)", kind: "partial hydrogenation" },
  { from: "ethyne", to: "ethanal", reagent: "H₂O, Hg²⁺/H₂SO₄, 333 K", kind: "hydration" },
  { from: "benzene", to: "nitrobenzene", reagent: "conc. HNO₃ + conc. H₂SO₄", kind: "nitration" },
  { from: "benzene", to: "cyclohexane", reagent: "H₂, Ni, heat", kind: "hydrogenation" },
  { from: "phenol", to: "benzene", reagent: "Zn dust, heat", kind: "reduction" },
  { from: "benzoate", to: "benzene", reagent: "NaOH + CaO (soda lime), heat", kind: "decarboxylation" },
  { from: "ethanol", to: "ethene", reagent: "conc. H₂SO₄, 443 K", kind: "dehydration" },
  { from: "ethene", to: "ethane", reagent: "H₂, Ni", kind: "hydrogenation" },
  { from: "ethene", to: "bromoethane", reagent: "HBr", kind: "addition" },
  { from: "ethene", to: "dibromo", reagent: "Br₂", kind: "addition" },
  { from: "dibromo", to: "ethene", reagent: "Zn, heat", kind: "dehalogenation" },
  { from: "dibromo", to: "ethyne", reagent: "alc. KOH, then NaNH₂", kind: "double dehydrohalogenation" },
  { from: "bromoethane", to: "ethene", reagent: "alc. KOH, heat", kind: "dehydrohalogenation" },
  { from: "bromoethane", to: "butane", reagent: "Na, dry ether", kind: "Wurtz" },
  { from: "bromoethane", to: "ethane", reagent: "Zn, H⁺", kind: "reduction" },
  { from: "ethanoate", to: "methane", reagent: "NaOH + CaO (soda lime), heat", kind: "decarboxylation" },
  { from: "ethanoate", to: "ethane", reagent: "electrolysis (Kolbe)", kind: "Kolbe electrolysis" },
  { from: "methane", to: "chloromethane", reagent: "Cl₂, light", kind: "free-radical substitution" },
  { from: "chloromethane", to: "ethane", reagent: "Na, dry ether", kind: "Wurtz" },
];

export const compound = (id: string) => COMPOUNDS.find((c) => c.id === id)!;

/** The shortest route (fewest steps) from one compound to another, or null. */
export function route(from: string, to: string): Step[] | null {
  if (from === to) return [];
  const prev = new Map<string, Step>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const x = queue.shift()!;
    for (const s of STEPS.filter((st) => st.from === x)) {
      if (seen.has(s.to)) continue;
      seen.add(s.to);
      prev.set(s.to, s);
      if (s.to === to) {
        const path: Step[] = [];
        for (let cur = to; cur !== from; cur = prev.get(cur)!.from) path.unshift(prev.get(cur)!);
        return path;
      }
      queue.push(s.to);
    }
  }
  return null;
}
