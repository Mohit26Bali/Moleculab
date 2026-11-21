import { iupacName } from "@/chem-engine/organic/iupac";
import { neighbours, type Molecule } from "@/chem-engine/organic/molecule";

/**
 * Geometrical (cis/trans) isomerism (NCERT 9.3.3). A C=C can't rotate
 * without breaking its π bond, so the groups on its two carbons are locked
 * on the same side (cis) or opposite sides (trans). Two isomers exist only
 * if each carbon of the C=C carries two different groups.
 *
 * cis/trans here refers to the larger group on each carbon (by number of
 * heavy atoms), which is the usual school convention; E/Z (CIP priorities)
 * is Class XII. FLAG.
 */

export interface AlkeneEnd {
  carbon: number;
  /** The two groups on this carbon (not counting the other alkene carbon), largest first. */
  groups: [Group, Group];
  different: boolean;
}

export interface Group {
  label: string;
  /** Canonical form of the branch, "H" for hydrogen. */
  key: string;
  size: number;
}

export interface DoubleBondStereo {
  bond: number;
  ends: [AlkeneEnd, AlkeneEnd];
  hasIsomers: boolean;
  why: string;
}

const H: Group = { label: "H", key: "H", size: 0 };

/** The atoms of the branch that starts at `start`, reached without passing `from`. */
function branchAtoms(m: Molecule, start: number, from: number): number[] {
  const seen = new Set([from, start]);
  const out = [start];
  for (let i = 0; i < out.length; i++)
    for (const n of neighbours(m, out[i]))
      if (!seen.has(n.atom)) {
        seen.add(n.atom);
        out.push(n.atom);
      }
  return out;
}

function branchKey(m: Molecule, v: number, from: number): string {
  const kids = neighbours(m, v)
    .filter((n) => n.atom !== from)
    .map((n) => `${n.order}${branchKey(m, n.atom, v)}`)
    .sort();
  return m.atoms[v].el + "H".repeat(m.atoms[v].h) + (kids.length ? `(${kids.join(",")})` : "");
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => (n > 1 ? String(n).replace(/\d/g, (d) => SUB[Number(d)]) : "");

/** A short label for a substituent: CH₃, C₂H₅, COOH, CHO, Cl, OH, CH₂OH… */
function groupLabel(m: Molecule, start: number, from: number): string {
  const atoms = branchAtoms(m, start, from);
  const a = m.atoms[start];
  if (atoms.length === 1) return a.el === "C" ? `CH${sub(a.h)}` : a.h ? `${a.el}H${sub(a.h)}` : a.el;
  const kids = neighbours(m, start).filter((n) => n.atom !== from);
  if (a.el === "C") {
    const dblO = kids.find((n) => n.order === 2 && m.atoms[n.atom].el === "O");
    const oh = kids.find((n) => n.order === 1 && m.atoms[n.atom].el === "O" && m.atoms[n.atom].h === 1);
    if (dblO && oh && kids.length === 2) return "COOH";
    if (dblO && kids.length === 1) return "CHO";
    if (atoms.every((i) => m.atoms[i].el === "C") && m.bonds.every((b) => !(atoms.includes(b.a) && atoms.includes(b.b)) || b.order === 1)) {
      const n = atoms.length;
      return `C${sub(n)}H${sub(2 * n + 1)}`;
    }
    if (kids.length === 1 && m.atoms[kids[0].atom].el === "O" && m.atoms[kids[0].atom].h === 1) return `CH${sub(a.h)}OH`;
  }
  // fallback: the branch's formula
  const count: Record<string, number> = {};
  for (const i of atoms) {
    count[m.atoms[i].el] = (count[m.atoms[i].el] ?? 0) + 1;
    if (m.atoms[i].h) count.H = (count.H ?? 0) + m.atoms[i].h;
  }
  return ["C", "H", ...Object.keys(count).filter((k) => k !== "C" && k !== "H").sort()].filter((k) => count[k]).map((k) => k + sub(count[k])).join("");
}

function end(m: Molecule, c: number, other: number): AlkeneEnd {
  const gs: Group[] = neighbours(m, c)
    .filter((n) => n.atom !== other)
    .map((n) => ({ label: groupLabel(m, n.atom, c), key: branchKey(m, n.atom, c), size: branchAtoms(m, n.atom, c).length }));
  for (let i = 0; i < m.atoms[c].h; i++) gs.push(H);
  gs.sort((x, y) => y.size - x.size || x.key.localeCompare(y.key));
  return { carbon: c, groups: [gs[0], gs[1]], different: gs[0].key !== gs[1].key };
}

/** Every C=C in the molecule, and whether it gives cis/trans isomers. */
export function geometricIsomers(m: Molecule): DoubleBondStereo[] {
  return m.bonds
    .map((b, k) => ({ b, k }))
    .filter(({ b }) => b.order === 2 && m.atoms[b.a].el === "C" && m.atoms[b.b].el === "C")
    .map(({ b, k }) => {
      const ends: [AlkeneEnd, AlkeneEnd] = [end(m, b.a, b.b), end(m, b.b, b.a)];
      const same = ends.find((e) => !e.different);
      const why = same ? `one carbon carries two identical groups (${same.groups[0].label}, ${same.groups[1].label}): swapping sides gives the same molecule` : `each carbon carries two different groups (${ends[0].groups.map((g) => g.label).join(", ")} | ${ends[1].groups.map((g) => g.label).join(", ")})`;
      return { bond: k, ends, hasIsomers: !same, why };
    });
}

/** "cis-but-2-ene" / "trans-but-2-ene" names, or the plain name if there are no isomers. */
export function cisTransNames(m: Molecule): { cis: string; trans: string } | null {
  const s = geometricIsomers(m).find((d) => d.hasIsomers);
  if (!s) return null;
  const name = iupacName(m).name;
  return { cis: `cis-${name}`, trans: `trans-${name}` };
}
