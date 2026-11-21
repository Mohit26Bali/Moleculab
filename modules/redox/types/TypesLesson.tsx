"use client";

import { useEffect, useState } from "react";
import { formatON } from "@/chem-engine/redox/oxidationNumber";
import { analyse } from "@/chem-engine/redox/redoxEquation";
import { TestTubes } from "@/components/chem/TestTubes";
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
import { CHECK_QUESTIONS, CL2_WATER, HEXANE_BR2, INK, LESSON_STEPS, TYPED_REACTIONS, typed } from "./lessonScript";
import { DataCard, ONEquation, PeroxideBeaker, TypeSorter } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "peroxide" | "halogen" | "chlorate";

const f = formatFormula;
const CHLORATE_CARD = {
  title: "potassium chlorate, heated",
  lines: ["White KClO₃ melts, then gives off oxygen (relights a glowing splint).", "A pinch of MnO₂ lets it happen at a lower temperature.", "White KCl is left."],
  warning: "Not done in school labs: chlorates can explode when heated with organic matter or sulfur.",
};

const eqPretty = (eq: string) => eq.split(" ").map((x) => (x === "->" ? "→" : x === "+" ? "+" : f(x))).join(" ");

/** What the analyser finds, as lines. */
function analysisLines(id: string) {
  const r = typed(id);
  const a = analyse(r.equation);
  const changes = a.changes.map((c) => ({ text: `${c.element}: ${formatON(c.from)} → ${formatON(c.to)} in ${f(c.toSpecies)} (${c.kind})` }));
  return [...(changes.length ? changes : [{ text: "no oxidation number changes" }]), { text: `type: ${a.type}`, strong: true }, ...(r.note ? [{ text: r.note, muted: true }] : [])];
}

/** Lesson 7.4 — Types of redox reaction. */
export function TypesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("peroxide");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchId, setBenchId] = useState("NO2");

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
    setObs("peroxide");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const halogenTubes = (t: number) => <TestTubes tubes={[{ label: "KBr + hexane", sub: "before", water: null, hexane: null }, { label: "+ chlorine water", sub: t > 0.4 ? "orange-red top layer" : "shaking…", water: t > 0.4 ? null : CL2_WATER, hexane: t > 0.4 ? HEXANE_BR2 : null }]} cols={2} caption="Shaken with hexane: the top layer shows the halogen" />;
  const bleachTubes = (t: number) => <TestTubes tubes={[{ label: "ink in water", sub: "control", water: INK }, { label: "ink in NaOH + Cl₂", sub: t > 0.75 ? "bleached" : t > 0.4 ? "fading…" : "chlorine bubbling", water: t > 0.75 ? null : t > 0.4 ? "#93c5fd" : INK }]} cols={2} caption="A drop of blue ink in each" />;
  const sorterItems = (highlight?: string, upTo = TYPED_REACTIONS.length) => TYPED_REACTIONS.slice(0, upTo).map((r) => ({ label: r.label, type: r.type, highlight: r.id === highlight }));

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Oxidation numbers";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const id = obs === "peroxide" ? "H2O2" : obs === "halogen" ? "Cl2KBr" : "KClO3";
    see = obs === "peroxide" ? <PeroxideBeaker t={t} /> : obs === "halogen" ? halogenTubes(t) : <DataCard {...CHLORATE_CARD} />;
    seeSub = typed(id).label;
    particles = t >= 1 ? <ONEquation equation={typed(id).equation} /> : <p className="text-sm text-foreground-muted">Watch.</p>;
    particlesSub = "Orange: rises (oxidised). Blue: falls (reduced). Pink: both.";
    symbols = <WorkingLines lines={[{ text: eqPretty(typed(id).equation) }]} />;
  } else if (round) {
    const id = round.reaction;
    see = round.id === "peroxide" ? <PeroxideBeaker t={prog} /> : round.id === "chlorate" ? <DataCard {...CHLORATE_CARD} /> : round.id === "halogen" ? halogenTubes(prog) : bleachTubes(prog);
    seeSub = typed(id).label;
    particles = <ONEquation equation={typed(id).equation} reveal={acted} />;
    particlesSub = acted ? "Orange: rises (oxidised). Blue: falls (reduced). Pink: both." : "Oxidation numbers hidden until you act";
    symbols = <WorkingLines lines={done ? analysisLines(id) : [{ text: eqPretty(typed(id).equation) }]} />;
  } else if (step.kind === "explore") {
    see = <ONEquation equation={typed(benchId).equation} />;
    seeSub = typed(benchId).label;
    particles = <TypeSorter items={sorterItems(benchId)} />;
    particlesTitle = "Sorted by type";
    particlesSub = "Highlighted: the one you picked";
    symbols = <WorkingLines lines={analysisLines(benchId)} />;
  } else {
    see = <ONEquation equation={typed("bleach").equation} />;
    seeSub = "Making bleach: a disproportionation";
    particles = <TypeSorter items={sorterItems()} />;
    particlesTitle = "Sorted by type";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "combination: A + B → AB", strong: true }, { text: "decomposition: AB → A + B" }, { text: "displacement: A + BC → AC + B" }, { text: "disproportionation: one element up and down" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Three reactions that release or move something: a gas, a colour, and one that stays a data card.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["peroxide", "H₂O₂ with a pinch of MnO₂"],
                ["halogen", "Chlorine water into KBr"],
                ["chlorate", "Potassium chlorate (data card)"],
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
                see: "Peroxide fizzes and relights a splint; chlorine turns the hexane orange; chlorate gives oxygen.",
                particles: "In each, some atoms' oxidation numbers rise and others' fall, but in different patterns.",
                symbols: "The pattern of who changes, and where, sorts redox reactions into types.",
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
          prompt={<p>What types of redox reaction are there?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Types of redox reaction">
            <ul className="list-disc space-y-1 pl-5">
              <li>Combination: two or more substances (at least one an element) combine: 2Mg + O₂ → 2MgO.</li>
              <li>Decomposition: a compound breaks into simpler substances, at least one an element: 2KClO₃ → 2KCl + 3O₂. Not every decomposition is redox (CaCO₃ → CaO + CO₂).</li>
              <li>Displacement: an element pushes another out of a compound. Metal displacement (Zn + Cu²⁺), hydrogen from water or acid (Na + H₂O), non-metal displacement (Cl₂ + Br⁻).</li>
              <li>Disproportionation: one element in one oxidation state is both oxidised and reduced (H₂O₂, Cl₂ in NaOH, NO₂ in water, P₄ in NaOH).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Twelve reactions. Pick one to see its oxidation numbers and its type.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reaction">
            {TYPED_REACTIONS.map((r) => (
              <button key={r.id} type="button" aria-pressed={benchId === r.id} onClick={() => setBenchId(r.id)} className={pill(benchId === r.id)}>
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
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.4" }]}
      title="Types of redox reaction"
      chips={[{ label: "Syllabus · Unit 7: “redox reactions, applications of redox reactions”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "What the analyser finds" }}
      pulseKey={pulseKey}
    />
  );
}
