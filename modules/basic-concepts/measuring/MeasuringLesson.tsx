"use client";

import { useEffect, useState } from "react";
import { MATERIALS, material } from "@/chem-data/materials";
import { celsiusToFahrenheit, celsiusToKelvin, density, displacementVolume, identifyByDensity } from "@/chem-engine/basic-concepts/measurement";
import { LabBalance, PAN_Y } from "@/components/chem/LabBalance";
import { MatterLens } from "@/components/chem/MatterLens";
import { PRACTICAL_ACCENT } from "@/constants/theme";
import { ReactionLens } from "@/components/chem/ReactionLens";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../concentration/Scenes";
import {
  ASTRONAUT_KG,
  BEAKER_G,
  BENCH_OBJECTS,
  BENCH_WATER_ML,
  CHECK_QUESTIONS,
  CUBE_V,
  G_EARTH,
  G_MOON,
  ICE_C,
  INSTRUMENTS,
  IRON,
  IRON_CUBE_G,
  LESSON_STEPS,
  PIECES,
  PINE,
  PINE_CUBE_G,
  PROPERTIES,
  ROOM_C,
  SI_BASE,
  type PropertyKind,
} from "./lessonScript";
import { CubeBalance, DensityStrip, DisplacementCylinder, InstrumentsSee, MassWeight, PieceBalance, PiecesTable, PropertyResults, SITable, ThreeScales, UnitCubes } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchPhase = "weigh" | "in";

/** The digits of a reading, with the last (uncertain) one highlighted. */
function BigReading({ value, unit, note }: { value: string; unit: string; note: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="font-mono text-4xl">
        {value.slice(0, -1)}
        <span className="text-amber-400">{value.slice(-1)}</span> <span className="text-xl text-foreground-muted">{unit}</span>
      </p>
      <p className="text-center text-xs text-foreground-muted">{note}</p>
    </div>
  );
}

/** Lesson 1.2 — Measuring matter. */
export function MeasuringLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [instrument, setInstrument] = useState<string>("balance");
  const [visited, setVisited] = useState<Set<string>>(new Set(["balance"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [sorted, setSorted] = useState<Record<string, PropertyKind>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchObject, setBenchObject] = useState<string>(BENCH_OBJECTS[0].id);
  const [benchPhase, setBenchPhase] = useState<BenchPhase>("weigh");
  const [benchGuess, setBenchGuess] = useState("");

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

  const isSortRound = round?.id === "properties";
  const sortDone = PROPERTIES.every((pr) => sorted[pr.id]);
  const chosen = isSortRound ? (sortDone ? "sorted" : undefined) : round ? predictions[round.id] : undefined;
  const phase: RoundPhase = !round || !chosen ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";
  const p = stage === "idle" ? 0 : stage === "done" ? 1 : progress;

  let canNext = false;
  if (step.kind === "observe") canNext = INSTRUMENTS.every((i) => visited.has(i.id));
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
    setInstrument("balance");
    setVisited(new Set(["balance"]));
    setPredictions({});
    setSorted({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
    setBenchPhase("weigh");
    setBenchGuess("");
  };

  // ── panes ──
  let see: React.ReactNode;
  let closeUp: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let closeSub = "";
  let middleTitle = "Up close";

  if (step.kind === "observe") {
    const it = INSTRUMENTS.find((i) => i.id === instrument)!;
    see = (
      <div className="flex w-full flex-col items-center gap-3">
        <InstrumentsSee
          items={INSTRUMENTS}
          selected={instrument}
          visited={visited}
          onSelect={(id) => {
            setInstrument(id);
            setVisited((v) => new Set(v).add(id));
            pulse();
          }}
        />
        {instrument === "balance" && (
          <LabBalance readingG={BEAKER_G} label="A dry 50 mL beaker">
            <path d={`M92 ${PAN_Y - 44} L92 ${PAN_Y} L128 ${PAN_Y} L128 ${PAN_Y - 44}`} fill="#d0d1d4" fillOpacity={0.1} stroke="#d0d1d4" strokeWidth={1.5} />
          </LabBalance>
        )}
        {instrument === "cylinder" && <DisplacementCylinder levelML={BENCH_WATER_ML} />}
        {instrument === "thermometer" && <ThreeScales tempC={ROOM_C} />}
      </div>
    );
    closeUp =
      instrument === "balance" ? (
        <BigReading value={BEAKER_G.toFixed(3)} unit="g" note="The balance reads to 0.001 g: the last digit is the uncertain one (lesson 1.3)." />
      ) : instrument === "cylinder" ? (
        <BigReading value={BENCH_WATER_ML.toFixed(1)} unit="mL" note="Read at the bottom of the meniscus, eye level. The scale has 1 mL marks, so you estimate the tenth." />
      ) : (
        <BigReading value={ROOM_C.toFixed(1)} unit="°C" note={`= ${celsiusToKelvin(ROOM_C).toFixed(2)} K = ${celsiusToFahrenheit(ROOM_C).toFixed(1)} °F`} />
      );
    closeSub = `The ${it.name.toLowerCase()}'s reading`;
    symbols = (
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">Instrument</th>
            <th className="py-1 font-normal">Quantity</th>
            <th className="py-1 font-normal">SI unit</th>
            <th className="py-1 font-normal">Unit used in the lab</th>
          </tr>
        </thead>
        <tbody>
          {INSTRUMENTS.filter((i) => visited.has(i.id)).map((i) => (
            <tr key={i.id} className="border-t border-panel-border align-top">
              <td className="py-1">{i.name}</td>
              <td>{i.quantity}</td>
              <td>{i.si}</td>
              <td>{i.lab}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else if (round?.id === "cubes") {
    const on = stage !== "idle";
    see = (
      <div className="grid grid-cols-2 gap-2">
        <CubeBalance m={PINE} massG={PINE_CUBE_G} on={on} label="Wooden cube" />
        <CubeBalance m={IRON} massG={IRON_CUBE_G} on={on} label="Iron cube" />
      </div>
    );
    seeSub = `Two cubes, each ${CUBE_V.toFixed(1)} cm³`;
    closeUp = <UnitCubes materials={[PINE, IRON]} shown={stage === "done"} />;
    closeSub = "One cubic centimetre of each";
    symbols = (
      <WorkingLines
        lines={[
          { text: `V = (3.00 cm)³ = ${CUBE_V.toFixed(1)} cm³ for both` },
          ...(on
            ? [
                { text: `wood: d = ${PINE_CUBE_G.toFixed(1)} ÷ ${CUBE_V.toFixed(1)} = ${density(PINE_CUBE_G, CUBE_V).toFixed(2)} g cm⁻³` },
                { text: `iron: d = ${IRON_CUBE_G.toFixed(1)} ÷ ${CUBE_V.toFixed(1)} = ${density(IRON_CUBE_G, CUBE_V).toFixed(2)} g cm⁻³`, strong: true },
              ]
            : []),
        ]}
      />
    );
  } else if (round?.id === "cut") {
    const idx = Math.min(PIECES.length - 1, Math.floor(p * PIECES.length));
    const piece = PIECES[idx];
    see = <PieceBalance m={IRON} massG={piece.massG} volumeCm3={piece.volumeCm3} label={`Iron: ${piece.name}`} />;
    closeUp = <PiecesTable pieces={PIECES.slice(0, idx + 1)} />;
    closeSub = "Each piece's mass, volume and density";
    symbols = (
      <WorkingLines
        lines={[
          { text: "d = m ÷ V" },
          ...(stage === "done"
            ? [
                { text: `1000 g ÷ ${PIECES[0].volumeCm3.toFixed(1)} cm³ = ${PIECES[0].density.toFixed(2)} g cm⁻³` },
                { text: `5 g ÷ ${PIECES[3].volumeCm3.toFixed(3)} cm³ = ${PIECES[3].density.toFixed(2)} g cm⁻³`, strong: true },
                { text: "Mass and volume are extensive; density is intensive.", muted: true },
              ]
            : []),
        ]}
      />
    );
  } else if (round?.id === "zero") {
    const t = Math.round(ROOM_C + (ICE_C - ROOM_C) * p);
    see = <ThreeScales tempC={t} />;
    seeSub = "One thermometer, three scales";
    middleTitle = "What the particles do";
    closeUp = (
      <MatterLens
        species={[{ formula: "H2O", count: 24 }]}
        arrangement={t <= ICE_C ? "open-lattice" : "liquid"}
        label={`Water molecules at ${t} °C`}
        caption={t <= ICE_C ? "Ice at 0 °C: every molecule is still vibrating" : `Water at ${t} °C`}
      />
    );
    closeSub = "Water molecules";
    symbols = (
      <WorkingLines
        lines={[
          { text: `K = °C + 273.15:  ${t} °C = ${celsiusToKelvin(t).toFixed(2)} K` },
          { text: `°F = (9/5)°C + 32:  ${t} °C = ${celsiusToFahrenheit(t).toFixed(1)} °F` },
          ...(stage === "done" ? [{ text: "0 °C is 273.15 degrees above absolute zero.", strong: true }] : []),
        ]}
      />
    );
  } else if (isSortRound) {
    const shown = stage !== "idle";
    see = <PropertyResults items={PROPERTIES} shown={shown} />;
    seeSub = "Five tests";
    closeUp = (
      <ReactionLens
        maxScale={2}
        reactants={[
          { formula: "CH4", count: 1 },
          { formula: "O2", count: 2 },
        ]}
        products={[
          { formula: "CO2", count: 1 },
          { formula: "H2O", count: 2 },
        ]}
        phase={shown ? "after" : "before"}
        caption="Burning methane: new substances, so flammability is a chemical property"
      />
    );
    closeSub = "Testing flammability";
    middleTitle = "What the particles do";
    symbols = (
      <WorkingLines
        lines={[
          { text: "Physical: colour, density, melting point" },
          ...(shown ? [{ text: "Chemical: CH₄ + 2O₂ → CO₂ + 2H₂O;  Mg + 2HCl → MgCl₂ + H₂", strong: true }] : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    const obj = BENCH_OBJECTS.find((o) => o.id === benchObject)!;
    const m = material(obj.material);
    const massG = m.density * obj.volumeCm3;
    const after = BENCH_WATER_ML + obj.volumeCm3;
    const inWater = benchPhase === "in";
    const measured = inWater ? density(massG, displacementVolume(BENCH_WATER_ML, after)) : undefined;
    see = (
      <div className="grid grid-cols-2 items-end gap-2">
        <LabBalance readingG={inWater ? 0 : massG} label={inWater ? "Balance (empty)" : obj.name}>
          {!inWater && <rect x={96} y={PAN_Y - 22} width={28} height={22} rx={3} fill={m.look} stroke="#0e0f11" />}
        </LabBalance>
        <DisplacementCylinder levelML={inWater ? after : BENCH_WATER_ML} solid={inWater ? { look: m.look, volumeCm3: obj.volumeCm3 } : undefined} />
      </div>
    );
    closeUp = <DensityStrip measured={measured} />;
    closeSub = "Compare with known densities";
    symbols = (
      <WorkingLines
        lines={[
          { text: `m = ${massG.toFixed(2)} g` },
          { text: `V₁ = ${BENCH_WATER_ML.toFixed(1)} mL` },
          ...(inWater
            ? [
                { text: `V₂ = ${after.toFixed(1)} mL, so V = V₂ − V₁ = ${obj.volumeCm3.toFixed(1)} cm³` },
                { text: `d = ${massG.toFixed(2)} ÷ ${obj.volumeCm3.toFixed(1)} = ${measured!.toFixed(2)} g cm⁻³`, strong: true },
              ]
            : []),
        ]}
      />
    );
  } else {
    see = <MassWeight kg={ASTRONAUT_KG} gEarth={G_EARTH} gMoon={G_MOON} />;
    seeSub = "Mass and weight";
    closeUp = (
      <div className="grid w-full grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-panel-border p-2">
          <div className="font-semibold">Extensive: depend on how much</div>
          <p className="text-foreground-muted">mass, volume, length, heat content</p>
        </div>
        <div className="rounded-lg border border-panel-border p-2">
          <div className="font-semibold">Intensive: don&apos;t</div>
          <p className="text-foreground-muted">density, temperature, melting point, colour</p>
        </div>
      </div>
    );
    closeSub = "Two kinds of property";
    symbols = patternRevealed || step.kind !== "pattern" ? <SITable rows={SI_BASE} /> : <p className="text-sm text-foreground-muted">Reveal the summary to see the SI base units.</p>;
  }

  const benchObj = BENCH_OBJECTS.find((o) => o.id === benchObject)!;
  const benchMat = material(benchObj.material);
  const benchMeasured = density(benchMat.density * benchObj.volumeCm3, benchObj.volumeCm3);
  const identified = identifyByDensity(benchMeasured, MATERIALS);

  const sorter = (
    <div className="space-y-1.5" role="group" aria-label="Sort the properties">
      {PROPERTIES.map((pr) => {
        const choice = sorted[pr.id];
        const locked = phase === "watching" || phase === "revealed";
        return (
          <div key={pr.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-panel-border px-2 py-1 text-sm">
            <span>{pr.label}</span>
            <span className="flex gap-1">
              {(["physical", "chemical"] as const).map((k) => {
                const wrong = phase === "revealed" && choice === k && k !== pr.kind;
                const right = phase === "revealed" && k === pr.kind;
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={locked}
                    aria-pressed={choice === k}
                    aria-label={`${pr.label}: ${k}`}
                    onClick={() => setSorted((s) => ({ ...s, [pr.id]: k }))}
                    className={`rounded-full border px-2 py-0.5 text-xs ${right ? "border-emerald-400 bg-emerald-400/10" : wrong ? "border-red-400 bg-red-400/10" : choice === k ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {k}
                  </button>
                );
              })}
            </span>
          </div>
        );
      })}
    </div>
  );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p className="text-xs uppercase tracking-wide text-yellow-500">Practical E.1: using a balance</p>
          <p>Every measurement is a number and a unit. Use each instrument on the bench to see what it measures and in which units.</p>
          {INSTRUMENTS.every((i) => visited.has(i.id)) && (
            <LevelLines
              labels={{ particles: "Up close" }}
              levels={{
                see: "Three quantities: mass, volume and temperature, each with its own instrument.",
                particles: "Each reading's last digit is estimated: that's where the uncertainty is (lesson 1.3).",
                symbols: "The lab uses g, mL and °C; the SI units are kg, m³ and K. Converting between them is a unit-factor chain.",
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
          chosen={isSortRound ? undefined : predictions[round.id]}
          onChoose={(id) => setPredictions((pr) => ({ ...pr, [round.id]: id }))}
          chooser={isSortRound ? sorter : undefined}
          isCorrect={isSortRound ? PROPERTIES.every((pr) => sorted[pr.id] === pr.kind) : undefined}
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
          prompt={<p>You measured mass, volume and temperature, and met two kinds of property. What are the official units, and what is the difference between mass and weight?</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Measuring matter">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Seven <strong>SI base units</strong>; every other unit is built from them (density: kg m⁻³, or g cm⁻³ in the lab).
              </li>
              <li>
                <strong>Mass</strong> is the amount of matter (kg) and is the same everywhere; <strong>weight</strong> is the pull of gravity on it (N).
              </li>
              <li>
                <strong>Extensive</strong> properties depend on the amount (mass, volume); <strong>intensive</strong> ones don&apos;t (density, temperature).
              </li>
              <li>
                <strong>Physical</strong> properties are measured without changing the substance; <strong>chemical</strong> ones only by changing it.
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Find what each object is made of. Weigh it, lower it into the water to find its volume, then compare its density with the scale.</p>
          <div className="flex flex-wrap gap-1.5">
            {BENCH_OBJECTS.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={benchObject === o.id}
                onClick={() => {
                  setBenchObject(o.id);
                  setBenchPhase("weigh");
                  setBenchGuess("");
                  pulse();
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${benchObject === o.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {o.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={benchPhase === "in"}
            onClick={() => {
              setBenchPhase("in");
              pulse();
            }}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-40"
          >
            Lower it into the cylinder
          </button>
          {benchPhase === "in" && (
            <div className="space-y-1 text-sm">
              <label htmlFor="guess" className="text-foreground-muted">
                It&apos;s made of
              </label>{" "}
              <select id="guess" value={benchGuess} onChange={(e) => setBenchGuess(e.target.value)} className="rounded border border-panel-border bg-background px-2 py-1">
                <option value="">choose…</option>
                {MATERIALS.map((mt) => (
                  <option key={mt.id} value={mt.id}>
                    {mt.name}
                  </option>
                ))}
              </select>
              {benchGuess && (
                <p className={benchGuess === identified?.id ? "text-green-400" : "text-orange-400"}>
                  {benchGuess === identified?.id
                    ? `✓ ${identified.name}: ${identified.density} g cm⁻³ matches.`
                    : `✗ ${material(benchGuess).name} is ${material(benchGuess).density} g cm⁻³; yours is ${benchMeasured.toFixed(2)}.`}
                </p>
              )}
            </div>
          )}
          <p className="text-xs text-foreground-muted">Wood isn&apos;t on the bench: it floats, so it wouldn&apos;t sink and push its whole volume of water up.</p>
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.2" }]}
      title="Measuring matter"
      chips={[{ label: "Syllabus · Unit 1: “Properties of Matter and their Measurement”" }, { label: "Practical E.1 · using a balance", colour: PRACTICAL_ACCENT }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={closeUp}
      symbols={symbols}
      titles={{ particles: middleTitle }}
      subtitles={{ see: seeSub, particles: closeSub, symbols: "Units and numbers" }}
      pulseKey={pulseKey}
    />
  );
}
