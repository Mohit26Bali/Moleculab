import { NCERT_PAULING } from "@/chem-data/electronegativity";
import { HALOGEN_BOND_KJ } from "@/chem-data/electronGain";
import { electronGain, halideCycle } from "@/chem-engine/periodic/electronGain";
import { E0 } from "@/chem-engine/reactions/halogens";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const g = (s: string) => electronGain(s);
const sgn = (v: number | null) => (v === null ? "positive" : v > 0 ? `+${v}` : `−${-v}`);
export const fmtGain = sgn;

export const PERIOD_2 = ["Li", "Be", "B", "C", "N", "O", "F", "Ne"];
export const GROUP_17 = ["F", "Cl", "Br", "I"];
export const CYCLES = [halideCycle("F"), halideCycle("Cl")].map((c, i) => ({ x: i ? "Cl" : "F", ...c }));

export type RoundId = "grid" | "sign" | "row" | "fcl" | "second" | "fluorine" | "en";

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
    id: "grid",
    title: "The displacement grid",
    question: "Chlorine water, bromine water and iodine solution are each added to KCl, KBr and KI solutions, then shaken with hexane. Which tubes react (a new halogen appears in the hexane)?",
    options: [
      { id: "down", label: "Cl₂ displaces Br⁻ and I⁻; Br₂ displaces I⁻; I₂ displaces nothing" },
      { id: "all", label: "Every halogen displaces every other halide" },
      { id: "up", label: "I₂ displaces Br⁻ and Cl⁻; Br₂ displaces Cl⁻: the heavier wins" },
    ],
    correct: "down",
    actLabel: "Run all nine",
    watching: "Adding, shaking, letting the layers separate…",
    runMs: 5200,
    explanation: {
      see: "Cl₂ + KBr turns the hexane orange-red (bromine); Cl₂ + KI and Br₂ + KI turn it violet (iodine). Elsewhere the hexane just shows the halogen that was added.",
      particles: "A halogen molecule takes one electron from each of two halide ions, if it pulls electrons harder than they are held: Cl₂ + 2Br⁻ → 2Cl⁻ + Br₂.",
      symbols: "Oxidising power: Cl₂ > Br₂ > I₂. A halogen displaces the halides below it in the group, never the ones above.",
    },
  },
  {
    id: "sign",
    title: "Measuring the pull",
    question: "Take one gaseous chlorine atom far from anything else and add an electron: Cl(g) + e⁻ → Cl⁻(g). Does energy go in, or come out?",
    options: [
      { id: "out", label: "Out: energy is released" },
      { id: "in", label: "In: adding a charge always costs energy" },
      { id: "none", label: "Neither: nothing changes" },
    ],
    correct: "out",
    actLabel: "Add the electron",
    watching: "Measuring…",
    runMs: 2200,
    explanation: {
      see: "349 kJ mol⁻¹ comes out.",
      particles: "Chlorine's seventh 3p electron leaves one gap. An arriving electron feels a strong Z_eff and fills the shell, so the system falls to lower energy.",
      symbols: "Electron gain enthalpy Δ_egH = −349 kJ mol⁻¹ (negative: released). Other books quote electron affinity, the energy released: +349. Same fact, opposite sign. This course uses Δ_egH.",
    },
  },
  {
    id: "row",
    title: "Across period 2",
    question: "Predict the electron gain enthalpies across period 2, Li to Ne.",
    options: [
      { id: "broken", label: "Not steady: some atoms barely take an electron at all" },
      { id: "steady", label: "A steady slope, more and more negative towards F" },
      { id: "reverse", label: "Least negative at F, since F is already nearly full" },
    ],
    correct: "broken",
    actLabel: "Measure the row",
    watching: "Adding an electron to each atom…",
    runMs: 3600,
    explanation: {
      see: `Li ${sgn(g("Li"))}, Be positive, B ${sgn(g("B"))}, C ${sgn(g("C"))}, N about zero (positive), O ${sgn(g("O"))}, F ${sgn(g("F"))}, Ne ${sgn(g("Ne"))} (estimate).`,
      particles: "Be's new electron would have to go into 2p, above its full 2s. N's would have to pair up inside its half-filled 2p³. Ne's would start a whole new shell. Each break is a subshell effect, the same ones as the ionisation dips of lesson 3.4.",
      symbols: "Broadly more negative across the period, but with breaks at groups 2, 15 and 18.",
    },
  },
  {
    id: "fcl",
    title: "Fluorine or chlorine",
    question: "Fluorine is smaller and holds its electrons harder than chlorine. Which releases more energy when its atom gains an electron?",
    options: [
      { id: "Cl", label: "Chlorine" },
      { id: "F", label: "Fluorine: it is the most electronegative element" },
      { id: "same", label: "The same: both are one electron short of a noble gas" },
    ],
    correct: "Cl",
    actLabel: "Measure both",
    watching: "Adding an electron to F and to Cl…",
    runMs: 2600,
    explanation: {
      see: `Cl ${sgn(g("Cl"))} against F ${sgn(g("F"))} kJ mol⁻¹ (NCERT Table 3.7). The same happens one group over: S ${sgn(g("S"))} against O ${sgn(g("O"))}.`,
      particles: "Fluorine's 2p shell is tiny and already holds seven electrons; the newcomer is crowded in and strongly repelled. Chlorine's 3p shell is bigger, so the repulsion is less.",
      symbols: `Down the group from Cl it gets less negative as usual: Cl ${sgn(g("Cl"))}, Br ${sgn(g("Br"))}, I ${sgn(g("I"))}. Only the second-period atom is out of line.`,
    },
  },
  {
    id: "second",
    title: "A second electron",
    question: "O(g) + e⁻ → O⁻(g) releases 141 kJ mol⁻¹. Now add a second electron: O⁻(g) + e⁻ → O²⁻(g). Does energy come out again?",
    options: [
      { id: "in", label: "No: energy has to be put in" },
      { id: "more", label: "Yes, even more: O²⁻ has a full octet" },
      { id: "same", label: "Yes, about the same again" },
    ],
    correct: "in",
    actLabel: "Add the second electron",
    watching: "Forcing an electron onto a negative ion…",
    runMs: 2400,
    explanation: {
      see: "The second step needs a large input of energy: Δ_egH is positive.",
      particles: "O⁻ is already negative, so it repels the incoming electron. The full octet doesn't pay for that.",
      symbols: "Free O²⁻ is unstable as a gas ion. Oxide ions exist in solids like MgO because the energy released when the ions pack into a lattice pays the cost: Unit 5's Born–Haber cycle.",
    },
  },
  {
    id: "fluorine",
    title: "Back to the grid: fluorine",
    question: "Chlorine has the most negative Δ_egH of all. So is chlorine the strongest oxidising agent among the halogens?",
    options: [
      { id: "F", label: "No: fluorine is, despite its less negative Δ_egH" },
      { id: "Cl", label: "Yes: it grabs electrons most strongly" },
      { id: "I", label: "Iodine: the biggest atom reacts most" },
    ],
    correct: "F",
    actLabel: "Bubble in fluorine",
    watching: "Fluorine meets the halides (shown, never done in a school lab)…",
    runMs: 3600,
    explanation: {
      see: "Fluorine displaces chloride, bromide and iodide, and even oxidises water itself.",
      particles: `In water, a halogen doesn't just gain an electron. It must first break the X–X bond, and the new X⁻ then gets hydrated. The F–F bond is unusually weak (${HALOGEN_BOND_KJ.F} against ${HALOGEN_BOND_KJ.Cl} kJ mol⁻¹), and the small F⁻ is very strongly hydrated.`,
      symbols: `Whole cycle per ion: F ${sgn(CYCLES[0].total)}, Cl ${sgn(CYCLES[1].total)} kJ mol⁻¹, so F wins by ${CYCLES[1].total - CYCLES[0].total}. E°: F₂ ${E0.F} V > Cl₂ ${E0.Cl} V. The trend in Δ_egH breaks at F, and the reaction breaks it back.`,
    },
  },
  {
    id: "en",
    title: "Sharing an electron",
    question: "In a molecule of hydrogen chloride, H and Cl share a pair of electrons. Which atom pulls the shared pair closer?",
    options: [
      { id: "Cl", label: "Chlorine" },
      { id: "H", label: "Hydrogen: it is the smaller atom" },
      { id: "neither", label: "Neither: a shared pair is shared equally" },
    ],
    correct: "Cl",
    actLabel: "Look at the bond",
    watching: "Comparing the pull on the shared pair…",
    runMs: 2400,
    explanation: {
      see: "The shared pair sits closer to Cl: H is slightly positive (δ+), Cl slightly negative (δ−).",
      particles: "Electronegativity is how strongly an atom in a molecule pulls a shared pair. It isn't a measured energy of a free atom, so it has no unit. It isn't even fixed: carbon in an sp orbital (HC≡CH) pulls harder than in sp³ (Unit 4 explains why).",
      symbols: `NCERT's Pauling values: H ${NCERT_PAULING.H.toFixed(1)}, Cl ${NCERT_PAULING.Cl.toFixed(1)}, so ΔEN = ${(NCERT_PAULING.Cl - NCERT_PAULING.H).toFixed(1)}. Three different ideas (Pauling from bond energies, Mulliken from IE and EA, Allred–Rochow from Z_eff/r²) give the same ranking.`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "order",
    format: "MCQ",
    prompt: ["Arrange F, Cl, Br, I in order of increasingly negative electron gain enthalpy."],
    options: [
      { id: "a", label: "I < Br < F < Cl" },
      { id: "b", label: "F < Cl < Br < I" },
      { id: "c", label: "I < Br < Cl < F" },
      { id: "d", label: "Cl < F < Br < I" },
    ],
    correct: "a",
    explanation: `I ${g("I")}, Br ${g("Br")}, F ${g("F")}, Cl ${g("Cl")}: the usual trend down the group, except that F is less negative than Cl.`,
  },
  {
    id: "oss",
    format: "MCQ",
    prompt: ["Which has the most negative electron gain enthalpy: O, S or Se?"],
    options: [
      { id: "a", label: "O" },
      { id: "b", label: "S" },
      { id: "c", label: "Se" },
      { id: "d", label: "All equal" },
    ],
    correct: "b",
    explanation: `S ${g("S")} beats O ${g("O")} (crowded 2p) and Se ${g("Se")} (further out).`,
  },
  {
    id: "grid",
    format: "MCQ",
    prompt: ["Bromine water is added to potassium iodide solution and shaken with hexane. What happens?"],
    options: [
      { id: "a", label: "The hexane turns violet: Br₂ + 2I⁻ → 2Br⁻ + I₂" },
      { id: "b", label: "No reaction: the hexane turns orange-red" },
      { id: "c", label: "The hexane turns orange-red: I₂ + 2Br⁻ → 2I⁻ + Br₂" },
      { id: "d", label: "A yellow precipitate forms" },
    ],
    correct: "a",
    explanation: "Bromine is the stronger oxidising agent, so it takes electrons from iodide. Free iodine colours the hexane violet.",
  },
  {
    id: "silver",
    format: "MCQ",
    prompt: ["A solution gives a cream precipitate with silver nitrate that dissolves only in concentrated ammonia. Which ion is present?"],
    options: [
      { id: "a", label: "Cl⁻" },
      { id: "b", label: "Br⁻" },
      { id: "c", label: "I⁻" },
      { id: "d", label: "F⁻" },
    ],
    correct: "b",
    explanation: "AgBr is cream and dissolves in concentrated (not dilute) ammonia. AgCl is white and dissolves in dilute ammonia; AgI is yellow and insoluble in both; AgF is soluble, so F⁻ gives no precipitate.",
  },
  {
    id: "fluorine",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Fluorine is a stronger oxidising agent than chlorine in aqueous solution.", "Reason (R): Fluorine has a more negative electron gain enthalpy than chlorine."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "c",
    explanation: "A is true, but R is false: chlorine's Δ_egH is the more negative. Fluorine wins in water because of its weak F–F bond and the large hydration enthalpy of F⁻.",
  },
  {
    id: "en",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Electronegativity has no unit.", "Reason (R): Electronegativity describes an atom's pull on a shared pair within a molecule, not a measured energy of a free atom."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: electronegativity is a relative scale, built from other measurements.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The colour code" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** The silver nitrate bench: three unknowns, each hiding one halide. */
export const UNKNOWNS = [
  { id: "A", halide: "I" as const },
  { id: "B", halide: "Cl" as const },
  { id: "C", halide: "Br" as const },
];
