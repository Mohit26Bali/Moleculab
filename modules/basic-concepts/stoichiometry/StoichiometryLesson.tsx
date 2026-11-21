"use client";

import { useEffect, useState } from "react";
import { balanceEquation, isBalanced, isSimplest, type Equation } from "@/chem-engine/basic-concepts/balance";
import { limitingReagent, moleculesToDraw, percentYield } from "@/chem-engine/basic-concepts/stoichiometry";
import { PairingLens } from "@/components/chem/PairingLens";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { GasSee } from "../laws/BenchScenes";
import { PairLens } from "../laws/ParticleScenes";
import { AMMONIA, BENCH_EQUATIONS, CHECK_QUESTIONS, LESSON_STEPS, SKELETON, WATER, type RoundId } from "./lessonScript";
import { AtomCounter, CoefficientEditor, MassBars, MoleculeSides, StoichTable, SubscriptSymbols, SubstancesSee, type Scenario } from "./Scenes";

type Stage = "idle" | "running" | "done";
const RUN_MS: Record<RoundId, number> = { subscripts: 1200, limiting: 4200, total: 1500, ammonia: 5000 };

type Bench = { ok: true; scenario: Scenario } | { ok: false; message: string };

/** Works out the bench scenario (or why it can't), without rendering. */
function solveBench(text: string, masses: Record<string, string>): Bench {
  try {
    const b = balanceEquation(text);
    if (!b.ok) return { ok: false, message: b.message };
    const given = Object.fromEntries(b.equation.reactants.map((t) => [t.formula, Number(masses[t.formula] ?? 10)]));
    if (Object.values(given).some((m) => !(m > 0))) return { ok: false, message: "Give every reactant a mass above zero." };
    return { ok: true, scenario: { eq: b.equation, given, result: limitingReagent(b.equation, given), unit: "g" } };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

/** Lesson 1.8 — Balancing and the limiting reagent. */
export function StoichiometryLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [eq, setEq] = useState<Equation>(SKELETON);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchText, setBenchText] = useState(BENCH_EQUATIONS[2]);
  const [benchMasses, setBenchMasses] = useState<Record<string, string>>({});
  const [benchRan, setBenchRan] = useState(false);
  const [benchActual, setBenchActual] = useState("");

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const balancedNow = isBalanced(eq) && isSimplest(eq);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const t = setTimeout(() => setStage("done"), RUN_MS[round.id]);
    return () => clearTimeout(t);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  let canNext = false;
  if (step.kind === "observe") canNext = balancedNow;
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
    setEq(SKELETON);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
    setBenchRan(false);
  };

  const bench = solveBench(benchText, benchMasses);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  const limitingPanes = (s: Scenario, after: boolean, showTotals = false) => {
    const { counts } = moleculesToDraw(s.eq, s.result);
    see = <MassBars s={s} after={after} showTotals={showTotals} />;
    particles = <PairingLens key={JSON.stringify(s.given)} eq={s.eq} counts={counts} phase={after ? "after" : "before"} />;
    symbols = <StoichTable s={s} after={after} />;
  };

  if (step.kind === "observe") {
    const ok = isBalanced(eq);
    see = (
      <div>
        <GasSee eq={eq} firstVolume={5 * eq.reactants[0].coefficient} done={ok} />
        {!ok && <p className="text-center text-xs text-red-400">Unbalanced: atoms appear or vanish, so no real reaction can look like this.</p>}
      </div>
    );
    particles = <MoleculeSides eq={eq} />;
    symbols = <AtomCounter eq={eq} />;
  } else if (round?.id === "subscripts") {
    see = <SubstancesSee />;
    particles = <PairLens done={stage !== "idle"} />;
    symbols = <SubscriptSymbols done={stage !== "idle"} />;
  } else if (round?.id === "limiting") limitingPanes(WATER, stage !== "idle");
  else if (round?.id === "total") limitingPanes(WATER, true, stage !== "idle");
  else if (round?.id === "ammonia") limitingPanes(AMMONIA, stage !== "idle");
  else if (step.kind === "explore") {
    if (bench.ok) limitingPanes(bench.scenario, benchRan, benchRan);
    else {
      see = particles = null;
      symbols = <p className="text-sm text-red-400">{bench.message}</p>;
    }
  } else limitingPanes(WATER, true, true);

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            Hydrogen burns in oxygen to make water. Use the ▲ ▼ arrows to change the <strong>coefficients</strong> (how many of each molecule) until every atom
            balances. The formulas themselves are locked.
          </p>
          <CoefficientEditor eq={eq} onChange={setEq} locked={balancedNow} />
          {balancedNow && (
            <LevelLines
              levels={{
                see: "The gases now react in a 2 : 1 volume ratio and give 2 volumes of steam (Gay-Lussac, lesson 1.4).",
                particles: "4 H atoms and 2 O atoms on each side: nothing created, nothing destroyed.",
                symbols: "2H₂ + O₂ → 2H₂O. The coefficients are the recipe: 2 molecules (or moles) of H₂ for every 1 of O₂.",
              }}
            />
          )}
          {!balancedNow && isBalanced(eq) && <p className="text-xs text-amber-400">Balanced, but not with the smallest whole numbers yet.</p>}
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
          prompt={<p>You found the limiting reagent twice, once with grams and once with kilograms. What did you divide by what, every time?</p>}
          buttonLabel="Reveal the method"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="The stoichiometry method">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Write the balanced equation (change coefficients, never subscripts).</li>
              <li>Convert each reactant&apos;s mass to moles.</li>
              <li>
                Divide each by its coefficient. The <strong>smallest</strong> belongs to the <strong>limiting reagent</strong>; the others are in excess.
              </li>
              <li>Moles of product = its coefficient × that smallest value; then convert to grams.</li>
              <li>Excess left over = what was supplied − what reacted.</li>
            </ol>
          </Principle>
          <p>
            Mass is conserved for everything in the vessel, leftovers included. For gases at the same temperature and pressure you can use volumes directly
            in place of moles (lesson 1.6).
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Pick or type any reaction (it&apos;s balanced for you), set the masses, and predict the limiting reagent before you run it.</p>
          <div className="flex flex-wrap gap-1.5">
            {BENCH_EQUATIONS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setBenchText(t);
                  setBenchRan(false);
                  setBenchMasses({});
                }}
                aria-pressed={benchText === t}
                className={`rounded-full border px-2.5 py-1 font-mono text-xs ${benchText === t ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {formatFormula(t.replace(" -> ", " → "))}
              </button>
            ))}
          </div>
          <label className="block text-xs text-foreground-muted" htmlFor="bench-eq">
            Or type one (use -&gt; and spaces around +)
          </label>
          <input
            id="bench-eq"
            value={benchText}
            onChange={(e) => {
              setBenchText(e.target.value);
              setBenchRan(false);
            }}
            spellCheck={false}
            className="w-full rounded border border-panel-border bg-background px-3 py-1.5 font-mono text-sm"
          />
          {bench.ok && (
            <div className="space-y-1">
              {bench.scenario.eq.reactants.map((t) => (
                <div key={t.formula} className="flex items-center gap-2 text-sm">
                  <label htmlFor={`m-${t.formula}`} className="w-16 font-mono">
                    {formatFormula(t.formula)}
                  </label>
                  <input
                    id={`m-${t.formula}`}
                    aria-label={`Mass of ${formatFormula(t.formula)} in grams`}
                    type="number"
                    min={0}
                    step="any"
                    value={benchMasses[t.formula] ?? "10"}
                    onChange={(e) => {
                      setBenchMasses((m) => ({ ...m, [t.formula]: e.target.value }));
                      setBenchRan(false);
                    }}
                    className="w-24 rounded border border-panel-border bg-background px-2 py-1 font-mono"
                  />
                  <span className="text-foreground-muted">g</span>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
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
              {benchRan && (
                <div className="space-y-1 border-t border-panel-border pt-2 text-xs">
                  <p className="text-[10px] uppercase tracking-wide text-foreground-muted">Beyond the syllabus: % yield</p>
                  <div className="flex items-center gap-2">
                    <label htmlFor="actual">Actual mass of {formatFormula(bench.scenario.eq.products[0].formula)} collected (g)</label>
                    <input id="actual" type="number" min={0} step="any" value={benchActual} onChange={(e) => setBenchActual(e.target.value)} className="w-20 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
                  </div>
                  {Number(benchActual) > 0 && (
                    <p>
                      % yield = {benchActual} ÷ {bench.scenario.result.massReacting[bench.scenario.eq.products[0].formula].toFixed(2)} × 100 ={" "}
                      <strong>{percentYield(Number(benchActual), bench.scenario.result.massReacting[bench.scenario.eq.products[0].formula]).toFixed(1)} %</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.8" }]}
      title="Balancing and the limiting reagent"
      chips={[{ label: "Syllabus · Unit 1: “Stoichiometry and Stoichiometric Calculations”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{
        see: step.kind === "observe" ? "Gas volumes follow the coefficients" : round?.id === "subscripts" ? "Two different substances" : "Masses in a sealed vessel, before and after",
        particles: step.kind === "observe" ? "Molecules per coefficient, each side" : round?.id === "subscripts" ? "Count the oxygen" : "Molecules pair off until one kind runs out",
        symbols: "The working",
      }}
      pulseKey={pulseKey}
    />
  );
}
