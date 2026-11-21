/**
 * Stable isotopes of the elements used in lesson 1.5: exact isotopic masses
 * (u) and natural abundances (% of atoms).
 *
 * Sources: isotopic masses from the AME (Atomic Mass Evaluation);
 * abundances are IUPAC CIAAW representative values. VERIFY: confirm against
 * ciaaw.org and the NCERT table before relying on the last digit.
 * Chlorine uses 75.77 / 24.23 %, the values NCERT quotes.
 */
export interface Isotope {
  /** Mass number A (protons + neutrons). */
  massNumber: number;
  mass: number;
  abundance: number;
}

export interface ElementIsotopes {
  symbol: string;
  name: string;
  /** Atomic number Z (protons). */
  protons: number;
  isotopes: Isotope[];
}

export const ISOTOPES: ElementIsotopes[] = [
  {
    symbol: "Cl",
    name: "Chlorine",
    protons: 17,
    isotopes: [
      { massNumber: 35, mass: 34.968853, abundance: 75.77 },
      { massNumber: 37, mass: 36.965903, abundance: 24.23 },
    ],
  },
  {
    symbol: "B",
    name: "Boron",
    protons: 5,
    isotopes: [
      { massNumber: 10, mass: 10.012937, abundance: 19.9 },
      { massNumber: 11, mass: 11.009305, abundance: 80.1 },
    ],
  },
  {
    symbol: "C",
    name: "Carbon",
    protons: 6,
    isotopes: [
      { massNumber: 12, mass: 12, abundance: 98.93 },
      { massNumber: 13, mass: 13.003355, abundance: 1.07 },
    ],
  },
  {
    symbol: "Mg",
    name: "Magnesium",
    protons: 12,
    isotopes: [
      { massNumber: 24, mass: 23.985042, abundance: 78.99 },
      { massNumber: 25, mass: 24.985837, abundance: 10.0 },
      { massNumber: 26, mass: 25.982593, abundance: 11.01 },
    ],
  },
  {
    symbol: "Cu",
    name: "Copper",
    protons: 29,
    isotopes: [
      { massNumber: 63, mass: 62.929598, abundance: 69.15 },
      { massNumber: 65, mass: 64.92779, abundance: 30.85 },
    ],
  },
  {
    symbol: "H",
    name: "Hydrogen",
    protons: 1,
    isotopes: [
      { massNumber: 1, mass: 1.00782503, abundance: 99.9885 },
      { massNumber: 2, mass: 2.01410178, abundance: 0.0115 },
    ],
  },
];

export function isotopesOf(symbol: string): ElementIsotopes {
  const e = ISOTOPES.find((x) => x.symbol === symbol);
  if (!e) throw new Error(`No isotope data for ${symbol}.`);
  return e;
}

/** Rest masses of the particles that make up atoms, in u (CODATA). */
export const PARTICLE_MASS_U = {
  proton: 1.007276467,
  neutron: 1.008664916,
  electron: 0.000548579909,
} as const;
