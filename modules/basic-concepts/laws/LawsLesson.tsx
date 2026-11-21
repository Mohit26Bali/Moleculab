"use client";

import { useEffect, useState } from "react";
import type { Equation } from "@/chem-engine/basic-concepts/balance";
import { ReactionLens } from "@/components/chem/ReactionLens";
import type { LensSpecies } from "@/components/chem/reactionLayout";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { CandleSee, GasSee, MgSee, PairSee, SealedSee, WaterSee } from "./BenchScenes";
import { Ledger } from "./Ledger";
import { CHECK_QUESTIONS, EQ, H2_ML, LESSON_STEPS, lensFor, type ExperimentId } from "./lessonScript";
import { DaltonLens, PairLens, type DaltonMode } from "./ParticleScenes";

type Stage = "idle" | "running" | "done";

const RUN_MS: Record<ExperimentId, number> = { mg: 2400, candle: 2800, sealed: 2800, water: 2200, pair: 1600, gas: 2200, dalton: 2600 };

type BenchChoice = { id: "mg" | "candle"; label: string } | { id: "water" | "pair"; label: string } | { id: "gas"; label: string; eq: Equation; first: number; lens: LensSpecies[][] };

const BENCH: BenchChoice[] = [
  { id: "mg", label: "Magnesium ribbon" },
  { id: "candle", label: "Candle" },
  { id: "water", label: "Decompose water" },
  { id: "pair", label: "Water vs hydrogen peroxide" },
  { id: "gas", label: "H₂ + O₂ → steam", eq: EQ.steam, first: H2_ML, lens: [[{ formula: "H2", count: 4 }, { formula: "O2", count: 2 }], [{ formula: "H2O", count: 4 }]] },
  { id: "gas", label: "H₂ + Cl₂ → HCl", eq: EQ.hcl, first: 10, lens: [[{ formula: "H2", count: 2 }, { formula: "Cl2", count: 2 }], [{ formula: "HCl", count: 4 }]] },
  { id: "gas", label: "N₂ + H₂ → NH₃", eq: EQ.nh3, first: 10, lens: [[{ formula: "N2", count: 2 }, { formula: "H2", count: 6 }], [{ formula: "NH3", count: 4 }]] },
];

/** Lesson 1.4 — The laws of chemical combination, and why atoms explain them. */
export function LawsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [dalton, setDalton] = useState<DaltonMode>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchIndex, setBenchIndex] = useState(0);
  const [benchOpen, setBenchOpen] = useState(true);
  const [benchRan, setBenchRan] = useState(false);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;

  // Timed sequence for the running round. Dalton's runs in two stages: single atoms (fail), then molecules (work).
  useEffect(() => {
    if (stage !== "running" || !round) return;
    if (round.id === "dalton" && dalton === "atoms") {
      const t = setTimeout(() => {
        setDalton("molecules");
        setPulseKey((k) => k + 1);
      }, RUN_MS.dalton);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStage("done"), RUN_MS[round.id]);
    return () => clearTimeout(t);
  }, [stage, round, dalton]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  let canNext = false;
  if (round) canNext = stage === "done";
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = () => {
    if (!round) return;
    setStage("running");
    if (round.id === "dalton") setDalton("atoms");
    setPulseKey((k) => k + 1);
  };

  const next = () => {
    setStage("idle");
    setDalton("idle");
    setStepIndex((i) => i + 1);
  };

  const restart = () => {
    setStepIndex(0);
    setPredictions({});
    setStage("idle");
    setDalton("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
    setBenchIndex(0);
    setBenchOpen(true);
    setBenchRan(false);
  };

  // ── What the three panes show ──
  const done = stage !== "idle";
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;

  const lens = (id: ExperimentId, open: boolean, after: boolean) => {
    const l = lensFor(id, open);
    return <ReactionLens key={`${id}-${open}`} reactants={l.reactants} products={l.products} phase={after ? "after" : "before"} caption={l.caption} />;
  };

  if (round) {
    const id = round.id;
    see =
      id === "mg" ? <MgSee burnt={done} /> : id === "candle" ? <CandleSee burnt={done} /> : id === "sealed" ? <SealedSee burnt={done} /> : id === "water" ? <WaterSee done={done} /> : id === "pair" ? <PairSee done={done} /> : <GasSee eq={EQ.steam} firstVolume={H2_ML} done={done} />;
    particles = id === "pair" ? <PairLens done={done} /> : id === "dalton" ? <DaltonLens mode={dalton} /> : lens(id, id === "mg" || id === "candle", done);
    symbols = <Ledger id={id} done={done} />;
  } else if (step.kind === "explore") {
    const choice = BENCH[benchIndex];
    const openable = choice.id === "mg" || choice.id === "candle";
    const open = openable ? benchOpen : false;
    if (choice.id === "gas") {
      see = <GasSee eq={choice.eq} firstVolume={choice.first} done={benchRan} />;
      particles = <ReactionLens key={choice.label} reactants={choice.lens[0]} products={choice.lens[1]} phase={benchRan ? "after" : "before"} />;
      symbols = <Ledger id="gas" done={benchRan} gasEq={choice.eq} gasFirstVolume={choice.first} />;
    } else if (choice.id === "water" || choice.id === "pair") {
      see = choice.id === "water" ? <WaterSee done={benchRan} /> : <PairSee done={benchRan} />;
      particles = choice.id === "water" ? lens("water", false, benchRan) : <PairLens done={benchRan} />;
      symbols = <Ledger id={choice.id} done={benchRan} />;
    } else {
      see = open ? choice.id === "mg" ? <MgSee burnt={benchRan} /> : <CandleSee burnt={benchRan} /> : <SealedSee burnt={benchRan} />;
      particles = lens(choice.id, open, benchRan);
      symbols = <Ledger id={choice.id === "candle" && !open ? "sealed" : choice.id} done={benchRan} open={open} />;
    }
  } else {
    see = <GasSee eq={EQ.steam} firstVolume={H2_ML} done />;
    particles = <DaltonLens mode="molecules" />;
    symbols = <Ledger id="sealed" done />;
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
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
        />
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={
            <p>
              Five experiments, five patterns, and one puzzle. Before revealing: which single idea about matter would explain all of them at once?
            </p>
          }
          buttonLabel="Reveal the laws"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="The laws of chemical combination">
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                <strong>Conservation of mass:</strong> matter is neither created nor destroyed in a reaction (rounds 1–3).
              </li>
              <li>
                <strong>Definite proportions:</strong> a compound always contains the same elements in the same proportion by mass (round 4).
              </li>
              <li>
                <strong>Multiple proportions:</strong> when two elements form more than one compound, the masses of one that combine with a fixed mass
                of the other are in a simple whole-number ratio (round 5).
              </li>
              <li>
                <strong>Gay-Lussac&apos;s law of gaseous volumes:</strong> gases combine in simple whole-number ratios by volume at the same temperature
                and pressure (round 6).
              </li>
              <li>
                <strong>Avogadro&apos;s law:</strong> equal volumes of gases at the same temperature and pressure contain equal numbers of molecules
                (round 7).
              </li>
            </ol>
          </Principle>
          <Principle label="Dalton's atomic theory (1808): why the laws hold">
            <ul className="list-disc space-y-1 pl-5">
              <li>Matter is made of tiny, indivisible atoms.</li>
              <li>All atoms of an element are identical, including in mass; atoms of different elements differ. → definite proportions</li>
              <li>Compounds form when atoms combine in a fixed whole-number ratio. → definite and multiple proportions</li>
              <li>A reaction only rearranges atoms; none are created or destroyed. → conservation of mass</li>
            </ul>
          </Principle>
          <p>
            <strong>Where Dalton fell short:</strong> he couldn&apos;t explain gas volumes until Avogadro added <em>molecules</em> (round 7). We now also
            know atoms are divisible (subatomic particles, Unit 2) and that atoms of one element can differ in mass (isotopes, lesson 1.5).
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Pick an experiment, predict the result, then run it.</p>
          <div className="flex flex-wrap gap-1.5">
            {BENCH.map((b, i) => (
              <button
                key={b.label}
                type="button"
                onClick={() => {
                  setBenchIndex(i);
                  setBenchRan(false);
                  setPulseKey((k) => k + 1);
                }}
                aria-pressed={benchIndex === i}
                className={`rounded-full border px-2.5 py-1 text-xs ${benchIndex === i ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {b.label}
              </button>
            ))}
          </div>
          {(BENCH[benchIndex].id === "mg" || BENCH[benchIndex].id === "candle") && (
            <div className="flex gap-1.5 text-xs" role="radiogroup" aria-label="Open or sealed">
              {[true, false].map((o) => (
                <button
                  key={String(o)}
                  type="button"
                  role="radio"
                  aria-checked={benchOpen === o}
                  onClick={() => {
                    setBenchOpen(o);
                    setBenchRan(false);
                  }}
                  className={`rounded-full border px-2.5 py-1 ${benchOpen === o ? "border-accent bg-accent/20" : "border-panel-border"}`}
                >
                  {o ? "Open to the air" : "Sealed flask"}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={benchRan}
              onClick={() => {
                setBenchRan(true);
                setPulseKey((k) => k + 1);
              }}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              Run it
            </button>
            <button type="button" onClick={() => setBenchRan(false)} className="rounded-lg border border-panel-border px-4 py-2 text-sm hover:border-accent">
              Reset
            </button>
          </div>
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.4" }]}
      title="The laws of chemical combination"
      chips={[{ label: "Syllabus · Unit 1: “Laws of Chemical Combination”, “Dalton's Atomic Theory”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ symbols: "The balanced equation and the bookkeeping" }}
      pulseKey={pulseKey}
    />
  );
}
