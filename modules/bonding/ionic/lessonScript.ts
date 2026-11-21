import { LATTICE_KJ, MELTING_C, NACL_CYCLE } from "@/chem-data/lattice";
import { transferCost } from "@/chem-engine/bonding/ionic";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

/** The five cells of the opening bench. */
export const OBSERVE_SAMPLES = ["nacl-s", "nacl-aq", "nacl-l", "sugar-s", "sugar-aq"] as const;

export type RoundId = "ions" | "octet" | "lattice" | "share";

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
    id: "ions",
    title: "Salt against sugar",
    question: "Both dissolve in water. Why does the bulb light for NaCl solution but not for sugar solution?",
    options: [
      { id: "ions", label: "NaCl is made of ions, Na⁺ and Cl⁻, which move once dissolved; sugar dissolves as neutral molecules" },
      { id: "water", label: "Salt water is a better conductor because salt makes water denser" },
      { id: "electrons", label: "NaCl releases free electrons into the water" },
    ],
    correct: "ions",
    actLabel: "Switch on both",
    watching: "Current on…",
    runMs: 4000,
    explanation: {
      see: "NaCl solution: the bulb lights. Sugar solution: dark. Solid NaCl was dark too, but molten NaCl lit.",
      particles: "Na⁺ drifts to the negative electrode and Cl⁻ to the positive: moving charge is a current. In the solid the same ions are locked in place. Sugar molecules carry no charge.",
      symbols: "NaCl(s) → Na⁺(aq) + Cl⁻(aq) in water. Ionic compounds conduct when molten or dissolved, never as solids.",
    },
  },
  {
    id: "octet",
    title: "Sodium meets chlorine",
    question: "Hot sodium burns in chlorine to make white NaCl. Each Na gives one electron to a Cl. What do Na⁺ and Cl⁻ then have in common with neon and argon?",
    options: [
      { id: "octet", label: "Na⁺ has neon's arrangement (2,8) and Cl⁻ argon's (2,8,8): eight in the outer shell" },
      { id: "mass", label: "The same mass as neon and argon" },
      { id: "nothing", label: "Nothing: ions are unlike noble-gas atoms" },
    ],
    correct: "octet",
    actLabel: "Lower the sodium in",
    watching: "One electron moves…",
    runMs: 5000,
    explanation: {
      see: "A bright yellow flame, and white smoke of NaCl filling the jar as the green chlorine is used up.",
      particles: "Na (2,8,1) loses its lone outer electron; Cl (2,8,7) gains it. Both end with a noble-gas octet (Kössel and Lewis, 1916).",
      symbols: `An honest catch: the transfer alone costs energy. Na(g) → Na⁺: +${NACL_CYCLE.ionisation}; Cl(g) → Cl⁻: ${NACL_CYCLE.electronGain} (lessons 3.4 and 3.5). Net +${transferCost()} kJ mol⁻¹. The octet is a pattern, not the reason.`,
    },
  },
  {
    id: "lattice",
    title: "What pays the bill",
    question: `Turning Na and Cl atoms into ions costs +${transferCost()} kJ mol⁻¹. Yet NaCl forms with a burst of heat. Where does the energy come from?`,
    options: [
      { id: "lattice", label: "The ions attract each other and pack into a lattice, releasing much more energy than the transfer cost" },
      { id: "flame", label: "From the flame used to light the sodium" },
      { id: "octet", label: "From the octets: noble-gas arrangements are energy stores" },
    ],
    correct: "lattice",
    actLabel: "Climb the staircase",
    watching: "Step by step, from the elements…",
    runMs: 6000,
    explanation: {
      see: `The staircase climbs +${NACL_CYCLE.sublimation}, +${NACL_CYCLE.halfBond}, +${NACL_CYCLE.ionisation}, then drops ${NACL_CYCLE.electronGain} and a huge ${NACL_CYCLE.lattice}. It ends at ${NACL_CYCLE.formation} kJ mol⁻¹: NaCl is far lower in energy than the elements.`,
      particles: "Each Na⁺ is surrounded by six Cl⁻ and each Cl⁻ by six Na⁺. All those attractions, across a whole crystal, release the lattice enthalpy.",
      symbols: `Lattice enthalpy of NaCl: ${LATTICE_KJ.NaCl} kJ mol⁻¹ (the energy to pull the solid apart into gaseous ions). This energy staircase is a Born–Haber cycle; Unit 5 treats it properly.`,
    },
  },
  {
    id: "share",
    title: "When neither can win",
    question: "Two chlorine atoms meet. Both want one more electron, and neither can pull one away from the other. What happens?",
    options: [
      { id: "share", label: "They share a pair of electrons, one from each: a covalent bond" },
      { id: "nothing", label: "Nothing: they stay as separate atoms" },
      { id: "transfer", label: "One takes an electron anyway, making Cl⁺ and Cl⁻" },
    ],
    correct: "share",
    actLabel: "Bring them together",
    watching: "Overlapping outer shells…",
    runMs: 4000,
    explanation: {
      see: "The shared pair sits between the atoms and counts for both: each Cl now has eight around it.",
      particles: "Both nuclei attract the shared pair; that pull holds the atoms together. No ions form.",
      symbols: "Cl–Cl: one shared pair (a single bond). O₂ shares two pairs (O=O), N₂ three (N≡N). H₂ shares one, reaching helium's two (the duplet).",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "lewis",
    format: "MCQ",
    prompt: ["How many dots does the Lewis symbol of nitrogen (2,5) have around N?"],
    options: [
      { id: "a", label: "5" },
      { id: "b", label: "7" },
      { id: "c", label: "3" },
      { id: "d", label: "2" },
    ],
    correct: "a",
    explanation: "Only the valence electrons are drawn: nitrogen has five.",
  },
  {
    id: "molten",
    format: "MCQ",
    prompt: ["Which of these conducts electricity when molten?"],
    options: [
      { id: "a", label: "KBr" },
      { id: "b", label: "Sugar" },
      { id: "c", label: "Wax" },
      { id: "d", label: "CCl₄" },
    ],
    correct: "a",
    explanation: "KBr is ionic: molten, its K⁺ and Br⁻ ions move. The others are covalent molecules.",
  },
  {
    id: "mgo",
    format: "MCQ",
    prompt: [`MgO melts at ${MELTING_C.MgO} °C, NaCl at ${MELTING_C.NaCl} °C. The main reason:`],
    options: [
      { id: "a", label: "Mg²⁺ and O²⁻ carry double charges, so they attract far more strongly (higher lattice enthalpy)" },
      { id: "b", label: "MgO has a larger formula mass" },
      { id: "c", label: "MgO is covalent" },
      { id: "d", label: "Oxygen is more electronegative than chlorine" },
    ],
    correct: "a",
    explanation: `Lattice enthalpy: MgO about ${LATTICE_KJ.MgO} kJ mol⁻¹, NaCl ${LATTICE_KJ.NaCl}. Charges of 2+ and 2− on smaller ions pull much harder.`,
  },
  {
    id: "octetAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): NaCl forms even though making Na⁺(g) and Cl⁻(g) from Na(g) and Cl(g) costs energy.", "Reason (R): The lattice enthalpy released when the ions pack together is much larger than that cost."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A. Reaching an octet is not, by itself, energetically favourable.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Lighting a bulb" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Transfer or share" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
