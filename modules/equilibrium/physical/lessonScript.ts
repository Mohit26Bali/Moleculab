import { AIR_P_CO2_ATM, SODA_P_ATM } from "@/chem-data/equilibrium";
import { CO2_IN_OPEN_GLASS, evaporationRun, henryCO2, vapourPressureKPa } from "@/chem-engine/equilibrium/physical";
import type { CheckQuestion, Option } from "@/components/lesson/types";

export const ROOM = 298;
export const WARM = 323;
export const STEPS = 300;
export const SEALED = evaporationRun({ T: ROOM, sealed: true, steps: STEPS });
export const OPEN = evaporationRun({ T: ROOM, sealed: false, steps: STEPS });
const last = SEALED[SEALED.length - 1];
export const WARMED = evaporationRun({ T: WARM, sealed: true, steps: STEPS, liquid0: last.liquid, vapour0: last.vapour, seed: 11 });

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const LATE = SEALED.slice(150);
export const LATE_EVAP = avg(LATE.map((s) => s.evaporated));
export const LATE_COND = avg(LATE.map((s) => s.condensed));
export const LATE_VAPOUR = avg(LATE.map((s) => s.vapour));
export const WARM_VAPOUR = avg(WARMED.slice(150).map((s) => s.vapour));

export const P_ROOM = vapourPressureKPa(ROOM);
export const P_WARM = vapourPressureKPa(WARM);
export const CO2_SEALED = henryCO2(SODA_P_ATM);

export type RoundId = "sealed" | "warm" | "soda" | "ice";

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
    id: "sealed",
    title: "Has evaporation stopped?",
    question: "In the sealed bottle the water level falls a little, then stops. Has evaporation stopped?",
    options: [
      { id: "balanced", label: "No: molecules still leave the liquid, but just as many return" },
      { id: "stopped", label: "Yes: the air is full, so nothing more can evaporate" },
      { id: "slow", label: "It has slowed almost to zero" },
    ],
    correct: "balanced",
    actLabel: "Seal it and watch",
    watching: "Molecules leaving and returning…",
    runMs: 6500,
    explanation: {
      see: "The level stops falling; droplets keep forming and running down the inside of the bottle.",
      particles: `Late in the run about ${LATE_EVAP.toFixed(1)} molecules leave per step and about ${LATE_COND.toFixed(1)} return: equal on average, never zero. The vapour count wobbles around ${Math.round(LATE_VAPOUR)}.`,
      symbols: "H₂O(l) ⇌ H₂O(g). Equilibrium: rate of evaporation = rate of condensation. The amounts stop changing; the molecules don't stop moving. (The open dish never gets there: vapour drifts away before it can return.)",
    },
  },
  {
    id: "warm",
    title: "Warm it",
    question: `Warm the sealed bottle from ${ROOM} K to ${WARM} K. What happens to the pressure of the water vapour inside?`,
    options: [
      { id: "rises", label: `It rises to a new fixed value (about ${P_WARM.toFixed(0)} kPa)` },
      { id: "same", label: "It stays the same: it's still at equilibrium" },
      { id: "forever", label: "It keeps rising until all the water has evaporated" },
    ],
    correct: "rises",
    actLabel: "Warm the bottle",
    watching: "Warming…",
    runMs: 6500,
    explanation: {
      see: "More water evaporates at first, then the level settles again, a little lower.",
      particles: `Warmer molecules escape the liquid more often, so the vapour must be denser before the returns catch up: about ${Math.round(WARM_VAPOUR)} vapour molecules instead of ${Math.round(LATE_VAPOUR)}.`,
      symbols: `Vapour pressure of water: ${P_ROOM.toFixed(2)} kPa at ${ROOM} K, ${P_WARM.toFixed(1)} kPa at ${WARM} K. It depends only on temperature, not on how much liquid there is or how big the bottle is. At 101.3 kPa (373 K) it equals air pressure, and water boils.`,
    },
  },
  {
    id: "soda",
    title: "Flat soda",
    question: "A sealed bottle of soda keeps its fizz for months. Opened, it fizzes, then goes flat. Why?",
    options: [
      { id: "henry", label: "Opening lowers the CO₂ pressure above the drink, so dissolved CO₂ comes out until a new, much lower balance" },
      { id: "warm", label: "Opening lets warm air in" },
      { id: "react", label: "CO₂ reacts with air" },
    ],
    correct: "henry",
    actLabel: "Open one bottle",
    watching: "Fizz…",
    runMs: 6000,
    explanation: {
      see: "The opened bottle fizzes hard, then less, then goes flat. The sealed one stays still.",
      particles: "Sealed, CO₂ molecules leave the drink and re-dissolve at equal rates. Opened, the gas above escapes, so far fewer return.",
      symbols: `CO₂(g) ⇌ CO₂(aq). Henry's law: dissolved gas ∝ its pressure above. Sealed at ${SODA_P_ATM} atm: about ${CO2_SEALED.toFixed(2)} mol L⁻¹. Open to air (${AIR_P_CO2_ATM} atm of CO₂): about ${CO2_IN_OPEN_GLASS.toExponential(1)} mol L⁻¹.`,
    },
  },
  {
    id: "ice",
    title: "Ice and water at 0 °C",
    question: "Ice and water at exactly 0 °C sit in a vacuum flask, so no heat gets in or out. Does the ice melt?",
    options: [
      { id: "neither", label: "Neither grows: melting and freezing go on at equal rates" },
      { id: "melts", label: "The ice slowly melts" },
      { id: "freezes", label: "The water slowly freezes" },
    ],
    correct: "neither",
    actLabel: "Watch the flask",
    watching: "Watching…",
    runMs: 4500,
    explanation: {
      see: "The amounts of ice and water stay the same.",
      particles: "Molecules break away from the ice surface and others lock onto it, at equal rates. Labelled molecules would end up in both.",
      symbols: "H₂O(s) ⇌ H₂O(l) at the melting point (273 K at 1 atm). Equilibrium is possible only at this temperature for this pressure: warmer, the ice melts; colder, the water freezes.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "equal",
    format: "MCQ",
    prompt: ["In a sealed bottle of water at equilibrium, what is equal?"],
    options: [
      { id: "a", label: "The rates of evaporation and condensation" },
      { id: "b", label: "The amounts of liquid and vapour" },
      { id: "c", label: "The number of molecules in each phase" },
      { id: "d", label: "Nothing: both processes have stopped" },
    ],
    correct: "a",
    explanation: "Rates are equal; amounts are constant but not equal (far more water is liquid).",
  },
  {
    id: "vp",
    format: "MCQ",
    prompt: ["The equilibrium vapour pressure of water in a sealed flask can be raised by:"],
    options: [
      { id: "a", label: "Raising the temperature" },
      { id: "b", label: "Adding more water" },
      { id: "c", label: "Using a bigger flask" },
      { id: "d", label: "Removing some of the vapour" },
    ],
    correct: "a",
    explanation: "Vapour pressure depends only on temperature. More liquid, a bigger flask or removing vapour change nothing once equilibrium returns.",
  },
  {
    id: "henry",
    format: "MCQ",
    prompt: ["Soft drinks are bottled under a high pressure of CO₂ because:"],
    options: [
      { id: "a", label: "The solubility of a gas in a liquid rises with its pressure above the liquid" },
      { id: "b", label: "CO₂ reacts with water only at high pressure" },
      { id: "c", label: "High pressure keeps the drink cold" },
      { id: "d", label: "It stops the drink from evaporating" },
    ],
    correct: "a",
    explanation: "Henry's law: mass of gas dissolved ∝ its pressure above. Release the pressure and the gas comes out.",
  },
  {
    id: "sugar",
    format: "MCQ",
    prompt: ["Radioactive sugar is stirred into a saturated sugar solution that still has solid sugar at the bottom. Later, radioactivity is found in both the solution and the solid. This shows that:"],
    options: [
      { id: "a", label: "Sugar keeps dissolving and crystallising at equal rates: the equilibrium is dynamic" },
      { id: "b", label: "The solution was not really saturated" },
      { id: "c", label: "Radioactive sugar is more soluble" },
      { id: "d", label: "The solid sugar reacted with the solution" },
    ],
    correct: "a",
    explanation: "NCERT's example: labelled molecules move both ways though the amounts dissolved and undissolved stay constant.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "A bottle, a dish and a soda" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Physical equilibria" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];
