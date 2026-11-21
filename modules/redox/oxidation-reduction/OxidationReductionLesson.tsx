"use client";

import { useEffect, useState } from "react";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BurningScene } from "../../periodic/valence/Scenes";
import { ElectronTransfer, MetalTile } from "../displacement/Scenes";
import { prettyEquation } from "../displacement/lessonScript";
import { parseEquation } from "@/chem-engine/basic-concepts/balance";
import { CHECK_QUESTIONS, HOPS, LESSON_STEPS, SIMPLE_REDOX, reaction } from "./lessonScript";
import { CuOTube, ElectronHop } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "burn" | "cuo" | "zinc";

const f = formatFormula;
const eqText = (id: string) => prettyEquation(parseEquation(reaction(id).equation));

/** Lesson 7.1 — Oxidation and reduction. */
export function OxidationReductionLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("burn");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchId, setBenchId] = useState("NaCl2");
  const bench = useRun(3500);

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
  const done = stage === "done";

  let canNext = false;
  if (step.kind === "observe") canNext = seen.size === 3 && !run.running;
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
    setObs("burn");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const halves = (id: string) => {
    const r = reaction(id);
    return [
      { text: `oxidation: ${r.oxidation}` },
      { text: `reduction: ${r.reduction}` },
      { text: `reducing agent ${f(r.reducingAgent)} · oxidising agent ${f(r.oxidisingAgent)}`, strong: true },
    ];
  };
  const hop = (id: string, t: number, caption?: string) => <ElectronHop {...HOPS[id]} t={t} caption={caption} />;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  const particlesSub = "";
  let particlesTitle = "What moves";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "burn") {
      see = <BurningScene metals={["Mg"]} progress={t} />;
      seeSub = "Magnesium ribbon in air";
      symbols = <WorkingLines lines={[{ text: eqText("MgO2") }]} />;
    } else if (obs === "cuo") {
      see = <CuOTube t={t} />;
      seeSub = "Hydrogen over hot copper(II) oxide";
      symbols = <WorkingLines lines={[{ text: eqText("CuOH2") }]} />;
    } else {
      see = <MetalTile metals={["Zn"]} ions={["Cu"]} progress={() => t} caption="Zinc in copper sulfate solution" />;
      seeSub = "Zinc in blue copper sulfate";
      symbols = <WorkingLines lines={[{ text: eqText("ZnCu") }, { text: "SO₄²⁻ is a spectator" }]} />;
    }
    particles = <p className="text-sm text-foreground-muted">{obs === "zinc" ? "No oxygen or hydrogen moves at all here." : "Oxygen moves: added to one substance, or taken from another."}</p>;
  } else if (round?.id === "burn") {
    see = <BurningScene metals={["Mg"]} progress={prog} />;
    seeSub = "Magnesium ribbon in air";
    particles = done ? <p className="text-sm">Magnesium gains oxygen: oxidation, in the oldest sense of the word.</p> : <p className="text-sm text-foreground-muted">Watch it burn.</p>;
    symbols = <WorkingLines lines={[{ text: eqText("MgO2"), strong: done }]} />;
  } else if (round?.id === "copperOxide") {
    see = <CuOTube t={prog} />;
    seeSub = "Hydrogen over hot copper(II) oxide";
    particles = done ? hop("CuOH2", 1, "Oxygen leaves copper; hydrogen takes it") : <p className="text-sm text-foreground-muted">Watch the powder.</p>;
    symbols = <WorkingLines lines={[{ text: eqText("CuOH2") }, ...(done ? [{ text: "CuO loses O: reduced · H₂ gains O: oxidised", strong: true }] : [])]} />;
  } else if (round?.id === "zinc") {
    see = <MetalTile metals={["Zn"]} ions={["Cu"]} progress={() => prog} caption="Zinc in copper sulfate solution" />;
    seeSub = "Zinc in blue copper sulfate";
    particles = <ElectronTransfer metalId="Zn" ionId="Cu" t={prog} />;
    particlesTitle = "At the zinc surface";
    symbols = <WorkingLines lines={done ? halves("ZnCu") : [{ text: eqText("ZnCu") }]} />;
  } else if (round?.id === "electrons") {
    see = <BurningScene metals={["Mg"]} progress={1} />;
    seeSub = "White magnesium oxide: Mg²⁺ and O²⁻";
    particles = hop("MgO2", prog);
    symbols = <WorkingLines lines={done ? halves("MgO2") : [{ text: eqText("MgO2") }]} />;
  } else if (step.kind === "explore") {
    const t = bench.running ? bench.t : 1;
    const r = reaction(benchId);
    see = (
      <div className="w-full text-center">
        <div className="font-mono text-2xl">{eqText(benchId)}</div>
        <div className="mt-2 text-xs text-foreground-muted">{r.classical ? "Oxygen (or hydrogen) moves too, so the old definition also works." : "No oxygen moves: only the electron definition fits."}</div>
      </div>
    );
    seeSub = r.label;
    particles = hop(benchId, t);
    symbols = <WorkingLines lines={[...halves(benchId), { text: `${r.electrons} electrons transferred per equation as written` }]} />;
  } else {
    see = <MetalTile metals={["Zn"]} ions={["Cu"]} progress={() => 1} caption="Zinc in copper sulfate solution" />;
    seeSub = "Redox without oxygen";
    particles = hop("MgO2", 1);
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "oxidation: loss of electrons", strong: true }, { text: "reduction: gain of electrons" }, { text: "they always happen together (redox)" }, { text: "oxidising agent: takes e⁻, is reduced" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Three reactions. Two involve oxygen; one doesn&apos;t.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["burn", "Burn magnesium"],
                ["cuo", "Hydrogen over hot copper oxide"],
                ["zinc", "Zinc in copper sulfate"],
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
          {seen.size === 3 && !run.running && (
            <LevelLines
              levels={{
                see: "Magnesium burns white; black copper oxide turns to pink copper; zinc gets a copper coat in a fading blue solution.",
                particles: "In the first two, oxygen moves. In the third, nothing but electrons can have moved.",
                symbols: "A definition that covers all three needs electrons, not oxygen.",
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
          prompt={<p>What is oxidation, what is reduction, and why do they come together?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Two definitions, one idea">
            <ul className="list-disc space-y-1 pl-5">
              <li>Classical: oxidation is addition of oxygen (or an electronegative element) or removal of hydrogen; reduction is the reverse.</li>
              <li>Electronic: oxidation is loss of electrons; reduction is gain of electrons. The classical cases fit inside this one.</li>
              <li>Oxidation and reduction always happen together: the electrons one species loses, another gains. Such reactions are redox reactions.</li>
              <li>The oxidising agent takes electrons (and is reduced); the reducing agent gives them (and is oxidised). A half-equation shows one half, with the electrons written in.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Split a reaction into its two halves.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reaction">
            {SIMPLE_REDOX.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={benchId === r.id}
                onClick={() => {
                  setBenchId(r.id);
                  bench.start();
                }}
                className={pill(benchId === r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.1" }]}
      title="Oxidation and reduction"
      chips={[{ label: "Syllabus · Unit 7: “concept of oxidation and reduction, redox reactions”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Half-equations" }}
      pulseKey={pulseKey}
    />
  );
}
