import { CC_ENTHALPY_KJ } from "@/chem-data/bonds";
import { H2 } from "@/chem-engine/bonding/hybrid";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** Molecules for the σ/π counter on the bench (all multi-centre ones the Lewis engine knows). */
export const SIGMA_PI_LIBRARY = ["C2H6", "C2H4", "C2H2", "HCN", "CO2", "N2", "O2", "CH2CHCN"] as const;

/** The π bond's share: the C=C bond is less than twice C–C. */
export const PI_KJ = CC_ENTHALPY_KJ.double - CC_ENTHALPY_KJ.single;

export type RoundId = "h2" | "sp3" | "sp2" | "sp" | "expanded";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  runMs: number;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: Round[] = [
  {
    id: "h2",
    title: "Two H atoms meet",
    question: "Two hydrogen atoms drift towards each other from far away. What happens to their energy as they come together?",
    options: [
      { id: "min", label: "It falls to a minimum at one distance, then rises steeply if they are pushed closer" },
      { id: "falls", label: "It keeps falling: the closer, the better" },
      { id: "rises", label: "It rises all the way: atoms repel" },
    ],
    correct: "min",
    actLabel: "Bring them together",
    watching: "Closing the distance…",
    runMs: 5000,
    explanation: {
      see: `The energy falls to −${H2.deKJ} kJ mol⁻¹ at ${H2.rePm} pm, then shoots up when the nuclei are pushed closer.`,
      particles: "As the atoms approach, each electron is pulled by both nuclei: attraction wins and energy falls. Too close, the two nuclei (and the two electrons) repel: energy rises. The bottom of the well is the bond.",
      symbols: `Bond length ${H2.rePm} pm; bond enthalpy ${H2.deKJ} kJ mol⁻¹ (the energy needed to pull them apart again). In valence bond terms, the two 1s orbitals overlap; more overlap, stronger bond.`,
    },
  },
  {
    id: "sp3",
    title: "Carbon's four bonds",
    question: "Carbon is 1s² 2s² 2p²: only two half-filled orbitals. Yet CH₄ has four identical C–H bonds at 109.5°. How?",
    options: [
      { id: "hyb", label: "One 2s electron is promoted, and the 2s and three 2p orbitals mix into four identical sp³ hybrids" },
      { id: "two", label: "Two bonds are from 2p, two from 2s, so they differ" },
      { id: "ionic", label: "C loses four electrons to the H atoms" },
    ],
    correct: "hyb",
    actLabel: "Mix the orbitals",
    watching: "Promote, then mix…",
    runMs: 4500,
    explanation: {
      see: "Four equal lobes pointing to the corners of a tetrahedron, each overlapping a hydrogen 1s orbital.",
      particles: "Promotion costs energy, but forming two extra bonds repays it. Mixing (hybridisation) makes four equal orbitals, each ¼ s and ¾ p, which point as far apart as possible.",
      symbols: "C: 2s¹ 2p³ → four sp³ hybrids → four σ(sp³–1s) bonds. Hybridisation explains the shapes VSEPR predicts; it doesn't predict them on its own.",
    },
  },
  {
    id: "sp2",
    title: "Ethene's double bond",
    question: "In ethene, each carbon uses three sp² hybrids (in a flat 120° triangle) and keeps one p orbital at right angles. What do the two leftover p orbitals do?",
    options: [
      { id: "pi", label: "They overlap side-on, above and below the C–C axis: a π bond" },
      { id: "sigma", label: "They overlap end-on, a second σ bond on the same axis" },
      { id: "nothing", label: "Nothing: they stay empty" },
    ],
    correct: "pi",
    actLabel: "Bring the p orbitals together",
    watching: "Side-on overlap…",
    runMs: 4500,
    explanation: {
      see: "Two lobes, one above and one below the plane of the molecule. That's one π bond; the C=C bond is one σ plus one π.",
      particles: "Side-on overlap is smaller than head-on, so π is weaker than σ, and its electrons sit exposed above and below the molecule: that's where Br₂ attacks.",
      symbols: `C=C ${CC_ENTHALPY_KJ.double} kJ mol⁻¹ vs C–C ${CC_ENTHALPY_KJ.single}: the π bond adds only ≈ ${PI_KJ}. C₂H₄ + Br₂ → C₂H₄Br₂: the π bond opens, two new σ C–Br bonds form.`,
    },
  },
  {
    id: "sp",
    title: "Ethyne's triple bond",
    question: "Each carbon in ethyne (H–C≡C–H) is bonded to two atoms in a straight line. How many π bonds does the C≡C bond have, and what is each carbon's hybridisation?",
    options: [
      { id: "sp2pi", label: "sp; two π bonds, at right angles to each other" },
      { id: "sp3pi", label: "sp³; three π bonds" },
      { id: "sp1pi", label: "sp²; one π bond" },
    ],
    correct: "sp2pi",
    actLabel: "Form the triple bond",
    watching: "Two pairs of p orbitals overlap…",
    runMs: 4500,
    explanation: {
      see: "One σ along the axis, and two π bonds wrapped around it at 90° to each other: a cylinder of electron density.",
      particles: "sp leaves two p orbitals on each carbon (pᵧ and p_z); each pair overlaps side-on. An sp hybrid is 50% s, so its electrons sit closer to the nucleus: sp carbon is more electronegative (lesson 3.5), which is why ethyne's H is weakly acidic.",
      symbols: `C≡C = 1σ + 2π (${CC_ENTHALPY_KJ.triple} kJ mol⁻¹). C₂H₂ + 2Br₂ → C₂H₂Br₄. Count: C₂H₂ has 3σ, 2π.`,
    },
  },
  {
    id: "expanded",
    title: "Five and six bonds",
    question: "PCl₅ has five P–Cl bonds and SF₆ six S–F bonds. P and S have only one s and three p valence orbitals. Which hybridisations does NCERT give?",
    options: [
      { id: "d", label: "sp³d (trigonal bipyramidal) and sp³d² (octahedral), using 3d orbitals" },
      { id: "sp3", label: "sp³ for both" },
      { id: "none", label: "No hybridisation: these molecules can't exist" },
    ],
    correct: "d",
    actLabel: "Build the hybrids",
    watching: "Adding d orbitals to the mix…",
    runMs: 3500,
    explanation: {
      see: "PCl₅: three equatorial bonds at 120° and two axial at 90° (the axial ones are longer). SF₆: six bonds at 90°.",
      particles: "NCERT's picture: empty 3d orbitals join the mix, so period-3 atoms can form more than four bonds; period-2 atoms (no 2d) can't. An honest caveat: calculations show the 3d orbitals contribute very little; modern accounts use more ionic, delocalised bonding. Use sp³d/sp³d² for the exam, and know it is a bookkeeping label.",
      symbols: "Steric number → hybrid: 2 sp · 3 sp² · 4 sp³ · 5 sp³d · 6 sp³d². NCERT: PCl₅'s axial bonds are longer, which is why it is quite reactive.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "carbons",
    format: "MCQ",
    prompt: ["The hybridisation of carbon in CH₄, C₂H₄ and C₂H₂ is, in order:"],
    options: [
      { id: "a", label: "sp³, sp², sp" },
      { id: "b", label: "sp, sp², sp³" },
      { id: "c", label: "sp³, sp³, sp³" },
      { id: "d", label: "sp², sp², sp" },
    ],
    correct: "a",
    explanation: "Four, three and two domains on each carbon (a double or triple bond counts once).",
  },
  {
    id: "count",
    format: "MCQ",
    prompt: ["How many σ and π bonds are there in acrylonitrile, CH₂=CH–C≡N?"],
    options: [
      { id: "a", label: "6 σ, 3 π" },
      { id: "b", label: "5 σ, 3 π" },
      { id: "c", label: "6 σ, 2 π" },
      { id: "d", label: "9 σ, 0 π" },
    ],
    correct: "a",
    explanation: "Six bonds, so six σ (three C–H, C=C, C–C, C≡N); C=C adds one π and C≡N two.",
  },
  {
    id: "bromine",
    format: "MCQ",
    prompt: ["Ethene decolourises bromine water at once; ethane doesn't. Why?"],
    options: [
      { id: "a", label: "Ethene's π electrons are exposed and weakly held, so Br₂ adds across the double bond" },
      { id: "b", label: "Ethane is a gas and ethene isn't" },
      { id: "c", label: "Ethane has stronger C–H bonds than ethene" },
      { id: "d", label: "Bromine reacts only with molecules that have lone pairs" },
    ],
    correct: "a",
    explanation: "Addition: C₂H₄ + Br₂ → C₂H₄Br₂. Ethane has only σ bonds and needs light to react (by substitution).",
  },
  {
    id: "piWeak",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A π bond is weaker than a σ bond between the same two atoms.", "Reason (R): In a π bond the orbitals overlap side-on, which gives less overlap than head-on."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: less overlap, weaker bond.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Bromine water" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Overlap and hybrids" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
