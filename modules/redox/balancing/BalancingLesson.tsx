"use client";

import { useEffect, useState } from "react";
import { HALF_COUPLES, halfCouple } from "@/chem-data/redox";
import { combine, type CombineResult, type Medium } from "@/chem-engine/redox/halfReactions";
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
import { blendSolution } from "../displacement/Scenes";
import { Flask } from "../oxidation-number/Scenes";
import { CHECK_QUESTIONS, COLOURS, DICHROM_FE, LESSON_STEPS, MN_ACID, MN_BASE, PERM_FE, PERM_I_BASE } from "./lessonScript";
import { BalanceCheck, HalfSteps, ONMethod, prettyEq, prettyHalf } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "perm" | "dichrom";

const f = formatFormula;
const DROPS = 8;

/** The flask as titrant drops land: each drop flashes its colour, then the mixture shifts towards the product colour. */
function dropsFlask(titrant: string, start: string, end: string, t: number) {
  const phase = (t * DROPS) % 1;
  const flash = t > 0 && t < 1 && phase < 0.25 ? 0.45 * (1 - phase / 0.25) : 0;
  const base = blendSolution(start, end, Math.min(1, t));
  const mixed = blendSolution(base.colour.startsWith("rgb") ? rgbToHex(base.colour) : base.colour, titrant, flash);
  return mixed;
}
function rgbToHex(rgb: string) {
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** Lesson 7.5 — Balancing redox equations. */
export function BalancingLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("perm");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [oxId, setOxId] = useState("MnO4-acid");
  const [redId, setRedId] = useState("C2O4");
  const [medium, setMedium] = useState<Medium>("acid");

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
    setObs("perm");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const flaskFor = (which: ObsId, t: number) => {
    const c = which === "perm" ? dropsFlask(COLOURS.purple, COLOURS.fe2, COLOURS.fe3, t) : dropsFlask(COLOURS.orange, COLOURS.fe2, COLOURS.cr3, t);
    return <Flask colour={rgbToHex(c.colour)} opacity={0.35 + c.opacity * 0.5} label={which === "perm" ? "acidified FeSO₄ + KMnO₄ drops" : "acidified FeSO₄ + K₂Cr₂O₇ drops"} />;
  };
  const combinedLines = (r: CombineResult) => [
    { text: `reduction: ${prettyHalf(r.reduction.eq)}  × ${r.times.reduction}` },
    { text: `oxidation: ${prettyHalf(r.oxidation.eq)}  × ${r.times.oxidation}` },
    { text: prettyEq(r.equation), strong: true },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  const particlesSub = "";
  let particlesTitle = "Electron bookkeeping";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    see = flaskFor(obs, t);
    seeSub = obs === "perm" ? "Purple permanganate dropped into pale green iron(II)" : "Orange dichromate dropped into pale green iron(II)";
    particles = t >= 1 ? <ONMethod {...(obs === "perm" ? PERM_FE : DICHROM_FE)} /> : <p className="text-sm text-foreground-muted">Watch each drop.</p>;
    symbols = <WorkingLines lines={t >= 1 ? [{ text: prettyEq((obs === "perm" ? PERM_FE : DICHROM_FE).equation), strong: true }] : [{ text: obs === "perm" ? "MnO₄⁻ + Fe²⁺ → Mn²⁺ + Fe³⁺ (unbalanced)" : "Cr₂O₇²⁻ + Fe²⁺ → Cr³⁺ + Fe³⁺ (unbalanced)" }]} />;
  } else if (round?.id === "onMethod") {
    see = flaskFor("perm", prog);
    seeSub = "Permanganate into iron(II)";
    particles = acted ? <ONMethod {...PERM_FE} /> : <p className="text-sm text-foreground-muted">Mn: +7 → +2. Fe: +2 → +3.</p>;
    particlesTitle = "The oxidation-number method";
    symbols = <WorkingLines lines={done ? [{ text: "Mn gains 5 e⁻; Fe loses 1 e⁻ × 5" }, { text: prettyEq(PERM_FE.equation), strong: true }] : [{ text: "MnO₄⁻ + Fe²⁺ → Mn²⁺ + Fe³⁺ (unbalanced)" }]} />;
  } else if (round?.id === "halfMethod") {
    const k = acted ? 1 + Math.floor(prog * MN_ACID.steps.length) : 1;
    see = <HalfSteps title="MnO₄⁻ → Mn²⁺" result={MN_ACID} upTo={k} />;
    seeSub = "The reduction half, step by step";
    particles = done ? <HalfSteps title="Fe²⁺ → Fe³⁺" result={PERM_FE.oxidation} /> : <p className="text-sm text-foreground-muted">The oxidation half comes next.</p>;
    particlesTitle = "The other half";
    symbols = <WorkingLines lines={done ? combinedLines(PERM_FE) : [{ text: "atoms other than O, H → O (H₂O) → H (H⁺) → charge (e⁻)" }]} />;
  } else if (round?.id === "dichromate") {
    see = flaskFor("dichrom", prog);
    seeSub = "Dichromate into iron(II)";
    particles = done ? <BalanceCheck equation={DICHROM_FE.equation} /> : acted ? <ONMethod {...DICHROM_FE} /> : <p className="text-sm text-foreground-muted">Cr: +6 → +3, two atoms. Fe: +2 → +3.</p>;
    particlesTitle = done ? "Check atoms and charge" : "Electron bookkeeping";
    symbols = <WorkingLines lines={acted ? combinedLines(DICHROM_FE) : [{ text: "Cr₂O₇²⁻ + Fe²⁺ → Cr³⁺ + Fe³⁺ (unbalanced)" }]} />;
  } else if (round?.id === "base") {
    const k = acted ? 1 + Math.floor(prog * MN_BASE.steps.length) : 1;
    see = <HalfSteps title="MnO₄⁻ → MnO₂ (basic)" result={MN_BASE} upTo={k} />;
    seeSub = "Balance as in acid, then convert H⁺ to water";
    particles = done ? <BalanceCheck equation={PERM_I_BASE.equation} /> : <p className="text-sm text-foreground-muted">Iodide: 2I⁻ → I₂ + 2e⁻.</p>;
    particlesTitle = "Check atoms and charge";
    symbols = <WorkingLines lines={done ? combinedLines(PERM_I_BASE) : [{ text: "MnO₄⁻ + I⁻ → MnO₂ + I₂ (basic, unbalanced)" }]} />;
  } else if (step.kind === "explore") {
    const ox = halfCouple(oxId);
    const red = halfCouple(redId);
    let r: CombineResult | null = null;
    let err = "";
    try {
      if (oxId === redId) throw new Error("Pick two different couples.");
      r = combine({ from: ox.oxidised, to: ox.reduced }, { from: red.reduced, to: red.oxidised }, medium);
    } catch (e) {
      err = e instanceof Error ? e.message : "Can't balance this pair.";
    }
    see = r ? (
      <div className="grid w-full gap-3">
        <HalfSteps title={`${f(ox.oxidised)} → ${f(ox.reduced)}`} result={r.reduction} />
        <HalfSteps title={`${f(red.reduced)} → ${f(red.oxidised)}`} result={r.oxidation} />
      </div>
    ) : (
      <p className="text-sm text-amber-300">{err}</p>
    );
    seeSub = `Both halves, in ${medium === "acid" ? "acid" : "base"}`;
    particles = r ? (
      <div className="grid w-full gap-3">
        <ONMethod {...r} />
        <BalanceCheck equation={r.equation} />
      </div>
    ) : null;
    symbols = <WorkingLines lines={r ? [...combinedLines(r), { text: "Balancing doesn't say whether the reaction goes: that is E° (7.7).", muted: true }] : [{ text: "—" }]} />;
  } else {
    see = <HalfSteps title="MnO₄⁻ → Mn²⁺" result={MN_ACID} />;
    seeSub = "The half-reaction method";
    particles = <ONMethod {...PERM_FE} />;
    particlesTitle = "The oxidation-number method";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "electrons lost = electrons gained", strong: true }, { text: "atoms, then O (H₂O), H (H⁺), charge (e⁻)" }, { text: "in base: add OH⁻ to both sides" }, { text: "check every element and the charge" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Pale green iron(II) sulfate, acidified. Add drops of two coloured oxidising agents.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["perm", "Potassium permanganate"],
                ["dichrom", "Potassium dichromate"],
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
                see: "Each purple drop vanishes; the solution turns pale yellow. The orange drops turn green.",
                particles: "Iron(II) gives electrons; manganese and chromium take them, in fixed numbers.",
                symbols: "Writing the equation needs those numbers: electrons lost must equal electrons gained.",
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
          prompt={<p>Two ways to balance a redox equation. What do they share?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Balancing redox equations">
            <ul className="list-disc space-y-1 pl-5">
              <li>Oxidation-number method: find the change in oxidation number per atom (and per formula), multiply so the total increase equals the total decrease, then balance O with H₂O and H with H⁺ (or OH⁻ in base).</li>
              <li>Half-reaction method: split into oxidation and reduction halves; in each, balance atoms other than O and H, then O with H₂O, H with H⁺, and charge with e⁻. Multiply so the electrons match, add, cancel.</li>
              <li>In basic solution, add as many OH⁻ to both sides as there are H⁺; each H⁺ + OH⁻ becomes H₂O.</li>
              <li>Always check both atoms and charge.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Pick an oxidising agent and a reducing agent; the balancer shows both halves and both methods.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Oxidising agent</span>
            <select value={oxId} onChange={(e) => { setOxId(e.target.value); const m = halfCouple(e.target.value).medium; if (m !== "any") setMedium(m); }} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Oxidising agent">
              {HALF_COUPLES.map((c) => (
                <option key={c.id} value={c.id}>
                  {f(c.oxidised)} → {f(c.reduced)}
                  {c.medium !== "any" ? ` (${c.medium})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Reducing agent</span>
            <select value={redId} onChange={(e) => setRedId(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Reducing agent">
              {HALF_COUPLES.filter((c) => c.medium === "any").map((c) => (
                <option key={c.id} value={c.id}>
                  {f(c.reduced)} → {f(c.oxidised)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-1.5" role="group" aria-label="Medium">
            {(["acid", "base"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={medium === m} onClick={() => setMedium(m)} className={pill(medium === m)}>
                {m === "acid" ? "In acid (H⁺)" : "In base (OH⁻)"}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.5" }]}
      title="Balancing redox equations"
      chips={[{ label: "Syllabus · Unit 7: “balancing redox reactions, in terms of loss and gain of electrons and change in oxidation number”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Both halves, combined" }}
      pulseKey={pulseKey}
    />
  );
}
