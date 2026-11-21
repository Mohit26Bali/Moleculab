"use client";

import { useEffect, useState } from "react";
import { SUBSTANCES, substance } from "@/chem-data/substances";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { molarVolumeL } from "@/chem-engine/basic-concepts/mole";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { PRACTICAL_ACCENT } from "@/constants/theme";
import { formatFormula } from "@/lib/formatFormula";
import { BenchView } from "./BenchView";
import { CountingLens } from "./CountingLens";
import { CHECK_QUESTIONS, DROP_G, LESSON_STEPS, OBSERVE_TARGET_G, SCOOP_G } from "./lessonScript";
import { MoleBridge } from "./MoleBridge";
import { useMoleBench, type CountMode, type Sample } from "./useMoleBench";

const INITIAL: Sample[] = [{ substanceId: "C", massG: 0 }];

/** Watching a round runs in stages: weigh/fill → (optionally) re-count in atoms → done. */
type Stage = "idle" | "filling" | "splitting" | "done";

/**
 * Lesson 1.6 — Counting by weighing: the mole.
 * Three linked views of one bench: balances/syringes (see), the counting
 * lens (particles), and the mole bridge (symbols).
 */
export function MoleLesson() {
  const bench = useMoleBench(INITIAL);
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const { setCountMode, zoomSettled } = bench;

  // Advance the watching stages once the lens has finished zooming.
  useEffect(() => {
    if (!zoomSettled) return;
    if (stage === "filling") {
      const t = setTimeout(() => {
        if (round?.countAtoms) {
          setCountMode("atoms");
          setStage("splitting");
        } else setStage("done");
      }, 1000);
      return () => clearTimeout(t);
    }
    if (stage === "splitting") {
      const t = setTimeout(() => setStage("done"), 1300);
      return () => clearTimeout(t);
    }
  }, [stage, zoomSettled, round, setCountMode]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  const carbonMass = bench.samples[0]?.substanceId === "C" ? bench.samples[0].massG : 0;
  const observeDone = carbonMass >= OBSERVE_TARGET_G - 1e-9 && zoomSettled;

  let canNext = false;
  if (step.kind === "observe") canNext = observeDone;
  else if (step.kind === "predict") canNext = stage === "done";
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const next = () => {
    setStage("idle");
    setCountMode("units");
    setStepIndex((i) => Math.min(i + 1, LESSON_STEPS.length - 1));
  };

  const restart = () => {
    bench.reset(INITIAL);
    setStepIndex(0);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
  };

  const act = () => {
    if (!round) return;
    bench.setCountMode("units");
    bench.setSamples(round.setup);
    setStage("filling");
  };

  // The bench tool: a scoop of carbon while observing; on the free bench, a scoop or dropper for whatever is in station 1.
  let tool: Parameters<typeof BenchView>[0]["tool"] = null;
  if (step.kind === "observe") {
    tool = { kind: "scoop", label: `Scoop of carbon (${SCOOP_G.toFixed(1)} g)`, onUse: () => bench.addMass(0, SCOOP_G) };
  } else if (step.kind === "explore") {
    const s = substance(bench.samples[0].substanceId);
    if (s.state === "solid") tool = { kind: "scoop", label: `Scoop of ${s.name.toLowerCase()} (${SCOOP_G.toFixed(1)} g)`, onUse: () => bench.addMass(0, SCOOP_G) };
    if (s.state === "liquid") tool = { kind: "dropper", label: `One drop of ${s.name.toLowerCase()} (${DROP_G} g)`, onUse: () => bench.addMass(0, DROP_G) };
  }

  const narration = (
    <StepPanel
      stepIndex={stepIndex}
      totalSteps={LESSON_STEPS.length}
      title={step.title}
      nextTitle={LESSON_STEPS[stepIndex + 1]?.title}
      canNext={canNext}
      onNext={next}
      onRestart={restart}
    >
      {step.kind === "observe" && <ObserveBody massG={carbonMass} done={observeDone} />}

      {round && (
        <PredictionCard
          question={round.question}
          options={round.options}
          correct={round.correct}
          chosen={predictions[round.id]}
          onChoose={(id) => setPredictions((p) => ({ ...p, [round.id]: id }))}
          phase={phase}
          action={
            <button type="button" onClick={act} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
              {round.actLabel}
            </button>
          }
          watching={round.watching}
          explanation={round.explanation}
          after={round.countAtoms ? <CountToggle mode={bench.countMode} onChange={bench.setCountMode} /> : undefined}
        />
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={
            <p>
              You&apos;ve been converting between grams, moles, particles and litres all lesson. Before revealing it: what
              single quantity sat in the middle of every conversion?
            </p>
          }
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="The mole">
            One mole is the amount of substance that contains <strong>6.022 × 10²³</strong> particles (atoms, molecules,
            ions or formula units): the <strong>Avogadro constant, Nₐ</strong>. NCERT defines it as the number of atoms
            in exactly 12 g of carbon-12; since 2019 the SI fixes Nₐ at exactly 6.02214076 × 10²³ mol⁻¹. The two agree.
          </Principle>
          <Principle label="Molar mass and molar volume">
            <strong>Molar mass M</strong> (g mol⁻¹) is the mass of one mole, numerically equal to the atomic, molecular or
            formula mass in u. Any ideal gas at STP has a <strong>molar volume Vₘ = {molarVolumeL().toFixed(1)} L mol⁻¹</strong>.
          </Principle>
          <p className="rounded-lg border border-panel-border px-3 py-2 text-center font-mono">n = m / M = N / Nₐ = V / Vₘ</p>
          <p>
            <strong>The rule that prevents most mole mistakes:</strong> always ask <em>a mole of what?</em> 1 mol of O₂ is
            Nₐ molecules but 2Nₐ atoms (round 2), and the same counting trap catches water (round 3).
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && <ExploreControls samples={bench.samples} countMode={bench.countMode} onSamples={bench.setSamples} onCountMode={bench.setCountMode} />}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.6" }]}
      title="Counting by weighing: the mole"
      chips={[
        { label: "Syllabus · Unit 1: “Mole Concept and Molar Masses”" },
        { label: "Practical E.1 · using a balance", colour: PRACTICAL_ACCENT },
        { label: "NCERT Class XI · Ch. 1" },
      ]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={<BenchView readings={bench.readings} tool={tool} />}
      particles={<CountingLens readings={bench.readings} counts={bench.counts} countMode={bench.countMode} displayedK={bench.displayedK} />}
      symbols={<MoleBridge readings={bench.readings} countMode={bench.countMode} />}
      subtitles={{ see: "Balances and gas syringes — the macroscopic level", particles: "Close-up, plus a counting grid that zooms out by powers of ten", symbols: "The mole bridge: mass ↔ moles ↔ particles ↔ volume" }}
      pulseKey={bench.pulseKey}
    />
  );
}

function ObserveBody({ massG, done }: { massG: number; done: boolean }) {
  if (!done) {
    return (
      <>
        <p>
          On the bench: a jar of <strong>carbon</strong> (graphite powder) and a digital balance. Drag scoops of carbon onto
          the balance until it reads at least <strong>{OBSERVE_TARGET_G} g</strong>.
        </p>
        <p className="text-foreground-muted">Keep an eye on the particle lens while you do it. {massG > 0 && `So far: ${massG.toFixed(1)} g.`}</p>
      </>
    );
  }
  return (
    <>
      <p>
        You&apos;ve weighed out {massG.toFixed(1)} g of carbon, a small heap you could hold in one hand. Now look closer:
      </p>
      <LevelLines
        levels={{
          see: "A small pile of black powder on the balance.",
          particles: "To fit it in, the lens had to zoom out over and over, ten-fold each time. Each dot is now 10²² atoms: about 6 × 10²³ carbon atoms in all.",
          symbols: "n = m/M = 12.0 g ÷ 12.011 g mol⁻¹ ≈ 1 mol. A mole is just a count, 6.022 × 10²³ things, the way a dozen is 12 things.",
        }}
      />
      <p className="text-foreground-muted">Nobody counted those atoms; the balance did. That&apos;s the trick this lesson is about: counting by weighing.</p>
    </>
  );
}

function CountToggle({ mode, onChange }: { mode: CountMode; onChange: (m: CountMode) => void }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-foreground-muted">Lens counts:</span>
      {(["units", "atoms"] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          aria-pressed={mode === m}
          className={`rounded-full border px-2.5 py-0.5 ${mode === m ? "border-accent bg-accent/20" : "border-panel-border"}`}
        >
          {m === "units" ? "particles" : "atoms"}
        </button>
      ))}
    </div>
  );
}

function ExploreControls({ samples, countMode, onSamples, onCountMode }: { samples: Sample[]; countMode: CountMode; onSamples: (s: Sample[]) => void; onCountMode: (m: CountMode) => void }) {
  const update = (i: number, patch: Partial<Sample>) => onSamples(samples.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const molarMassOf = (id: string) => molarMass(substance(id).formula);

  return (
    <>
      <p>Everything is unlocked. Pick substances, set amounts, and predict the counts before you look.</p>
      {samples.map((s, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-panel-border p-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-foreground-muted" htmlFor={`substance-${i}`}>
              Sample {i + 1}
            </label>
            <select
              id={`substance-${i}`}
              value={s.substanceId}
              onChange={(e) => update(i, { substanceId: e.target.value })}
              className="flex-1 rounded border border-panel-border bg-background px-2 py-1 text-sm"
            >
              {SUBSTANCES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} ({formatFormula(x.formula)})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <label htmlFor={`mass-${i}`} className="text-foreground-muted">
              Mass (g)
            </label>
            <input
              id={`mass-${i}`}
              type="number"
              min={0}
              step="any"
              value={Number(s.massG.toFixed(4))}
              onChange={(e) => update(i, { massG: Math.max(0, Number(e.target.value) || 0) })}
              className="w-24 rounded border border-panel-border bg-background px-2 py-1 font-mono"
            />
            <button type="button" className="rounded border border-panel-border px-2 py-1 hover:border-accent" onClick={() => update(i, { massG: molarMassOf(s.substanceId) })}>
              1 mol
            </button>
            <button type="button" className="rounded border border-panel-border px-2 py-1 hover:border-accent" onClick={() => update(i, { massG: s.massG * 10 })}>
              ×10
            </button>
            <button type="button" className="rounded border border-panel-border px-2 py-1 hover:border-accent" onClick={() => update(i, { massG: s.massG / 10 })}>
              ÷10
            </button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {samples.length === 1 ? (
          <button type="button" className="rounded-lg border border-panel-border px-3 py-1.5 text-xs hover:border-accent" onClick={() => onSamples([...samples, { substanceId: "H2O", massG: molarMassOf("H2O") }])}>
            + Compare with a second sample
          </button>
        ) : (
          <button type="button" className="rounded-lg border border-panel-border px-3 py-1.5 text-xs hover:border-accent" onClick={() => onSamples(samples.slice(0, 1))}>
            Remove second sample
          </button>
        )}
        <CountToggle mode={countMode} onChange={onCountMode} />
      </div>
      <ul className="list-disc space-y-1 pl-5 text-xs text-foreground-muted">
        <li>Which has more atoms: 10 g of sugar or 10 g of salt? Predict, then check.</li>
        <li>Make 1 mol of CH₄ and 1 mol of CO₂. Same volume? Same mass?</li>
        <li>Find the mass of water that holds as many molecules as 1 mol of iron has atoms.</li>
      </ul>
    </>
  );
}
