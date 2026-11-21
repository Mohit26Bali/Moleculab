"use client";

import { useEffect, useMemo, useState } from "react";
import { PROPERTIES, split } from "@/chem-engine/thermo/systems";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { SignDiagram } from "../firstLaw/Scenes";
import { BENCH, CHECK_QUESTIONS, JOULE, LESSON_STEPS, MG, MG_TRACES, SECONDS, traceSet } from "./lessonScript";
import { ContainersScene, JouleScene, KIND_NAME, SplitScene, TraceChart } from "./Scenes";

type Stage = "idle" | "running" | "done";

const SAMPLE = { mass: 100, volume: 100, "heat capacity": 418, "amount of solute": 0.01, temperature: 25, density: 1.0, concentration: 0.1, pressure: 1.0 } as const;

/** Lesson 5.1 — Systems and state functions. */
export function SystemsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState(false);
  const run = useRun(6000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [rid, setRid] = useState("marble");
  const [benchRan, setBenchRan] = useState(false);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const benchR = BENCH.find((b) => b.id === rid)!;
  const benchTraces = useMemo(() => traceSet(benchR), [benchR]);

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
  if (step.kind === "observe") canNext = seen && !run.running;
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
    setSeen(false);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const sec = (t: number) => Math.round(t * SECONDS);
  const lines = (traces: typeof MG_TRACES, i: number) =>
    (["open", "closed", "isolated"] as const).map((k) => ({
      text: `${KIND_NAME[k]}: ${traces[k].T[i].toFixed(1)} °C, mass ${traces[k].dm[i] < -0.0005 ? `−${(-traces[k].dm[i]).toFixed(3)}` : "±0.000"} g`,
    }));

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Temperature and mass over ten minutes";

  if (step.kind === "observe") {
    const i = seen ? sec(run.running ? run.t : 1) : 0;
    see = <ContainersScene traces={MG_TRACES} i={i} gas="H₂" />;
    seeSub = MG.what;
    particles = <TraceChart traces={MG_TRACES} i={i} />;
    symbols = seen ? <WorkingLines lines={lines(MG_TRACES, i)} /> : <p className="text-sm text-foreground-muted">Drop in the magnesium.</p>;
  } else if (round?.id === "kinds") {
    const i = acted ? sec(prog) : 0;
    see = <ContainersScene traces={MG_TRACES} i={i} gas="H₂" />;
    seeSub = "System: the reacting mixture";
    particles = <TraceChart traces={MG_TRACES} i={i} />;
    symbols = <WorkingLines lines={[...lines(MG_TRACES, i), ...(done ? [{ text: "open: matter + energy · closed: energy · isolated: neither", strong: true }] : [])]} />;
  } else if (round?.id === "split") {
    const half = split(SAMPLE, 0.5);
    see = <SplitScene t={prog} />;
    seeSub = "One sample, two halves";
    particles = (
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-foreground-muted">
            <th className="py-1">property</th>
            <th>whole</th>
            <th>each half</th>
          </tr>
        </thead>
        <tbody>
          {Object.keys(SAMPLE).map((name) => {
            const p = PROPERTIES.find((x) => x.name === name)!;
            const changed = done && p.kind === "extensive";
            return (
              <tr key={name} className={changed ? "text-amber-300" : ""}>
                <td className="py-0.5">{name}</td>
                <td className="font-mono">
                  {SAMPLE[name as keyof typeof SAMPLE]} {p.unit}
                </td>
                <td className="font-mono">{done ? `${half[name]} ${p.unit}` : "?"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
    particlesSub = "Before and after";
    symbols = <WorkingLines lines={done ? [{ text: "extensive: mass, volume, heat capacity, amount, H, U", strong: true }, { text: "intensive: temperature, density, concentration, pressure" }] : [{ text: "100 mL, 0.10 M, 25 °C → two beakers" }]} />;
  } else if (round?.id === "routes") {
    see = <JouleScene t={prog} />;
    seeSub = "100 g of water, 25 → 35 °C";
    particles = done ? (
      <div className="grid w-full gap-1">
        <p className="text-xs text-foreground-muted">burner</p>
        <SignDiagram q={Math.round(JOULE.burner.q)} w={0} />
        <p className="text-xs text-foreground-muted">paddle</p>
        <SignDiagram q={0} w={Math.round(JOULE.paddle.w)} />
      </div>
    ) : (
      <p className="text-sm text-foreground-muted">Same water, same start, same finish.</p>
    );
    particlesSub = "Heat or work, same ΔU";
    symbols = <WorkingLines lines={[{ text: `ΔU = m c ΔT = 100 × 4.18 × 10 = ${JOULE.burner.dU.toFixed(0)} J` }, ...(done ? [{ text: `burner q = ${JOULE.burner.q.toFixed(0)}, w = 0 · paddle q = 0, w = ${JOULE.paddle.w.toFixed(0)}` }, { text: "ΔU: a state function · q, w: path functions", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const i = benchRan ? sec(run.running ? run.t : 1) : 0;
    see = <ContainersScene traces={benchTraces} i={i} gas={benchR.gas} />;
    seeSub = benchR.what;
    particles = <TraceChart traces={benchTraces} i={i} />;
    symbols = <WorkingLines lines={[...lines(benchTraces, i), { text: `heat ${benchR.heatJ >= 0 ? "released" : "absorbed"}: ${Math.abs(benchR.heatJ).toFixed(0)} J; gas: ${benchR.gas ? `${(benchR.gasG * 1000).toFixed(0)} mg ${benchR.gas}` : "none"}`, muted: true }]} />;
  } else {
    see = <ContainersScene traces={MG_TRACES} i={SECONDS} gas="H₂" />;
    seeSub = "After ten minutes";
    particles = <JouleScene t={1} />;
    particlesSub = "Two paths, one change of state";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "open · closed · isolated" }, { text: "extensive (scale with size) · intensive (don't)" }, { text: "state functions: U, H, T, p, V · path functions: q, w", strong: true }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>The same reaction in three containers, each on a balance with a thermometer: an open beaker, a stoppered flask and a vacuum flask. Watch ten minutes (sped up).</p>
          <button
            type="button"
            disabled={run.running}
            onClick={() => {
              setSeen(true);
              run.start();
              pulse();
            }}
            className={pill(seen)}
          >
            Drop in the magnesium{seen ? " ✓" : ""}
          </button>
          {seen && !run.running && (
            <LevelLines
              levels={{
                see: "All three warm up. The open beaker gets lighter and cools fastest; the stoppered flask keeps its mass but cools; the vacuum flask stays warm.",
                particles: "Hydrogen escapes from one; heat escapes from two.",
                symbols: "To talk about energy, first say exactly what's inside the boundary (the system) and what isn't (the surroundings).",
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
          prompt={<p>Boundaries, sizes and paths: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Systems and state functions">
            <ul className="list-disc space-y-1 pl-5">
              <li>The system is what we study; everything else is the surroundings; the boundary separates them.</li>
              <li>
                <strong>Open</strong>: matter and energy cross. <strong>Closed</strong>: only energy. <strong>Isolated</strong>: neither.
              </li>
              <li>Extensive properties (mass, volume, heat capacity, U, H) scale with the amount; intensive ones (T, p, density, concentration) don&apos;t.</li>
              <li>State functions (U, H, T, p, V) depend only on the state, not on how it was reached; q and w depend on the path.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-foreground-muted">Reaction</span>
            <select
              id="sys-reaction"
              value={rid}
              onChange={(e) => {
                setRid(e.target.value);
                setBenchRan(false);
              }}
              className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
            >
              {BENCH.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={run.running}
            onClick={() => {
              setBenchRan(true);
              run.start();
              pulse();
            }}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
          >
            Start
          </button>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.1" }]}
      title="Systems and state functions"
      chips={[{ label: "Syllabus · Unit 5: “system and types of systems, surroundings, extensive and intensive properties, state functions”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Keeping the books" }}
      pulseKey={pulseKey}
    />
  );
}
