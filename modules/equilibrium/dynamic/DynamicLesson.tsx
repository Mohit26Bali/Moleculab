"use client";

import { useEffect, useMemo, useState } from "react";
import { AB_REACTION, HI_KC_731, HI_REACTION, HI_T } from "@/chem-data/equilibrium";
import { integrateRates } from "@/chem-engine/equilibrium/approach";
import { reactionQuotient } from "@/chem-engine/equilibrium/massAction";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, DT, EQ, KF, KR, LESSON_STEPS, RUN1, RUN2, T_END, TABLE_ROWS, series } from "./lessonScript";
import { ConcChart, MoleculeBox, RatioTable, TubeScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchReaction = "hi" | "ab";

const N = RUN1.t.length - 1;
const f4 = (x: number) => x.toFixed(4);
const at = (run: typeof RUN1, i: number) => ({ H2: run.c.H2[i], I2: run.c.I2[i], HI: run.c.HI[i] });
const PER_UNIT = 1600;

/** Lesson 6.2 — Dynamic equilibrium and K. */
export function DynamicLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [heated, setHeated] = useState<Set<1 | 2>>(new Set());
  const [tube, setTube] = useState<1 | 2>(1);
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchRx, setBenchRx] = useState<BenchReaction>("hi");
  const [h2, setH2] = useState(0.02);
  const [i2, setI2] = useState(0.01);
  const [hi, setHi] = useState(0);
  const [kAB, setKAB] = useState(4);
  const [benchRan, setBenchRan] = useState(false);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  const benchRun = useMemo(
    () => (benchRx === "hi" ? integrateRates(HI_REACTION, { H2: h2, I2: i2, HI: hi }, KF, KR, T_END, DT) : integrateRates(AB_REACTION, { A: h2 * 50, B: hi * 50 }, kAB, 1, T_END * 2, DT * 2)),
    [benchRx, h2, i2, hi, kAB],
  );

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
  const idx = (t: number) => Math.min(N, Math.round(t * N));

  let canNext = false;
  if (step.kind === "observe") canNext = heated.size === 2 && !run.running;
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
    setHeated(new Set());
    setTube(1);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const tubes = (i1: number, i2x: number) => (
    <div className="flex flex-wrap justify-center gap-4">
      <TubeScene i2={RUN1.c.I2[i1]} full={0.01} label="tube 1: H₂ + I₂" />
      <TubeScene i2={RUN2.c.I2[i2x]} full={0.01} label="tube 2: HI only" />
    </div>
  );
  const concLines = (c: { H2: number; I2: number; HI: number }) => [
    { text: `[H₂] = ${f4(c.H2)}, [I₂] = ${f4(c.I2)}, [HI] = ${f4(c.HI)} mol L⁻¹` },
    { text: `Q = [HI]² / ([H₂][I₂]) = ${c.H2 * c.I2 > 0 ? reactionQuotient(HI_REACTION, c).toFixed(1) : "∞"} (K = ${HI_KC_731})`, strong: true },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = `Sealed tubes at ${HI_T} K`;
  let particlesSub = "Molecules in the tube";

  if (step.kind === "observe") {
    const t = run.running ? run.t : 1;
    const i1 = heated.has(1) ? idx(tube === 1 ? t : 1) : 0;
    const i2x = heated.has(2) ? idx(tube === 2 ? t : 1) : 0;
    see = tubes(i1, i2x);
    const cur = tube === 1 ? at(RUN1, i1) : at(RUN2, i2x);
    particles = <MoleculeBox conc={cur} perUnit={PER_UNIT} t={run.running ? run.t : 0} />;
    particlesSub = `Inside tube ${tube}`;
    symbols = heated.size ? <WorkingLines lines={concLines(cur)} /> : <p className="text-sm text-foreground-muted">Heat a tube.</p>;
  } else if (round?.id === "stop") {
    const i = idx(prog);
    see = <ConcChart t={RUN1.t} series={series(RUN1)} upTo={i} />;
    seeSub = "Tube 1, concentrations against time";
    particles = <MoleculeBox conc={at(RUN1, i)} perUnit={PER_UNIT} t={prog} />;
    symbols = <WorkingLines lines={[...concLines(at(RUN1, i)), { text: `rates: forward ${RUN1.forward[i].toExponential(2)}, reverse ${RUN1.reverse[i].toExponential(2)}`, muted: !done }]} />;
  } else if (round?.id === "sides") {
    const i = idx(prog);
    see = <ConcChart t={RUN2.t} series={series(RUN2)} upTo={i} ghost={series(RUN1)} />;
    seeSub = "Tube 2 (solid) against tube 1 (dashed)";
    particles = tubes(N, i);
    particlesSub = "Same colour at the end";
    symbols = <WorkingLines lines={[...concLines(at(RUN2, i)), ...(done ? [{ text: `tube 1 ended at [HI] = ${f4(EQ.HI)}: the same`, strong: true }] : [])]} />;
  } else if (round?.id === "constant") {
    const shown = done ? 3 : acted ? Math.min(3, Math.floor(prog * 3) + 1) : 0;
    see = <RatioTable rows={TABLE_ROWS} shown={shown} />;
    seeSub = "Equilibrium mixtures from four starting mixtures";
    particles = tubes(N, N);
    particlesSub = "Different starts";
    symbols = <WorkingLines lines={[{ text: "try each ratio across the four rows" }, ...(done ? [{ text: `Kc = [HI]² / ([H₂][I₂]) = ${HI_KC_731} at ${HI_T} K`, strong: true }] : [])]} />;
  } else if (round?.id === "dynamic") {
    const DI = Math.round(prog * 6);
    see = <MoleculeBox conc={EQ} perUnit={PER_UNIT} t={prog} labelled={{ D2: Math.max(0, 4 - Math.round(prog * 3)), DI }} />;
    seeSub = "Equilibrium mixture with a few D₂";
    particles = <ConcChart t={RUN1.t} series={series(RUN1)} upTo={N} />;
    particlesSub = "Totals: unchanged";
    symbols = <WorkingLines lines={[{ text: "H₂ + I₂ ⇌ 2HI and D₂ + I₂ ⇌ 2DI, both still running" }, ...(done ? [{ text: "rate forward = rate reverse ≠ 0", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const n = benchRun.t.length - 1;
    const i = benchRan ? Math.min(n, Math.round((run.running ? run.t : 1) * n)) : 0;
    if (benchRx === "hi") {
      const c = { H2: benchRun.c.H2[i], I2: benchRun.c.I2[i], HI: benchRun.c.HI[i] };
      see = <ConcChart t={benchRun.t} series={series(benchRun)} upTo={i} />;
      particles = <MoleculeBox conc={c} perUnit={PER_UNIT} t={run.running ? run.t : 0} />;
      symbols = <WorkingLines lines={concLines(c)} />;
    } else {
      const c = { A: benchRun.c.A[i], B: benchRun.c.B[i] };
      see = (
        <ConcChart
          t={benchRun.t}
          series={[
            { id: "A", label: "A", values: benchRun.c.A },
            { id: "B", label: "B", values: benchRun.c.B },
          ]}
          upTo={i}
        />
      );
      particles = <p className="text-sm">A ⇌ B with K = {kAB}: at equilibrium [B]/[A] = K, whatever the start.</p>;
      symbols = <WorkingLines lines={[{ text: `[A] = ${c.A.toFixed(3)}, [B] = ${c.B.toFixed(3)}` }, { text: `Q = [B]/[A] = ${c.A > 0 ? (c.B / c.A).toFixed(2) : "∞"} (K = ${kAB})`, strong: true }]} />;
    }
    seeSub = benchRx === "hi" ? "H₂ + I₂ ⇌ 2HI at 731 K" : "A ⇌ B";
    particlesSub = "The mixture";
  } else {
    see = <ConcChart t={RUN2.t} series={series(RUN2)} upTo={N} ghost={series(RUN1)} />;
    seeSub = "Both tubes end at the same mixture";
    particles = <RatioTable rows={TABLE_ROWS} shown={3} />;
    particlesSub = "The constant";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "equilibrium: rate forward = rate reverse (≠ 0)" }, { text: "aA + bB ⇌ cC + dD: Kc = [C]^c[D]^d / ([A]^a[B]^b)", strong: true }, { text: "K depends only on temperature" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two sealed glass tubes, both held at {HI_T} K. Tube 1: hydrogen and violet iodine vapour. Tube 2: colourless hydrogen iodide only, with the same numbers of H and I atoms.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tube">
            {([1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                disabled={run.running}
                aria-pressed={tube === n}
                onClick={() => {
                  setTube(n);
                  setHeated((s) => new Set(s).add(n));
                  run.start();
                  pulse();
                }}
                className={pill(tube === n)}
              >
                Heat tube {n}
                {heated.has(n) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {heated.size === 2 && !run.running && (
            <LevelLines
              levels={{
                see: "Tube 1's violet fades, but not away. Tube 2 turns violet. They end up the same colour.",
                particles: "Both tubes reach the same mixture of H₂, I₂ and HI, from opposite directions.",
                symbols: "The reaction runs both ways: H₂ + I₂ ⇌ 2HI.",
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
          prompt={<p>Two tubes, one mixture, one constant: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Dynamic equilibrium">
            <ul className="list-disc space-y-1 pl-5">
              <li>Reversible reactions don&apos;t finish; they reach equilibrium, where the forward and reverse rates are equal (not zero) and the composition stops changing.</li>
              <li>The same equilibrium is reached from either side.</li>
              <li>
                <strong>Law of mass action:</strong> for aA + bB ⇌ cC + dD, Kc = [C]^c[D]^d / ([A]^a[B]^b) is constant at a given temperature.
              </li>
              <li>Reverse the equation: K → 1/K. Multiply it by n: K → Kⁿ. A large K means mostly products.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reaction">
            {(
              [
                ["hi", "H₂ + I₂ ⇌ 2HI"],
                ["ab", "A ⇌ B"],
              ] as const
            ).map(([id, l]) => (
              <button
                key={id}
                type="button"
                aria-pressed={benchRx === id}
                onClick={() => {
                  setBenchRx(id);
                  setBenchRan(false);
                }}
                className={pill(benchRx === id)}
              >
                {l}
              </button>
            ))}
          </div>
          {[
            { l: benchRx === "hi" ? "[H₂]₀" : "[A]₀", v: h2, set: setH2, aria: benchRx === "hi" ? "Starting hydrogen, mol per litre" : "Starting A, scaled" },
            ...(benchRx === "hi" ? [{ l: "[I₂]₀", v: i2, set: setI2, aria: "Starting iodine, mol per litre" }] : []),
            { l: benchRx === "hi" ? "[HI]₀" : "[B]₀", v: hi, set: setHi, aria: benchRx === "hi" ? "Starting hydrogen iodide, mol per litre" : "Starting B, scaled" },
          ].map(({ l, v, set, aria }) => (
            <label key={l} className="flex items-center gap-2">
              <span className="w-14 text-foreground-muted">{l}</span>
              <input
                type="range"
                min={0}
                max={0.03}
                step={0.002}
                value={v}
                onChange={(e) => {
                  set(Number(e.target.value));
                  setBenchRan(false);
                }}
                className="w-full accent-[var(--accent)]"
                aria-label={aria}
              />
              <span className="w-14 text-right font-mono">{v.toFixed(3)}</span>
            </label>
          ))}
          {benchRx === "ab" && (
            <label className="flex items-center gap-2">
              <span className="w-14 text-foreground-muted">K</span>
              <input type="range" min={0.25} max={8} step={0.25} value={kAB} onChange={(e) => setKAB(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Equilibrium constant K" />
              <span className="w-14 text-right font-mono">{kAB}</span>
            </label>
          )}
          <button
            type="button"
            disabled={run.running || (benchRx === "hi" ? h2 * i2 === 0 && hi === 0 : h2 === 0 && hi === 0)}
            onClick={() => {
              setBenchRan(true);
              run.start();
              pulse();
            }}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
          >
            Run
          </button>
          <p className="text-xs text-foreground-muted">Rates run in animation time; only K = k_f / k_r is physical.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.2" }]}
      title="Dynamic equilibrium and K"
      chips={[{ label: "Syllabus · Unit 6: “dynamic nature of equilibrium, law of mass action, equilibrium constant”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Kc = [HI]² / ([H₂][I₂])" }}
      pulseKey={pulseKey}
    />
  );
}
