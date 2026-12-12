import { material } from "@/chem-data/materials";
import { ABSOLUTE_ZERO_C, celsiusToFahrenheit, celsiusToKelvin, density, displacementVolume } from "@/chem-engine/basic-concepts/measurement";
import { ASSERTION_REASON_OPTIONS, type CheckQuestion, type Option } from "@/components/lesson/types";

// ── Two cubes of the same size ──
export const EDGE_CM = 3.0;
export const CUBE_V = EDGE_CM ** 3;
export const IRON = material("iron");
export const PINE = material("pine");
export const IRON_CUBE_G = IRON.density * CUBE_V;
export const PINE_CUBE_G = PINE.density * CUBE_V;

// ── Cutting an iron block down to a nail ──
export const PIECES = [
  { name: "1 kg block", massG: 1000 },
  { name: "half block", massG: 500 },
  { name: "small piece", massG: 125 },
  { name: "nail", massG: 5 },
].map((p) => ({ ...p, volumeCm3: p.massG / IRON.density, density: density(p.massG, p.massG / IRON.density) }));

// ── Temperature ──
export const ROOM_C = 25;
export const ICE_C = 0;

// ── Mass and weight ──
/** Standard gravity (exact, by definition) 9.80665 m s⁻²; the Moon's surface gravity ≈ 1.62 m s⁻². */
export const G_EARTH = 9.80665;
export const G_MOON = 1.62;
export const ASTRONAUT_KG = 60;

// ── Checks ──
const STONE = { massG: 52.0, before: 25.0, after: 45.0 };
const STONE_D = density(STONE.massG, displacementVolume(STONE.before, STONE.after));

export type PropertyKind = "physical" | "chemical";
export const PROPERTIES: { id: string; label: string; kind: PropertyKind; test: string }[] = [
  { id: "colour", label: "Colour of sulfur (yellow)", kind: "physical", test: "Look at it: it's still sulfur afterwards." },
  { id: "density", label: "Density of iron", kind: "physical", test: "Weigh it and find its volume: it's still iron." },
  { id: "mp", label: "Melting point of ice (0 °C)", kind: "physical", test: "Melt it: still H₂O, and it freezes again." },
  { id: "flammable", label: "Flammability of methane", kind: "chemical", test: "Burn it: CO₂ and water form; the methane is gone." },
  { id: "acid", label: "How magnesium reacts with acid", kind: "chemical", test: "It fizzes (hydrogen) and the magnesium turns into a salt." },
];

export type RoundId = "cubes" | "cut" | "zero" | "properties";

export interface Round {
  id: RoundId;
  title: string;
  question: string;
  options?: Option[];
  correct?: string;
  actLabel: string;
  watching: string;
  runMs: number;
  explanation: { see: string; particles: string; symbols: string };
}

export const ROUNDS: Round[] = [
  {
    id: "cubes",
    title: "Same size, same mass?",
    question: `A wooden cube and an iron cube are exactly the same size: ${EDGE_CM.toFixed(2)} cm along each edge. Which is heavier?`,
    options: [
      { id: "same", label: "Neither: same size means same mass" },
      { id: "iron", label: "The iron cube" },
      { id: "wood", label: "The wooden cube: wood is bulkier" },
    ],
    correct: "iron",
    actLabel: "Weigh both",
    watching: "Weighing…",
    runMs: 1500,
    explanation: {
      see: `Iron: ${IRON_CUBE_G.toFixed(1)} g. Wood: ${PINE_CUBE_G.toFixed(1)} g. The same ${CUBE_V.toFixed(1)} cm³, about ${(IRON_CUBE_G / PINE_CUBE_G).toFixed(0)} times the mass.`,
      particles: "Each cubic centimetre of iron packs in far more mass: heavy atoms, tightly packed. Wood is light atoms (C, H, O) with plenty of air spaces.",
      symbols: `d = m ÷ V. Iron: ${IRON_CUBE_G.toFixed(1)} ÷ ${CUBE_V.toFixed(1)} = ${IRON.density.toFixed(2)} g cm⁻³; wood: ${PINE_CUBE_G.toFixed(1)} ÷ ${CUBE_V.toFixed(1)} = ${PINE.density.toFixed(2)} g cm⁻³.`,
    },
  },
  {
    id: "cut",
    title: "Nail or block?",
    question: "An iron nail and a 1 kg block of iron: which has the higher density?",
    options: [
      { id: "block", label: "The block: it has much more mass" },
      { id: "nail", label: "The nail: it's small and compact" },
      { id: "same", label: "Neither: they have the same density" },
    ],
    correct: "same",
    actLabel: "Cut the block down to a nail",
    watching: "Cutting and weighing…",
    runMs: 4000,
    explanation: {
      see: "Each cut lowers the balance reading and the volume together.",
      particles: "Every piece is the same iron: the same atoms, packed the same way. Taking some away doesn't change how tightly the rest are packed.",
      symbols: `m ÷ V = ${IRON.density.toFixed(2)} g cm⁻³ every time. Density is intensive: it doesn't depend on how much you have. Mass and volume are extensive: they do.`,
    },
  },
  {
    id: "zero",
    title: "Is 0 °C nothing?",
    question: "Ice at 0 °C. Is that \"no heat at all\", with the molecules completely still?",
    options: [
      { id: "yes", label: "Yes: zero means none" },
      { id: "no", label: "No: the molecules are still moving" },
      { id: "half", label: "They stop moving but still have heat" },
    ],
    correct: "no",
    actLabel: "Cool it to 0 °C",
    watching: "Cooling…",
    runMs: 2500,
    explanation: {
      see: `The Celsius zero is just where water freezes. On the Kelvin scale the same temperature is ${celsiusToKelvin(ICE_C).toFixed(2)} K, a long way above the true bottom.`,
      particles: "The molecules in ice still vibrate about their places in the lattice. They would only stop (as far as they ever can) at absolute zero.",
      symbols: `K = °C + 273.15, so 0 °C = 273.15 K; °F = (9/5)°C + 32, so 0 °C = 32 °F. Absolute zero is 0 K = ${ABSOLUTE_ZERO_C} °C. Kelvin temperatures are never negative.`,
    },
  },
  {
    id: "properties",
    title: "Physical or chemical?",
    question: "Sort each property: is it physical (measured without changing the substance) or chemical (seen only when it changes into something new)?",
    actLabel: "Test each one",
    watching: "Testing…",
    runMs: 2000,
    explanation: {
      see: "Colour, density and melting point are observed with the substance unchanged. Burning methane and dissolving magnesium in acid leave different substances behind.",
      particles: "In a physical test the same molecules (or atoms) are there afterwards. In a chemical one the atoms have regrouped into new substances.",
      symbols: "CH₄ + 2O₂ → CO₂ + 2H₂O and Mg + 2HCl → MgCl₂ + H₂: chemical properties are described by equations.",
    },
  },
];

export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    id: "body",
    format: "Numerical",
    prompt: ["Normal body temperature is 37 °C. What is it in kelvin and in Fahrenheit?"],
    options: [
      { id: "a", label: `${celsiusToKelvin(37).toFixed(2)} K; ${celsiusToFahrenheit(37).toFixed(1)} °F` },
      { id: "b", label: `${(37 - 273.15).toFixed(2)} K; ${celsiusToFahrenheit(37).toFixed(1)} °F` },
      { id: "c", label: `${celsiusToKelvin(37).toFixed(2)} K; ${(37 * 1.8).toFixed(1)} °F` },
      { id: "d", label: `${celsiusToKelvin(37).toFixed(2)} K; ${((37 - 32) * (5 / 9)).toFixed(1)} °F` },
    ],
    correct: "a",
    explanation: `K = 37 + 273.15 = ${celsiusToKelvin(37).toFixed(2)} K; °F = (9/5) × 37 + 32 = ${celsiusToFahrenheit(37).toFixed(1)} °F. Forgetting the +32 gives ${(37 * 1.8).toFixed(1)}.`,
  },
  {
    id: "stone",
    format: "Numerical",
    prompt: [`A stone weighs ${STONE.massG.toFixed(1)} g. Lowered into a measuring cylinder, it raises the water from ${STONE.before.toFixed(1)} mL to ${STONE.after.toFixed(1)} mL. Its density is:`],
    options: [
      { id: "a", label: `${(STONE.massG / STONE.after).toFixed(2)} g mL⁻¹` },
      { id: "b", label: `${STONE_D.toFixed(2)} g mL⁻¹` },
      { id: "c", label: `${(STONE.massG / STONE.before).toFixed(2)} g mL⁻¹` },
      { id: "d", label: `${(1 / STONE_D).toFixed(3)} g mL⁻¹` },
    ],
    correct: "b",
    explanation: `The stone's volume is the rise: ${STONE.after.toFixed(1)} − ${STONE.before.toFixed(1)} = ${displacementVolume(STONE.before, STONE.after).toFixed(1)} mL, so d = ${STONE.massG.toFixed(1)} ÷ ${displacementVolume(STONE.before, STONE.after).toFixed(1)} = ${STONE_D.toFixed(2)} g mL⁻¹. Dividing by the final reading counts the water too.`,
  },
  {
    id: "moon",
    format: "MCQ",
    prompt: ["An astronaut flies from the Earth to the Moon. Which changes?"],
    options: [
      { id: "a", label: "Her mass and her weight" },
      { id: "b", label: "Her weight, but not her mass" },
      { id: "c", label: "Her mass, but not her weight" },
      { id: "d", label: "Neither" },
    ],
    correct: "b",
    explanation: `Mass is the amount of matter (kg); weight is the pull of gravity on it (N). ${ASTRONAUT_KG} kg stays ${ASTRONAUT_KG} kg, but her weight falls from about ${(ASTRONAUT_KG * G_EARTH).toFixed(0)} N to about ${(ASTRONAUT_KG * G_MOON).toFixed(0)} N.`,
  },
  {
    id: "intensive",
    format: "MCQ",
    prompt: ["Which of these is an intensive property (doesn't depend on the amount)?"],
    options: [
      { id: "a", label: "Mass" },
      { id: "b", label: "Volume" },
      { id: "c", label: "Density" },
      { id: "d", label: "Length" },
    ],
    correct: "c",
    explanation: "Density (like temperature and melting point) is the same for a nail and a block. Mass, volume and length grow with the amount: extensive.",
  },
  {
    id: "ar",
    format: "Assertion–Reason",
    prompt: ["Assertion (A): A temperature on the Kelvin scale can never be negative.", "Reason (R): 0 K, absolute zero, is the lowest temperature possible."],
    options: ASSERTION_REASON_OPTIONS,
    correct: "a",
    explanation: "Both true, and R explains A: the Kelvin scale starts at the bottom, so there's nothing below it. Celsius starts at water's freezing point, so it goes negative.",
  },
];

export type LessonStep =
  | { kind: "observe"; title: string }
  | { kind: "predict"; title: string; round: Round }
  | { kind: "pattern"; title: string }
  | { kind: "check"; title: string }
  | { kind: "explore"; title: string };

export const LESSON_STEPS: LessonStep[] = [
  { kind: "observe", title: "The instruments" },
  ...ROUNDS.map((round): LessonStep => ({ kind: "predict", title: round.title, round })),
  { kind: "pattern", title: "Units and properties" },
  { kind: "check", title: "Check yourself" },
  { kind: "explore", title: "Free bench" },
];

/** NCERT Table 1.1: the seven SI base quantities. */
export const SI_BASE = [
  { quantity: "Length", symbol: "l", unit: "metre", unitSymbol: "m" },
  { quantity: "Mass", symbol: "m", unit: "kilogram", unitSymbol: "kg" },
  { quantity: "Time", symbol: "t", unit: "second", unitSymbol: "s" },
  { quantity: "Electric current", symbol: "I", unit: "ampere", unitSymbol: "A" },
  { quantity: "Thermodynamic temperature", symbol: "T", unit: "kelvin", unitSymbol: "K" },
  { quantity: "Amount of substance", symbol: "n", unit: "mole", unitSymbol: "mol" },
  { quantity: "Luminous intensity", symbol: "Iᵥ", unit: "candela", unitSymbol: "cd" },
];

export const INSTRUMENTS = [
  { id: "balance", name: "Balance", quantity: "Mass", si: "kilogram, kg", lab: "gram, g (1 g = 10⁻³ kg)", reading: "a dry 50 mL beaker: 31.274 g" },
  { id: "cylinder", name: "Measuring cylinder", quantity: "Volume", si: "cubic metre, m³", lab: "millilitre, mL = cm³ (1 mL = 10⁻⁶ m³)", reading: "water: 25.0 mL, read at the bottom of the meniscus" },
  { id: "thermometer", name: "Thermometer", quantity: "Temperature", si: "kelvin, K", lab: "degree Celsius, °C (K = °C + 273.15)", reading: `the room: ${ROOM_C.toFixed(1)} °C = ${celsiusToKelvin(ROOM_C).toFixed(2)} K` },
] as const;

export const BEAKER_G = 31.274;

/** Free-bench objects, named without giving away the material: each is a material and a volume; the mass follows from the density. */
export const BENCH_OBJECTS = [
  { id: "bolt", name: "Bolt", material: "iron", volumeCm3: 5.0 },
  { id: "slug", name: "Slug", material: "copper", volumeCm3: 4.0 },
  { id: "block", name: "Block", material: "aluminium", volumeCm3: 10.0 },
  { id: "marble", name: "Marble", material: "glass", volumeCm3: 6.0 },
  { id: "sinker", name: "Sinker", material: "lead", volumeCm3: 2.0 },
] as const;
export const BENCH_WATER_ML = 25.0;
