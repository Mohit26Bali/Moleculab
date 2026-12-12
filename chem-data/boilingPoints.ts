/**
 * Boiling points, °C, for lesson 4.7. Common data-book values (Checked Dec 2026; sources differ by a degree or two,
 * e.g. SnH₄ −52, SbH₃ −17, H₂Te −2).
 */
export interface Hydride {
  formula: string;
  /** The element's period (2 for the first row). */
  period: number;
  bpC: number;
}

export const HYDRIDE_BP: Readonly<Record<14 | 15 | 16 | 17, readonly Hydride[]>> = {
  14: [
    { formula: "CH4", period: 2, bpC: -161 },
    { formula: "SiH4", period: 3, bpC: -112 },
    { formula: "GeH4", period: 4, bpC: -88 },
    { formula: "SnH4", period: 5, bpC: -52 },
  ],
  15: [
    { formula: "NH3", period: 2, bpC: -33 },
    { formula: "PH3", period: 3, bpC: -88 },
    { formula: "AsH3", period: 4, bpC: -62 },
    { formula: "SbH3", period: 5, bpC: -17 },
  ],
  16: [
    { formula: "H2O", period: 2, bpC: 100 },
    { formula: "H2S", period: 3, bpC: -60 },
    { formula: "H2Se", period: 4, bpC: -41 },
    { formula: "H2Te", period: 5, bpC: -2 },
  ],
  17: [
    { formula: "HF", period: 2, bpC: 20 },
    { formula: "HCl", period: 3, bpC: -85 },
    { formula: "HBr", period: 4, bpC: -67 },
    { formula: "HI", period: 5, bpC: -35 },
  ],
};

/** Ethanol 78 °C, dimethyl ether −24 °C (both C₂H₆O); Checked Dec 2026. */
export const ISOMER_BP: Readonly<Record<string, number>> = { C2H5OH: 78, CH3OCH3: -24 };

/**
 * Nitrophenols (NCERT Fig. 4.22 for the intramolecular H bond). o-Nitrophenol is steam-volatile (intramolecular H bond);
 * p-nitrophenol is not. Boiling points: ortho 214 °C; para 279 °C (with
 * decomposition). Melting points: ortho 45 °C, para 114 °C. Checked Dec 2026.
 */
export const NITROPHENOL = {
  ortho: { bpC: 214, mpC: 45, steamVolatile: true },
  para: { bpC: 279, mpC: 114, steamVolatile: false },
} as const;

/** Densities near 0 °C, g cm⁻³: ice 0.917, liquid water 1.000 (Checked Dec 2026). */
export const WATER_DENSITY = { ice: 0.917, liquid: 1.0 } as const;
