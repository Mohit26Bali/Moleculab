/**
 * Reaction mechanisms as drawn steps (NCERT 8.7). Each step is a picture of
 * the species (atoms or groups as labels, with charges, radicals and lone
 * pairs) and the curved arrows that turn it into the next step's picture.
 * Coordinates are in a 300 × 150 box.
 *
 * Simplification: the bromine addition is drawn through an open carbocation, as many
 * school texts do; the accepted intermediate is a cyclic bromonium ion.
 */

export interface MechAtom {
  id: string;
  label: string;
  x: number;
  y: number;
  charge?: "+" | "−";
  radical?: boolean;
  /** Directions (degrees, 0 = right, 90 = up) of lone pairs to draw. */
  lonePairs?: number[];
}

export interface MechBond {
  a: string;
  b: string;
  order?: 1 | 2;
}

export type ArrowEnd = { atom: string } | { bond: [string, string] };

export interface MechArrow {
  from: ArrowEnd;
  to: ArrowEnd;
  /** Half-headed (fishhook): one electron moves. */
  half?: boolean;
  /** Which way the arrow bows: 1 up, −1 down. */
  bend?: 1 | -1;
}

export interface MechStep {
  caption: string;
  atoms: MechAtom[];
  bonds: MechBond[];
  arrows: MechArrow[];
  /** Side note, e.g. "slow step" or "Ag⁺ + Cl⁻ → AgCl↓". */
  note?: string;
}

export type ReactionType = "substitution" | "addition" | "elimination" | "rearrangement";

export interface Mechanism {
  id: string;
  title: string;
  equation: string;
  type: ReactionType;
  fission: "heterolytic" | "homolytic";
  steps: MechStep[];
}

export const MECHANISMS: Mechanism[] = [
  {
    id: "sn1",
    title: "2-chloro-2-methylpropane with water (SN1)",
    equation: "(CH₃)₃C–Cl + H₂O → (CH₃)₃C–OH + HCl",
    type: "substitution",
    fission: "heterolytic",
    steps: [
      {
        caption: "The C–Cl bond breaks; both electrons go to the more electronegative Cl.",
        note: "slow step: heterolysis",
        atoms: [
          { id: "C", label: "(CH₃)₃C", x: 110, y: 80 },
          { id: "Cl", label: "Cl", x: 190, y: 80, lonePairs: [90, 0, -90] },
        ],
        bonds: [{ a: "C", b: "Cl" }],
        arrows: [{ from: { bond: ["C", "Cl"] }, to: { atom: "Cl" }, bend: 1 }],
      },
      {
        caption: "A tertiary carbocation. Water's oxygen gives it a lone pair: water is the nucleophile.",
        note: "Ag⁺ + Cl⁻ → AgCl↓ (the white precipitate)",
        atoms: [
          { id: "C", label: "(CH₃)₃C", x: 80, y: 80, charge: "+" },
          { id: "O", label: "OH₂", x: 170, y: 80, lonePairs: [180, 90] },
          { id: "Cl", label: "Cl", x: 260, y: 125, charge: "−", lonePairs: [90] },
        ],
        bonds: [],
        arrows: [{ from: { atom: "O" }, to: { bond: ["C", "O"] }, bend: 1 }],
      },
      {
        caption: "Another water molecule takes H⁺ from the protonated alcohol.",
        note: "fast",
        atoms: [
          { id: "C", label: "(CH₃)₃C", x: 80, y: 80 },
          { id: "O", label: "O", x: 150, y: 80, charge: "+", lonePairs: [90] },
          { id: "H1", label: "H", x: 205, y: 80 },
          { id: "H2", label: "H", x: 150, y: 130 },
          { id: "W", label: "OH₂", x: 255, y: 125, lonePairs: [90] },
        ],
        bonds: [
          { a: "C", b: "O" },
          { a: "O", b: "H1" },
          { a: "O", b: "H2" },
        ],
        arrows: [
          { from: { atom: "W" }, to: { atom: "H1" }, bend: 1 },
          { from: { bond: ["O", "H1"] }, to: { atom: "O" }, bend: -1 },
        ],
      },
      {
        caption: "2-methylpropan-2-ol (and H₃O⁺). The OH has replaced the Cl: a substitution.",
        atoms: [
          { id: "C", label: "(CH₃)₃C", x: 80, y: 80 },
          { id: "O", label: "O", x: 150, y: 80, lonePairs: [90, -90] },
          { id: "H2", label: "H", x: 200, y: 80 },
          { id: "H", label: "H₃O⁺", x: 250, y: 125 },
        ],
        bonds: [
          { a: "C", b: "O" },
          { a: "O", b: "H2" },
        ],
        arrows: [],
      },
    ],
  },
  {
    id: "sn2",
    title: "Bromomethane with hydroxide (SN2)",
    equation: "CH₃–Br + OH⁻ → CH₃–OH + Br⁻",
    type: "substitution",
    fission: "heterolytic",
    steps: [
      {
        caption: "OH⁻ attacks the carbon from the side away from Br; at the same time the C–Br bond breaks.",
        note: "one step: bond making and breaking together",
        atoms: [
          { id: "O", label: "HO", x: 45, y: 80, charge: "−", lonePairs: [0] },
          { id: "C", label: "C", x: 145, y: 80 },
          { id: "Ha", label: "H", x: 145, y: 30 },
          { id: "Hb", label: "H", x: 120, y: 125 },
          { id: "Hc", label: "H", x: 175, y: 120 },
          { id: "Br", label: "Br", x: 225, y: 80, lonePairs: [0] },
        ],
        bonds: [
          { a: "C", b: "Ha" },
          { a: "C", b: "Hb" },
          { a: "C", b: "Hc" },
          { a: "C", b: "Br" },
        ],
        arrows: [
          { from: { atom: "O" }, to: { bond: ["O", "C"] }, bend: 1 },
          { from: { bond: ["C", "Br"] }, to: { atom: "Br" }, bend: 1 },
        ],
      },
      {
        caption: "Methanol and bromide. The H atoms have flipped over like an umbrella in the wind.",
        atoms: [
          { id: "O", label: "HO", x: 85, y: 80 },
          { id: "C", label: "C", x: 155, y: 80 },
          { id: "Ha", label: "H", x: 155, y: 30 },
          { id: "Hb", label: "H", x: 180, y: 125 },
          { id: "Hc", label: "H", x: 130, y: 120 },
          { id: "Br", label: "Br", x: 255, y: 80, charge: "−", lonePairs: [180] },
        ],
        bonds: [
          { a: "O", b: "C" },
          { a: "C", b: "Ha" },
          { a: "C", b: "Hb" },
          { a: "C", b: "Hc" },
        ],
        arrows: [],
      },
    ],
  },
  {
    id: "bromine",
    title: "Bromine adding to ethene",
    equation: "CH₂=CH₂ + Br₂ → BrCH₂–CH₂Br",
    type: "addition",
    fission: "heterolytic",
    steps: [
      {
        caption: "The π electrons attack one Br; the Br–Br bond breaks, both electrons going to the other Br.",
        note: "Br₂ is the electrophile",
        atoms: [
          { id: "C1", label: "H₂C", x: 85, y: 105 },
          { id: "C2", label: "CH₂", x: 155, y: 105 },
          { id: "Br1", label: "Br", x: 120, y: 48 },
          { id: "Br2", label: "Br", x: 200, y: 48 },
        ],
        bonds: [
          { a: "C1", b: "C2", order: 2 },
          { a: "Br1", b: "Br2" },
        ],
        arrows: [
          { from: { bond: ["C1", "C2"] }, to: { atom: "Br1" }, bend: -1 },
          { from: { bond: ["Br1", "Br2"] }, to: { atom: "Br2" }, bend: 1 },
        ],
      },
      {
        caption: "A carbocation and a bromide ion. Br⁻ (a nucleophile) attacks the positive carbon.",
        atoms: [
          { id: "C1", label: "H₂C", x: 85, y: 105 },
          { id: "C2", label: "CH₂", x: 155, y: 105, charge: "+" },
          { id: "Br1", label: "Br", x: 85, y: 45 },
          { id: "Br2", label: "Br", x: 245, y: 105, charge: "−", lonePairs: [180] },
        ],
        bonds: [
          { a: "C1", b: "C2" },
          { a: "C1", b: "Br1" },
        ],
        arrows: [{ from: { atom: "Br2" }, to: { bond: ["C2", "Br2"] }, bend: -1 }],
      },
      {
        caption: "1,2-dibromoethane: colourless. Two atoms added across the double bond: an addition.",
        atoms: [
          { id: "C1", label: "H₂C", x: 85, y: 90 },
          { id: "C2", label: "CH₂", x: 155, y: 90 },
          { id: "Br1", label: "Br", x: 85, y: 35 },
          { id: "Br2", label: "Br", x: 155, y: 140 },
        ],
        bonds: [
          { a: "C1", b: "C2" },
          { a: "C1", b: "Br1" },
          { a: "C2", b: "Br2" },
        ],
        arrows: [],
      },
    ],
  },
  {
    id: "markovnikov",
    title: "Hydrogen bromide adding to propene",
    equation: "CH₃CH=CH₂ + HBr → CH₃CHBrCH₃",
    type: "addition",
    fission: "heterolytic",
    steps: [
      {
        caption: "The π electrons pull H⁺ off HBr, onto the end carbon (the one with more H).",
        note: "H⁺ is the electrophile",
        atoms: [
          { id: "C1", label: "H₂C", x: 70, y: 110 },
          { id: "C2", label: "CH", x: 140, y: 110 },
          { id: "C3", label: "CH₃", x: 205, y: 110 },
          { id: "H", label: "H", x: 105, y: 50 },
          { id: "Br", label: "Br", x: 175, y: 50 },
        ],
        bonds: [
          { a: "C1", b: "C2", order: 2 },
          { a: "C2", b: "C3" },
          { a: "H", b: "Br" },
        ],
        arrows: [
          { from: { bond: ["C1", "C2"] }, to: { atom: "H" }, bend: 1 },
          { from: { bond: ["H", "Br"] }, to: { atom: "Br" }, bend: 1 },
        ],
      },
      {
        caption: "A secondary carbocation: two methyl groups steady it (the primary one, ⁺CH₂CH₂CH₃, would not be). Br⁻ attacks it.",
        atoms: [
          { id: "C1", label: "H₃C", x: 70, y: 110 },
          { id: "C2", label: "CH", x: 140, y: 110, charge: "+" },
          { id: "C3", label: "CH₃", x: 205, y: 110 },
          { id: "Br", label: "Br", x: 230, y: 40, charge: "−", lonePairs: [180] },
        ],
        bonds: [
          { a: "C1", b: "C2" },
          { a: "C2", b: "C3" },
        ],
        arrows: [{ from: { atom: "Br" }, to: { bond: ["C2", "Br"] }, bend: 1 }],
      },
      {
        caption: "2-bromopropane: the Br is on the middle carbon (Markovnikov's rule).",
        atoms: [
          { id: "C1", label: "H₃C", x: 70, y: 110 },
          { id: "C2", label: "CH", x: 140, y: 110 },
          { id: "C3", label: "CH₃", x: 205, y: 110 },
          { id: "Br", label: "Br", x: 140, y: 50 },
        ],
        bonds: [
          { a: "C1", b: "C2" },
          { a: "C2", b: "C3" },
          { a: "C2", b: "Br" },
        ],
        arrows: [],
      },
    ],
  },
  {
    id: "nitration",
    title: "Nitration of benzene",
    equation: "C₆H₆ + HNO₃ → C₆H₅NO₂ + H₂O (conc. H₂SO₄)",
    type: "substitution",
    fission: "heterolytic",
    steps: [
      {
        caption: "The π electrons of the ring attack the nitronium ion, NO₂⁺ (made from HNO₃ by H₂SO₄).",
        note: "slow step: the ring loses its aromatic stability for a while",
        atoms: [
          { id: "c1", label: "", x: 130, y: 58 },
          { id: "c2", label: "", x: 159, y: 75 },
          { id: "c3", label: "", x: 159, y: 109 },
          { id: "c4", label: "", x: 130, y: 126 },
          { id: "c5", label: "", x: 101, y: 109 },
          { id: "c6", label: "", x: 101, y: 75 },
          { id: "N", label: "NO₂", x: 215, y: 35, charge: "+" },
        ],
        bonds: [
          { a: "c1", b: "c2", order: 2 },
          { a: "c2", b: "c3" },
          { a: "c3", b: "c4", order: 2 },
          { a: "c4", b: "c5" },
          { a: "c5", b: "c6", order: 2 },
          { a: "c6", b: "c1" },
        ],
        arrows: [{ from: { bond: ["c1", "c2"] }, to: { atom: "N" }, bend: 1 }],
      },
      {
        caption: "The arenium ion (σ complex): C1 now carries both H and NO₂; the + is shared round the ring. HSO₄⁻ removes the H⁺.",
        note: "the + is delocalised over C2, C4 and C6",
        atoms: [
          { id: "c1", label: "", x: 130, y: 58 },
          { id: "c2", label: "", x: 159, y: 75, charge: "+" },
          { id: "c3", label: "", x: 159, y: 109 },
          { id: "c4", label: "", x: 130, y: 126 },
          { id: "c5", label: "", x: 101, y: 109 },
          { id: "c6", label: "", x: 101, y: 75 },
          { id: "H", label: "H", x: 105, y: 32 },
          { id: "N", label: "NO₂", x: 165, y: 30 },
          { id: "B", label: "HSO₄", x: 40, y: 35, charge: "−", lonePairs: [0] },
        ],
        bonds: [
          { a: "c1", b: "c2" },
          { a: "c2", b: "c3" },
          { a: "c3", b: "c4", order: 2 },
          { a: "c4", b: "c5" },
          { a: "c5", b: "c6", order: 2 },
          { a: "c6", b: "c1" },
          { a: "c1", b: "H" },
          { a: "c1", b: "N" },
        ],
        arrows: [
          { from: { atom: "B" }, to: { atom: "H" }, bend: 1 },
          { from: { bond: ["c1", "H"] }, to: { bond: ["c1", "c2"] }, bend: -1 },
        ],
      },
      {
        caption: "Nitrobenzene: the ring is aromatic again. H has been substituted by NO₂.",
        atoms: [
          { id: "c1", label: "", x: 130, y: 58 },
          { id: "c2", label: "", x: 159, y: 75 },
          { id: "c3", label: "", x: 159, y: 109 },
          { id: "c4", label: "", x: 130, y: 126 },
          { id: "c5", label: "", x: 101, y: 109 },
          { id: "c6", label: "", x: 101, y: 75 },
          { id: "N", label: "NO₂", x: 130, y: 25 },
          { id: "A", label: "H₂SO₄", x: 245, y: 130 },
        ],
        bonds: [
          { a: "c1", b: "c2", order: 2 },
          { a: "c2", b: "c3" },
          { a: "c3", b: "c4", order: 2 },
          { a: "c4", b: "c5" },
          { a: "c5", b: "c6", order: 2 },
          { a: "c6", b: "c1" },
          { a: "c1", b: "N" },
        ],
        arrows: [],
      },
    ],
  },
  {
    id: "radical",
    title: "Chlorine and methane in sunlight",
    equation: "CH₄ + Cl₂ → CH₃Cl + HCl",
    type: "substitution",
    fission: "homolytic",
    steps: [
      {
        caption: "Light splits Cl–Cl evenly: one electron to each atom.",
        note: "initiation: homolysis",
        atoms: [
          { id: "Cl1", label: "Cl", x: 120, y: 80 },
          { id: "Cl2", label: "Cl", x: 185, y: 80 },
        ],
        bonds: [{ a: "Cl1", b: "Cl2" }],
        arrows: [
          { from: { bond: ["Cl1", "Cl2"] }, to: { atom: "Cl1" }, half: true, bend: 1 },
          { from: { bond: ["Cl1", "Cl2"] }, to: { atom: "Cl2" }, half: true, bend: -1 },
        ],
      },
      {
        caption: "A chlorine radical takes a hydrogen atom from methane.",
        note: "propagation",
        atoms: [
          { id: "C", label: "H₃C", x: 70, y: 80 },
          { id: "H", label: "H", x: 135, y: 80 },
          { id: "Cl", label: "Cl", x: 215, y: 80, radical: true },
        ],
        bonds: [{ a: "C", b: "H" }],
        arrows: [
          { from: { atom: "Cl" }, to: { bond: ["H", "Cl"] }, half: true, bend: 1 },
          { from: { bond: ["C", "H"] }, to: { bond: ["H", "Cl"] }, half: true, bend: -1 },
          { from: { bond: ["C", "H"] }, to: { atom: "C" }, half: true, bend: 1 },
        ],
      },
      {
        caption: "A methyl radical meets Cl₂ and takes one Cl atom, freeing a new Cl radical.",
        note: "propagation: the chain continues",
        atoms: [
          { id: "C", label: "H₃C", x: 50, y: 80, radical: true },
          { id: "Cl1", label: "Cl", x: 140, y: 80 },
          { id: "Cl2", label: "Cl", x: 205, y: 80 },
          { id: "HCl", label: "H–Cl", x: 255, y: 135 },
        ],
        bonds: [{ a: "Cl1", b: "Cl2" }],
        arrows: [
          { from: { atom: "C" }, to: { bond: ["C", "Cl1"] }, half: true, bend: 1 },
          { from: { bond: ["Cl1", "Cl2"] }, to: { bond: ["C", "Cl1"] }, half: true, bend: -1 },
          { from: { bond: ["Cl1", "Cl2"] }, to: { atom: "Cl2" }, half: true, bend: 1 },
        ],
      },
      {
        caption: "Chloromethane, and a Cl radical ready to start the cycle again.",
        atoms: [
          { id: "C", label: "H₃C", x: 80, y: 80 },
          { id: "Cl1", label: "Cl", x: 145, y: 80 },
          { id: "Cl2", label: "Cl", x: 235, y: 80, radical: true },
          { id: "HCl", label: "H–Cl", x: 255, y: 135 },
        ],
        bonds: [{ a: "C", b: "Cl1" }],
        arrows: [],
      },
    ],
  },
];

export const mechanism = (id: string) => MECHANISMS.find((m) => m.id === id)!;

/** Reagents sorted for 8.5: nucleophiles bring an electron pair; electrophiles want one. */
export const REAGENTS: { formula: string; role: "nucleophile" | "electrophile"; why: string }[] = [
  { formula: "OH⁻", role: "nucleophile", why: "negative, with lone pairs" },
  { formula: "NH₃", role: "nucleophile", why: "a lone pair on N" },
  { formula: "H₂O", role: "nucleophile", why: "lone pairs on O" },
  { formula: "CN⁻", role: "nucleophile", why: "negative, a lone pair on C" },
  { formula: "Br⁺", role: "electrophile", why: "positive: short of electrons" },
  { formula: "NO₂⁺", role: "electrophile", why: "the nitronium ion: positive" },
  { formula: "AlCl₃", role: "electrophile", why: "Al has only six valence electrons" },
  { formula: "CH₃⁺", role: "electrophile", why: "a carbocation: positive, six electrons" },
];
