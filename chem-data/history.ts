/**
 * Data for lesson 3.1 (the history of the periodic table). Checked Dec 2026: the
 * predictions match NCERT Table 3.3; the 63 elements of 1869, densities and
 * discovery years are standard history-of-chemistry values.
 *
 * - KNOWN_1869: the 63 elements known when Mendeleev published (1869). Didymium,
 *   then thought to be an element, is left out; fluorine is included (its compounds
 *   were well known, though the element was isolated only in 1886).
 * - MENDELEEV_PREDICTIONS: his 1871 predictions for eka-aluminium and eka-silicon
 *   against the elements later found (NCERT XI Table 3.2).
 * - DENSITY_G_CM3: densities used for neighbour estimates (room temperature;
 *   tin as white tin).
 * - DISCOVERED: discovery years quoted in the lesson.
 */
export const KNOWN_1869 = [
  "H", "Li", "Be", "B", "C", "N", "O", "F", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "K", "Ca", "Ti", "V", "Cr",
  "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "As", "Se", "Br", "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Ru", "Rh", "Pd", "Ag",
  "Cd", "In", "Sn", "Sb", "Te", "I", "Cs", "Ba", "La", "Ce", "Er", "Tb", "Ta", "W", "Os", "Ir", "Pt", "Au", "Hg",
  "Tl", "Pb", "Bi", "Th", "U",
] as const;

export const DENSITY_G_CM3: Readonly<Record<string, number>> = {
  Al: 2.7, Ga: 5.91, In: 7.31, Si: 2.33, Ge: 5.32, Sn: 7.29, As: 5.73, Sc: 2.99, Ca: 1.55, Ti: 4.51,
};

export interface Prediction {
  name: string;
  /** The element found later. */
  found: string;
  foundYear: number;
  predicted: { mass: number; density: number; oxide: string; chloride: string; meltingPoint: string };
  actual: { mass: number; density: number; oxide: string; chloride: string; meltingPoint: string };
}

export const MENDELEEV_PREDICTIONS: Prediction[] = [
  {
    name: "eka-aluminium",
    found: "Ga",
    foundYear: 1875,
    predicted: { mass: 68, density: 5.9, oxide: "E2O3", chloride: "ECl3", meltingPoint: "low" },
    actual: { mass: 70, density: 5.94, oxide: "Ga2O3", chloride: "GaCl3", meltingPoint: "29.8 °C (302.9 K)" },
  },
  {
    name: "eka-silicon",
    found: "Ge",
    foundYear: 1886,
    predicted: { mass: 72, density: 5.5, oxide: "EO2", chloride: "ECl4", meltingPoint: "high" },
    actual: { mass: 72.6, density: 5.36, oxide: "GeO2", chloride: "GeCl4", meltingPoint: "1231 K as NCERT prints (measured 1211 K, 938 °C)" },
  },
];

export const DISCOVERED: Readonly<Record<string, number>> = { Ga: 1875, Sc: 1879, Ge: 1886, Ar: 1894, He: 1895, Ne: 1898, Kr: 1898, Xe: 1898 };
