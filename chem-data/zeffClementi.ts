/**
 * Effective nuclear charge felt by an atom's outermost electron, from
 * Hartree–Fock (self-consistent field) wavefunctions: Clementi and Raimondi,
 * J. Chem. Phys. 1963, 38, 2686. A *calculation*, not a measurement: the page
 * labels it "calculated (Hartree–Fock)", beside Slater's rule-of-thumb values.
 *
 * Valence orbital: ns for groups 1–2 and the d-block (4s for Sc–Zn), np for
 * groups 13–18, 1s for H and He. Checked Dec 2026 against a reproduction of the paper's table (Wikipedia,
 * "Effective nuclear charge", raw wikitext): all agree; Kr 4p corrected to 9.338.
 */
export const CLEMENTI_ZEFF: Readonly<Record<string, { orbital: string; zeff: number }>> = {
  H: { orbital: "1s", zeff: 1.0 },
  He: { orbital: "1s", zeff: 1.688 },
  Li: { orbital: "2s", zeff: 1.279 },
  Be: { orbital: "2s", zeff: 1.912 },
  B: { orbital: "2p", zeff: 2.421 },
  C: { orbital: "2p", zeff: 3.136 },
  N: { orbital: "2p", zeff: 3.834 },
  O: { orbital: "2p", zeff: 4.453 },
  F: { orbital: "2p", zeff: 5.1 },
  Ne: { orbital: "2p", zeff: 5.758 },
  Na: { orbital: "3s", zeff: 2.507 },
  Mg: { orbital: "3s", zeff: 3.308 },
  Al: { orbital: "3p", zeff: 4.066 },
  Si: { orbital: "3p", zeff: 4.285 },
  P: { orbital: "3p", zeff: 4.886 },
  S: { orbital: "3p", zeff: 5.482 },
  Cl: { orbital: "3p", zeff: 6.116 },
  Ar: { orbital: "3p", zeff: 6.764 },
  K: { orbital: "4s", zeff: 3.495 },
  Ca: { orbital: "4s", zeff: 4.398 },
  Sc: { orbital: "4s", zeff: 4.632 },
  Ti: { orbital: "4s", zeff: 4.817 },
  V: { orbital: "4s", zeff: 4.981 },
  Cr: { orbital: "4s", zeff: 5.133 },
  Mn: { orbital: "4s", zeff: 5.283 },
  Fe: { orbital: "4s", zeff: 5.434 },
  Co: { orbital: "4s", zeff: 5.576 },
  Ni: { orbital: "4s", zeff: 5.711 },
  Cu: { orbital: "4s", zeff: 5.842 },
  Zn: { orbital: "4s", zeff: 5.965 },
  Ga: { orbital: "4p", zeff: 6.222 },
  Ge: { orbital: "4p", zeff: 6.78 },
  As: { orbital: "4p", zeff: 7.449 },
  Se: { orbital: "4p", zeff: 8.287 },
  Br: { orbital: "4p", zeff: 9.028 },
  Kr: { orbital: "4p", zeff: 9.338 },
};
