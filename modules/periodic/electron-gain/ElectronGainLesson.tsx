"use client";

import { useEffect, useState } from "react";
import { ELECTRON_GAIN_KJ } from "@/chem-data/electronGain";
import { NCERT_PAULING, PAULING } from "@/chem-data/electronegativity";
import { COVALENT_RADIUS_PM, IONIC_RADIUS_PM } from "@/chem-data/radii";
import { COLOUR, GRID, HALOGENS, NAMES, SILVER, displacement, type Halogen } from "@/chem-engine/reactions/halogens";
import { boxDiagram, configure } from "@/chem-engine/structure/configuration";
import { GainBars, CycleChart, type GainItem } from "@/components/chem/GainBars";
import { HalogenLens } from "@/components/chem/HalogenLens";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { PeriodicHeatMap } from "@/components/chem/PeriodicHeatMap";
import { ScaleRow } from "@/components/chem/ScaleRow";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { PRACTICAL_ACCENT } from "@/constants/theme";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../ionisation/Scenes";
import { CHECK_QUESTIONS, CYCLES, GROUP_17, LESSON_STEPS, PERIOD_2, UNKNOWNS, fmtGain, g } from "./lessonScript";
import { BondPolarity, ScalesTable } from "./Scenes";

type Stage = "idle" | "running" | "done";

const ion = (x: string) => IONIC_RADIUS_PM.find((i) => i.symbol === x && i.charge === -1)?.pm ?? 180;
const eqText = (eq: string) => eq.replace(/(\d)([+-])/g, "$1$2").replace(/([A-Za-z])2/g, "$1₂").replace(/([A-Za-z])-/g, "$1⁻").replace(/([A-Za-z])\+/g, "$1⁺").replace("->", "→");

/** One displacement tube at time t (0–1): halogen added, then reaction, then the hexane layer separates. */
function displacementTube(x: Halogen, y: Halogen, t: number): Tube {
  const d = displacement(x, y);
  const water = t <= 0 ? null : t < 0.35 || !d.reacts ? COLOUR[x].water : COLOUR[d.free].water;
  const hexane = t < 0.7 ? undefined : x === "F" ? undefined : COLOUR[d.free].hexane;
  return { label: `${NAMES[y].salt}`, sub: undefined, water, hexane, demoOnly: x === "F" };
}

const gainItems = (symbols: string[], highlight: string[] = []): GainItem[] => symbols.map((s) => ({ label: s, value: g(s), estimate: ELECTRON_GAIN_KJ[s].source === "estimate", highlight: highlight.includes(s) }));
const GAIN_MAP = Object.fromEntries(Object.entries(ELECTRON_GAIN_KJ).filter(([, v]) => v.value !== undefined && v.source !== "estimate").map(([s, v]) => [s, v.value as number]));

/** Lesson 3.5 — Taking an electron on; sharing it. */
export function ElectronGainLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"water" | "hexane">("water");
  const [seen, setSeen] = useState<Set<string>>(new Set(["water"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"grid" | "silver" | "maps">("grid");
  const [benchX, setBenchX] = useState<Halogen>("Cl");
  const [benchY, setBenchY] = useState<Halogen>("I");
  const [unknown, setUnknown] = useState("A");
  const [silverSteps, setSilverSteps] = useState<("agno3" | "dilute" | "conc")[]>([]);
  const [guess, setGuess] = useState<Halogen | null>(null);
  const [mapKind, setMapKind] = useState<"gain" | "en">("gain");
  const [bondA, setBondA] = useState("H");
  const [bondB, setBondB] = useState("Cl");
  const bench = useRun(3200);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / round.runMs));
      setProgress(t);
      if (t < 1) frame = requestAnimationFrame(loop);
      else setStage("done");
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";
  const prog = stage === "idle" ? 0 : stage === "done" ? 1 : progress;
  const acted = stage !== "idle";
  const done = stage === "done";

  let canNext = false;
  if (step.kind === "observe") canNext = seen.size === 2;
  else if (round) canNext = done;
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = () => {
    setProgress(0);
    setStage("running");
    pulse();
  };
  const next = () => {
    setStage("idle");
    setStepIndex((i) => i + 1);
    pulse();
  };
  const restart = () => {
    setStepIndex(0);
    setView("water");
    setSeen(new Set(["water"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const lens = (x: Halogen, y: Halogen, p: number) => <HalogenLens x={x} y={y} reacts={displacement(x, y).reacts} progress={p} xAtomPm={COVALENT_RADIUS_PM[x]} xIonPm={ion(x)} yAtomPm={COVALENT_RADIUS_PM[y]} yIonPm={ion(y)} />;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Who takes electrons from whom";

  if (step.kind === "observe") {
    const tubes: Tube[] =
      view === "water"
        ? [...GRID.map((x) => ({ label: `${x}₂`, sub: "in water", water: COLOUR[x].water })), ...GRID.map((y) => ({ label: NAMES[y].salt, sub: "solution", water: null }))]
        : GRID.map((x) => ({ label: `${x}₂`, sub: "shaken with hexane", water: null, hexane: COLOUR[x].hexane }));
    see = <TestTubes tubes={tubes} cols={view === "water" ? 6 : 3} caption={view === "water" ? "The reagents" : "Each halogen dissolves in the hexane layer on top, showing its own colour"} />;
    seeSub = view === "water" ? "Halogens in water, and halide solutions" : "The halogens in hexane";
    particles = <p className="text-sm text-foreground-muted">Halide ions (Cl⁻, Br⁻, I⁻) are colourless. Free halogen molecules (Cl₂, Br₂, I₂) are coloured, and they dissolve far better in hexane than in water. So the hexane layer shows which halogen is free at the end.</p>;
    particlesSub = "Why the hexane layer helps";
    symbols = <WorkingLines lines={GRID.map((x) => ({ text: `${x}₂: ${COLOUR[x].waterName} in water, ${COLOUR[x].hexaneName} in hexane` }))} />;
  } else if (round?.id === "grid") {
    const tubes = GRID.flatMap((y) => GRID.map((x) => ({ ...displacementTube(x, y, prog), label: "" })));
    see = <TestTubes tubes={tubes} cols={3} colLabels={GRID.map((x) => `${x}₂ added`)} rowLabels={GRID.map((y) => NAMES[y].salt)} caption={done ? "Read the hexane (top) layer" : acted ? "Adding, shaking…" : "Nine tubes, ready"} />;
    seeSub = "The displacement grid";
    particles = lens("Cl", "Br", prog);
    symbols = <WorkingLines lines={done ? GRID.flatMap((x) => GRID.map((y) => displacement(x, y))).filter((d) => d.reacts).map((d) => ({ text: eqText(d.equation!), strong: true })) : [{ text: "X₂ + 2Y⁻ → 2X⁻ + Y₂, if X pulls harder than Y holds" }]} />;
  } else if (round?.id === "sign") {
    see = <GainBars items={acted ? gainItems(["Cl"], ["Cl"]) : [{ label: "Cl", value: 0 }]} title="Cl(g) + e⁻ → Cl⁻(g)" />;
    seeSub = "An isolated gaseous atom";
    particles = <OrbitalBoxes order={["3s", "3p"]} boxes={boxDiagram(configure(acted ? 18 : 17))} title={acted ? "Cl⁻: 3p full" : "Cl: one gap in 3p"} highlight={acted ? ["3p"] : []} />;
    particlesSub = "Where the electron goes";
    symbols = <WorkingLines lines={done ? [{ text: "Δ_egH(Cl) = −349 kJ mol⁻¹ (released)", strong: true }, { text: "electron affinity (other books) = +349 kJ mol⁻¹: the same, opposite sign", muted: true }] : [{ text: "Δ_egH: the enthalpy change for X(g) + e⁻ → X⁻(g)" }]} />;
  } else if (round?.id === "row") {
    const n = done ? 8 : acted ? Math.max(1, Math.ceil(prog * 8)) : 0;
    see = <GainBars items={gainItems(PERIOD_2, done ? ["Be", "N", "Ne"] : [])} shown={n} title="Δ_egH across period 2" />;
    particles = (
      <div className="flex flex-wrap items-end justify-center gap-4">
        <OrbitalBoxes order={["2s", "2p"]} boxes={boxDiagram(configure(4))} title="Be: new electron → empty 2p" highlight={done ? ["2p"] : []} />
        <OrbitalBoxes order={["2s", "2p"]} boxes={boxDiagram(configure(7))} title="N: would have to pair" highlight={done ? ["2p"] : []} />
      </div>
    );
    particlesSub = "Why some atoms refuse";
    symbols = <WorkingLines lines={PERIOD_2.slice(0, n).map((s) => ({ text: `${s}: ${g(s) === null ? "positive (no stable anion)" : `${fmtGain(g(s))} kJ mol⁻¹${ELECTRON_GAIN_KJ[s].source === "estimate" ? " (estimate)" : ""}`}`, strong: done && ["Be", "N", "Ne"].includes(s) }))} />;
  } else if (round?.id === "fcl") {
    see = <GainBars items={gainItems(acted ? ["O", "S", "Se", "F", "Cl", "Br", "I"] : ["F", "Cl"], done ? ["F", "Cl", "O", "S"] : [])} title={acted ? "Groups 16 and 17" : "Fluorine and chlorine"} />;
    particles = <ScaleRow items={[{ label: "F", pm: COVALENT_RADIUS_PM.F, kind: "covalent" }, { label: "Cl", pm: COVALENT_RADIUS_PM.Cl, kind: "covalent" }]} caption="Fluorine's outer shell is tiny: seven electrons crowded into it" maxPm={140} />;
    particlesSub = "Room for one more?";
    symbols = <WorkingLines lines={[{ text: `F ${fmtGain(g("F"))}, Cl ${fmtGain(g("Cl"))} kJ mol⁻¹ (NCERT)`, strong: done }, ...(done ? [{ text: `O ${fmtGain(g("O"))}, S ${fmtGain(g("S"))}: the same second-period exception` }] : [])]} />;
  } else if (round?.id === "second") {
    see = <GainBars items={[{ label: "O → O⁻", value: g("O") }, ...(acted ? [{ label: "O⁻ → O²⁻", value: null, highlight: true }] : [])]} title="Adding electrons to oxygen, one at a time" />;
    particles = <p className="text-sm">{acted ? "The second electron is pushed onto an ion that is already negative: it is repelled, and energy must be put in." : "O⁻ already carries a negative charge…"}</p>;
    particlesSub = "Repulsion";
    symbols = <WorkingLines lines={[{ text: `O(g) + e⁻ → O⁻(g): ${fmtGain(g("O"))} kJ mol⁻¹` }, ...(done ? [{ text: "O⁻(g) + e⁻ → O²⁻(g): large and positive", strong: true }, { text: "O²⁻ exists in solids (MgO) because the lattice energy pays: Unit 5", muted: true }] : [])]} />;
  } else if (round?.id === "fluorine") {
    see = <TestTubes tubes={GRID.map((y) => displacementTube("F", y, prog))} cols={3} colLabels={GRID.map((y) => NAMES[y].salt)} caption="Fluorine bubbled through halide solutions: shown as an animation, never done in a school lab" />;
    seeSub = "Fluorine against Cl⁻, Br⁻ and I⁻";
    particles = done ? <CycleChart cycles={CYCLES} /> : lens("F", "Cl", prog);
    particlesSub = done ? "The whole energy cycle, per ion" : "Fluorine takes chloride's electrons";
    symbols = <WorkingLines lines={[{ text: "F₂ + 2Cl⁻ → 2F⁻ + Cl₂" }, ...(done ? [{ text: `cycle total: F ${fmtGain(CYCLES[0].total)}, Cl ${fmtGain(CYCLES[1].total)} kJ mol⁻¹`, strong: true }, { text: "Δ_egH alone favours Cl; bond breaking and hydration favour F", muted: true }] : [])]} />;
  } else if (round?.id === "en") {
    see = <BondPolarity a="H" b="Cl" enA={acted ? NCERT_PAULING.H : 0} enB={acted ? NCERT_PAULING.Cl : 0} scale="NCERT (Pauling)" />;
    seeSub = "The H–Cl bond";
    particles = done ? <ScalesTable symbols={["C", "N", "O", "F"]} /> : <p className="text-sm text-foreground-muted">How would we put a number on a pull inside a molecule?</p>;
    particlesSub = "Three scales, one ranking";
    symbols = <WorkingLines lines={[{ text: `ΔEN(H, Cl) = ${NCERT_PAULING.Cl.toFixed(1)} − ${NCERT_PAULING.H.toFixed(1)} = ${(NCERT_PAULING.Cl - NCERT_PAULING.H).toFixed(1)}`, strong: done }, ...(done ? [{ text: "electronegativity: no unit; a tendency in a molecule", muted: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "grid") {
      const d = displacement(benchX, benchY);
      see = <TestTubes tubes={[displacementTube(benchX, benchY, bench.t)]} cols={1} caption={`${benchX}₂ added to ${NAMES[benchY].salt}`} />;
      seeSub = d.demoOnly ? "Animation only: never done in a school lab" : "Your tube";
      particles = lens(benchX, benchY, bench.t);
      symbols = <WorkingLines lines={[{ text: d.reacts ? eqText(d.equation!) : `no reaction: ${benchX}₂ can't take electrons from ${benchY}⁻`, strong: true }, { text: `hexane: ${d.demoOnly ? "—" : COLOUR[d.free].hexaneName} (free ${NAMES[d.free].element})`, muted: true }]} />;
    } else if (benchMode === "silver") {
      const u = UNKNOWNS.find((x) => x.id === unknown)!;
      const t = SILVER[u.halide];
      const added = silverSteps.includes("agno3");
      const dissolved = (silverSteps.includes("dilute") && t.dilute) || (silverSteps.includes("conc") && t.concentrated);
      see = <TestTubes tubes={[{ label: `Unknown ${u.id}`, water: null, precipitate: added && t.precipitate ? t.colour : undefined, precipitateAmount: dissolved ? 0 : 1 }]} cols={1} caption={!added ? "Add silver nitrate first (acidified with dilute HNO₃)" : !t.precipitate ? "No precipitate" : dissolved ? "The precipitate dissolved" : `A ${t.colourName} precipitate`} />;
      seeSub = `Unknown ${u.id}`;
      particles = <p className="text-sm text-foreground-muted">Ag⁺ + X⁻ → AgX(s). Silver chloride, bromide and iodide are insoluble, and their colours and behaviour in ammonia tell them apart.</p>;
      particlesSub = "Practical F: tests for anions";
      symbols = <WorkingLines lines={[...silverSteps.map((s) => ({ text: s === "agno3" ? `+ AgNO₃: ${t.precipitate ? `${t.colourName} precipitate` : "no precipitate"}` : s === "dilute" ? `+ dilute NH₃: ${t.precipitate ? (t.dilute ? "dissolves" : "does not dissolve") : "—"}` : `+ conc. NH₃: ${t.precipitate ? (t.concentrated ? "dissolves" : "does not dissolve") : "—"}` })), ...(guess ? [{ text: guess === u.halide ? `✓ ${NAMES[u.halide].halide}: ${eqText(t.equation ?? "")}` : `✗ not ${NAMES[guess].halide}; look again at the colour and the ammonia test`, strong: true }] : [])]} />;
    } else {
      see =
        mapKind === "gain" ? (
          <PeriodicHeatMap values={Object.fromEntries(Object.entries(GAIN_MAP).map(([s, v]) => [s, -v]))} unit="kJ mol⁻¹ released" label="Energy released on gaining an electron (−Δ_egH); blanks: positive or no value" />
        ) : (
          <PeriodicHeatMap values={PAULING} unit="(Pauling)" label="Electronegativity (revised Pauling)" />
        );
      seeSub = mapKind === "gain" ? "Electron gain" : "Electronegativity";
      particles = <BondPolarity a={bondA} b={bondB} enA={PAULING[bondA]} enB={PAULING[bondB]} />;
      particlesSub = "Bond polarity preview (Unit 4)";
      symbols = <WorkingLines lines={[{ text: `ΔEN(${bondA}, ${bondB}) = ${Math.abs(PAULING[bondB] - PAULING[bondA]).toFixed(2)}`, strong: true }, { text: "the bigger ΔEN, the more polar the bond", muted: true }]} />;
    }
  } else {
    see = <GainBars items={gainItems(["Li", "Be", "B", "C", "N", "O", "F", "Ne", "Cl", "Br", "I"], ["F", "Cl"])} title="Δ_egH, period 2 and group 17" />;
    seeSub = "The data";
    particles = <ScalesTable symbols={GROUP_17} />;
    particlesSub = "Electronegativity down group 17";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "Δ_egH: more negative across a period, less negative down a group" }, { text: "exceptions: Be, N, noble gases ≥ 0; Cl < F; S < O", strong: true }, { text: "oxidising power in water: F₂ > Cl₂ > Br₂ > I₂" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Before the experiment, learn to read it. Look at the halogens in water, then shaken with hexane (an organic solvent that floats on water).</p>
          <div className="flex gap-2">
            {(
              [
                ["water", "In water"],
                ["hexane", "In hexane"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  setSeen((s) => new Set(s).add(v));
                  pulse();
                }}
                className={pill(view === v)}
              >
                {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && (
            <LevelLines
              levels={{
                see: "Bromine colours hexane orange-red and iodine colours it violet; chlorine barely colours it.",
                particles: "Only free halogen molecules are coloured; halide ions are colourless.",
                symbols: "So the top layer tells us which X₂ is present when the shaking stops.",
              }}
            />
          )}
        </>
      )}

      {round && (
        <PredictionCard
          question={round.question}
          options={round.options}
          correct={round.correct}
          chosen={predictions[round.id]}
          onChoose={(id) => setPredictions((pr) => ({ ...pr, [round.id]: id }))}
          phase={phase}
          action={
            <button type="button" onClick={act} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
              {round.actLabel}
            </button>
          }
          watching={round.watching}
          explanation={round.explanation}
        />
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={<p>Electron gain across period 2 and down group 17 is on the left; electronegativity on three scales in the middle. What are the rules, and where do they break?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Electron gain and electronegativity">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Δ_egH</strong> is the enthalpy change for X(g) + e⁻ → X⁻(g): negative when energy is released. (Electron affinity has the opposite sign.)
              </li>
              <li>Broadly more negative across a period and less negative down a group.</li>
              <li>
                <strong>Breaks:</strong> Be, N and the noble gases (positive or near zero: subshell effects); Cl more negative than F, and S than O (a crowded second-period shell). Second electron gains are always positive.
              </li>
              <li>
                <strong>In water</strong> the reactions decide: F₂ &gt; Cl₂ &gt; Br₂ &gt; I₂ as oxidising agents, because bond breaking and hydration count too.
              </li>
              <li>
                <strong>Electronegativity</strong>: a unitless scale for an atom&apos;s pull on a shared pair. It rises across a period and falls down a group, and three different constructions agree on the order.
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["grid", "Displacement"],
                ["silver", "Silver nitrate test"],
                ["maps", "Data maps"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={benchMode === m}
                onClick={() => {
                  setBenchMode(m);
                  pulse();
                }}
                className={`rounded-full border px-3 py-1 text-xs ${benchMode === m ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {benchMode === "grid" && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Halogen">
                <span className="text-xs text-foreground-muted">Add</span>
                {HALOGENS.map((x) => (
                  <button key={x} type="button" aria-pressed={benchX === x} onClick={() => setBenchX(x)} className={pill(benchX === x)}>
                    {x}₂{x === "F" ? " ⚠" : ""}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Halide">
                <span className="text-xs text-foreground-muted">to</span>
                {GRID.map((y) => (
                  <button key={y} type="button" aria-pressed={benchY === y} onClick={() => setBenchY(y)} className={pill(benchY === y)}>
                    {NAMES[y].salt}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={bench.running}
                  onClick={() => {
                    bench.start();
                    pulse();
                  }}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
                >
                  Add and shake
                </button>
              </div>
            </div>
          )}
          {benchMode === "silver" && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Unknown">
                {UNKNOWNS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    aria-pressed={unknown === u.id}
                    onClick={() => {
                      setUnknown(u.id);
                      setSilverSteps([]);
                      setGuess(null);
                    }}
                    className={pill(unknown === u.id)}
                  >
                    Unknown {u.id}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["agno3", "Add AgNO₃"],
                    ["dilute", "Add dilute NH₃"],
                    ["conc", "Add conc. NH₃"],
                  ] as const
                ).map(([s, label]) => (
                  <button key={s} type="button" disabled={silverSteps.includes(s) || (s !== "agno3" && !silverSteps.includes("agno3"))} onClick={() => setSilverSteps((x) => [...x, s])} className={`${pill(false)} disabled:opacity-40`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Identify">
                <span className="text-xs text-foreground-muted">It contains</span>
                {(["Cl", "Br", "I"] as Halogen[]).map((h) => (
                  <button key={h} type="button" aria-pressed={guess === h} onClick={() => setGuess(h)} className={pill(guess === h)}>
                    {h}⁻
                  </button>
                ))}
              </div>
            </div>
          )}
          {benchMode === "maps" && (
            <div className="space-y-2 text-sm">
              <div className="flex gap-1.5" role="group" aria-label="Map">
                <button type="button" aria-pressed={mapKind === "gain"} onClick={() => setMapKind("gain")} className={pill(mapKind === "gain")}>
                  Electron gain
                </button>
                <button type="button" aria-pressed={mapKind === "en"} onClick={() => setMapKind("en")} className={pill(mapKind === "en")}>
                  Electronegativity
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs text-foreground-muted" htmlFor="bond-a">
                  Bond
                </label>
                {[
                  ["bond-a", bondA, setBondA],
                  ["bond-b", bondB, setBondB],
                ].map(([id, v, set]) => (
                  <select key={id as string} id={id as string} aria-label={id === "bond-a" ? "First atom" : "Second atom"} value={v as string} onChange={(e) => (set as (x: string) => void)(e.target.value)} className="rounded border border-panel-border bg-background px-2 py-1 text-sm">
                    {Object.keys(PAULING).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.5" }]}
      title="Taking an electron on; sharing it"
      chips={[{ label: "Syllabus · Unit 3: “electron gain enthalpy, electronegativity”" }, { label: "Practical F · tests for halide ions", colour: PRACTICAL_ACCENT }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Equations and energies" }}
      pulseKey={pulseKey}
    />
  );
}
