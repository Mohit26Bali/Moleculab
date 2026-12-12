/**
 * Electronegativity on Pauling's scale (dimensionless).
 *
 * - NCERT_PAULING: the values NCERT Class XI prints (Table 3.8 and the text):
 *   Pauling's original one-decimal values. Tables 3.8(a) and (b) checked against
 *   the 2026-27 reprint; H 2.1 is not in either table; it is Pauling's own one-decimal value (same series).
 * - PAULING: the revised Pauling values (Allred, J. Inorg. Nucl. Chem. 1961, 17,
 *   215), the table most books and PubChem use, for full coverage of Z = 1–36 and
 *   the down-group members. Cross-checked against PubChem by scripts/verify-periodic-data.
 * Noble gases are left out: He, Ne and Ar form no compounds to measure from.
 */
export const NCERT_PAULING: Readonly<Record<string, number>> = {
  H: 2.1,
  Li: 1.0, Be: 1.5, B: 2.0, C: 2.5, N: 3.0, O: 3.5, F: 4.0,
  Na: 0.9, Mg: 1.2, Al: 1.5, Si: 1.8, P: 2.1, S: 2.5, Cl: 3.0,
  K: 0.8, Rb: 0.8, Cs: 0.7,
  Br: 2.8, I: 2.5, At: 2.2,
};

export const PAULING: Readonly<Record<string, number>> = {
  H: 2.2,
  Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98,
  Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.9, P: 2.19, S: 2.58, Cl: 3.16,
  K: 0.82, Ca: 1.0, Sc: 1.36, Ti: 1.54, V: 1.63, Cr: 1.66, Mn: 1.55, Fe: 1.83, Co: 1.88, Ni: 1.91, Cu: 1.9, Zn: 1.65,
  Ga: 1.81, Ge: 2.01, As: 2.18, Se: 2.55, Br: 2.96, Kr: 3.0,
  Rb: 0.82, Sr: 0.95, I: 2.66, Xe: 2.6, Cs: 0.79, Ba: 0.89,
};
