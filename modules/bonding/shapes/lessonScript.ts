import { ANGLE_DEG, DIPOLE_D } from "@/chem-data/bonds";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";
import { modelFor } from "./model";

export const DOMAIN_COUNTS = [2, 3, 4, 5, 6] as const;
export const DOMAIN_NAMES: Record<number, string> = { 2: "linear, 180°", 3: "trigonal planar, 120°", 4: "tetrahedral, 109.5°", 5: "trigonal bipyramidal, 90° and 120°", 6: "octahedral, 90°" };
/** A molecule whose central atom has n domains and no lone pairs, for the balloon view. */
export const BALLOON_FOR: Record<number, string> = { 2: "BeCl2", 3: "BF3", 4: "CH4", 5: "PCl5", 6: "SF6" };

export const nh3 = modelFor("NH3");
export const nf3 = modelFor("NF3");

export type RoundId = "noLp" | "lonePairs" | "seesaw" | "co2" | "stream" | "nf3";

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
    id: "noLp",
    title: "Pairs that push apart",
    question: "BeCl₂, BF₃ and CH₄ have 2, 3 and 4 bonding pairs around the central atom and no lone pairs. Predict their shapes.",
    options: [
      { id: "right", label: "Linear (180°), trigonal planar (120°), tetrahedral (109.5°)" },
      { id: "flat", label: "All flat, with the bonds 90° apart" },
      { id: "same", label: "All tetrahedral (109.5°)" },
    ],
    correct: "right",
    actLabel: "Build the models",
    watching: "Spreading the pairs as far apart as they go…",
    runMs: 4500,
    explanation: {
      see: "BeCl₂ is a straight line, BF₃ a flat triangle, CH₄ a tetrahedron. Turn each one to check that it isn't flat.",
      particles: "Electron pairs repel, so they spread as far apart as possible. Four pairs can't do better than 109.5° in three dimensions; drawn flat on paper, CH₄ looks like 90°, but it isn't.",
      symbols: "VSEPR notation: AX₂, AX₃, AX₄ (A the central atom, X the bonded atoms).",
    },
  },
  {
    id: "lonePairs",
    title: "Lone pairs squeeze",
    question: "CH₄, NH₃ and H₂O all have four electron pairs around the central atom (NH₃ one lone pair, H₂O two). Are all their bond angles 109.5°?",
    options: [
      { id: "squeeze", label: "No: the lone pairs push harder, so the bond angles shrink" },
      { id: "same", label: "Yes: four pairs each, so 109.5° each" },
      { id: "wider", label: "No: lone pairs are small, so the bonds spread wider" },
    ],
    correct: "squeeze",
    actLabel: "Measure the angles",
    watching: "Comparing CH₄, NH₃ and H₂O…",
    runMs: 4500,
    explanation: {
      see: `${ANGLE_DEG.CH4}°, ${ANGLE_DEG.NH3}° and ${ANGLE_DEG.H2O}° (NCERT). Same tetrahedral arrangement of pairs, but the angles between the bonds close up.`,
      particles: "A lone pair is held by only one nucleus, so it spreads wider and repels more: lone pair–lone pair > lone pair–bond pair > bond pair–bond pair.",
      symbols: "The shape is named by the atoms only: CH₄ tetrahedral (AX₄), NH₃ trigonal pyramidal (AX₃E), H₂O bent (AX₂E₂).",
    },
  },
  {
    id: "seesaw",
    title: "Where the lone pair goes",
    question: "SF₄ has five electron pairs around S: four bonds and one lone pair, in a trigonal bipyramid. Where does the lone pair sit: at the top (axial) or around the middle (equatorial)?",
    options: [
      { id: "eq", label: "Equatorial: the molecule is a see-saw" },
      { id: "ax", label: "Axial: the molecule is a trigonal pyramid" },
      { id: "any", label: "Anywhere: all five positions are the same" },
    ],
    correct: "eq",
    actLabel: "Place the lone pair",
    watching: "Counting neighbours at 90°…",
    runMs: 3200,
    explanation: {
      see: "The lone pair sits around the middle; the four F atoms make a see-saw. Turn it to see.",
      particles: "An axial position has three neighbours at 90°; an equatorial one has only two. A big, repulsive lone pair takes the roomier equatorial place.",
      symbols: "Same rule, more lone pairs: ClF₃ (AX₃E₂) is T-shaped, XeF₂ (AX₂E₃) linear. With six pairs, two lone pairs go opposite: XeF₄ (AX₄E₂) is square planar.",
    },
  },
  {
    id: "co2",
    title: "Polar bonds, polar molecule?",
    question: "Both C=O bonds in CO₂ are polar (O is more electronegative). Is the CO₂ molecule polar?",
    options: [
      { id: "no", label: "No: the two bond dipoles point opposite ways and cancel" },
      { id: "yes", label: "Yes: it has polar bonds, so it is polar" },
      { id: "slight", label: "Slightly: the dipoles partly cancel" },
    ],
    correct: "no",
    actLabel: "Add up the dipoles",
    watching: "Adding the bond dipoles as arrows…",
    runMs: 3000,
    explanation: {
      see: `CO₂: μ = ${DIPOLE_D.CO2} D. H₂O, which is bent, has μ = ${DIPOLE_D.H2O} D.`,
      particles: "Bond dipoles are arrows; the molecule's dipole is their sum. In a straight line, equal and opposite arrows cancel. In a bent molecule they add.",
      symbols: "A molecule is polar only if it has polar bonds and a shape that doesn't cancel them (μ ≠ 0). CO₂, BF₃, CH₄, CCl₄ and SF₆ are non-polar despite polar bonds.",
    },
  },
  {
    id: "stream",
    title: "Bending a stream",
    question: "A rubbed plastic rod is brought up to a thin stream of water, and then to a stream of hexane. What happens?",
    options: [
      { id: "water", label: "The water stream bends strongly; the hexane stream hardly at all" },
      { id: "both", label: "Both bend the same" },
      { id: "neither", label: "Neither bends: both liquids are neutral" },
    ],
    correct: "water",
    actLabel: "Bring up the rod",
    watching: "The rod comes closer…",
    runMs: 3200,
    explanation: {
      see: "Water bends sharply towards the rod; hexane barely moves.",
      particles: "Polar water molecules respond strongly to the rod's electric field; non-polar hexane hardly responds.",
      symbols: "An honest caveat: careful experiments show the bending also depends on charge the stream picks up from the nozzle, not just on its molecules being dipoles. So this shows that polar liquids bend much more; the real measure of polarity is the dipole moment.",
    },
  },
  {
    id: "nf3",
    title: "NH₃ and NF₃",
    question: `NH₃ and NF₃ are both trigonal pyramidal, and the N–F bond is more polar than N–H. Yet NH₃'s dipole moment is ${DIPOLE_D.NH3} D and NF₃'s only ${DIPOLE_D.NF3} D. Why?`,
    options: [
      { id: "lp", label: "In NH₃ the lone pair adds to the bond dipoles; in NF₃ they largely cancel" },
      { id: "shape", label: "NF₃ isn't really pyramidal" },
      { id: "en", label: "Fluorine is less electronegative than hydrogen" },
    ],
    correct: "lp",
    actLabel: "Draw the dipole arrows",
    watching: "Adding the bond and lone-pair dipoles…",
    runMs: 3200,
    explanation: {
      see: `NH₃ ${DIPOLE_D.NH3} D; NF₃ ${DIPOLE_D.NF3} D (NCERT).`,
      particles: "In NH₃ the N–H dipoles point towards N, the same way as the lone pair: they add. In NF₃ the N–F dipoles point away from N, against the lone pair: they nearly cancel.",
      symbols: `The engine's vector sum (a model, in electronegativity units): NH₃ ${nh3.dipole.magnitude.toFixed(2)}, NF₃ ${nf3.dipole.magnitude.toFixed(2)}. The lone pair matters.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "shapes",
    format: "MCQ",
    prompt: ["Which pairing of molecule and shape is wrong?"],
    options: [
      { id: "a", label: "XeF₄: tetrahedral" },
      { id: "b", label: "NH₃: trigonal pyramidal" },
      { id: "c", label: "SF₄: see-saw" },
      { id: "d", label: "ClF₃: T-shaped" },
    ],
    correct: "a",
    explanation: "XeF₄ has six pairs (four bonds, two lone pairs opposite each other): square planar, AX₄E₂.",
  },
  {
    id: "angles",
    format: "MCQ",
    prompt: ["Arrange CH₄, NH₃ and H₂O in decreasing order of bond angle."],
    options: [
      { id: "a", label: "CH₄ > NH₃ > H₂O" },
      { id: "b", label: "H₂O > NH₃ > CH₄" },
      { id: "c", label: "NH₃ > CH₄ > H₂O" },
      { id: "d", label: "All equal" },
    ],
    correct: "a",
    explanation: "0, 1 and 2 lone pairs: 109.5° > 107° > 104.5°.",
  },
  {
    id: "polar",
    format: "MCQ",
    prompt: ["Which molecule is polar?"],
    options: [
      { id: "a", label: "CHCl₃" },
      { id: "b", label: "CCl₄" },
      { id: "c", label: "BF₃" },
      { id: "d", label: "CO₂" },
    ],
    correct: "a",
    explanation: "In CHCl₃ one C–H replaces a C–Cl, so the bond dipoles no longer cancel. The other three are symmetric.",
  },
  {
    id: "nf3",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): NF₃ has a smaller dipole moment than NH₃.", "Reason (R): In NF₃ the lone-pair moment opposes the bond moments, while in NH₃ it adds to them."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Balloons" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "VSEPR" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
