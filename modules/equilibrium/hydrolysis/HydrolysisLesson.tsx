"use client";

import { useEffect, useState } from "react";
import { HYDROLYSING_SALTS } from "@/chem-data/acidBase";
import { saltPH, universalIndicator } from "@/chem-engine/equilibrium/acidBase";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { KwBars, PHScale } from "../ph/Scenes";
import { C, CHECK_QUESTIONS, FOUR, LESSON_STEPS, NACL } from "./lessonScript";
import { SaltParents } from "./Scenes";

type Stage = "idle" | "running" | "done";
type SaltResult = ReturnType<typeof saltPH>;

const short = (s: SaltResult) => s.salt.formula;
/** A tube of salt solution: colourless until the indicator goes in (`on`). */
const tube = (s: SaltResult, on: boolean) => {
  const u = universalIndicator(s.pH);
  return { label: short(s), sub: on ? `pH ${s.pH.toFixed(1)} · ${u.name}` : "colourless", water: on ? u.colour : null };
};
const verdict = (s: SaltResult) => (s.kind === "neutral" ? "neutral" : s.kind === "basic" ? "basic" : "acidic");

/** Lesson 6.9 — Hydrolysis of salts. */
export function HydrolysisLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState(false);
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchSalt, setBenchSalt] = useState("CH3COONa");
  const [logC, setLogC] = useState(-1);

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
  if (step.kind === "observe") canNext = seen && !run.running;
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
    setSeen(false);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const saltLines = (s: SaltResult, show: boolean) => [
    { text: s.salt.hydrolysis },
    ...(show
      ? [
          { text: `${s.formula}: ${s.shortcut.toFixed(2)} (formula) · exact ${s.pH.toFixed(2)}` },
          { text: `[H₃O⁺] ${sci(s.H, 2)} M · [OH⁻] ${sci(s.OH, 2)} M`, strong: true },
        ]
      : []),
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Where the salt comes from";

  if (step.kind === "observe") {
    const t = seen ? (run.running ? run.t : 1) : 0;
    const shown = FOUR.filter((_, i) => t > (i + 1) / 5);
    see = <TestTubes tubes={FOUR.map((s, i) => tube(s, t > (i + 1) / 5))} cols={4} caption="0.10 M of each, universal indicator added" />;
    seeSub = "Four salt solutions";
    particles = <PHScale markers={shown.map((s) => ({ label: short(s), pH: s.pH }))} />;
    particlesTitle = "The pH scale";
    particlesSub = "Where each solution sits";
    symbols = <WorkingLines lines={shown.length ? shown.map((s) => ({ text: `${s.salt.name}: pH ${s.pH.toFixed(1)} (${verdict(s)})` })) : [{ text: "All four are salts; all four look like water." }]} />;
  } else if (round) {
    const s = saltPH(round.salt, C);
    see = <TestTubes tubes={[tube(NACL, acted), tube(s, prog > 0.3)]} cols={2} caption="0.10 M, universal indicator; sodium chloride for comparison" />;
    seeSub = s.salt.name;
    particles = (
      <div className="grid w-full gap-2">
        <SaltParents salt={s.salt} verdict={done ? `so the solution is ${verdict(s)}` : undefined} />
        {done && <KwBars pH={s.pH} pOH={s.pOH} />}
      </div>
    );
    symbols = <WorkingLines lines={saltLines(s, done)} />;
  } else if (step.kind === "explore") {
    const s = saltPH(benchSalt, 10 ** logC);
    see = <TestTubes tubes={[tube(s, true)]} cols={1} caption={`${sci(10 ** logC, 1)} M ${s.salt.name}, universal indicator`} />;
    seeSub = s.salt.name;
    particles = (
      <div className="grid w-full gap-2">
        <SaltParents salt={s.salt} verdict={`${verdict(s)}: pH ${s.pH.toFixed(2)}`} />
        <PHScale pointer={s.pH} />
      </div>
    );
    symbols = <WorkingLines lines={[{ text: s.salt.hydrolysis }, { text: `${s.formula}: ${s.shortcut.toFixed(2)}` }, { text: `exact: pH ${s.pH.toFixed(2)}, pOH ${s.pOH.toFixed(2)}`, strong: true }]} />;
  } else {
    see = <TestTubes tubes={FOUR.map((s) => tube(s, true))} cols={4} caption="0.10 M of each, universal indicator" />;
    seeSub = "The four salts";
    particles = <PHScale markers={FOUR.map((s) => ({ label: short(s), pH: s.pH }))} />;
    particlesTitle = "The pH scale";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "strong acid + strong base → neutral", strong: true }, { text: "weak acid + strong base → basic: pH = 7 + ½(pKa + log C)" }, { text: "strong acid + weak base → acidic: pH = 7 − ½(pKb + log C)" }, { text: "weak + weak → pH = 7 + ½(pKa − pKb)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Four colourless salt solutions, each 0.10 M: sodium chloride, sodium ethanoate, ammonium chloride and washing soda. Every one was made by neutralising an acid with a base.</p>
          <button
            type="button"
            disabled={run.running}
            onClick={() => {
              setSeen(true);
              run.start();
              pulse();
            }}
            className="rounded-full border border-panel-border px-2.5 py-1 text-xs hover:border-accent disabled:opacity-40"
          >
            Add universal indicator{seen ? " ✓" : ""}
          </button>
          {seen && !run.running && (
            <LevelLines
              levels={{
                see: "Green, blue, yellow and violet: only sodium chloride is neutral.",
                particles: "Some salt ions react with water, taking or giving H⁺. That's hydrolysis.",
                symbols: "Which ions react depends on how strong the parent acid and base were.",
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
          prompt={<p>Which salts give acidic or basic solutions, and how acidic or basic?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Hydrolysis of salts">
            <ul className="list-disc space-y-1 pl-5">
              <li>Ions from strong acids and strong bases (Cl⁻, NO₃⁻, Na⁺, K⁺) don&apos;t react with water. NaCl and KNO₃ solutions are neutral.</li>
              <li>The anion of a weak acid is a base (Kb = Kw/Ka): CH₃COONa, Na₂CO₃ and NaCN solutions are basic. The weaker the parent acid, the more basic the solution.</li>
              <li>The cation of a weak base is an acid (Ka = Kw/Kb): NH₄Cl solution is acidic.</li>
              <li>A salt of a weak acid and a weak base: both ions react; pH = 7 + ½(pKa − pKb), whichever parent is weaker loses. Ammonium ethanoate is neutral because Ka = Kb.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Any salt from the acid and base tables, at any concentration (Practical C.1).</p>
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">Salt</span>
            <select value={benchSalt} onChange={(e) => setBenchSalt(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Salt">
              {HYDROLYSING_SALTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.formula} ({s.name})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">log C</span>
            <input type="range" min={-3} max={0} step={0.5} value={logC} onChange={(e) => setLogC(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Concentration, log of mol per litre" />
            <span className="w-20 text-right font-mono">{sci(10 ** logC, 1)}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.9" }]}
      title="Hydrolysis of salts"
      chips={[{ label: "Syllabus · Unit 6: “hydrolysis of salts (elementary idea)”" }, { label: "NCERT Class XI · Ch. 6" }, { label: "Practical C.1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Hydrolysis and pH" }}
      pulseKey={pulseKey}
    />
  );
}
