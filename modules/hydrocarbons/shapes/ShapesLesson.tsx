"use client";

import { useEffect, useState } from "react";
import { conformationName, stateAt } from "@/chem-engine/hydrocarbons/conformation";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { ALKANE_BP, BARRIER_KJ, CHECK_QUESTIONS, LESSON_STEPS, ethaneEnergy, relativePopulation, rotation, sci } from "./lessonScript";
import { BpChart, EnergyCurve, NewmanProjection, Sawhorse } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "series" | "twist";

/** Lesson 9.1 — Alkanes and their shapes. */
export function ShapesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("series");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [phi, setPhi] = useState(30);
  const [tK, setTK] = useState(298);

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
  if (step.kind === "observe") canNext = seen.size === 2 && !run.running;
  else if (round) canNext = done;
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((qq) => answers[qq.id]);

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
    setSeen(new Set());
    setObs("series");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const twin = (a: number) => (
    <div className="flex w-full flex-wrap justify-center gap-2">
      <NewmanProjection phi={a} size={160} />
      <Sawhorse phi={a} size={160} />
    </div>
  );

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "Molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "series") {
      const upTo = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20][Math.min(11, Math.floor(t * 12))];
      see = <BpChart upTo={upTo} />;
      seeSub = "Straight-chain alkanes at room temperature";
      particles = (
        <ul className="w-full space-y-0.5 text-xs">
          {ALKANE_BP.filter((a) => a.n <= upTo).map((a) => (
            <li key={a.n} className="flex justify-between">
              <span>{a.name}</span>
              <span className="text-foreground-muted">{stateAt(a, 25)} at 25 °C</span>
            </li>
          ))}
        </ul>
      );
      particlesTitle = "Gas, liquid or solid";
      symbols = <WorkingLines lines={[{ text: "methane, propane (LPG), butane (lighter fuel): gases" }, ...(upTo >= 8 ? [{ text: "pentane to hexadecane: liquids (petrol, kerosene)" }] : []), ...(upTo >= 20 ? [{ text: "C₂₀ and longer: waxy solids (candles)", strong: true }] : [])]} />;
    } else {
      const a = t * 240;
      see = twin(a);
      seeSub = "A model of ethane, the back CH₃ turning";
      particles = <EnergyCurve phi={a} />;
      particlesTitle = "Energy as it turns";
      symbols = <WorkingLines lines={[{ text: `φ = ${Math.round(a)}°: ${conformationName(a)}` }, { text: `energy ${ethaneEnergy(a).toFixed(1)} kJ mol⁻¹ above staggered` }]} />;
    }
  } else if (round?.id === "bp") {
    const upTo = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20][acted ? Math.min(11, Math.floor(prog * 12)) : 11];
    see = <BpChart upTo={upTo} />;
    seeSub = "Boiling point against chain length";
    particles = <p className="text-sm">Non-polar chains held only by London forces: every extra CH₂ adds electrons and contact length.</p>;
    particlesTitle = "Between the molecules";
    symbols = <WorkingLines lines={done ? [{ text: "bp rises ≈ 20–30 °C per CH₂", strong: true }, { text: "branching lowers bp (8.3)" }] : [{ text: "…" }]} />;
  } else if (round?.id === "rotate") {
    const a = prog * 360;
    see = twin(a);
    seeSub = acted ? `φ = ${Math.round(a)}°` : "Turn the back carbon";
    particles = <p className="text-sm">A σ bond is a head-on overlap, the same all the way round its axis: turning one end doesn&apos;t weaken it.</p>;
    particlesTitle = "Why it can turn";
    symbols = <WorkingLines lines={[{ text: `${conformationName(a)} (φ = ${Math.round(a)}°)`, strong: done }, ...(done ? [{ text: "eclipsed at 0°, 120°, 240°; staggered at 60°, 180°, 300°" }] : [])]} />;
  } else if (round?.id === "stable") {
    const a = prog * 360;
    see = <EnergyCurve phi={a} />;
    seeSub = "Torsional energy of ethane";
    particles = <NewmanProjection phi={a} size={150} />;
    particlesTitle = conformationName(a);
    symbols = <WorkingLines lines={[{ text: `E(${Math.round(a)}°) = ${ethaneEnergy(a).toFixed(1)} kJ mol⁻¹` }, ...(done ? [{ text: `eclipsed − staggered = ${BARRIER_KJ} kJ mol⁻¹ (torsional strain)`, strong: true }] : [])]} />;
  } else if (round?.id === "separate") {
    const r = rotation(298);
    const a = (prog * 2000) % 360;
    see = <EnergyCurve phi={a} rtKJ={prog > 0.3 ? r.rtKJ : undefined} />;
    seeSub = "The barrier against RT at 298 K";
    particles = <NewmanProjection phi={a} size={150} />;
    particlesTitle = "Spinning freely";
    symbols = <WorkingLines lines={[{ text: `RT = 8.314 × 298 / 1000 = ${r.rtKJ.toFixed(2)} kJ mol⁻¹` }, ...(prog > 0.5 ? [{ text: `barrier ÷ RT = ${r.ratio.toFixed(1)}` }] : []), ...(done ? [{ text: `≈ ${sci(r.perSecond)} turns a second: conformers interconvert`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const r = rotation(tK);
    const pop = relativePopulation(phi, tK);
    see = twin(phi);
    seeSub = `φ = ${phi}°: ${conformationName(phi)}`;
    particles = <EnergyCurve phi={phi} rtKJ={r.rtKJ} />;
    particlesTitle = "Energy";
    symbols = (
      <WorkingLines
        lines={[
          { text: `E = (12.5/2)(1 + cos 3φ) = ${ethaneEnergy(phi).toFixed(2)} kJ mol⁻¹`, strong: true },
          { text: `at ${tK} K: RT = ${r.rtKJ.toFixed(2)} kJ mol⁻¹; barrier = ${r.ratio.toFixed(1)} RT` },
          { text: `molecules near ${phi}° per molecule near staggered: ${pop >= 0.001 ? pop.toFixed(3) : sci(pop)}` },
          { text: `turns per second ≈ ${sci(r.perSecond)}` },
        ]}
      />
    );
  } else {
    see = twin(60);
    seeSub = "Staggered ethane, the most stable conformation";
    particles = <EnergyCurve phi={60} rtKJ={rotation(298).rtKJ} />;
    particlesTitle = "Torsional energy";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "bp rises with chain length (London forces)", strong: true }, { text: "free rotation about C–C σ bonds" }, { text: "staggered 12.5 kJ mol⁻¹ below eclipsed" }, { text: "conformers interconvert: not isomers" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>The same family, CₙH₂ₙ₊₂, runs from cooking gas to candle wax. And every one of them is floppy.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["series", "Methane to wax"],
                ["twist", "Twist an ethane model"],
              ] as const
            ).map(([id, l]) => (
              <button
                key={id}
                type="button"
                disabled={run.running}
                aria-pressed={obs === id}
                onClick={() => {
                  setObs(id);
                  setSeen((s) => new Set(s).add(id));
                  run.start();
                  pulse();
                }}
                className={pill(obs === id)}
              >
                {l}
                {seen.has(id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && !run.running && (
            <LevelLines
              levels={{
                see: "Boiling points climb steadily with chain length: gases, then liquids, then waxes. Ethane's two CH₃ groups turn freely against each other.",
                particles: "Longer chains attract each other more. Rotation about the C–C σ bond passes through eclipsed and staggered shapes.",
                symbols: "Conformations drawn as Newman and sawhorse projections; their energy rises and falls every 120°.",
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
          prompt={<p>What decides an alkane&apos;s physical properties, and what shapes can it take?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Alkanes and their shapes">
            <ul className="list-disc space-y-1 pl-5">
              <li>Alkanes are non-polar; their boiling points rise with chain length (stronger London forces) and fall with branching.</li>
              <li>Rotation about C–C single (σ) bonds is free: the shapes it produces are conformations, drawn as sawhorse or Newman projections.</li>
              <li>Ethane&apos;s staggered conformation is 12.5 kJ mol⁻¹ more stable than the eclipsed one (torsional strain from repelling bond pairs).</li>
              <li>The barrier is only about 5 RT at room temperature: conformations interconvert constantly and can&apos;t be isolated.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          {(
            [
              ["Dihedral φ, °", phi, setPhi, 0, 360, 5, "Dihedral angle"],
              ["Temperature, K", tK, setTK, 100, 1000, 10, "Temperature, K"],
            ] as const
          ).map(([label, value, set, min, max, stepV, aria]) => (
            <label key={label} className="flex items-center gap-2">
              <span className="w-28 text-foreground-muted">{label}</span>
              <input type="range" min={min} max={max} step={stepV} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label={aria} />
              <span className="w-12 text-right font-mono">{value}</span>
            </label>
          ))}
          <div className="flex flex-wrap gap-1.5">
            {[0, 60, 120, 180].map((a) => (
              <button key={a} type="button" onClick={() => setPhi(a)} className={pill(phi === a)}>
                {a}° ({conformationName(a)})
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.1" }]}
      title="Alkanes and their shapes"
      chips={[{ label: "Syllabus · Unit 9: “alkanes… conformation (ethane only), physical properties”" }, { label: "NCERT Class XI · Ch. 9" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Numbers" }}
      pulseKey={pulseKey}
    />
  );
}
