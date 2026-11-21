import { CLEMENTI_ZEFF } from "@/chem-data/zeffClementi";
import { NCERT_ATOMIC_RADIUS_PM, NCERT_IONIC_RADIUS_PM, VAN_DER_WAALS_RADIUS_PM, COVALENT_RADIUS_PM, ionRadius } from "@/chem-data/radii";
import { slater, slaterSize } from "@/chem-engine/periodic/slater";
import { ELEMENTS, groundState } from "@/chem-engine/periodic/table";
import { orderByRadius } from "@/chem-engine/periodic/trends";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const PERIOD_2 = ["Li", "Be", "B", "C", "N", "O", "F"];
export const GROUP_1 = ["Li", "Na", "K", "Rb", "Cs"];
export const ISOELECTRONIC = ["O2-", "F-", "Na+", "Mg2+"];

const Z_OF = (s: string) => {
  const e = ELEMENTS.find((x) => x.symbol === s);
  if (!e) throw new Error(`Unknown element '${s}'`);
  return e.Z;
};

/** Slater's working for the outermost electron of an element, plus its core count. */
export function model(symbol: string) {
  const Z = Z_OF(symbol);
  const r = slater(Z, groundState(Z));
  const own = r.terms.find((t) => t.label.startsWith("other"))?.count ?? 0;
  return { Z, r, core: Z - own - 1 };
}

export const ncert = (s: string) => NCERT_ATOMIC_RADIUS_PM[s];

export const GA_PROXY = { al: slaterSize(model("Al").r), ga: slaterSize(model("Ga").r) };
export const CR = CLEMENTI_ZEFF;

const iso = orderByRadius(ISOELECTRONIC, "ionic");
export const ISO_ORDER = iso.ok ? iso : null;

export type RoundId = "across" | "down" | "gallium" | "ions" | "isoelectronic" | "noble";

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

const z = (s: string) => model(s).r.zeff.toFixed(2);

export const ROUNDS: Round[] = [
  {
    id: "across",
    title: "Across a period",
    question: "Across period 2, from Li to F, each atom has one more proton, and the extra electron goes into the same shell (n = 2). Do the atoms get bigger or smaller?",
    options: [
      { id: "smaller", label: "Smaller" },
      { id: "bigger", label: "Bigger: more electrons take up more room" },
      { id: "same", label: "About the same: the shell is the same" },
    ],
    correct: "smaller",
    actLabel: "Build period 2",
    watching: "Adding one proton and one electron at a time…",
    runMs: 4200,
    explanation: {
      see: `Smaller, by more than half: Li ${ncert("Li").pm} pm to F ${ncert("F").pm} pm (NCERT; Li's is a metallic radius, the rest covalent).`,
      particles: "Each step adds a proton to the nucleus, but the new electron sits in the same shell as the others, so it shields them poorly. The net pull on the outer electrons rises, and the shell is drawn in.",
      symbols: `Z_eff (Slater) rises from ${z("Li")} (Li) to ${z("F")} (F): same-shell electrons shield only 0.35 each.`,
    },
  },
  {
    id: "down",
    title: "Down a group",
    question: "Down group 1, from Li (Z = 3) to Cs (Z = 55), the nuclear charge grows enormously. Does the bigger charge pull the atoms smaller?",
    options: [
      { id: "bigger", label: "No: they get bigger" },
      { id: "smaller", label: "Yes: a bigger charge pulls harder, so they shrink" },
      { id: "same", label: "The two effects cancel: about the same size" },
    ],
    correct: "bigger",
    actLabel: "Go down the group",
    watching: "Adding a shell each period…",
    runMs: 3600,
    explanation: {
      see: `Bigger at every step: Li ${ncert("Li").pm} → Na ${ncert("Na").pm} → K ${ncert("K").pm} → Rb ${ncert("Rb").pm} → Cs ${ncert("Cs").pm} pm.`,
      particles: "Each period puts the outer electron in a new shell, further out, and the full inner shells cancel almost all the extra protons. Distance wins.",
      symbols: `Z_eff (Slater): Li ${z("Li")}, then ${z("Na")} for Na, K and Rb alike. The Hartree–Fock values rise slowly (${CR.Li.zeff}, ${CR.Na.zeff}, ${CR.K.zeff}), but not nearly enough to beat a whole new shell.`,
    },
  },
  {
    id: "gallium",
    title: "Gallium",
    question: `Aluminium's radius is ${ncert("Al").pm} pm. Gallium, just below it, has 18 more electrons and a whole extra shell. Predict gallium's radius.`,
    options: [
      { id: "same", label: "About the same, even slightly smaller" },
      { id: "much", label: "Much bigger, like the step from Na to K" },
      { id: "smaller", label: "Much smaller" },
    ],
    correct: "same",
    actLabel: "Measure gallium",
    watching: "Comparing Al and Ga…",
    runMs: 2400,
    explanation: {
      see: `Ga is ${ncert("Ga").pm} pm, slightly smaller than Al's ${ncert("Al").pm} (NCERT, metallic). Covalent radii agree it's about the same: Al ${COVALENT_RADIUS_PM.Al}, Ga ${COVALENT_RADIUS_PM.Ga} pm.`,
      particles: "Between Al and Ga come the ten 3d electrons. d electrons stay out of the way of the nucleus and shield an outer electron poorly, so gallium's 4p electron feels much more of its 31 protons than expected.",
      symbols: `Slater's rules miss this: they count a 3d electron like any other inner electron and predict Ga larger (size proxy ${GA_PROXY.ga.toFixed(2)} against ${GA_PROXY.al.toFixed(2)}). The Hartree–Fock calculation sees it: Z_eff jumps from ${CR.Al.zeff} to ${CR.Ga.zeff}.`,
    },
  },
  {
    id: "ions",
    title: "Atoms and their ions",
    question: "Sodium loses an electron to become Na⁺; chlorine gains one to become Cl⁻. How do the ions compare with their atoms?",
    options: [
      { id: "right", label: "Na⁺ is smaller than Na; Cl⁻ is bigger than Cl" },
      { id: "both-small", label: "Both ions are smaller: ions are more compact" },
      { id: "both-big", label: "Both ions are bigger: the charge spreads them out" },
    ],
    correct: "right",
    actLabel: "Make the ions",
    watching: "Removing and adding electrons…",
    runMs: 2600,
    explanation: {
      see: `Na ${ncert("Na").pm} pm → Na⁺ ${ionRadius("Na+").pm} pm; Cl ${ncert("Cl").pm} pm → Cl⁻ ${ionRadius("Cl-").pm} pm. (Atomic and ionic radii are different measurements, but these gaps are far bigger than any difference between methods.)`,
      particles: "Na⁺ has lost its whole outer shell, and its 11 protons now hold only 10 electrons. Cl⁻ has one extra electron under the same 17 protons, so the electrons repel each other more and spread out.",
      symbols: `NCERT quotes Pauling's older ionic radii: Na⁺ ${NCERT_IONIC_RADIUS_PM["Na+"]} pm and F⁻ ${NCERT_IONIC_RADIUS_PM["F-"]} pm. The values here are Shannon's (coordination number 6). Different tables, same story.`,
    },
  },
  {
    id: "isoelectronic",
    title: "Same electrons, different nuclei",
    question: "O²⁻, F⁻, Na⁺ and Mg²⁺ all have exactly 10 electrons, arranged like neon. Order them from largest to smallest.",
    options: [
      { id: "right", label: "O²⁻ > F⁻ > Na⁺ > Mg²⁺" },
      { id: "reverse", label: "Mg²⁺ > Na⁺ > F⁻ > O²⁻" },
      { id: "equal", label: "All the same: same electrons, same size" },
    ],
    correct: "right",
    actLabel: "Draw them to scale",
    watching: "Lining up the 10-electron ions…",
    runMs: 3000,
    explanation: {
      see: `O²⁻ ${ionRadius("O2-").pm} > F⁻ ${ionRadius("F-").pm} > Na⁺ ${ionRadius("Na+").pm} > Mg²⁺ ${ionRadius("Mg2+").pm} pm (Shannon, coordination number 6).`,
      particles: "These are isoelectronic species: the same 10 electrons each time, held by 8, 9, 11 and then 12 protons. More protons pull the same cloud tighter.",
      symbols: "For isoelectronic species: the larger the nuclear charge, the smaller the ion. Order them by Z and reverse.",
    },
  },
  {
    id: "noble",
    title: "Noble-gas radii",
    question: `A table lists argon's radius as ${VAN_DER_WAALS_RADIUS_PM.Ar} pm, almost twice chlorine's ${ncert("Cl").pm} pm. Across a period radii shrink. Has the trend broken at argon?`,
    options: [
      { id: "kind", label: "No: argon's value is a different kind of radius" },
      { id: "repel", label: "Yes: argon's full shell repels and swells the atom" },
      { id: "electrons", label: "Yes: argon has more electrons, so it is bigger" },
    ],
    correct: "kind",
    actLabel: "Compare like with like",
    watching: "Measuring both the same way…",
    runMs: 2600,
    explanation: {
      see: `Argon forms no bonds, so it has no covalent radius. Its ${VAN_DER_WAALS_RADIUS_PM.Ar} pm is a van der Waals radius: half the distance between two atoms that are only touching. Chlorine's van der Waals radius is ${VAN_DER_WAALS_RADIUS_PM.Cl} pm, also far above its covalent ${ncert("Cl").pm} pm.`,
      particles: "Bonded atoms overlap, so half their distance apart is small; atoms merely touching don't overlap, so it is large. The kind of measurement, not the atom, makes the jump.",
      symbols: `Compare like with like: van der Waals radii, Cl ${VAN_DER_WAALS_RADIUS_PM.Cl} < Ar ${VAN_DER_WAALS_RADIUS_PM.Ar} pm. This is what the syllabus means by "inert gas radii".`,
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "iso",
    format: "MCQ",
    prompt: ["Arrange in increasing order of radius: Mg²⁺, Na⁺, F⁻, O²⁻."],
    options: [
      { id: "a", label: "Mg²⁺ < Na⁺ < F⁻ < O²⁻" },
      { id: "b", label: "O²⁻ < F⁻ < Na⁺ < Mg²⁺" },
      { id: "c", label: "Na⁺ < Mg²⁺ < O²⁻ < F⁻" },
      { id: "d", label: "F⁻ < O²⁻ < Mg²⁺ < Na⁺" },
    ],
    correct: "a",
    explanation: "All four are isoelectronic (10 electrons). The more protons, the smaller the ion: Mg (12) < Na (11) < F (9) < O (8) in size order reversed.",
  },
  {
    id: "kcl",
    format: "MCQ",
    prompt: ["Which is larger, K⁺ or Cl⁻?"],
    options: [
      { id: "a", label: "K⁺, because potassium is in period 4" },
      { id: "b", label: "Cl⁻: both have 18 electrons, and chlorine has fewer protons" },
      { id: "c", label: "They are the same size: both are like argon" },
      { id: "d", label: "K⁺, because cations are always bigger" },
    ],
    correct: "b",
    explanation: `Isoelectronic again (18 electrons): Cl⁻ (17 protons) ${ionRadius("Cl-").pm} pm, K⁺ (19 protons) ${ionRadius("K+").pm} pm.`,
  },
  {
    id: "ga",
    format: "MCQ",
    prompt: ["Why is gallium about the same size as aluminium, though it has a whole extra shell?"],
    options: [
      { id: "a", label: "Gallium's 3d electrons shield its outer electron poorly, so it feels a much larger nuclear charge" },
      { id: "b", label: "Gallium's extra shell is empty" },
      { id: "c", label: "Aluminium is unusually large because it is a metal" },
      { id: "d", label: "Slater's rules predict it" },
    ],
    correct: "a",
    explanation: "Poor shielding by the filled 3d subshell raises Z_eff for the 4p electron. Slater's rules don't capture this; they predict Ga larger.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): The radius quoted for argon is larger than that of chlorine.", "Reason (R): Argon's radius is a van der Waals radius, while chlorine's is a covalent radius."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: different kinds of radius. Compared like with like, the trend across the period holds.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Atoms to scale" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The size rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
