import { slater } from "@/chem-engine/periodic/slater";
import { dips, firstIonisation, groupFromJump, successiveIonisation } from "@/chem-engine/periodic/ionisation";
import { groundState } from "@/chem-engine/periodic/table";
import { metalWithWater } from "@/chem-engine/reactions/metalWater";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

export const ie = (s: string) => Math.round(firstIonisation(s));
export const PERIOD_2 = ["Li", "Be", "B", "C", "N", "O", "F", "Ne"];
export const PERIOD_3 = ["Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar"];
export const GROUP_1_BENCH = ["Li", "Na", "K"];
export const PERIOD_3_BENCH = ["Na", "Mg", "Al"];

export const NA_SUCCESSIVE = successiveIonisation("Na");
export const MG_SUCCESSIVE = successiveIonisation("Mg");
export const AL_SUCCESSIVE = successiveIonisation("Al");
export const DIPS_2 = dips(PERIOD_2, firstIonisation);
export const DIPS_3 = dips(PERIOD_3, firstIonisation);
export const ZEFF_SLATER = (Z: number) => slater(Z, groundState(Z)).zeff;

/** Energy to remove all of a metal's valence electrons, kJ mol⁻¹ (what it must give up to react with water). */
export const valenceCost = (s: string, n: number) => Math.round(successiveIonisation(s).slice(0, n).reduce((a, b) => a + b, 0));

/**
 * Neon's photoelectron spectrum: binding energy of each subshell, MJ mol⁻¹, and
 * electrons in it. Beyond NCERT. FLAG: binding energies (1s ≈ 870 eV, 2s ≈ 48.5 eV,
 * 2p = the first ionisation energy, 21.56 eV) need checking against a PES table.
 */
export const NEON_PES = [
  { subshell: "1s", mj: 84.0, electrons: 2 },
  { subshell: "2s", mj: 4.68, electrons: 2 },
  { subshell: "2p", mj: 2.08, electrons: 6 },
];

/** Lithium's standard electrode potential, V (data; Unit 7). FLAG: verify. */
export const LI_E0 = -3.04;
/** For display, with a true minus sign. */
export const LI_E0_TEXT = `−${Math.abs(LI_E0).toFixed(2)}`;

export type RoundId = "jump" | "period" | "boron" | "oxygen" | "group1" | "period3" | "pes";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options: Option[];
  correct: string;
  actLabel: string;
  watching: string;
  runMs: number;
  beyond?: boolean;
  explanation: { see: string; particles: string; symbols: string };
}

const k = (v: number) => Math.round(v).toLocaleString("en-IN");

export const ROUNDS: Round[] = [
  {
    id: "jump",
    title: "One at a time",
    question: "We pull sodium's electrons off one at a time, measuring the energy for each (gaseous atoms). What pattern do the energies make?",
    options: [
      { id: "jump", label: "One small, then a huge jump" },
      { id: "steady", label: "Each a little more than the last, steadily" },
      { id: "same", label: "All about the same: an electron is an electron" },
    ],
    correct: "jump",
    actLabel: "Remove the electrons",
    watching: "Removing electrons…",
    runMs: 4000,
    explanation: {
      see: `${k(NA_SUCCESSIVE[0])}, then ${k(NA_SUCCESSIVE[1])} kJ mol⁻¹: more than 9 times as much for the second electron.`,
      particles: "Sodium's first electron is alone in the n = 3 shell, far out and well shielded. The second must come out of the full n = 2 shell: closer, and far less shielded.",
      symbols: `The jump counts the valence electrons. Mg: after 2 (${k(MG_SUCCESSIVE[1])} → ${k(MG_SUCCESSIVE[2])}). Al: after 3 (${k(AL_SUCCESSIVE[2])} → ${k(AL_SUCCESSIVE[3])}). For groups 13–18 the group is the count + 10: Al → group ${groupFromJump("Al")}.`,
    },
  },
  {
    id: "period",
    title: "Across period 2",
    question: "Across period 2, from Li to Ne, Z_eff rises and the atoms shrink (lesson 3.3). What happens to the first ionisation enthalpy?",
    options: [
      { id: "up", label: "It goes up" },
      { id: "down", label: "It goes down" },
      { id: "flat", label: "It stays about the same" },
    ],
    correct: "up",
    actLabel: "Plot period 2",
    watching: "Plotting Li to Ne…",
    runMs: 3000,
    explanation: {
      see: `Up overall, ${ie("Li")} → ${ie("Ne")} kJ mol⁻¹, but not smoothly: it dips at ${DIPS_2.join(" and ")}.`,
      particles: "The rise is the tug-of-war of 3.3: a stronger pull on a closer electron. The two dips need something the simple model doesn't have.",
      symbols: "Slater's Z_eff rises at every step, with no dips at all. The next two rounds explain the dips.",
    },
  },
  {
    id: "boron",
    title: "The boron dip",
    question: `Be needs ${ie("Be")} kJ mol⁻¹, but B, with one more proton, needs only ${ie("B")}. Why is boron's outer electron easier to remove?`,
    options: [
      { id: "2p", label: "It is in 2p, which penetrates the core less, so it is shielded more" },
      { id: "smaller", label: "Boron is smaller, so its electron is easier to reach" },
      { id: "metalloid", label: "Boron is a metalloid, so it loses electrons easily" },
    ],
    correct: "2p",
    actLabel: "Look at the orbitals",
    watching: "Comparing 2s and 2p…",
    runMs: 2400,
    explanation: {
      see: "Be's outer electrons are in 2s; boron's fifth electron is the first in 2p.",
      particles: "A 2s electron spends some time very close to the nucleus, inside the 1s² core (lesson 2.7, round 1). A 2p electron doesn't, so it is shielded more and sits higher in energy.",
      symbols: `Slater's rules miss it: Z_eff is ${ZEFF_SLATER(4).toFixed(2)} for Be but ${ZEFF_SLATER(5).toFixed(2)} for B, predicting B the harder. The rule treats 2s and 2p alike.`,
    },
  },
  {
    id: "oxygen",
    title: "The oxygen dip",
    question: `N needs ${ie("N")} kJ mol⁻¹, but O, with one more proton, needs only ${ie("O")}. Why?`,
    options: [
      { id: "pair", label: "O's fourth 2p electron shares a box; the pair repel, so one is easier to remove" },
      { id: "bigger", label: "Oxygen is bigger than nitrogen" },
      { id: "full", label: "Nitrogen has a full 2p subshell" },
    ],
    correct: "pair",
    actLabel: "Fill the boxes",
    watching: "Placing the 2p electrons…",
    runMs: 2400,
    explanation: {
      see: "Nitrogen's three 2p electrons sit one to a box (Hund's rule). Oxygen's fourth must pair up.",
      particles: "Two electrons in one orbital repel strongly. Removing one of the pair relieves that repulsion, so it costs less. N's half-filled 2p³ has no pair (lesson 2.7).",
      symbols: `The same two dips come again in period 3: ${DIPS_3.join(" and ")}. Each period's dips sit at groups 13 and 16.`,
    },
  },
  {
    id: "group1",
    title: "Back to the bench: group 1",
    question: "Lithium, sodium and potassium go into water with phenolphthalein. Each atom gives up one electron. Which reacts most vigorously?",
    options: [
      { id: "K", label: "Potassium: its outer electron is held least tightly" },
      { id: "Li", label: "Lithium: the smallest atom reacts fastest" },
      { id: "same", label: "All the same: each gives one electron" },
    ],
    correct: "K",
    actLabel: "Drop them in",
    watching: "Reacting…",
    runMs: 5000,
    explanation: {
      see: `${metalWithWater("Li").observation} Na: ${metalWithWater("Na").observation.toLowerCase()} K: ${metalWithWater("K").observation.toLowerCase()}`,
      particles: "Each atom hands one electron to water: 2M + 2H₂O → 2MOH + H₂. Down the group the outer electron is further out and easier to remove.",
      symbols: `Δ_i₁H: Li ${ie("Li")}, Na ${ie("Na")}, K ${ie("K")} kJ mol⁻¹. But the page says "more vigorous", not "more reducing": in solution lithium has the most negative E° (${LI_E0_TEXT} V) because Li⁺ is so strongly hydrated. Vigour is about rate (K melts sooner and its surface stays fresh). Unit 7 finishes the story.`,
    },
  },
  {
    id: "period3",
    title: "Back to the bench: period 3",
    question: "Sodium, magnesium and aluminium go into cold water. Sodium gives one electron, magnesium two, aluminium three. Which reacts most?",
    options: [
      { id: "Na", label: "Na > Mg > Al" },
      { id: "Al", label: "Al > Mg > Na: more electrons to give, more reaction" },
      { id: "same", label: "All about the same" },
    ],
    correct: "Na",
    actLabel: "Drop them in",
    watching: "Reacting…",
    runMs: 5000,
    explanation: {
      see: "Sodium fizzes hard; magnesium barely (it needs hot water to react steadily); aluminium shows nothing.",
      particles: "To react, the atom must give up all its valence electrons, and each one costs more than the last.",
      symbols: `Energy to remove the valence electrons: Na ${k(valenceCost("Na", 1))}, Mg ${k(valenceCost("Mg", 2))}, Al ${k(valenceCost("Al", 3))} kJ mol⁻¹. Honest caveat: aluminium's silence is mostly its tough oxide layer; with the layer broken it does react, slowly.`,
    },
  },
  {
    id: "pes",
    title: "Seeing the subshells",
    beyond: true,
    question: "Photoelectron spectroscopy fires photons of known energy at atoms and measures how tightly each ejected electron was held. How many different binding energies does neon (1s² 2s² 2p⁶) show?",
    options: [
      { id: "three", label: "Three: 1s, 2s and 2p" },
      { id: "two", label: "Two: one for each shell" },
      { id: "ten", label: "Ten: one for each electron" },
    ],
    correct: "three",
    actLabel: "Take the spectrum",
    watching: "Counting electrons at each energy…",
    runMs: 3000,
    explanation: {
      see: "Three peaks, in the height ratio 2 : 2 : 6, the number of electrons in each subshell.",
      particles: "Electrons in the same subshell are held equally tightly; 2s and 2p differ, which is penetration seen directly (the boron dip from the other side).",
      symbols: `Binding energies: 1s ${NEON_PES[0].mj}, 2s ${NEON_PES[1].mj}, 2p ${NEON_PES[2].mj} MJ mol⁻¹. The 2p value is neon's first ionisation enthalpy.`,
    },
  },
];

const mg = successiveIonisation("Mg").slice(0, 5).map((v) => Math.round(v));

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "no",
    format: "MCQ",
    prompt: ["Which has the higher first ionisation enthalpy, nitrogen or oxygen?"],
    options: [
      { id: "a", label: "Nitrogen: its 2p³ has no paired electrons" },
      { id: "b", label: "Oxygen: it has more protons" },
      { id: "c", label: "Oxygen: it is smaller" },
      { id: "d", label: "They are equal: same shell" },
    ],
    correct: "a",
    explanation: `N ${ie("N")} > O ${ie("O")} kJ mol⁻¹. Oxygen's paired 2p electron is easier to remove.`,
  },
  {
    id: "group",
    format: "MCQ",
    prompt: [`An element's first five ionisation enthalpies are ${mg.join(", ")} kJ mol⁻¹. Which group is it in?`],
    options: [
      { id: "a", label: "Group 1" },
      { id: "b", label: "Group 2" },
      { id: "c", label: "Group 13" },
      { id: "d", label: "Group 15" },
    ],
    correct: "b",
    explanation: `The big jump comes after the 2nd electron (${mg[1]} → ${mg[2]}): two valence electrons, group 2. (It is magnesium.)`,
  },
  {
    id: "al",
    format: "MCQ",
    prompt: [`Aluminium's first four ionisation enthalpies are ${successiveIonisation("Al").slice(0, 4).map((v) => Math.round(v)).join(", ")} kJ mol⁻¹. Which group?`],
    options: [
      { id: "a", label: "Group 3" },
      { id: "b", label: "Group 13" },
      { id: "c", label: "Group 2" },
      { id: "d", label: "Group 14" },
    ],
    correct: "b",
    explanation: "The jump comes after 3 electrons. In the p-block the group is the count + 10: group 13.",
  },
  {
    id: "kwater",
    format: "MCQ",
    prompt: ["Potassium reacts with water. Which equation is right?"],
    options: [
      { id: "a", label: "2K + 2H₂O → 2KOH + H₂" },
      { id: "b", label: "K + H₂O → KOH + H" },
      { id: "c", label: "2K + H₂O → K₂O + H₂" },
      { id: "d", label: "K + 2H₂O → K(OH)₂ + H₂" },
    ],
    correct: "a",
    explanation: "Potassium hydroxide (the alkali that turns phenolphthalein pink) and hydrogen gas. Two K atoms give the two electrons one H₂ needs.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): Boron has a lower first ionisation enthalpy than beryllium.", "Reason (R): Boron is a smaller atom than beryllium."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "b",
    explanation: "Both statements are true (B 88 pm, Be 111 pm in NCERT), but R doesn't explain A; a smaller atom would hold its electron more tightly. The cause is boron's electron being in 2p, which penetrates the core less.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "Metals in water" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "The ionisation rules" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
