import { canonicalForm } from "@/chem-engine/organic/isomers";
import { neighbours, withHydrogens, type Element, type Molecule } from "@/chem-engine/organic/molecule";

/**
 * Addition reactions of alkenes and alkynes (NCERT 9.3.5, 9.4.4) as edits on
 * the molecule graph. The first C=C (or C≡C) in the molecule reacts.
 *
 * - Markovnikov: with HX or H₂O/H⁺, H⁺ adds first to the carbon that gives the
 *   more stable carbocation (the one with more carbon neighbours); X⁻ or water
 *   then bonds to that positive carbon.
 * - Peroxide effect (HBr only): Br• adds first, to the carbon that leaves the
 *   more stable radical, so Br ends up on the less substituted carbon.
 */

export type Reagent = "H2" | "H2-lindlar" | "Br2" | "Cl2" | "HBr" | "HBr-peroxide" | "HCl" | "HI" | "H2O" | "baeyer" | "ozonolysis";

export class AdditionError extends Error {}

export interface CarbocationChoice {
  /** The carbon the H⁺ (or Br•) attacks, and the other carbon. */
  attacked: number;
  positive: number;
  kind: Degree;
  otherKind: Degree;
  /** Both ends give the same kind: a mixture unless the alkene is symmetric. */
  tie: boolean;
}

export type Degree = "methyl" | "primary" | "secondary" | "tertiary";
const DEGREE: Degree[] = ["methyl", "primary", "secondary", "tertiary"];

export interface AdditionResult {
  products: Molecule[];
  /** Set for HX and H₂O: which carbocation (or radical) formed. */
  intermediate?: CarbocationChoice;
  note?: string;
}

const clone = (m: Molecule): Molecule => ({ atoms: m.atoms.map((a) => ({ ...a })), bonds: m.bonds.map((b) => ({ ...b })) });
const carbonNeighbours = (m: Molecule, i: number) => neighbours(m, i).filter((n) => m.atoms[n.atom].el === "C").length;
const halogenNeighbours = (m: Molecule, i: number) => neighbours(m, i).filter((n) => ["F", "Cl", "Br", "I"].includes(m.atoms[n.atom].el)).length;

/** The first carbon–carbon multiple bond (index into m.bonds), or −1. */
export function firstMultiple(m: Molecule, order?: 2 | 3): number {
  return m.bonds.findIndex((b) => m.atoms[b.a].el === "C" && m.atoms[b.b].el === "C" && (order ? b.order === order : b.order > 1));
}

function addAtom(m: Molecule, el: Element, to: number, order: 1 | 2 = 1) {
  m.atoms.push({ el, h: 0 });
  m.bonds.push({ a: to, b: m.atoms.length - 1, order });
}

/** Which carbon becomes positive when H⁺ adds to the other end of bond k. */
export function carbocationChoice(m: Molecule, k: number): CarbocationChoice {
  const { a, b } = m.bonds[k];
  // carbocation at x after H adds to the other end: x keeps all its carbon neighbours
  const ka = carbonNeighbours(m, a);
  const kb = carbonNeighbours(m, b);
  // a halogen already on a carbon steadies a + there with its lone pairs (why CH₂=CHBr + HBr gives 1,1-dibromoethane)
  const sa = ka + 0.5 * halogenNeighbours(m, a);
  const sb = kb + 0.5 * halogenNeighbours(m, b);
  const positive = sa >= sb ? a : b;
  const attacked = positive === a ? b : a;
  const kind = DEGREE[Math.min(3, positive === a ? ka : kb)];
  const otherKind = DEGREE[Math.min(3, positive === a ? kb : ka)];
  return { attacked, positive, kind, otherKind, tie: sa === sb };
}

/** True if adding X to either end of bond k gives the same compound. */
const symmetricAbout = (m: Molecule, k: number) => {
  const put = (on: number) => {
    const c = clone(m);
    c.bonds[k].order = (c.bonds[k].order - 1) as 1 | 2;
    addAtom(c, "Br", on);
    return canonicalForm(c);
  };
  return put(m.bonds[k].a) === put(m.bonds[k].b);
};

/** Split a molecule into its connected pieces (for ozonolysis). */
function components(m: Molecule): Molecule[] {
  const seen = new Set<number>();
  const out: Molecule[] = [];
  for (let s = 0; s < m.atoms.length; s++) {
    if (seen.has(s)) continue;
    const group: number[] = [];
    const stack = [s];
    seen.add(s);
    while (stack.length) {
      const v = stack.pop()!;
      group.push(v);
      for (const n of neighbours(m, v)) if (!seen.has(n.atom)) {
        seen.add(n.atom);
        stack.push(n.atom);
      }
    }
    group.sort((x, y) => x - y);
    const idx = new Map(group.map((g, i) => [g, i]));
    out.push({ atoms: group.map((g) => ({ ...m.atoms[g] })), bonds: m.bonds.filter((b) => idx.has(b.a) && idx.has(b.b)).map((b) => ({ a: idx.get(b.a)!, b: idx.get(b.b)!, order: b.order })) });
  }
  return out;
}

/** Apply one reagent to the first C=C or C≡C of an unsaturated hydrocarbon (or derivative). */
export function addReagent(input: Molecule, reagent: Reagent): AdditionResult {
  const k = firstMultiple(input);
  if (k < 0) throw new AdditionError("No C=C or C≡C to add to: this is saturated. (Alkanes react by substitution: 9.2.)");
  const m = clone(input);
  const bond = m.bonds[k];
  const triple = bond.order === 3;
  const { a, b } = bond;

  switch (reagent) {
    case "H2": {
      // Ni/Pt: every C=C and C≡C goes all the way to single bonds
      for (const x of m.bonds) if (m.atoms[x.a].el === "C" && m.atoms[x.b].el === "C") x.order = 1;
      return { products: [withHydrogens(m)], note: "H₂ with Ni or Pt: all the way to the alkane." };
    }
    case "H2-lindlar": {
      if (!triple) throw new AdditionError("Lindlar's catalyst stops an alkyne at the alkene; this is already an alkene.");
      bond.order = 2;
      return { products: [withHydrogens(m)], note: "Pd on BaSO₄/CaCO₃ (Lindlar): one H₂ only, the cis-alkene." };
    }
    case "Br2":
    case "Cl2": {
      const x: Element = reagent === "Br2" ? "Br" : "Cl";
      bond.order = (bond.order - 1) as 1 | 2;
      addAtom(m, x, a);
      addAtom(m, x, b);
      return { products: [withHydrogens(m)], note: triple ? "One mole of halogen: a second mole adds again to give the tetrahalide." : undefined };
    }
    case "HBr":
    case "HCl":
    case "HI":
    case "HBr-peroxide": {
      const x: Element = reagent === "HCl" ? "Cl" : reagent === "HI" ? "I" : "Br";
      const choice = carbocationChoice(m, k);
      const peroxide = reagent === "HBr-peroxide";
      // Markovnikov: X on the positive carbon. Peroxide: Br on the other carbon.
      const xOn = peroxide ? choice.attacked : choice.positive;
      bond.order = (bond.order - 1) as 1 | 2;
      addAtom(m, x, xOn);
      const note = choice.tie
        ? symmetricAbout(input, k)
          ? "Both carbons are alike: one product either way."
          : `Both carbocations are ${choice.kind}: a mixture of the two products.`
        : peroxide
          ? `Peroxide: Br• adds first to the end carbon, leaving the more stable ${choice.kind} radical; H then adds there. Br ends up on the less substituted carbon (anti-Markovnikov).`
          : `H⁺ adds to the carbon with more H, giving the ${choice.kind} carbocation (not ${choice.otherKind}); ${x}⁻ adds there (Markovnikov).`;
      return { products: [withHydrogens(m)], intermediate: choice, note };
    }
    case "H2O": {
      const choice = carbocationChoice(m, k);
      if (triple) {
        // Hg²⁺/H₂SO₄: enol on the Markovnikov carbon, which tautomerises to a C=O
        bond.order = 1;
        addAtom(m, "O", choice.positive, 2);
        return { products: [withHydrogens(m)], intermediate: choice, note: "Hg²⁺/H₂SO₄: water adds (Markovnikov) to give an enol, which rearranges to the carbonyl compound." };
      }
      bond.order = 1;
      addAtom(m, "O", choice.positive);
      return { products: [withHydrogens(m)], intermediate: choice, note: `Dilute H₂SO₄: H⁺ adds first (${choice.kind} carbocation), then water; OH on the more substituted carbon.` };
    }
    case "baeyer": {
      if (triple) throw new AdditionError("Baeyer's reagent is used here for alkenes.");
      bond.order = 1;
      addAtom(m, "O", a);
      addAtom(m, "O", b);
      return { products: [withHydrogens(m)], note: "Cold, dilute, alkaline KMnO₄: an OH on each carbon (a diol); purple → brown MnO₂." };
    }
    case "ozonolysis": {
      if (triple) throw new AdditionError("Ozonolysis is shown here for alkenes.");
      m.bonds.splice(k, 1);
      addAtom(m, "O", a, 2);
      addAtom(m, "O", b, 2);
      return { products: components(withHydrogens(m)), note: "O₃, then Zn/H₂O: the C=C is cut and each carbon gets a C=O." };
    }
  }
}
