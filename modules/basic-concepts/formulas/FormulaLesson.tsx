"use client";

import { useEffect, useState } from "react";
import { empiricalFromPercent, molecularFromEmpirical, type EmpiricalResult, type PercentRow } from "@/chem-engine/basic-concepts/composition";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { EMPIRICAL_PRESETS, EmpiricalTool } from "../tools/EmpiricalTool";
import { CHECK_QUESTIONS, LESSON_STEPS, MAG, MAGNETITE, NCERT, NCERT_COMPOUND, NCERT_MOLECULAR, type RoundId } from "./lessonScript";
import { AtomGrouping, CompositionSee, EmpiricalTable, type Phase } from "./Scenes";

type Stage = "idle" | "running" | "done";
const RUN_MS: Record<RoundId, number> = { moles: 1600, ratio: 2000, molecular: 2400, messy: 2200 };

/** The phase each step starts in, and the phase its experiment moves to. */
const PHASES: Record<RoundId | "observe", [Phase, Phase]> = {
  observe: ["hidden", "mass"],
  moles: ["mass", "moles"],
  ratio: ["moles", "units"],
  molecular: ["units", "molecules"],
  messy: ["ratio", "units"],
};

/** How many formula units to draw: enough to see the pattern, few enough to read. A whole number of molecules. */
function unitsToDraw(subscripts: Record<string, number>, n: number): number {
  const perUnit = Object.values(subscripts).reduce((a, b) => a + b, 0);
  return n * Math.max(1, Math.floor(Math.min(4, Math.floor(20 / perUnit)) / n));
}

/** Lesson 1.7 — From percentages to formulas. */
export function FormulaLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [sampled, setSampled] = useState(false);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchRows, setBenchRows] = useState<PercentRow[]>(EMPIRICAL_PRESETS[2].rows);
  const [benchMolar, setBenchMolar] = useState(String(EMPIRICAL_PRESETS[2].molarMass ?? ""));

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const t = setTimeout(() => setStage("done"), RUN_MS[round.id]);
    return () => clearTimeout(t);
  }, [stage, round]);

  const roundPhase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  let canNext = false;
  if (step.kind === "observe") canNext = sampled;
  else if (round) canNext = stage === "done";
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = () => {
    setStage("running");
    setPulseKey((k) => k + 1);
  };
  const next = () => {
    setStage("idle");
    setStepIndex((i) => i + 1);
    setPulseKey((k) => k + 1);
  };
  const restart = () => {
    setStepIndex(0);
    setPredictions({});
    setStage("idle");
    setSampled(false);
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  // ── What the panes show ──
  let result: EmpiricalResult = NCERT;
  let compound = NCERT_COMPOUND;
  let phase: Phase = "molecules";
  let molecular: { n: number; empiricalMass: number; formula: string; molarMass: number } | undefined = { ...NCERT_MOLECULAR, molarMass: NCERT_COMPOUND.molarMass! };
  let benchError: string | null = null;

  if (step.kind === "observe") phase = PHASES.observe[sampled ? 1 : 0];
  else if (round) {
    phase = PHASES[round.id][stage === "idle" ? 0 : 1];
    if (round.id === "messy") {
      result = MAG;
      compound = MAGNETITE;
      molecular = undefined;
    }
  } else if (step.kind === "explore") {
    compound = { id: "bench", name: "your compound", rows: benchRows, appearance: "#e5e5e7" };
    molecular = undefined;
    try {
      result = empiricalFromPercent(benchRows);
      const M = Number(benchMolar);
      phase = "units"; // for data that fits no formula, this shows the failed multiplier search and why
      if (result.ok && benchMolar !== "" && M > 0) {
        try {
          molecular = { ...molecularFromEmpirical(result.formula, M), molarMass: M };
          phase = "molecules";
        } catch (e) {
          benchError = e instanceof Error ? e.message : String(e);
        }
      }
    } catch (e) {
      benchError = e instanceof Error ? e.message : String(e);
    }
  }

  const n = molecular?.n ?? 1;
  const subscripts = result.ok ? result.subscripts : null;

  const see = <CompositionSee result={result} name={compound.name} appearance={compound.appearance} phase={phase} />;
  const particles = subscripts ? (
    <AtomGrouping key={`${compound.id}-${JSON.stringify(subscripts)}-${n}`} subscripts={subscripts} formula={result.ok ? result.formula : ""} units={unitsToDraw(subscripts, n)} n={n} phase={phase} />
  ) : (
    <p className="p-6 text-center text-sm text-foreground-muted">No whole-number formula fits these numbers, so there&apos;s no repeating unit to draw.</p>
  );
  const symbols = (
    <>
      <EmpiricalTable result={result} phase={phase} molecular={molecular} />
      {benchError && <p className="mt-2 text-sm text-red-400">{benchError}</p>}
    </>
  );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" &&
        (!sampled ? (
          <>
            <p>
              A lab analyses {NCERT_COMPOUND.name} and reports its composition <strong>by mass</strong>:{" "}
              {NCERT_COMPOUND.rows.map((r) => `${r.percent} % ${r.element}`).join(", ")}. What is its formula?
            </p>
            <p className="text-foreground-muted">Percentages are awkward to work with. Start by imagining exactly 100 g of it.</p>
            <button
              type="button"
              onClick={() => {
                setSampled(true);
                setPulseKey((k) => k + 1);
              }}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
            >
              Take a 100 g sample
            </button>
          </>
        ) : (
          <LevelLines
            levels={{
              see: "In exactly 100 g, the percentages become grams: 4.07 g H, 24.27 g C, 71.65 g Cl.",
              particles: "But a formula counts atoms, not grams, and atoms of different elements weigh different amounts.",
              symbols: "So the next step is always: grams → moles.",
            }}
          />
        ))}

      {round && (
        <PredictionCard
          question={round.question}
          options={round.options}
          correct={round.correct}
          chosen={predictions[round.id]}
          onChoose={(id) => setPredictions((p) => ({ ...p, [round.id]: id }))}
          phase={roundPhase}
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
          prompt={<p>You turned mass percentages into a molecular formula in four moves. Can you list them before revealing?</p>}
          buttonLabel="Reveal the method"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="Percentages → empirical formula">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Take 100 g: mass % becomes grams.</li>
              <li>Divide each by its atomic mass: grams become moles.</li>
              <li>Divide every value by the smallest.</li>
              <li>
                If they aren&apos;t whole numbers, multiply them all by the smallest number that makes them whole (within experimental error, ±0.1): a
                ratio ending in .5 → ×2; .33 or .67 → ×3; .25 or .75 → ×4.
              </li>
            </ol>
          </Principle>
          <Principle label="Empirical and molecular formula">
            The <strong>empirical formula</strong> is the simplest whole-number ratio of atoms. The <strong>molecular formula</strong> is the actual number
            in one molecule: a whole-number multiple, n = molar mass ÷ empirical formula mass. Different compounds can share an empirical formula (C₂H₂
            and C₆H₆ are both CH).
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Enter any composition (or pick a preset) and watch the working, the atoms and the formula update. Try &quot;Bad data&quot;.</p>
          <EmpiricalTool rows={benchRows} onRows={setBenchRows} molarMass={benchMolar} onMolarMass={setBenchMolar} />
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.7" }]}
      title="From percentages to formulas"
      chips={[{ label: "Syllabus · Unit 1: “Percentage Composition”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: "The sample, split by mass (and by atoms)", particles: "Atoms in their true proportions, then grouped", symbols: "The working, step by step" }}
      pulseKey={pulseKey}
    />
  );
}
