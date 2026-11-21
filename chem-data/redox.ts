/**
 * Standard electrode potentials at 298 K (reduction, volts), for Unit 7.
 * FLAG: values follow NCERT's table (Class XI Table 7.1 / Class XII Table 2.1)
 * where listed, else CRC Handbook; VERIFY each.
 */

export interface MetalCouple {
  id: string;
  /** The reduced form (the metal, or H₂). */
  metal: string;
  name: string;
  /** The oxidised form, in formula notation ("Cu^2+"). */
  ion: string;
  /** Electrons in the half-equation. */
  n: number;
  E0: number;
  /** Salt used for the solution on the bench. */
  salt: string;
  /** Colour of the solution of this ion (null: colourless). FLAG: cited observations. */
  ionColour: string | null;
  /** Colour of the metal strip, and of the metal when it deposits (often darker, finely divided). */
  metalColour: string;
  depositColour: string;
}

export const METAL_COUPLES: MetalCouple[] = [
  { id: "Li", metal: "Li", name: "lithium", ion: "Li^+", n: 1, E0: -3.05, salt: "LiCl", ionColour: null, metalColour: "#d4d4d8", depositColour: "#a1a1aa" },
  { id: "K", metal: "K", name: "potassium", ion: "K^+", n: 1, E0: -2.93, salt: "KCl", ionColour: null, metalColour: "#d4d4d8", depositColour: "#a1a1aa" },
  { id: "Ca", metal: "Ca", name: "calcium", ion: "Ca^2+", n: 2, E0: -2.87, salt: "CaCl2", ionColour: null, metalColour: "#d4d4d8", depositColour: "#a1a1aa" },
  { id: "Na", metal: "Na", name: "sodium", ion: "Na^+", n: 1, E0: -2.71, salt: "NaCl", ionColour: null, metalColour: "#d4d4d8", depositColour: "#a1a1aa" },
  { id: "Mg", metal: "Mg", name: "magnesium", ion: "Mg^2+", n: 2, E0: -2.36, salt: "MgSO4", ionColour: null, metalColour: "#e5e7eb", depositColour: "#9ca3af" },
  { id: "Al", metal: "Al", name: "aluminium", ion: "Al^3+", n: 3, E0: -1.66, salt: "Al2(SO4)3", ionColour: null, metalColour: "#e5e7eb", depositColour: "#9ca3af" },
  { id: "Zn", metal: "Zn", name: "zinc", ion: "Zn^2+", n: 2, E0: -0.76, salt: "ZnSO4", ionColour: null, metalColour: "#cbd5e1", depositColour: "#6b7280" },
  { id: "Fe", metal: "Fe", name: "iron", ion: "Fe^2+", n: 2, E0: -0.44, salt: "FeSO4", ionColour: "#d9f99d", metalColour: "#9ca3af", depositColour: "#3f3f46" },
  { id: "Ni", metal: "Ni", name: "nickel", ion: "Ni^2+", n: 2, E0: -0.25, salt: "NiSO4", ionColour: "#86efac", metalColour: "#d6d3d1", depositColour: "#52525b" },
  { id: "Sn", metal: "Sn", name: "tin", ion: "Sn^2+", n: 2, E0: -0.14, salt: "SnCl2", ionColour: null, metalColour: "#e7e5e4", depositColour: "#a8a29e" },
  { id: "Pb", metal: "Pb", name: "lead", ion: "Pb^2+", n: 2, E0: -0.13, salt: "Pb(NO3)2", ionColour: null, metalColour: "#a8a29e", depositColour: "#57534e" },
  { id: "H", metal: "H2", name: "hydrogen", ion: "H^+", n: 1, E0: 0, salt: "HCl", ionColour: null, metalColour: "#ececec", depositColour: "#ececec" },
  { id: "Cu", metal: "Cu", name: "copper", ion: "Cu^2+", n: 2, E0: 0.34, salt: "CuSO4", ionColour: "#60a5fa", metalColour: "#d97706", depositColour: "#92400e" },
  { id: "Ag", metal: "Ag", name: "silver", ion: "Ag^+", n: 1, E0: 0.8, salt: "AgNO3", ionColour: null, metalColour: "#f5f5f5", depositColour: "#d4d4d8" },
  { id: "Au", metal: "Au", name: "gold", ion: "Au^3+", n: 3, E0: 1.4, salt: "AuCl3", ionColour: "#fde047", metalColour: "#facc15", depositColour: "#ca8a04" },
];

/** The five metals of the spotting tile (aluminium is left out: its oxide layer hides the result in a school lab). */
export const TILE_METALS = ["Mg", "Zn", "Fe", "Cu", "Ag"];

/**
 * Colours of the common oxidation states of Mn, Cr and Fe in water.
 * FLAG: cited observations (MnO₄⁻ purple, MnO₄²⁻ green, MnO₂ brown-black
 * solid, Mn²⁺ very pale pink; Cr₂O₇²⁻ orange, CrO₄²⁻ yellow, Cr³⁺ green;
 * Fe³⁺ yellow-brown, Fe²⁺ pale green). VERIFY.
 */
export interface StateColour {
  species: string;
  name: string;
  colour: string;
  solid?: boolean;
}

export const STATE_COLOURS: Record<string, StateColour[]> = {
  Mn: [
    { species: "MnO4^-", name: "purple", colour: "#7e22ce" },
    { species: "MnO4^2-", name: "green", colour: "#15803d" },
    { species: "MnO2", name: "brown-black solid", colour: "#78350f", solid: true },
    { species: "Mn^2+", name: "very pale pink", colour: "#fbcfe8" },
    { species: "Mn", name: "grey metal", colour: "#9ca3af", solid: true },
  ],
  Cr: [
    { species: "Cr2O7^2-", name: "orange", colour: "#ea580c" },
    { species: "CrO4^2-", name: "yellow", colour: "#facc15" },
    { species: "Cr^3+", name: "green", colour: "#16a34a" },
    { species: "Cr", name: "grey metal", colour: "#9ca3af", solid: true },
  ],
  Fe: [
    { species: "Fe^3+", name: "yellow-brown", colour: "#ca8a04" },
    { species: "Fe^2+", name: "pale green", colour: "#bef264" },
    { species: "Fe", name: "grey metal", colour: "#9ca3af", solid: true },
  ],
};

/**
 * Redox couples for half-equations (oxidised form / reduced form), for 7.5
 * and 7.6. `medium` marks couples that only make sense in acid or in base.
 * FLAG: the couples and the colours are standard textbook ones; VERIFY.
 */
export interface HalfCouple {
  id: string;
  name: string;
  oxidised: string;
  reduced: string;
  medium: "acid" | "base" | "any";
}

export const HALF_COUPLES: HalfCouple[] = [
  { id: "MnO4-acid", name: "permanganate (acid) → Mn²⁺", oxidised: "MnO4^-", reduced: "Mn^2+", medium: "acid" },
  { id: "MnO4-base", name: "permanganate (basic) → MnO₂", oxidised: "MnO4^-", reduced: "MnO2", medium: "base" },
  { id: "Cr2O7", name: "dichromate → Cr³⁺", oxidised: "Cr2O7^2-", reduced: "Cr^3+", medium: "acid" },
  { id: "H2O2-ox", name: "hydrogen peroxide → water", oxidised: "H2O2", reduced: "H2O", medium: "any" },
  { id: "NO3", name: "nitrate → NO", oxidised: "NO3^-", reduced: "NO", medium: "acid" },
  { id: "Cl2", name: "chlorine / chloride", oxidised: "Cl2", reduced: "Cl^-", medium: "any" },
  { id: "Br2", name: "bromine / bromide", oxidised: "Br2", reduced: "Br^-", medium: "any" },
  { id: "I2", name: "iodine / iodide", oxidised: "I2", reduced: "I^-", medium: "any" },
  { id: "Fe", name: "iron(III) / iron(II)", oxidised: "Fe^3+", reduced: "Fe^2+", medium: "any" },
  { id: "Cu", name: "copper(II) / copper", oxidised: "Cu^2+", reduced: "Cu", medium: "any" },
  { id: "Zn", name: "zinc ion / zinc", oxidised: "Zn^2+", reduced: "Zn", medium: "any" },
  { id: "C2O4", name: "carbon dioxide / oxalate", oxidised: "CO2", reduced: "C2O4^2-", medium: "any" },
  { id: "SO4", name: "sulfate / sulfite", oxidised: "SO4^2-", reduced: "SO3^2-", medium: "any" },
  { id: "S4O6", name: "tetrathionate / thiosulfate", oxidised: "S4O6^2-", reduced: "S2O3^2-", medium: "any" },
  { id: "O2-H2O2", name: "oxygen / hydrogen peroxide", oxidised: "O2", reduced: "H2O2", medium: "any" },
];

export const halfCouple = (id: string) => {
  const c = HALF_COUPLES.find((x) => x.id === id);
  if (!c) throw new Error(`unknown couple ${id}`);
  return c;
};

/**
 * Redox reactions for lesson 7.1, each split into half-equations (electron
 * bookkeeping). The agents are checked against the analyser in the tests.
 */
export interface SimpleRedox {
  id: string;
  label: string;
  equation: string;
  oxidation: string;
  reduction: string;
  electrons: number;
  reducingAgent: string;
  oxidisingAgent: string;
  /** Does oxygen (or hydrogen) visibly move, so the classical definition also works? */
  classical: boolean;
}

export const SIMPLE_REDOX: SimpleRedox[] = [
  { id: "MgO2", label: "magnesium burning", equation: "2Mg + O2 -> 2MgO", oxidation: "2Mg → 2Mg²⁺ + 4e⁻", reduction: "O₂ + 4e⁻ → 2O²⁻", electrons: 4, reducingAgent: "Mg", oxidisingAgent: "O2", classical: true },
  { id: "NaCl2", label: "sodium in chlorine", equation: "2Na + Cl2 -> 2NaCl", oxidation: "2Na → 2Na⁺ + 2e⁻", reduction: "Cl₂ + 2e⁻ → 2Cl⁻", electrons: 2, reducingAgent: "Na", oxidisingAgent: "Cl2", classical: false },
  { id: "CuOH2", label: "hydrogen over hot copper oxide", equation: "CuO + H2 -> Cu + H2O", oxidation: "H₂ → 2H⁺ + 2e⁻ (H: 0 → +1, ending in water)", reduction: "Cu²⁺ + 2e⁻ → Cu (from CuO)", electrons: 2, reducingAgent: "H2", oxidisingAgent: "CuO", classical: true },
  { id: "ZnCu", label: "zinc in copper sulfate", equation: "Zn + Cu^2+ -> Zn^2+ + Cu", oxidation: "Zn → Zn²⁺ + 2e⁻", reduction: "Cu²⁺ + 2e⁻ → Cu", electrons: 2, reducingAgent: "Zn", oxidisingAgent: "Cu^2+", classical: false },
  { id: "FeCu", label: "iron nail in copper sulfate", equation: "Fe + Cu^2+ -> Fe^2+ + Cu", oxidation: "Fe → Fe²⁺ + 2e⁻", reduction: "Cu²⁺ + 2e⁻ → Cu", electrons: 2, reducingAgent: "Fe", oxidisingAgent: "Cu^2+", classical: false },
  { id: "H2SCl2", label: "hydrogen sulfide and chlorine", equation: "H2S + Cl2 -> 2HCl + S", oxidation: "S (−2) → S (0) + 2e⁻", reduction: "Cl₂ + 2e⁻ → 2Cl (−1)", electrons: 2, reducingAgent: "H2S", oxidisingAgent: "Cl2", classical: true },
];

/** Example reactions for the types of redox (lesson 7.4); `type` is what the analyser must find. */
export interface TypedReaction {
  id: string;
  label: string;
  equation: string;
  type: "combination" | "decomposition" | "displacement" | "disproportionation" | "not redox";
  note?: string;
}

export const TYPED_REACTIONS: TypedReaction[] = [
  { id: "MgO2", label: "magnesium burns", equation: "2Mg + O2 -> 2MgO", type: "combination" },
  { id: "CO2", label: "carbon burns", equation: "C + O2 -> CO2", type: "combination" },
  { id: "H2O2", label: "hydrogen peroxide decomposes (MnO₂ catalyst)", equation: "2H2O2 -> 2H2O + O2", type: "disproportionation", note: "Also a decomposition, but the same element is both oxidised and reduced." },
  { id: "KClO3", label: "potassium chlorate heated", equation: "2KClO3 -> 2KCl + 3O2", type: "decomposition", note: "Data card only: hazardous in a school lab." },
  { id: "HgO", label: "mercury(II) oxide heated", equation: "2HgO -> 2Hg + O2", type: "decomposition", note: "Data card only: mercury vapour is toxic." },
  { id: "CaCO3", label: "limestone heated", equation: "CaCO3 -> CaO + CO2", type: "not redox", note: "A decomposition with no change in any oxidation number." },
  { id: "ZnCu", label: "zinc in copper sulfate", equation: "Zn + Cu^2+ -> Zn^2+ + Cu", type: "displacement", note: "Metal displacement." },
  { id: "Cl2KBr", label: "chlorine water into potassium bromide", equation: "Cl2 + 2KBr -> 2KCl + Br2", type: "displacement", note: "Non-metal displacement (3.5's halogen series)." },
  { id: "NaH2O", label: "sodium in water", equation: "2Na + 2H2O -> 2NaOH + H2", type: "displacement", note: "Hydrogen displaced from water." },
  { id: "bleach", label: "chlorine into cold dilute NaOH", equation: "Cl2 + 2NaOH -> NaCl + NaOCl + H2O", type: "disproportionation", note: "Makes bleach (sodium hypochlorite)." },
  { id: "NO2", label: "nitrogen dioxide in water", equation: "3NO2 + H2O -> 2HNO3 + NO", type: "disproportionation" },
  { id: "P4", label: "white phosphorus in hot NaOH", equation: "P4 + 3NaOH + 3H2O -> PH3 + 3NaH2PO2", type: "disproportionation", note: "NCERT's example: P 0 → −3 and +1." },
];
