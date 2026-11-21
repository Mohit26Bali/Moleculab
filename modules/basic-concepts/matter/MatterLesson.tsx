"use client";

import { useEffect, useState } from "react";
import { parseFormula } from "@/chem-engine/basic-concepts/formula";
import { ETHANOL_HEATING, WATER_HEATING, classify, heatingCurve, stateAtHeat, type HeatingData, type HeatingState, type MatterClass } from "@/chem-engine/basic-concepts/matter";
import { SAMPLES, particleCounts, sample, type Sample } from "@/chem-data/samples";
import { MatterLens, type Arrangement } from "@/components/chem/MatterLens";
import { ReactionLens } from "@/components/chem/ReactionLens";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../concentration/Scenes";
import {
  BOIL_RUN,
  CHECK_QUESTIONS,
  CURVE,
  EXPANSION,
  ICE_CM3_PER_G,
  JARS,
  JAR_SYMBOLS,
  LESSON_STEPS,
  LIQUID_100_ML,
  MELT_RUN,
  M_WATER,
  SPACING_FACTOR,
  STEAM_L,
  SUBMERGED,
  WATER_CM3_PER_G,
} from "./lessonScript";
import { AirComposition, BeakerSee, ElectrolysisSee, CLASS_COLOUR, ClassificationTree, FloatSee, HeatingCurveChart, JarsSee, VolumeCubes } from "./Scenes";

type Stage = "idle" | "running" | "done";
const RULER = "one H₂O molecule, about 0.3 nm";
const CLASSES: MatterClass[] = ["element", "compound", "homogeneous mixture", "heterogeneous mixture"];
const BENCH_SUBSTANCES: { data: HeatingData; from: number; to: number }[] = [
  { data: WATER_HEATING, from: -20, to: 120 },
  { data: ETHANOL_HEATING, from: -130, to: 100 },
];

function arrangementFor(s: HeatingState, open: boolean): Arrangement {
  if (s.phase === "solid" || (s.phase === "melting" && s.fraction < 0.5)) return open ? "open-lattice" : "lattice";
  if (s.phase === "gas" || (s.phase === "boiling" && s.fraction >= 0.5)) return "gas";
  return "liquid";
}

function sampleArrangement(s: Sample): Arrangement {
  return s.arrangement;
}

function SampleLens({ s, caption }: { s: Sample; caption?: React.ReactNode }) {
  return <MatterLens key={s.id} species={particleCounts(s, s.arrangement === "gas" ? 21 : 30)} arrangement={sampleArrangement(s)} caption={caption ?? s.note} label={`Particles in ${s.name}`} />;
}

/** Lesson 1.1 — What matter is made of. */
export function MatterLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [jar, setJar] = useState<string>("copper");
  const [visited, setVisited] = useState<Set<string>>(new Set(["copper"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"classify" | "heat">("classify");
  const [benchSample, setBenchSample] = useState("saltwater");
  const [guess, setGuess] = useState<MatterClass | null>(null);
  const [benchSubstance, setBenchSubstance] = useState(0);
  const [benchQ, setBenchQ] = useState(0);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / round.runMs));
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(loop);
      else setStage("done");
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";
  const p = stage === "idle" ? 0 : stage === "done" ? 1 : progress;

  let canNext = false;
  if (step.kind === "observe") canNext = JARS.every((j) => visited.has(j));
  else if (round) canNext = stage === "done";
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
    setJar("copper");
    setVisited(new Set(["copper"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
    setGuess(null);
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Zoomed in about a billion times";

  if (step.kind === "observe") {
    const s = sample(jar);
    see = (
      <JarsSee
        samples={JARS.map(sample)}
        selected={jar}
        visited={visited}
        onSelect={(id) => {
          setJar(id);
          setVisited((v) => new Set(v).add(id));
          pulse();
        }}
      />
    );
    particles = <SampleLens s={s} />;
    particlesSub = `Inside the ${s.name.toLowerCase()}`;
    const sym = JAR_SYMBOLS[jar as (typeof JARS)[number]];
    symbols = <WorkingLines lines={[{ text: sym.formula, strong: true }, { text: sym.says, muted: true }]} />;
  } else if (round?.id === "melt") {
    const q = MELT_RUN.from + p * (MELT_RUN.to - MELT_RUN.from);
    const st = stateAtHeat(CURVE, q);
    see = <BeakerSee state={st} heating={stage === "running"} />;
    seeSub = "10 g of ice at 0 °C on a hot plate";
    particles = <MatterLens species={[{ formula: "H2O", count: 24 }]} arrangement={arrangementFor(st, true)} ruler={RULER} label="Water molecules" caption="The size bar is one molecule: it never changes" />;
    symbols = (
      <>
        <HeatingCurveChart curve={CURVE} q={q} name="water" />
        <p className="text-center font-mono text-sm">{st.phase === "solid" || st.phase === "melting" ? "H₂O(s) → H₂O(l)" : "H₂O(l), warming"}</p>
      </>
    );
  } else if (round?.id === "boil") {
    const q = BOIL_RUN.from + p * (BOIL_RUN.to - BOIL_RUN.from);
    const st = stateAtHeat(CURVE, q);
    const gas = p > 0.4;
    see = (
      <div className="grid grid-cols-2 items-end gap-2">
        <BeakerSee state={st} heating={stage === "running"} />
        <VolumeCubes liquidML={LIQUID_100_ML} steamL={STEAM_L} done={stage === "done"} />
      </div>
    );
    particles = (
      <MatterLens
        species={[{ formula: "H2O", count: 16 }]}
        arrangement={gas ? "gas" : "liquid"}
        zoom={gas ? 0.45 : 1}
        ruler={RULER}
        label="Water molecules boiling"
        caption={gas ? `Zoomed out so some stay in view; really about ${SPACING_FACTOR.toFixed(0)}× further apart` : "Liquid water at 100 °C"}
      />
    );
    symbols = (
      <>
        <HeatingCurveChart curve={CURVE} q={q} name="water" />
        {stage === "done" && (
          <WorkingLines
            lines={[
              { text: `n = 1 ÷ ${M_WATER.toFixed(3)} = ${(1 / M_WATER).toFixed(4)} mol` },
              { text: `V = nRT/p = ${STEAM_L.toFixed(2)} L (373 K, 1 atm)`, strong: true },
              { text: `${(STEAM_L * 1000).toFixed(0)} mL ÷ ${LIQUID_100_ML.toFixed(2)} mL ≈ ${EXPANSION.toFixed(0)}×`, strong: true },
            ]}
          />
        )}
      </>
    );
  } else if (round?.id === "ice") {
    see = <FloatSee dropped={stage !== "idle"} submerged={SUBMERGED} />;
    seeSub = "An ice cube and a glass of water, both at 0 °C";
    particles = (
      <div className="grid grid-cols-2 gap-2">
        <MatterLens species={[{ formula: "H2O", count: 20 }]} arrangement="open-lattice" label="Ice: an open lattice" caption="Ice" />
        <MatterLens species={[{ formula: "H2O", count: 20 }]} arrangement="liquid" label="Liquid water" caption="Liquid water" />
      </div>
    );
    particlesSub = "The same 20 molecules each: how much room?";
    symbols = (
      <WorkingLines
        lines={[
          { text: `ice:   1 g takes ${ICE_CM3_PER_G.toFixed(3)} cm³` },
          { text: `water: 1 g takes ${WATER_CM3_PER_G.toFixed(3)} cm³` },
          ...(stage !== "idle" ? [{ text: `Ice takes ${((ICE_CM3_PER_G / WATER_CM3_PER_G - 1) * 100).toFixed(0)} % more room, so it floats.`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "air") {
    const air = sample("air");
    see = (
      <div className="flex w-full flex-col items-center gap-3">
        <JarsSee samples={[air]} selected="air" />
        <AirComposition shown={stage !== "idle"} />
      </div>
    );
    particles = stage === "idle" ? <p className="text-sm text-foreground-muted">Zoom in to see.</p> : <SampleLens s={air} />;
    symbols = (
      <WorkingLines
        lines={[
          { text: "Air: N₂ + O₂ + Ar + CO₂ + …" },
          ...(stage !== "idle"
            ? [
                { text: "several substances, not bonded together, in no fixed ratio → a mixture", strong: true },
                { text: "Fractional distillation of liquid air separates them by boiling point.", muted: true },
              ]
            : []),
        ]}
      />
    );
  } else if (round?.id === "split") {
    const done = stage !== "idle";
    see = (
      <div className="grid grid-cols-2 items-end gap-2">
        <figure className="flex flex-col items-center">
          <BeakerSee state={{ tempC: 100, phase: "boiling", fraction: 0.3 }} heating={done} />
          <figcaption className="text-center text-xs text-foreground-muted">Boiling</figcaption>
        </figure>
        <figure className="flex flex-col items-center">
          <ElectrolysisSee done={done} />
          <figcaption className="text-center text-xs text-foreground-muted">Electrolysis</figcaption>
        </figure>
      </div>
    );
    particles = (
      <div className="grid grid-cols-2 gap-2">
        <MatterLens species={[{ formula: "H2O", count: 12 }]} arrangement={done ? "gas" : "liquid"} zoom={done ? 0.6 : 1} label="Boiling: whole molecules move apart" caption="Boiling: still H₂O" />
        <ReactionLens maxScale={2.2} reactants={[{ formula: "H2O", count: 6 }]} products={[{ formula: "H2", count: 6 }, { formula: "O2", count: 3 }]} phase={done ? "after" : "before"} caption="Electrolysis: atoms regroup" />
      </div>
    );
    symbols = (
      <WorkingLines
        lines={[
          { text: "Boiling:      H₂O(l) → H₂O(g)   physical change" },
          { text: "Electrolysis: 2H₂O(l) → 2H₂(g) + O₂(g)   chemical change", strong: done },
        ]}
      />
    );
  } else if (step.kind === "explore") {
    if (benchMode === "classify") {
      const s = sample(benchSample);
      const truth = classify(s.components, s.uniform);
      see = (
        <JarsSee
          samples={SAMPLES}
          selected={benchSample}
          onSelect={(id) => {
            setBenchSample(id);
            setGuess(null);
            pulse();
          }}
        />
      );
      seeSub = "Pick a sample";
      particles = <SampleLens s={s} />;
      symbols = (
        <>
          <ClassificationTree highlight={guess ? truth : undefined} />
          {guess && (
            <p className="mt-2 text-sm" style={{ color: CLASS_COLOUR[truth] }}>
              {guess === truth ? "✓ " : `✗ You said ${guess}. `}
              {s.name} is a{truth.startsWith("e") ? "n" : ""} <strong>{truth}</strong>
              {": "}
              {s.components.length > 1
                ? `${s.components.map((c) => formatFormula(c.formula)).join(" + ")}, not combined, ${s.uniform ? "the same throughout" : "not the same throughout"}`
                : `only ${formatFormula(s.components[0].formula)} particles, ${Object.keys(parseFormula(s.components[0].formula).elements).length === 1 ? "one kind of atom" : "each with atoms of different elements"}`}
              .
            </p>
          )}
        </>
      );
    } else {
      const b = BENCH_SUBSTANCES[benchSubstance];
      const curve = heatingCurve(b.data, 10, b.from, b.to);
      const st = stateAtHeat(curve, benchQ);
      const gas = arrangementFor(st, b.data === WATER_HEATING) === "gas";
      see = <BeakerSee state={st} heating={false} />;
      seeSub = `10 g of ${b.data.name.toLowerCase()}`;
      particles = <MatterLens key={b.data.formula} species={[{ formula: b.data.formula, count: 20 }]} arrangement={arrangementFor(st, b.data === WATER_HEATING)} zoom={gas ? 0.5 : 1} label={`${b.data.name} molecules`} />;
      symbols = (
        <>
          <HeatingCurveChart curve={curve} q={benchQ} name={b.data.name} />
          <p className="text-center font-mono text-sm">
            {st.tempC.toFixed(1)} °C · {st.phase}
            {(st.phase === "melting" || st.phase === "boiling") && ` (${(st.fraction * 100).toFixed(0)} % done)`}
          </p>
        </>
      );
    }
  } else {
    see = <JarsSee samples={["copper", "water", "air", "brass", "sandwater"].map(sample)} selected="" />;
    particles = <SampleLens s={sample("sandwater")} caption="Sand in water: grains you could filter out" />;
    symbols = patternRevealed || step.kind !== "pattern" ? <ClassificationTree /> : <p className="text-sm text-foreground-muted">Reveal the sorting rule to see the tree.</p>;
  }

  const bench = BENCH_SUBSTANCES[benchSubstance];
  const benchCurve = heatingCurve(bench.data, 10, bench.from, bench.to);
  const benchTotal = benchCurve[benchCurve.length - 1].q1;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            Three jars: copper turnings, water and air. They look nothing alike. Tap each jar to point the lens inside it, at the particles everything is made
            of.
          </p>
          <p className="text-xs text-foreground-muted">Look at what kind of particles each has, how many kinds, and how they are arranged.</p>
          {JARS.every((j) => visited.has(j)) && (
            <LevelLines
              levels={{
                see: "A solid keeps its shape; a liquid takes the shape of its container; a gas fills all of it.",
                particles: "Copper: one kind of atom, locked in a lattice. Water: one kind of molecule, sliding past each other. Air: several kinds, far apart and flying.",
                symbols: "Cu, H₂O, and no single formula for air: N₂ + O₂ + Ar + …",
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
          prompt={<p>Copper, water, air, brass, sand in water. Two questions sort any sample: how many kinds of particle are there, and are the atoms in each particle all the same element?</p>}
          buttonLabel="Reveal the sorting rule"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Classifying matter">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>One kind of particle</strong> → a pure substance: an <strong>element</strong> if it has one kind of atom, a <strong>compound</strong> if
                several elements are chemically combined in a fixed ratio.
              </li>
              <li>
                <strong>Several kinds</strong>, not combined → a <strong>mixture</strong>: homogeneous if it is the same throughout, heterogeneous if not.
              </li>
              <li>Mixtures separate by physical methods; compounds only by chemical changes.</li>
            </ul>
          </Principle>
          <p>
            Changing state (melting, boiling) changes how the particles are arranged and how they move. It never changes the particles themselves: ice, water
            and steam are all H₂O.
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex gap-2" role="group" aria-label="Bench mode">
            {(["classify", "heat"] as const).map((m) => (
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
                {m === "classify" ? "Classify a sample" : "Heat a substance"}
              </button>
            ))}
          </div>
          {benchMode === "classify" ? (
            <>
              <p>Pick a sample on the bench, look at its particles, then decide what it is.</p>
              <div className="grid grid-cols-2 gap-2">
                {CLASSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setGuess(c);
                      pulse();
                    }}
                    aria-pressed={guess === c}
                    className={`rounded-lg border px-2 py-1.5 text-xs capitalize ${guess === c ? "bg-accent/20" : "hover:border-accent"}`}
                    style={{ borderColor: CLASS_COLOUR[c] }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p>Heat 10 g of a substance from its solid form. Watch for the flat steps, where heat goes in but the temperature doesn&apos;t rise.</p>
              <div className="flex flex-wrap gap-2">
                {BENCH_SUBSTANCES.map((b, i) => (
                  <button
                    key={b.data.name}
                    type="button"
                    aria-pressed={benchSubstance === i}
                    onClick={() => {
                      setBenchSubstance(i);
                      setBenchQ(0);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs ${benchSubstance === i ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {b.data.name}
                  </button>
                ))}
              </div>
              <label htmlFor="heat" className="block text-xs text-foreground-muted">
                Heat added: {benchQ.toFixed(0)} J
              </label>
              <input id="heat" type="range" min={0} max={Math.ceil(benchTotal)} step={10} value={benchQ} onChange={(e) => setBenchQ(Number(e.target.value))} className="w-full" />
              <p className="text-xs text-foreground-muted">The ethanol values are approximate and flagged for checking.</p>
            </>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.1" }]}
      title="What matter is made of"
      chips={[{ label: "Syllabus · Unit 1: “Nature of Matter”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Formulas and numbers" }}
      pulseKey={pulseKey}
    />
  );
}
