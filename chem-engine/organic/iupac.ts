import { bondBetween, neighbours, type Molecule } from "./molecule";

/**
 * IUPAC names for the acyclic compounds of NCERT Class XI (and unsubstituted
 * cycloalkanes): alkanes, alkenes, alkynes, haloalkanes, alcohols, ethers
 * (as alkoxy), aldehydes, ketones, carboxylic acids and esters.
 *
 * Rules, in NCERT's order: principal characteristic group (suffix); parent
 * chain with the most principal groups, then the most multiple bonds, then
 * the longest, then the most substituents; lowest locants to the principal
 * group, then multiple bonds, then all prefixes, then the prefix cited first
 * alphabetically; prefixes in alphabetical order with di/tri.
 */

export class NamingError extends Error {}

type Principal = "acid" | "ester" | "aldehyde" | "ketone" | "alcohol";
const PRIORITY: Principal[] = ["acid", "ester", "aldehyde", "ketone", "alcohol"];
const PRINCIPAL_LABEL: Record<Principal, string> = {
  acid: "carboxylic acid (–COOH) → suffix -oic acid",
  ester: "ester (–COO–) → alkyl …-oate",
  aldehyde: "aldehyde (–CHO) → suffix -al",
  ketone: "ketone (C=O) → suffix -one",
  alcohol: "alcohol (–OH) → suffix -ol",
};

const STEMS = ["", "meth", "eth", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec", "undec", "dodec"];
const MULT = ["", "", "di", "tri", "tetra", "penta", "hexa"];
const MULT_COMPLEX = ["", "", "bis", "tris", "tetrakis"];
const HALO: Record<string, string> = { F: "fluoro", Cl: "chloro", Br: "bromo", I: "iodo" };

export interface NameResult {
  name: string;
  /** Parent chain atoms in numbering order (C1 first). */
  parent: number[];
  /** Locant for each atom index on the parent chain. */
  locants: Record<number, number>;
  steps: string[];
}

interface Groups {
  principal: Principal | null;
  /** Carbon atoms bearing a principal group (repeated for each group). */
  principalCarbons: number[];
}

const isO = (m: Molecule, i: number) => m.atoms[i].el === "O";
const isC = (m: Molecule, i: number) => m.atoms[i].el === "C";
const deg = (m: Molecule, i: number) => neighbours(m, i).length;

/** What kind of oxygen this is, seen from carbon c. */
function oxygenRole(m: Molecule, c: number, o: number): "oxo" | "hydroxy" | "ether" | "esterO" | null {
  const b = bondBetween(m, c, o)!;
  if (b.order === 2) return deg(m, o) === 1 ? "oxo" : null;
  if (deg(m, o) === 1 && m.atoms[o].h === 1) return "hydroxy";
  const other = neighbours(m, o).find((n) => n.atom !== c)?.atom;
  if (other === undefined || !isC(m, other)) return null;
  const isCarbonyl = (x: number) => neighbours(m, x).some((n) => isO(m, n.atom) && n.order === 2);
  return isCarbonyl(c) || isCarbonyl(other) ? "esterO" : "ether";
}

function carbonGroup(m: Molecule, c: number): Principal | null {
  const os = neighbours(m, c).filter((n) => isO(m, n.atom)).map((n) => oxygenRole(m, c, n.atom));
  const oxo = os.includes("oxo");
  const cN = neighbours(m, c).filter((n) => isC(m, n.atom)).length;
  if (oxo && os.includes("hydroxy")) return "acid";
  if (oxo && os.includes("esterO")) return "ester";
  if (oxo && cN <= 1 && m.atoms[c].h >= 1) return "aldehyde";
  if (oxo && cN === 2) return "ketone";
  if (os.includes("hydroxy")) return "alcohol";
  return null;
}

/** Carbon atoms connected to `start` through C–C bonds only. */
function carbonComponent(m: Molecule, start: number, blocked = new Set<number>()): number[] {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const x = queue.shift()!;
    for (const n of neighbours(m, x)) if (isC(m, n.atom) && !seen.has(n.atom) && !blocked.has(n.atom)) {
      seen.add(n.atom);
      queue.push(n.atom);
    }
  }
  return [...seen];
}

/** The unique path between two atoms of a tree (carbon component). */
function treePath(m: Molecule, comp: Set<number>, from: number, to: number): number[] {
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length) {
    const x = queue.shift()!;
    if (x === to) break;
    for (const n of neighbours(m, x)) if (comp.has(n.atom) && !prev.has(n.atom)) {
      prev.set(n.atom, x);
      queue.push(n.atom);
    }
  }
  const path: number[] = [];
  for (let x = to; x !== -1; x = prev.get(x)!) path.unshift(x);
  return path;
}

interface Prefix {
  name: string;
  complex: boolean;
  locant: number;
}

const alphaKey = (p: { name: string }) => p.name.replace(/[()]/g, "");

function compareVec(a: number[], b: number[]) {
  for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] - b[k];
  return 0;
}

/** Name of the alkyl group hanging from `attach` (bonded to `from`), e.g. methyl, 1-methylethyl. */
function alkylName(m: Molecule, attach: number, from: number): { name: string; complex: boolean } {
  const blocked = new Set([from]);
  const comp = carbonComponent(m, attach, blocked);
  const compSet = new Set(comp);
  for (const c of comp) {
    for (const n of neighbours(m, c)) {
      if (n.atom === from) continue;
      if (!isC(m, n.atom)) throw new NamingError("Substituents with other atoms inside them aren't named here yet.");
      if (n.order !== 1) throw new NamingError("Unsaturated substituents (like ethenyl) aren't named here yet.");
    }
  }
  // Longest chain starting at the attachment carbon.
  let best = [attach];
  for (const end of comp) {
    const p = treePath(m, compSet, attach, end);
    if (p.length > best.length) best = p;
  }
  if (best.length === comp.length) return { name: `${STEMS[best.length]}yl`, complex: false };
  const chainSet = new Set(best);
  const prefixes: Prefix[] = [];
  best.forEach((c, k) => {
    for (const n of neighbours(m, c)) if (n.atom !== from && !chainSet.has(n.atom)) {
      const sub = alkylName(m, n.atom, c);
      prefixes.push({ name: sub.complex ? `(${sub.name})` : sub.name, complex: sub.complex, locant: k + 1 });
    }
  });
  return { name: `${assemblePrefixes(prefixes)}${STEMS[best.length]}yl`, complex: true };
}

function assemblePrefixes(prefixes: Prefix[], showLocants = true): string {
  const byName = new Map<string, Prefix[]>();
  for (const p of prefixes) byName.set(p.name, [...(byName.get(p.name) ?? []), p]);
  const groups = [...byName.entries()].map(([name, ps]) => ({ name, complex: ps[0].complex, locants: ps.map((p) => p.locant).sort((a, b) => a - b) }));
  groups.sort((a, b) => alphaKey(a).localeCompare(alphaKey(b)));
  return groups
    .map((g) => {
      const mult = g.locants.length > 1 ? (g.complex ? MULT_COMPLEX[g.locants.length] : MULT[g.locants.length]) : "";
      return `${showLocants ? `${g.locants.join(",")}-` : ""}${mult}${g.name}`;
    })
    .join("-");
}

interface Candidate {
  chain: number[];
  principalLocants: number[];
  multipleLocants: number[];
  doubleLocants: number[];
  tripleLocants: number[];
  prefixes: Prefix[];
  prefixLocants: number[];
  firstAlphaLocant: number;
  nPrincipal: number;
  nMultiple: number;
}

export function iupacName(m: Molecule): NameResult {
  if (m.atoms.some((a) => a.el === "N" || a.el === "S")) throw new NamingError("Nitrogen and sulfur compounds aren't named here yet.");
  const carbons = m.atoms.map((_, i) => i).filter((i) => isC(m, i));
  if (!carbons.length) throw new NamingError("No carbon: not an organic compound for naming.");
  const steps: string[] = [];

  const groupOf = new Map<number, Principal>();
  for (const c of carbons) {
    const g = carbonGroup(m, c);
    if (g) groupOf.set(c, g);
  }
  const present = PRIORITY.find((p) => [...groupOf.values()].includes(p)) ?? null;

  // Esters: name the alkyl side, then the acyl side as "-oate".
  if (present === "ester") {
    const cc = [...groupOf.entries()].find(([, g]) => g === "ester")![0];
    const o = neighbours(m, cc).find((n) => isO(m, n.atom) && oxygenRole(m, cc, n.atom) === "esterO")!.atom;
    const alkylC = neighbours(m, o).find((n) => n.atom !== cc)!.atom;
    const alkyl = alkylName(m, alkylC, o);
    const acyl = nameComponent(m, cc, { principal: "ester", principalCarbons: [cc] }, new Set([o]));
    steps.push(`Principal group: ${PRINCIPAL_LABEL.ester}`);
    steps.push(`Alkyl group on the oxygen: ${alkyl.name}`);
    steps.push(...acyl.steps);
    const name = `${alkyl.complex ? `(${alkyl.name})` : alkyl.name} ${acyl.name}`;
    steps.push(`Name: ${name}`);
    return { name, parent: acyl.parent, locants: acyl.locants, steps };
  }

  const principalCarbons = present ? [...groupOf.entries()].filter(([, g]) => g === present).flatMap(([c]) => (present === "alcohol" ? Array(neighbours(m, c).filter((n) => isO(m, n.atom) && oxygenRole(m, c, n.atom) === "hydroxy").length).fill(c) : [c])) : [];
  steps.push(present ? `Principal group: ${PRINCIPAL_LABEL[present]}` : "No principal characteristic group: name it as a hydrocarbon (with any halo, alkoxy or alkyl prefixes).");

  // The parent comes from the carbon component holding the principal group, or the biggest one (ethers split the molecule).
  const blockedO = new Set<number>();
  const start = principalCarbons[0] ?? [...carbons].sort((a, b) => carbonComponent(m, b).length - carbonComponent(m, a).length)[0];
  const r = nameComponent(m, start, { principal: present, principalCarbons }, blockedO);
  steps.push(...r.steps, `Name: ${r.name}`);
  return { ...r, steps };
}

function nameComponent(m: Molecule, start: number, groups: Groups, blocked: Set<number>): { name: string; parent: number[]; locants: Record<number, number>; steps: string[] } {
  const comp = carbonComponent(m, start, blocked);
  const compSet = new Set(comp);
  const steps: string[] = [];
  const ccBonds = m.bonds.filter((b) => compSet.has(b.a) && compSet.has(b.b));

  // Rings: only plain cycloalkanes / cycloalkenes with nothing attached.
  if (ccBonds.length >= comp.length) {
    const ring = ccBonds.length === comp.length && comp.every((c) => neighbours(m, c).filter((n) => compSet.has(n.atom)).length === 2);
    const attached = comp.some((c) => neighbours(m, c).some((n) => !compSet.has(n.atom)));
    if (!ring || attached || groups.principal) throw new NamingError("Only plain cycloalkanes are named here so far.");
    const dbl = ccBonds.filter((b) => b.order === 2).length;
    const name = dbl === 0 ? `cyclo${STEMS[comp.length]}ane` : dbl === 1 ? `cyclo${STEMS[comp.length]}ene` : `cyclo${STEMS[comp.length]}a${MULT[dbl]}ene`;
    steps.push(`A ring of ${comp.length} carbons: cyclo + ${STEMS[comp.length]}ane`);
    return { name, parent: comp, locants: Object.fromEntries(comp.map((c, k) => [c, k + 1])), steps };
  }

  const candidates: Candidate[] = [];
  let lastError: unknown = null;
  for (const a of comp)
    for (const b of comp) {
      const chain = treePath(m, compSet, a, b);
      if (chain[0] !== a) continue;
      // A chain that leaves a C=C or an O-bearing group inside a "substituent" can't be named this way: it would lose anyway.
      try {
        candidates.push(evaluate(m, chain, groups, compSet, blocked));
      } catch (e) {
        if (!(e instanceof NamingError)) throw e;
        lastError = e;
      }
    }
  if (!candidates.length) throw lastError ?? new NamingError("Can't find a parent chain.");
  const better = (x: Candidate, y: Candidate) => {
    if (x.nPrincipal !== y.nPrincipal) return x.nPrincipal > y.nPrincipal;
    if (x.nMultiple !== y.nMultiple) return x.nMultiple > y.nMultiple;
    if (x.chain.length !== y.chain.length) return x.chain.length > y.chain.length;
    if (x.prefixes.length !== y.prefixes.length) return x.prefixes.length > y.prefixes.length;
    for (const key of ["principalLocants", "multipleLocants", "doubleLocants", "prefixLocants"] as const) {
      const c = compareVec(x[key], y[key]);
      if (c !== 0) return c < 0;
    }
    return x.firstAlphaLocant < y.firstAlphaLocant;
  };
  let best = candidates[0];
  for (const c of candidates) if (better(c, best)) best = c;

  const n = best.chain.length;
  const multiples = best.nMultiple > 0;
  const principal = groups.principal;
  steps.push(`Parent chain: ${n} carbon${n === 1 ? "" : "s"} (${STEMS[n]}-)${principal ? `, containing the ${principal === "alcohol" ? "–OH" : principal === "acid" ? "–COOH" : principal === "ester" ? "–COO–" : "C=O"}` : ""}${multiples ? `, with ${best.nMultiple} multiple bond${best.nMultiple === 1 ? "" : "s"}` : ""}`);
  steps.push(`Number from the end that gives the lowest locants${principal ? " to the principal group first" : multiples ? " to the multiple bonds first" : " to the substituents"}.`);

  // Unsaturation part.
  const D = best.doubleLocants;
  const T = best.tripleLocants;
  const omitAll = n <= 2;
  const singleEnd = n === 3 && D.length + T.length === 1 && !principal;
  const loc = (xs: number[]) => (omitAll || singleEnd ? "" : `-${xs.join(",")}-`);
  let stem = STEMS[n];
  let infix = "an";
  if (D.length || T.length) {
    const many = D.length > 1 || T.length > 1;
    if (many) stem += "a";
    const parts: string[] = [];
    if (D.length) parts.push(`${loc(D) || ""}${MULT[D.length]}en`);
    if (T.length) parts.push(`${loc(T) || (D.length ? "-" : "")}${MULT[T.length]}yn`);
    infix = parts.join("").replace(/--/g, "-");
  }

  // Suffix.
  const pl = best.principalLocants;
  let suffix = "";
  if (principal) {
    const k = pl.length;
    const base = principal === "acid" ? "oic acid" : principal === "ester" ? "oate" : principal === "aldehyde" ? "al" : principal === "ketone" ? "one" : "ol";
    const word = `${MULT[k]}${base}`;
    const noLocant = principal === "acid" || principal === "ester" || principal === "aldehyde" || (k === 1 && (n <= 2 || (n === 3 && principal === "ketone")));
    suffix = noLocant ? word : `-${pl.join(",")}-${word}`;
  }
  // Join stem + infix + suffix with the terminal "e" rule.
  let base = `${stem}${infix}`;
  if (!suffix) base += "e";
  else {
    const first = suffix.replace(/^-[\d,]+-/, "")[0];
    const vowel = "aeiouy".includes(first);
    if (!vowel) base += "e";
    base = suffix.startsWith("-") && base.endsWith("-") ? base.slice(0, -1) : base;
  }
  const hydro = `${base}${suffix}`;

  // Prefixes (with the locant-omission rules for one- and two-carbon parents).
  const omitPrefixLocants = n === 1 || (n === 2 && best.prefixes.length === 1 && !principal);
  const pre = assemblePrefixes(best.prefixes, !omitPrefixLocants);
  const name = `${pre}${pre && /^[\d]/.test(hydro) ? "-" : ""}${hydro}`;
  if (best.prefixes.length) steps.push(`Prefixes, in alphabetical order: ${assemblePrefixes(best.prefixes)}`);
  const locants: Record<number, number> = {};
  best.chain.forEach((c, k) => (locants[c] = k + 1));
  return { name, parent: best.chain, locants, steps };
}

function evaluate(m: Molecule, chain: number[], groups: Groups, compSet: Set<number>, blocked: Set<number>): Candidate {
  const chainSet = new Set(chain);
  const prefixes: Prefix[] = [];
  chain.forEach((c, k) => {
    for (const nb of neighbours(m, c)) {
      if (chainSet.has(nb.atom) || blocked.has(nb.atom)) continue;
      const el = m.atoms[nb.atom].el;
      if (el === "C") {
        if (!compSet.has(nb.atom)) continue;
        const a = alkylName(m, nb.atom, c);
        prefixes.push({ name: a.complex ? `(${a.name})` : a.name, complex: a.complex, locant: k + 1 });
      } else if (HALO[el]) prefixes.push({ name: HALO[el], complex: false, locant: k + 1 });
      else if (el === "O") {
        const role = oxygenRole(m, c, nb.atom);
        const own = groups.principal && groups.principalCarbons.includes(c);
        if (role === "hydroxy" && !(own && (groups.principal === "alcohol" || groups.principal === "acid"))) prefixes.push({ name: "hydroxy", complex: false, locant: k + 1 });
        else if (role === "oxo" && !own) prefixes.push({ name: "oxo", complex: false, locant: k + 1 });
        else if (role === "ether") {
          const other = neighbours(m, nb.atom).find((x) => x.atom !== c)!.atom;
          const a = alkylName(m, other, nb.atom);
          const oxy = a.complex ? `(${a.name.replace(/yl$/, "yloxy")})` : a.name.replace(/yl$/, "oxy");
          prefixes.push({ name: oxy, complex: a.complex, locant: k + 1 });
        }
      }
    }
  });
  // For numbering: compare both directions and keep the better one.
  const make = (ch: number[]): Candidate => {
    const L = (c: number) => ch.indexOf(c) + 1;
    const pl = groups.principalCarbons.filter((c) => chainSet.has(c)).map(L).sort((a, b) => a - b);
    const d: number[] = [];
    const t: number[] = [];
    for (let k = 0; k < ch.length - 1; k++) {
      const b = bondBetween(m, ch[k], ch[k + 1])!;
      if (b.order === 2) d.push(k + 1);
      if (b.order === 3) t.push(k + 1);
    }
    const reversed = ch !== chain;
    const ps = prefixes.map((p) => ({ ...p, locant: reversed ? ch.length + 1 - p.locant : p.locant }));
    const sorted = [...ps].sort((a, b) => alphaKey(a).localeCompare(alphaKey(b)));
    return {
      chain: ch,
      principalLocants: pl,
      multipleLocants: [...d, ...t].sort((a, b) => a - b),
      doubleLocants: d,
      tripleLocants: t,
      prefixes: ps,
      prefixLocants: ps.map((p) => p.locant).sort((a, b) => a - b),
      firstAlphaLocant: sorted[0]?.locant ?? 0,
      nPrincipal: pl.length,
      nMultiple: d.length + t.length,
    };
  };
  const fwd = make(chain);
  const rev = make([...chain].reverse());
  for (const key of ["principalLocants", "multipleLocants", "doubleLocants", "prefixLocants"] as const) {
    const c = compareVec(fwd[key], rev[key]);
    if (c !== 0) return c < 0 ? fwd : rev;
  }
  return fwd.firstAlphaLocant <= rev.firstAlphaLocant ? fwd : rev;
}
