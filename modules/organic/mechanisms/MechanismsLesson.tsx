"use client";

import { useEffect, useState } from "react";
import { MechanismView, stepAt } from "@/components/chem/MechanismView";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CarbocationBars } from "../effects/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BROMINE, CARBOCATIONS, CHECK_QUESTIONS, LESSON_STEPS, MECHANISMS, PALE_BROMINE, REACTION_TYPES, REAGENTS, mechanism } from "./lessonScript";

type Stage = "idle" | "running" | "done";
type ObsId = "bromine" | "silver";

const AGCL = "#f5f5f4";

/** Bromine water shaken with cyclohexene (decolourised) and hexane (bromine moves into the hexane layer). */
const bromineTubes = (t: number): Tube[] => [
  { label: "cyclohexene", water: t > 0.35 ? null : BROMINE, hexane: null },
  { label: "hexane", sub: "(in the dark)", water: t > 0.35 ? PALE_BROMINE : BROMINE, hexane: t > 0.35 ? BROMINE : null },
];

/** Ethanolic AgNO₃: AgCl from the tertiary chloride fast, the primary barely. */
const silverTubes = (t: number): Tube[] => [
  { label: "2-chloro-2-", sub: "methylpropane", water: t > 0.15 ? "#e7e5e4" : null, precipitate: AGCL, precipitateAmount: Math.min(1, t * 2.2) },
  { label: "1-chlorobutane", water: null, precipitate: AGCL, precipitateAmount: t * 0.08 },
];

function ReagentSort({ upTo }: { upTo: number }) {
  const col = (role: "nucleophile" | "electrophile") => (
    <div className="flex-1 rounded-lg border border-panel-border p-2">
      <p className={`mb-1 text-center text-xs font-semibold ${role === "nucleophile" ? "text-sky-300" : "text-rose-300"}`}>{role === "nucleophile" ? "Nucleophiles: give a pair" : "Electrophiles: accept a pair"}</p>
      <ul className="space-y-1 text-xs">
        {REAGENTS.map((r, i) =>
          r.role === role && i < upTo ? (
            <li key={r.formula} className="flex justify-between gap-2">
              <span className="font-mono font-semibold">{r.formula}</span>
              <span className="text-right text-foreground-muted">{r.why}</span>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
  return (
    <div className="flex w-full gap-2" role="group" aria-label="Reagents sorted">
      {col("nucleophile")}
      {col("electrophile")}
    </div>
  );
}

function TypesTable() {
  return (
    <table className="w-full text-xs">
      <tbody>
        {REACTION_TYPES.map((r) => (
          <tr key={r.type} className="border-t border-panel-border align-top">
            <td className="py-1 pr-2 font-semibold text-amber-300">{r.type}</td>
            <td className="pr-2">{r.what}</td>
            <td className="font-mono text-foreground-muted">{r.example}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Lesson 8.5 — Reaction mechanisms. */
export function MechanismsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("bromine");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [mechId, setMechId] = useState("sn1");
  const [mechStep, setMechStep] = useState(0);
  const arrowRun = useRun(1500);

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
    setObs("bromine");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  /** A whole mechanism played through as p goes 0 → 1 (the last step is the products). */
  const play = (id: string, p: number) => {
    const m = mechanism(id);
    const s = stepAt(m.steps.length, p);
    return { m, s, view: <MechanismView step={m.steps[s.index]} t={s.t * 1.3} label={m.title} /> };
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "The mechanism";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "bromine") {
      see = <TestTubes tubes={bromineTubes(t)} cols={2} caption="Orange bromine water, shaken with each" />;
      seeSub = "Bromine water: an alkene and an alkane";
      particles = <p className="text-sm">Cyclohexene has a C=C double bond; hexane has only single bonds.</p>;
      particlesTitle = "The difference";
      symbols = <WorkingLines lines={t > 0.35 ? [{ text: "cyclohexene: decolourised at once", strong: true }, { text: "hexane: bromine moves into the top layer, no reaction" }] : [{ text: "shaking…" }]} />;
    } else {
      see = <TestTubes tubes={silverTubes(t)} cols={2} caption="Ethanolic silver nitrate" />;
      seeSub = "Two chlorobutanes, both C₄H₉Cl";
      particles = <p className="text-sm">(CH₃)₃C–Cl (tertiary) against CH₃CH₂CH₂CH₂–Cl (primary): the same formula, the Cl on a different kind of carbon.</p>;
      particlesTitle = "The difference";
      symbols = <WorkingLines lines={t > 0.15 ? [{ text: "tertiary: white AgCl within seconds", strong: true }, { text: "primary: hardly any" }] : [{ text: "adding the chlorides…" }]} />;
    }
  } else if (round?.id === "fission") {
    const homo = mechanism("radical").steps;
    const hetero = mechanism("sn1").steps;
    const half = prog < 0.5 ? prog * 2 : 1;
    const second = prog < 0.5 ? 0 : (prog - 0.5) * 2;
    see = (
      <div className="flex w-full flex-col gap-2">
        <MechanismView step={half < 1 || !acted ? homo[0] : homo[1]} t={acted ? half * 1.3 : 0} label="Homolysis of Cl₂" />
        <MechanismView step={second < 1 ? hetero[0] : hetero[1]} t={second * 1.3} label="Heterolysis of C–Cl" />
      </div>
    );
    seeSub = "Cl₂ in light (top); (CH₃)₃C–Cl in water (bottom)";
    particles = <WorkingLines lines={[{ text: "homolytic: Cl• + Cl•, an unpaired electron each" }, ...(prog > 0.5 ? [{ text: "heterolytic: (CH₃)₃C⁺ + Cl⁻, a pair to Cl" }] : [])]} />;
    particlesTitle = "Fragments";
    symbols = <WorkingLines lines={done ? [{ text: "Cl–Cl → 2Cl•  (fishhook arrows)", strong: true }, { text: "(CH₃)₃C–Cl → (CH₃)₃C⁺ + Cl⁻  (full arrow)", strong: true }] : [{ text: "…" }]} />;
  } else if (round?.id === "carbocation") {
    see = <TestTubes tubes={silverTubes(prog)} cols={2} caption="Ethanolic silver nitrate" />;
    seeSub = "AgCl appears as Cl⁻ is released";
    particles = <CarbocationBars items={CARBOCATIONS} upTo={acted ? Math.ceil(prog * 5) : 0} />;
    particlesTitle = "Carbocation stability";
    symbols = <WorkingLines lines={[{ text: "slow step: R–Cl → R⁺ + Cl⁻" }, ...(done ? [{ text: "3° > 2° > 1° > CH₃⁺", strong: true }, { text: "Ag⁺ + Cl⁻ → AgCl↓" }] : [])]} />;
  } else if (round?.id === "reagents") {
    see = <ReagentSort upTo={acted ? Math.ceil(prog * REAGENTS.length * 1.15) : 0} />;
    seeSub = "Eight reagents";
    particles = play("sn2", prog).view;
    particlesTitle = "A nucleophile at work";
    symbols = <WorkingLines lines={[{ text: "Nu:⁻ + R–X → R–Nu + X⁻" }, ...(done ? [{ text: "arrows start at electrons and point where they go", strong: true }] : [])]} />;
  } else if (round?.id === "types") {
    const p = play("bromine", prog);
    see = p.view;
    seeSub = `Bromine + ethene: step ${p.s.index + 1} of ${p.m.steps.length}`;
    particles = done ? <TypesTable /> : <TestTubes tubes={bromineTubes(prog)} cols={2} />;
    particlesTitle = done ? "Four types of reaction" : "On the bench";
    symbols = <WorkingLines lines={[{ text: p.m.equation, strong: done }, { text: "electrophilic addition" }]} />;
  } else if (step.kind === "explore") {
    const m = mechanism(mechId);
    const s = m.steps[mechStep];
    see = <MechanismView step={s} t={arrowRun.running ? arrowRun.t * 1.3 : 1} label={m.title} />;
    seeSub = `${m.title}: step ${mechStep + 1} of ${m.steps.length}`;
    particles = <WorkingLines lines={[{ text: `fission: ${m.fission}` }, { text: `type: ${m.type}`, strong: true }, ...(s.note ? [{ text: s.note }] : [])]} />;
    particlesTitle = "This reaction";
    symbols = <WorkingLines lines={[{ text: m.equation, strong: true }, { text: s.caption }]} />;
  } else {
    see = <TypesTable />;
    seeSub = "Kinds of reaction";
    particles = <ReagentSort upTo={REAGENTS.length} />;
    particlesTitle = "Reagents";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "full arrow: 2 e⁻; fishhook: 1 e⁻", strong: true }, { text: "homolysis → radicals; heterolysis → ions" }, { text: "3° > 2° > 1° > CH₃⁺" }, { text: "Nu: gives a pair; E⁺ takes one" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two tests that tell organic compounds apart, and that only make sense once you follow the electrons.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["bromine", "Bromine water"],
                ["silver", "Silver nitrate and two chlorides"],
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
                see: "Cyclohexene decolourises bromine water; hexane doesn't. The tertiary chloride clouds silver nitrate at once; the primary one barely.",
                particles: "Reactions happen where electrons are plentiful (a π bond) or where a bond can break easily (C–Cl on a tertiary carbon).",
                symbols: "A mechanism follows the electron pairs step by step, drawn with curved arrows.",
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
          prompt={<p>How do chemists describe what happens to the electrons?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Reaction mechanisms">
            <ul className="list-disc space-y-1 pl-5">
              <li>A covalent bond breaks homolytically (one electron each: free radicals) or heterolytically (both to one atom: ions such as carbocations and carbanions).</li>
              <li>Curved arrows start at an electron pair (a lone pair or a bond) and end where it goes; a half-headed arrow moves one electron.</li>
              <li>Carbocation stability: 3° &gt; 2° &gt; 1° &gt; CH₃⁺ (hyperconjugation and +I).</li>
              <li>Nucleophiles give an electron pair (OH⁻, NH₃, H₂O, CN⁻); electrophiles accept one (Br⁺, NO₂⁺, AlCl₃, carbocations).</li>
              <li>Types of reaction: substitution, addition, elimination, rearrangement.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mechanism">
            {MECHANISMS.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mechId === m.id}
                onClick={() => {
                  setMechId(m.id);
                  setMechStep(0);
                  arrowRun.start();
                }}
                className={pill(mechId === m.id)}
              >
                {m.title}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" disabled={mechStep === 0} onClick={() => setMechStep((s) => s - 1)} className={pill(false)}>
              ← Previous step
            </button>
            <button
              type="button"
              disabled={mechStep === mechanism(mechId).steps.length - 1}
              onClick={() => {
                setMechStep((s) => s + 1);
                arrowRun.start();
              }}
              className={pill(false)}
            >
              Next step →
            </button>
            <button type="button" onClick={() => arrowRun.start()} className={pill(false)}>
              Replay arrows
            </button>
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.5" }]}
      title="Reaction mechanisms"
      chips={[{ label: "Syllabus · Unit 8: “fundamental concepts in organic reaction mechanism”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Equations" }}
      pulseKey={pulseKey}
    />
  );
}
