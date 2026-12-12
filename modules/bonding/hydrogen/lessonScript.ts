import { HYDRIDE_BP, ISOMER_BP, NITROPHENOL, WATER_DENSITY } from "@/chem-data/boilingPoints";
import { extrapolate } from "@/chem-engine/bonding/hydrogen";
import { formatFormula } from "@/lib/formatFormula";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export type ObserveId = "ice" | "wax" | "chart";
export const OBSERVE: { id: ObserveId; label: string }[] = [
  { id: "ice", label: "Drop ice into water" },
  { id: "wax", label: "Drop wax into molten wax" },
  { id: "chart", label: "Plot the hydrides' boiling points" },
];

/** A number with a true minus sign. */
export const minus = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

const water = extrapolate(16);
const h2s = HYDRIDE_BP[16].find((h) => h.formula === "H2S")!;

/** Molecules for the hydrogen-bond finder. */
export const FINDER = ["H2O", "NH3", "HF", "CH3OH", "C2H5OH", "CH3OCH3", "H2O2", "N2H4", "CH4", "H2S", "HCl", "PH3"] as const;

export type RoundId = "water" | "ice" | "isomers" | "nitro";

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

// FLAG: the hydrogen-bond strength range quoted in round 1 (10–40 kJ mol⁻¹) is a data-book range; NCERT §4.10 gives no figure. VERIFY.
export const ROUNDS: Round[] = [
  {
    id: "water",
    title: "Where should water boil?",
    question: `H₂S boils at ${minus(h2s.bpC)} °C, and the group 16 hydrides get higher as they get heavier. Following that trend back, where should water boil?`,
    options: [
      { id: "low", label: "Below −50 °C: water should be a gas at room temperature" },
      { id: "100", label: "At 100 °C, as it does: the trend predicts it" },
      { id: "between", label: "Between H₂S and H₂Se" },
    ],
    correct: "low",
    actLabel: "Extend the trend",
    watching: "Drawing the line back to period 2…",
    runMs: 4000,
    explanation: {
      see: `The line through H₂S, H₂Se and H₂Te reaches period 2 at about ${minus(water.predicted)} °C. Water boils at ${water.actual} °C: ${water.gap} °C higher. HF and NH₃ jump the same way; CH₄ doesn't.`,
      particles: "Something extra holds H₂O, HF and NH₃ molecules together: a hydrogen bond. An H on a small, very electronegative atom (F, O or N) is strongly δ+ and is attracted to a lone pair on a neighbouring molecule.",
      symbols: "O–H···O (the dots are the hydrogen bond). Typically 10–40 kJ mol⁻¹: far weaker than a covalent bond, but much stronger than ordinary attractions between molecules.",
    },
  },
  {
    id: "ice",
    title: "Why ice floats",
    question: "Almost every solid sinks in its own liquid (the wax did). Ice floats. What is different about water?",
    options: [
      { id: "open", label: "In ice, hydrogen bonds hold each molecule in an open network with gaps; melting collapses part of it, so the liquid is denser" },
      { id: "air", label: "Ice has air trapped in it" },
      { id: "cold", label: "Cold things always float on warm things" },
    ],
    correct: "open",
    actLabel: "Melt the ice",
    watching: "Breaking some of the hydrogen bonds…",
    runMs: 5000,
    explanation: {
      see: `Ice ${WATER_DENSITY.ice} g cm⁻³; liquid water ${WATER_DENSITY.liquid.toFixed(3)} g cm⁻³. Ice floats with about a tenth above the surface.`,
      particles: "In ice every water molecule hydrogen-bonds to four neighbours, arranged tetrahedrally: an open cage. On melting, some hydrogen bonds break and molecules crowd into the gaps.",
      symbols: "Lakes freeze from the top down, and the ice layer insulates the water beneath: fish survive the winter.",
    },
  },
  {
    id: "isomers",
    title: "Same formula, different boiling points",
    question: "Ethanol (C₂H₅OH) and dimethyl ether (CH₃OCH₃) are both C₂H₆O. Which boils higher?",
    options: [
      { id: "ethanol", label: "Ethanol: its O–H can hydrogen-bond to other ethanol molecules" },
      { id: "ether", label: "Dimethyl ether: it has two CH₃ groups" },
      { id: "same", label: "The same: same formula, same mass" },
    ],
    correct: "ethanol",
    actLabel: "Boil them",
    watching: "Heating both…",
    runMs: 3600,
    explanation: {
      see: `Ethanol ${ISOMER_BP.C2H5OH} °C; dimethyl ether ${ISOMER_BP.CH3OCH3} °C. Same mass, ${ISOMER_BP.C2H5OH - ISOMER_BP.CH3OCH3} °C apart.`,
      particles: "Ethanol has an H on O: a donor. The ether's O has lone pairs (an acceptor) but no O–H, so ether molecules can't hydrogen-bond to each other.",
      symbols: "The ether can still accept a hydrogen bond from water, so it dissolves somewhat; ethanol mixes with water completely (it both gives and accepts).",
    },
  },
  {
    id: "nitro",
    title: "Inside or between",
    question: "o-Nitrophenol and p-nitrophenol are steam-distilled together. Which one comes over with the steam?",
    options: [
      { id: "ortho", label: "The ortho isomer: its O–H bonds to its own NO₂, so its molecules hold each other less" },
      { id: "para", label: "The para isomer: the groups are further apart, so it's more volatile" },
      { id: "both", label: "Both: they have the same formula" },
    ],
    correct: "ortho",
    actLabel: "Pass the steam",
    watching: "Steam through the mixture…",
    runMs: 5000,
    explanation: {
      see: `Yellow o-nitrophenol collects in the receiver; p-nitrophenol stays in the flask. Boiling points: ortho ${NITROPHENOL.ortho.bpC} °C, para ${NITROPHENOL.para.bpC} °C (with decomposition).`,
      particles: "In the ortho isomer the OH and NO₂ sit side by side: the hydrogen bond forms inside one molecule (intramolecular). In the para isomer they're opposite, so the hydrogen bonds link neighbouring molecules (intermolecular).",
      symbols: "Intermolecular hydrogen bonds hold molecules together: higher boiling point, lower volatility. Intramolecular ones use up the O–H: the molecule behaves as if it had none. (Class XII uses this to separate them.)",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "hx",
    format: "MCQ",
    prompt: ["Arrange HF, HCl, HBr and HI in increasing order of boiling point."],
    options: [
      { id: "a", label: "HCl < HBr < HI < HF" },
      { id: "b", label: "HF < HCl < HBr < HI" },
      { id: "c", label: "HI < HBr < HCl < HF" },
      { id: "d", label: "HCl < HF < HBr < HI" },
    ],
    correct: "a",
    explanation: `${HYDRIDE_BP[17].map((h) => `${formatFormula(h.formula)} ${minus(h.bpC)} °C`).join(", ")}: HF is out of line because of hydrogen bonding.`,
  },
  {
    id: "soluble",
    format: "MCQ",
    prompt: ["Why does ethanol mix with water in all proportions, while dimethyl ether is only partly soluble?"],
    options: [
      { id: "a", label: "Ethanol both gives and accepts hydrogen bonds with water; the ether can only accept" },
      { id: "b", label: "Ethanol is lighter" },
      { id: "c", label: "The ether is ionic" },
      { id: "d", label: "Water can't hydrogen-bond to oxygen" },
    ],
    correct: "a",
    explanation: "Ethanol's O–H fits into water's hydrogen-bond network; the ether has no O–H to offer.",
  },
  {
    id: "steam",
    format: "MCQ",
    prompt: ["Which nitrophenol is steam-volatile, and why?"],
    options: [
      { id: "a", label: "o-Nitrophenol: intramolecular hydrogen bonding" },
      { id: "b", label: "p-Nitrophenol: intermolecular hydrogen bonding" },
      { id: "c", label: "o-Nitrophenol: intermolecular hydrogen bonding" },
      { id: "d", label: "Neither" },
    ],
    correct: "a",
    explanation: "With its hydrogen bond inside the molecule, o-nitrophenol is less attached to its neighbours.",
  },
  {
    id: "iceAR",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Ice is less dense than liquid water.", "Reason (R): In ice, hydrogen bonds hold water molecules in an open tetrahedral network."],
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
  { kind: "observe", title: "Water is strange" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Hydrogen bonds" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
