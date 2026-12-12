import { PAULING } from "@/chem-data/electronegativity";
import { parseFormula } from "../basic-concepts/formula";
import { ELEMENTS } from "../periodic/table";

/**
 * Lewis structures (NCERT XI §4.1), built the way a student is taught to draw them:
 *  1. count the valence electrons (adjusting for an ion's charge);
 *  2. choose the skeleton: the least electronegative non-H atom in the middle;
 *     H on oxygen for oxoacids (HNO₃, H₂SO₄), otherwise on the central atom;
 *  3. join with single bonds;
 *  4. complete the octets of the outer atoms (H needs 2);
 *  5. put any electrons left over on the central atom(s);
 *  6. while a central atom is short of an octet, turn a neighbour's lone pair into
 *     a multiple bond (never for Be, B or Al, which keep incomplete octets);
 *  7. for a central atom from period 3 on, keep doing so while it lowers the formal
 *     charges, which gives the expanded octets NCERT draws (two S=O in H₂SO₄).
 *     Some books prefer the octet structures with charges; NCERT 4.1.5 draws H₂SO₄
 *     with two S=O (smallest formal charges), as this engine does.
 *
 * Scope: one central atom with terminal atoms (and H on terminal O), diatomics,
 * and a few named two-centre molecules with given skeletons.
 */

export interface LAtom {
  el: string;
  /** Unshared electrons (2 per lone pair; an odd one for radicals). */
  lone: number;
  terminal: boolean;
}

export interface LBond {
  a: number;
  b: number;
  order: number;
}

export interface LewisStructure {
  formula: string;
  charge: number;
  atoms: LAtom[];
  bonds: LBond[];
  totalElectrons: number;
  /** The central atom (or the first of two). */
  centre: number;
}

export interface LewisStep {
  label: string;
  structure: LewisStructure;
}

const bySymbol = new Map(ELEMENTS.map((e) => [e.symbol, e]));
const INCOMPLETE_OK = new Set(["Be", "B", "Al"]);

export function valenceElectrons(el: string): number {
  if (el === "H") return 1;
  const e = bySymbol.get(el);
  if (!e || e.group === null || (e.group >= 3 && e.group <= 12)) throw new RangeError(`${el}: Lewis structures here cover main-group elements only`);
  return e.group <= 2 ? e.group : e.group - 10;
}

const period = (el: string) => bySymbol.get(el)?.period ?? 1;
const en = (el: string) => PAULING[el] ?? (el === "Xe" ? 2.6 : 2.5);
const clone = (s: LewisStructure): LewisStructure => ({ ...s, atoms: s.atoms.map((a) => ({ ...a })), bonds: s.bonds.map((b) => ({ ...b })) });

/** Named skeletons for molecules with more than one central atom: elements in order, bonds as index pairs, and which atoms are central. */
const NAMED: Record<string, { atoms: string[]; bonds: [number, number][]; centres?: number[] }> = {
  C2H4: { atoms: ["C", "C", "H", "H", "H", "H"], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]] },
  C2H2: { atoms: ["C", "C", "H", "H"], bonds: [[0, 1], [0, 2], [1, 3]] },
  C2H6: { atoms: ["C", "C", "H", "H", "H", "H", "H", "H"], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]] },
  N2H4: { atoms: ["N", "N", "H", "H", "H", "H"], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]] },
  H2O2: { atoms: ["O", "O", "H", "H"], bonds: [[0, 1], [0, 2], [1, 3]] },
  // Acrylonitrile, CH₂=CH–C≡N: three central carbons in a chain, N at the end.
  CH2CHCN: { atoms: ["C", "C", "C", "N", "H", "H", "H"], bonds: [[0, 1], [1, 2], [2, 3], [0, 4], [0, 5], [1, 6]], centres: [0, 1, 2] },
  // Ethanol and dimethyl ether (both C₂H₆O), and methanol, for hydrogen bonding (4.7).
  C2H5OH: { atoms: ["C", "C", "O", "H", "H", "H", "H", "H", "H"], bonds: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8]], centres: [0, 1, 2] },
  CH3OCH3: { atoms: ["C", "O", "C", "H", "H", "H", "H", "H", "H"], bonds: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [2, 6], [2, 7], [2, 8]], centres: [0, 1, 2] },
  CH3OH: { atoms: ["C", "O", "H", "H", "H", "H"], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5]], centres: [0, 1] },
};

const key = (f: string) => f.replace(/[\s^]/g, "");

/** Electrons around an atom: its unshared electrons plus two per bond order. */
export function electronsAround(s: LewisStructure, i: number): number {
  return s.atoms[i].lone + 2 * s.bonds.filter((b) => b.a === i || b.b === i).reduce((x, b) => x + b.order, 0);
}

/** Formal charge = valence electrons − unshared electrons − (bonding electrons ÷ 2). */
export function formalCharge(s: LewisStructure, i: number): number {
  const bondOrderSum = s.bonds.filter((b) => b.a === i || b.b === i).reduce((x, b) => x + b.order, 0);
  return valenceElectrons(s.atoms[i].el) - s.atoms[i].lone - bondOrderSum;
}

export const formalCharges = (s: LewisStructure) => s.atoms.map((_, i) => formalCharge(s, i));

function skeleton(formula: string): { atoms: string[]; bonds: [number, number][]; charge: number; centre: number; centres: number[] } {
  const parsed = parseFormula(formula);
  const k = key(formula).replace(/[+-]\d*$|\d*[+-]$/, "");
  if (NAMED[k]) return { atoms: NAMED[k].atoms, bonds: NAMED[k].bonds, charge: parsed.charge, centre: 0, centres: NAMED[k].centres ?? [0, 1] };
  const els = Object.entries(parsed.elements).flatMap(([el, n]) => Array<string>(n).fill(el));
  const heavy = els.filter((e) => e !== "H");
  const hs = els.length - heavy.length;
  if (els.length === 2) {
    // A diatomic: the less electronegative atom counts as "central", but never H.
    const centre = els[0] === "H" ? 1 : els[1] === "H" ? 0 : en(els[0]) <= en(els[1]) ? 0 : 1;
    return { atoms: els, bonds: [[0, 1]], charge: parsed.charge, centre, centres: els[centre] === "H" ? [] : [centre] };
  }
  // Central atom: least electronegative non-H atom present once; for a single element (O₃, I₃⁻) any one.
  const singles = heavy.filter((e) => heavy.filter((x) => x === e).length === 1);
  const pool = singles.length ? singles : heavy;
  const centreEl = [...pool].sort((a, b) => en(a) - en(b))[0];
  const atoms = [centreEl];
  const bonds: [number, number][] = [];
  const others = [...heavy];
  others.splice(others.indexOf(centreEl), 1);
  for (const el of others) {
    atoms.push(el);
    bonds.push([0, atoms.length - 1]);
  }
  const oxoacid = hs > 0 && others.includes("O") && centreEl !== "O" && /^H/.test(key(formula));
  const oxygens = atoms.map((el, i) => (el === "O" && i > 0 ? i : -1)).filter((i) => i > 0);
  for (let h = 0; h < hs; h++) {
    atoms.push("H");
    const host = oxoacid ? oxygens[h % oxygens.length] : 0;
    bonds.push([host, atoms.length - 1]);
  }
  return { atoms, bonds, charge: parsed.charge, centre: 0, centres: [0] };
}

/** Builds the Lewis structure, recording each drawing step. */
export function lewisSteps(formula: string): LewisStep[] {
  const sk = skeleton(formula);
  const total = sk.atoms.reduce((t, el) => t + valenceElectrons(el), 0) - sk.charge;
  const s: LewisStructure = {
    formula,
    charge: sk.charge,
    totalElectrons: total,
    centre: sk.centre,
    atoms: sk.atoms.map((el, i) => ({ el, lone: 0, terminal: !sk.centres.includes(i) })),
    bonds: sk.bonds.map(([a, b]) => ({ a, b, order: 1 })),
  };
  const steps: LewisStep[] = [];
  let left = total - 2 * s.bonds.length;
  if (left < 0) throw new RangeError(`${formula}: not enough electrons for the skeleton`);
  steps.push({ label: `${total} valence electrons; ${s.bonds.length} single bond${s.bonds.length > 1 ? "s" : ""} use ${2 * s.bonds.length}`, structure: clone(s) });

  // Outer atoms first (H needs 2, others 8).
  s.atoms.forEach((a, i) => {
    if (!a.terminal || a.el === "H") return;
    const want = Math.max(0, 8 - electronsAround(s, i));
    // Electrons go in pairs; with an odd total the single electron is left for the central atom.
    const give = Math.min(want, left % 2 === 1 && left <= want ? left - 1 : left);
    a.lone += give;
    left -= give;
  });
  steps.push({ label: `outer atoms completed; ${left} electron${left === 1 ? "" : "s"} left`, structure: clone(s) });

  // Leftovers to the central atom(s): fill each to an octet, then the rest on the first.
  const centres = sk.centres;
  for (const c of centres) {
    const want = Math.max(0, 8 - electronsAround(s, c));
    const give = Math.min(want, left);
    s.atoms[c].lone += give;
    left -= give;
  }
  if (left > 0) {
    s.atoms[centres[0]].lone += left;
    left = 0;
  }
  steps.push({ label: "leftover electrons placed on the central atom", structure: clone(s) });

  // Promote lone pairs into multiple bonds until each central atom has an octet.
  const promote = (c: number) => {
    const candidates = s.bonds
      .filter((b) => b.a === c || b.b === c)
      .map((b) => ({ bond: b, other: b.a === c ? b.b : b.a }))
      .filter(({ other }) => s.atoms[other].el !== "H" && s.atoms[other].lone >= 2);
    if (!candidates.length) return false;
    candidates.sort((x, y) => formalCharge(s, x.other) - formalCharge(s, y.other));
    const pick = candidates[0];
    s.atoms[pick.other].lone -= 2;
    pick.bond.order += 1;
    return true;
  };
  for (const c of centres) {
    if (INCOMPLETE_OK.has(s.atoms[c].el)) continue;
    let guard = 0;
    // With an odd electron the best possible is 7 around the atom.
    while (electronsAround(s, c) < 8 - (s.atoms[c].lone % 2) && guard++ < 4) {
      if (!promote(c)) break;
      steps.push({ label: `a lone pair becomes a bond to ${s.atoms[c].el}: now ${electronsAround(s, c)} electrons around it`, structure: clone(s) });
    }
  }

  // Period 3+: expand the octet while it lowers the total formal charge.
  const c0 = centres[0];
  if (c0 !== undefined && period(s.atoms[c0].el) >= 3 && centres.length === 1) {
    const sumFc = () => formalCharges(s).reduce((x, q) => x + Math.abs(q), 0);
    let guard = 0;
    while (guard++ < 4) {
      const before = sumFc();
      const trial = clone(s);
      if (!promote(c0)) break;
      if (sumFc() >= before) {
        s.atoms = trial.atoms;
        s.bonds = trial.bonds;
        break;
      }
      steps.push({ label: `period ${period(s.atoms[c0].el)}: ${s.atoms[c0].el} can expand its octet; formal charges fall`, structure: clone(s) });
    }
  }
  return steps;
}

export const lewis = (formula: string): LewisStructure => {
  const steps = lewisSteps(formula);
  return steps[steps.length - 1].structure;
};

export type OctetException = "incomplete" | "expanded" | "odd" | null;

export function octetException(s: LewisStructure): OctetException {
  if (s.totalElectrons % 2 === 1) return "odd";
  const n = electronsAround(s, s.centre);
  if (s.atoms[s.centre].el === "H") return null;
  if (n < 8) return "incomplete";
  if (n > 8) return "expanded";
  return null;
}

/**
 * Resonance forms: the same skeleton with the multiple bonds moved among equivalent
 * outer atoms (same element, same other bonds), keeping each atom's electron count
 * valid. Returns all distinct forms, the built structure first.
 */
export function resonanceForms(s: LewisStructure): LewisStructure[] {
  const c = s.centre;
  const outer = s.bonds.filter((b) => b.a === c || b.b === c).map((b) => ({ b, o: b.a === c ? b.b : b.a }));
  // Group equivalent outer atoms: same element, no extra bonds (so OH oxygens are excluded).
  const groups = new Map<string, { b: LBond; o: number }[]>();
  for (const x of outer) {
    const extra = s.bonds.filter((b) => (b.a === x.o || b.b === x.o) && b !== x.b).length;
    if (extra) continue;
    const k = s.atoms[x.o].el;
    groups.set(k, [...(groups.get(k) ?? []), x]);
  }
  let forms: LewisStructure[] = [s];
  for (const g of groups.values()) {
    const orders = g.map((x) => x.b.order);
    const extras = orders.map((o) => o - 1);
    const totalExtra = extras.reduce((a, b) => a + b, 0);
    if (totalExtra === 0 || totalExtra === g.length * Math.max(...extras)) continue;
    // Every distinct way to distribute the extra bond orders (same multiset) over the group.
    const perms = new Set<string>();
    const permute = (arr: number[], prefix: number[] = []) => {
      if (!arr.length) return perms.add(prefix.join(","));
      arr.forEach((v, i) => permute([...arr.slice(0, i), ...arr.slice(i + 1)], [...prefix, v]));
    };
    permute(extras);
    const next: LewisStructure[] = [];
    for (const f of forms)
      for (const p of perms) {
        const ex = p.split(",").map(Number);
        const t = clone(f);
        g.forEach((x, i) => {
          const bond = t.bonds.find((b) => (b.a === x.b.a && b.b === x.b.b) || (b.a === x.b.b && b.b === x.b.a))!;
          const atom = t.atoms[x.o];
          const total = 1 + ex[i];
          atom.lone += 2 * (bond.order - total);
          bond.order = total;
        });
        next.push(t);
      }
    forms = next;
  }
  const seen = new Set<string>();
  return forms.filter((f) => {
    const k = f.bonds.map((b) => b.order).join(",");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Bond counts by order, e.g. { single: 2, double: 1, triple: 0 }. */
export function bondTally(s: LewisStructure) {
  return { single: s.bonds.filter((b) => b.order === 1).length, double: s.bonds.filter((b) => b.order === 2).length, triple: s.bonds.filter((b) => b.order === 3).length };
}

/** Molecules and ions the bench offers (all within the engine's scope and tested). */
export const LEWIS_LIBRARY = [
  "H2", "Cl2", "HCl", "O2", "N2", "CO", "NO",
  "H2O", "NH3", "CH4", "H2S", "PH3", "CO2", "HCN", "BeCl2", "BF3",
  "NH4+", "H3O+", "O3", "CO3^2-", "NO3-", "HNO3", "SO2", "SO3", "H2SO4", "SO4^2-",
  "PCl3", "PCl5", "SF4", "SF6", "ClF3", "XeF2", "XeF4", "I3-", "CHCl3", "CCl4", "NF3",
  "C2H6", "C2H4", "C2H2", "N2H4", "H2O2",
];
