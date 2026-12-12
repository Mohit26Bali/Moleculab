import { REACTIONS, SUBSTITUENTS, substitute, substituent } from "@/chem-engine/hydrocarbons/aromatic";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export { REACTIONS, SUBSTITUENTS, substitute, substituent };

/**
 * Standard observations: nitration below 60 °C (333 K) gives mainly nitrobenzene, a pale
 * yellow oil, denser than water, smelling of bitter almonds. Methylbenzene
 * reacts faster (about 25 times); nitrobenzene needs fuming HNO₃ and ~100 °C.
 * Benzene itself is carcinogenic: school labs use methylbenzene (9.8).
 */
export const NITROBENZENE = "#fde68a";

export type RoundId = "electrophile" | "catalyst" | "toluene" | "nitrobenzene";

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
    id: "electrophile",
    title: "What attacks the ring?",
    question: "Nitric acid alone nitrates benzene only very slowly; with concentrated sulfuric acid added it works at 50 °C. What actually attacks the ring?",
    options: [
      { id: "nitronium", label: "NO₂⁺, the nitronium ion, made when H₂SO₄ protonates HNO₃" },
      { id: "nitrate", label: "NO₃⁻, the nitrate ion" },
      { id: "hno3", label: "HNO₃ molecules, with H₂SO₄ just absorbing the water" },
    ],
    correct: "nitronium",
    actLabel: "Step through it",
    watching: "Making NO₂⁺… attack… arenium ion… losing H⁺…",
    runMs: 7500,
    explanation: {
      see: "A pale yellow oil (nitrobenzene) sinks when the mixture is poured into water.",
      particles: "NO₂⁺ is short of electrons: the ring's π cloud attacks it, giving the arenium ion (σ complex), where the + is shared over three ring carbons. Losing H⁺ (not adding a nucleophile) restores the aromatic ring.",
      symbols: "HNO₃ + 2H₂SO₄ → NO₂⁺ + H₃O⁺ + 2HSO₄⁻;  C₆H₆ + NO₂⁺ → C₆H₅NO₂ + H⁺. Substitution, not addition: addition would destroy the aromatic stability (9.6).",
    },
  },
  {
    id: "catalyst",
    title: "Four more substitutions",
    question: "Benzene and chlorine don't react in the dark, but add anhydrous FeCl₃ and chlorobenzene forms. What does the FeCl₃ do?",
    options: [
      { id: "lewis", label: "As a Lewis acid it pulls Cl⁻ off Cl₂, making the electrophile Cl⁺ (as FeCl₄⁻)" },
      { id: "dry", label: "It keeps the mixture dry" },
      { id: "radical", label: "It splits Cl₂ into radicals, like sunlight" },
    ],
    correct: "lewis",
    actLabel: "Make each electrophile",
    watching: "Cl⁺… Br⁺… SO₃… CH₃⁺… CH₃CO⁺…",
    runMs: 6500,
    explanation: {
      see: "Each reaction swaps one ring H for a new group: Cl, Br, SO₃H, CH₃, COCH₃.",
      particles: "Every one needs a strong electrophile, and a Lewis acid (FeCl₃, FeBr₃, AlCl₃) or H₂SO₄ is there to make it. The ring's attack and the loss of H⁺ are the same each time.",
      symbols: "Halogenation (X₂/FeX₃), sulphonation (oleum: SO₃), Friedel–Crafts alkylation (RCl/AlCl₃: R⁺) and acylation (RCOCl/AlCl₃: RCO⁺).",
    },
  },
  {
    id: "toluene",
    title: "Methylbenzene: where does NO₂ go?",
    question: "Methylbenzene nitrates about 25 times faster than benzene. Where on the ring does the NO₂ mostly go?",
    options: [
      { id: "op", label: "Ortho and para to the CH₃" },
      { id: "meta", label: "Meta to the CH₃" },
      { id: "even", label: "Evenly: 2 : 2 : 1 for ortho, meta, para (by the number of positions)" },
    ],
    correct: "op",
    actLabel: "Nitrate methylbenzene",
    watching: "Counting the isomers…",
    runMs: 5000,
    explanation: {
      see: "58 % ortho, 38 % para, only 4 % meta (typical values).",
      particles: "CH₃ pushes electron density into the ring (+I, hyperconjugation): faster overall. Attack at ortho or para puts the arenium ion's + on the carbon carrying CH₃, where it is best stabilised (a tertiary-like carbocation).",
      symbols: "Activating, ortho/para-directing: –CH₃, –OH, –NH₂, –OCH₃. Halogens direct ortho/para too, but deactivate (−I beats +R for the rate).",
    },
  },
  {
    id: "nitrobenzene",
    title: "Nitrobenzene: where, and how fast?",
    question: "Nitrobenzene needs fuming nitric acid and about 100 °C to nitrate again. Where does the second NO₂ go?",
    options: [
      { id: "meta", label: "Meta: 1,3-dinitrobenzene" },
      { id: "para", label: "Para: 1,4-dinitrobenzene" },
      { id: "ortho", label: "Ortho, next to the first one" },
    ],
    correct: "meta",
    actLabel: "Nitrate nitrobenzene",
    watching: "Forcing conditions…",
    runMs: 5000,
    explanation: {
      see: "About 93 % meta; the reaction is millions of times slower than with benzene.",
      particles: "–NO₂ pulls electron density out of the ring (−I, −R): deactivated. Ortho or para attack would put the + right next to the electron-poor N of NO₂, the worst place; meta attack avoids that, so it is the least bad.",
      symbols: "Deactivating, meta-directing: –NO₂, –CN, –CHO, –COOH, –SO₃H, –COCH₃. Friedel–Crafts reactions fail altogether on such rings.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "acylium",
    format: "MCQ",
    prompt: ["In Friedel–Crafts acylation of benzene with ethanoyl chloride and AlCl₃, the electrophile is:"],
    options: [
      { id: "a", label: "CH₃CO⁺" },
      { id: "b", label: "CH₃⁺" },
      { id: "c", label: "Cl⁺" },
      { id: "d", label: "AlCl₄⁻" },
    ],
    correct: "a",
    explanation: "CH₃COCl + AlCl₃ → CH₃CO⁺ + AlCl₄⁻. The product is acetophenone, C₆H₅COCH₃.",
  },
  {
    id: "oh",
    format: "MCQ",
    prompt: ["The –OH group in phenol is:"],
    options: [
      { id: "a", label: "Ortho/para-directing and activating" },
      { id: "b", label: "Meta-directing and deactivating" },
      { id: "c", label: "Ortho/para-directing and deactivating" },
      { id: "d", label: "Meta-directing and activating" },
    ],
    correct: "a",
    explanation: "O's lone pair feeds the ring by resonance: strongly activating, ortho/para.",
  },
  {
    id: "bromo",
    format: "MCQ",
    prompt: ["The major product of nitrating bromobenzene is:"],
    options: [
      { id: "a", label: "1-Bromo-4-nitrobenzene" },
      { id: "b", label: "1-Bromo-3-nitrobenzene" },
      { id: "c", label: "Nitrobenzene" },
      { id: "d", label: "1,3-Dinitrobenzene" },
    ],
    correct: "a",
    explanation: "Br directs ortho/para; para is favoured (≈ 62 %), less crowded than ortho.",
  },
  {
    id: "chlorine",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Chlorobenzene is nitrated more slowly than benzene, but mainly at the ortho and para positions.", "Reason (R): Chlorine withdraws electrons by its −I effect but releases them to the ring by resonance (+R)."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: −I controls the rate, +R the orientation.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Nitrating three rings" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Directing groups" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
