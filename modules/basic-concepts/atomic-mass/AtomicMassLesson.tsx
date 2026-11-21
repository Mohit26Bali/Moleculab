"use client";

import { useEffect, useState } from "react";
import { ISOTOPES, isotopesOf } from "@/chem-data/isotopes";
import { withLighterAbundance } from "@/chem-engine/basic-concepts/isotopes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { FormulaMassTool } from "../tools/FormulaMassTool";
import { FormulaMassLedger, HydrogenLedger, LatticeLens, PartsLens, PrecisionScale, SaltSee } from "./HydrogenSaltScenes";
import { AverageWorking, IsotopeSample } from "./IsotopeScenes";
import { CHECK_QUESTIONS, CL_AVERAGE, LESSON_STEPS, OBSERVE_TARGET_COUNT, type RoundId } from "./lessonScript";
import { MassSpectrometer } from "./MassSpectrometer";

type Stage = "idle" | "running" | "done";
const RUN_MS: Record<RoundId, number> = { average: 1300, half: 2200, hydrogen: 2600, salt: 1800 };

/** Lesson 1.5 — How much does an atom weigh? */
export function AtomicMassLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [symbol, setSymbol] = useState("Cl");
  const [lighterPct, setLighterPct] = useState<number | null>(null);
  const [spectrometerOn, setSpectrometerOn] = useState(false);
  const [counts, setCounts] = useState<number[]>([]);
  const [formula, setFormula] = useState("NaCl");

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const element = isotopesOf(symbol);
  const twoIsotopes = element.isotopes.length === 2;
  const isotopes = lighterPct !== null && twoIsotopes ? withLighterAbundance(element.isotopes, lighterPct) : element.isotopes;
  const sampleKey = `${symbol}:${lighterPct ?? "real"}`;
  const detected = counts.reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const t = setTimeout(() => setStage("done"), RUN_MS[round.id]);
    return () => clearTimeout(t);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  let canNext = false;
  if (step.kind === "observe") canNext = detected >= OBSERVE_TARGET_COUNT;
  else if (round) canNext = stage === "done";
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = () => {
    setStage("running");
    setPulseKey((k) => k + 1);
  };

  const setAbundance = (pct: number) => {
    setLighterPct(pct);
    setCounts([]);
    if (round?.id === "half" && stage === "idle" && predictions.half && Math.abs(pct - 50) <= 0.5) act();
  };

  const next = () => {
    setStage("idle");
    setStepIndex((i) => i + 1);
    const nextStep = LESSON_STEPS[stepIndex + 1];
    // The real abundances come back after the 50 : 50 experiment.
    if (nextStep?.kind === "predict" && nextStep.round.id !== "half") setLighterPct(null);
    if (nextStep?.kind === "pattern") {
      setSymbol("Cl");
      setLighterPct(null);
    }
  };

  const restart = () => {
    setStepIndex(0);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
    setSymbol("Cl");
    setLighterPct(null);
    setSpectrometerOn(false);
    setCounts([]);
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  if (round?.id === "hydrogen") {
    see = <PrecisionScale done={stage !== "idle"} />;
    particles = <PartsLens done={stage !== "idle"} />;
    symbols = <HydrogenLedger done={stage === "done"} />;
  } else if (round?.id === "salt") {
    see = <SaltSee />;
    particles = <LatticeLens done={stage !== "idle"} />;
    symbols = <FormulaMassLedger done={stage === "done"} />;
  } else {
    see = (
      <>
        <MassSpectrometer symbol={symbol} isotopes={isotopes} running={spectrometerOn} resetKey={sampleKey} onCounts={setCounts} />
        <p className="sr-only" aria-live="polite" data-testid="detector-summary">
          {detected > 0 ? `Detected ${detected} atoms: ${isotopes.map((iso, k) => `mass number ${iso.massNumber}: ${(((counts[k] ?? 0) / detected) * 100).toFixed(0)} percent`).join("; ")}` : "No atoms detected yet."}
        </p>
      </>
    );
    particles = <IsotopeSample element={element} isotopes={isotopes} highlight={round?.id === "average" && stage !== "idle"} />;
    symbols = <AverageWorking element={element} isotopes={isotopes} />;
  }

  const abundanceSlider = twoIsotopes && (
    <div className="space-y-1">
      <label htmlFor="abundance" className="block text-xs text-foreground-muted">
        Abundance of the lighter isotope: <strong className="font-mono text-foreground">{(lighterPct ?? element.isotopes[0].abundance).toFixed(1)} %</strong>
      </label>
      <input id="abundance" type="range" min={0} max={100} step={0.5} value={lighterPct ?? element.isotopes[0].abundance} onChange={(e) => setAbundance(Number(e.target.value))} className="w-full accent-indigo-500" />
      {lighterPct !== null && (
        <button type="button" onClick={() => setAbundance(element.isotopes[0].abundance)} className="text-xs text-foreground-muted underline">
          Back to the real abundance
        </button>
      )}
    </div>
  );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            A single atom is far too light for any balance. Instead, a <strong>mass spectrometer</strong> turns atoms into ions and sends them
            through a magnetic field, which bends lighter ions more. Where an ion lands tells you its mass.
          </p>
          {!spectrometerOn ? (
            <button
              type="button"
              onClick={() => {
                setSpectrometerOn(true);
                setPulseKey((k) => k + 1);
              }}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
            >
              Feed in chlorine and start
            </button>
          ) : detected < OBSERVE_TARGET_COUNT ? (
            <p className="text-foreground-muted">Counting… {detected} atoms detected.</p>
          ) : (
            <LevelLines
              levels={{
                see: "Two peaks, not one, and the left one is about three times taller.",
                particles: "So chlorine atoms come in two different masses. The close-up shows why: the same 17 protons, but 18 or 20 neutrons.",
                symbols: "Each peak sits at an exact mass, 34.969 u and 36.966 u. Keep those numbers in mind for the next question.",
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
          onChoose={(id) => setPredictions((p) => ({ ...p, [round.id]: id }))}
          phase={phase}
          action={
            round.id === "half" ? (
              <>
                <p className="mb-2 text-xs">{round.actLabel}.</p>
                {abundanceSlider}
              </>
            ) : (
              <button type="button" onClick={act} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
                {round.actLabel}
              </button>
            )
          }
          watching={round.watching}
          explanation={round.explanation}
          after={round.id === "half" ? abundanceSlider : undefined}
        />
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={<p>Atoms are weighed against one standard, and real samples are mixtures of isotopes. Before revealing: what exactly does &quot;atomic mass 35.45 u&quot; describe?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="The atomic mass unit">
            1 u (unified atomic mass unit; NCERT also writes amu) is exactly <strong>one-twelfth of the mass of one ¹²C atom</strong>, about
            1.66 × 10⁻²⁴ g. Every other atomic mass is measured relative to it.
          </Principle>
          <Principle label="Average atomic mass">
            Most elements are mixtures of isotopes, so the atomic mass in tables is an <strong>abundance-weighted average</strong>: Ā = Σ (fraction ×
            isotopic mass). That&apos;s why chlorine is {CL_AVERAGE.toFixed(2)} u even though every atom is either 34.969 u or 36.966 u.
          </Principle>
          <Principle label="Molecular mass and formula mass">
            <strong>Molecular mass</strong> is the sum of the atomic masses in one molecule (H₂O: 18.015 u). Ionic compounds have no molecules, so
            for them the same sum over one formula unit is called the <strong>formula mass</strong> (NaCl: 58.44 u).
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Choose an element, run the spectrometer, and change the abundances to see the average move.</p>
          <div className="flex flex-wrap gap-1.5">
            {ISOTOPES.map((e) => (
              <button
                key={e.symbol}
                type="button"
                aria-pressed={symbol === e.symbol}
                onClick={() => {
                  setSymbol(e.symbol);
                  setLighterPct(null);
                  setCounts([]);
                  setSpectrometerOn(true);
                  setPulseKey((k) => k + 1);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs ${symbol === e.symbol ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {e.name}
              </button>
            ))}
          </div>
          {abundanceSlider}
          {symbol === "H" && <p className="text-xs text-foreground-muted">Deuterium is so rare (0.0115 %) that its peak barely registers: watch for the occasional pink ion.</p>}
          <div className="border-t border-panel-border pt-3">
            <h3 className="mb-2 text-sm font-semibold">Formula mass</h3>
            <FormulaMassTool value={formula} onChange={setFormula} inputId="bench-formula" />
          </div>
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.5" }]}
      title="How much does an atom weigh?"
      chips={[{ label: "Syllabus · Unit 1: “Atomic and Molecular Masses”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{
        see: round?.id === "hydrogen" ? "A high-precision mass scale around 1 u" : round?.id === "salt" ? "Salt and water, as you'd see them" : "A mass spectrometer sorting atoms by mass",
        particles: round?.id === "hydrogen" ? "Atoms built from their parts" : round?.id === "salt" ? "Inside a salt crystal, and inside water" : "A sample of atoms, and what makes each isotope different",
        symbols: "The arithmetic of atomic masses",
      }}
      pulseKey={pulseKey}
    />
  );
}
