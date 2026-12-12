/**
 * Benzene's stability and Hückel's rule (NCERT 9.5.2–9.5.3).
 *
 * A ring is aromatic when it is cyclic, planar and fully conjugated (every
 * ring atom has a p orbital in the π system) and holds 4n + 2 π electrons.
 * With 4n π electrons and the same conditions it is antiaromatic (extra
 * unstable); if it isn't planar or fully conjugated it is non-aromatic.
 *
 * Enthalpies of hydrogenation (cyclohexene −120, cyclohexa-1,3-diene −232,
 * benzene −208 kJ mol⁻¹) are standard data-book values; NCERT gives none.
 * Bond lengths follow NCERT (Table 4.2: C–C 154, C=C 133; benzene 139 pm, 9.5.2).
 */

export const H_HYDROGENATION = { cyclohexene: -120, cyclohexadiene: -232, benzene: -208 } as const;
export const BOND_PM = { single: 154, double: 133, benzene: 139 } as const;

/** Kekulé's cyclohexatriene would release three times cyclohexene's enthalpy; the shortfall is the resonance energy. */
export function resonanceEnergy() {
  const expected = 3 * H_HYDROGENATION.cyclohexene;
  const actual = H_HYDROGENATION.benzene;
  return { expected, actual, resonance: actual - expected };
}

export interface Ring {
  /** Atoms in the ring. */
  size: number;
  /** Double bonds in the ring. */
  piBonds: number;
  /** −1: a ring carbon carries a lone pair (carbanion); +1: an empty p orbital (carbocation). */
  charge: -1 | 0 | 1;
  /** A ring N, O or S whose lone pair joins the π system (pyrrole, furan, thiophene). */
  heteroLonePair?: boolean;
  planar: boolean;
}

export type Verdict = "aromatic" | "antiaromatic" | "non-aromatic";

export interface HuckelResult {
  piElectrons: number;
  /** Ring atoms that take part in the π system. */
  conjugatedAtoms: number;
  fullyConjugated: boolean;
  n: number | null;
  verdict: Verdict;
  reasons: string[];
}

export class RingError extends Error {}

export function huckel(r: Ring): HuckelResult {
  if (r.size < 3 || r.size > 10) throw new RingError("Ring sizes 3 to 10 here.");
  if (2 * r.piBonds > r.size) throw new RingError(`A ${r.size}-membered ring can hold at most ${Math.floor(r.size / 2)} double bonds.`);
  if (r.heteroLonePair && r.charge !== 0) throw new RingError("Choose a charge or a heteroatom lone pair, not both.");
  const extraPair = r.charge === -1 || r.heteroLonePair ? 1 : 0;
  const emptyP = r.charge === 1 ? 1 : 0;
  const piElectrons = 2 * r.piBonds + 2 * extraPair;
  const conjugatedAtoms = 2 * r.piBonds + extraPair + emptyP;
  const fullyConjugated = conjugatedAtoms === r.size;
  const reasons: string[] = [];
  reasons.push(`π electrons: 2 × ${r.piBonds} double bonds${extraPair ? " + 2 (lone pair)" : ""}${emptyP ? " + 0 (empty p orbital)" : ""} = ${piElectrons}`);
  if (!fullyConjugated) reasons.push(`only ${conjugatedAtoms} of ${r.size} ring atoms have a p orbital in the π system (an sp³ CH₂ breaks the ring of overlap)`);
  if (!r.planar) reasons.push("not planar: the p orbitals can't overlap all the way round");
  const isHuckel = (piElectrons - 2) % 4 === 0;
  const n = isHuckel ? (piElectrons - 2) / 4 : piElectrons % 4 === 0 ? piElectrons / 4 : null;
  let verdict: Verdict;
  if (!fullyConjugated || !r.planar) verdict = "non-aromatic";
  else if (isHuckel) {
    verdict = "aromatic";
    reasons.push(`${piElectrons} = 4n + 2 with n = ${n}`);
  } else {
    verdict = "antiaromatic";
    reasons.push(`${piElectrons} = 4n with n = ${n}: not a Hückel number`);
  }
  return { piElectrons, conjugatedAtoms, fullyConjugated, n, verdict, reasons };
}

export interface RingPreset extends Ring {
  id: string;
  name: string;
  formula: string;
}

export const RING_PRESETS: RingPreset[] = [
  { id: "benzene", name: "benzene", formula: "C₆H₆", size: 6, piBonds: 3, charge: 0, planar: true },
  { id: "cyclobutadiene", name: "cyclobutadiene", formula: "C₄H₄", size: 4, piBonds: 2, charge: 0, planar: true },
  { id: "cot", name: "cyclooctatetraene", formula: "C₈H₈", size: 8, piBonds: 4, charge: 0, planar: false },
  { id: "cpd", name: "cyclopentadiene", formula: "C₅H₆", size: 5, piBonds: 2, charge: 0, planar: true },
  { id: "cp-anion", name: "cyclopentadienyl anion", formula: "C₅H₅⁻", size: 5, piBonds: 2, charge: -1, planar: true },
  { id: "cp-cation", name: "cyclopentadienyl cation", formula: "C₅H₅⁺", size: 5, piBonds: 2, charge: 1, planar: true },
  { id: "tropylium", name: "cycloheptatrienyl (tropylium) cation", formula: "C₇H₇⁺", size: 7, piBonds: 3, charge: 1, planar: true },
  { id: "cht", name: "cycloheptatriene", formula: "C₇H₈", size: 7, piBonds: 3, charge: 0, planar: true },
  { id: "pyridine", name: "pyridine", formula: "C₅H₅N", size: 6, piBonds: 3, charge: 0, planar: true },
  { id: "pyrrole", name: "pyrrole", formula: "C₄H₄NH", size: 5, piBonds: 2, charge: 0, heteroLonePair: true, planar: true },
  { id: "furan", name: "furan", formula: "C₄H₄O", size: 5, piBonds: 2, charge: 0, heteroLonePair: true, planar: true },
  { id: "thiophene", name: "thiophene", formula: "C₄H₄S", size: 5, piBonds: 2, charge: 0, heteroLonePair: true, planar: true },
];

export const ringPreset = (id: string) => RING_PRESETS.find((p) => p.id === id)!;
