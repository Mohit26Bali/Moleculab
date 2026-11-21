"use client";

import { useEffect, useState } from "react";
import { mechanism } from "@/chem-data/mechanisms";
import { AlkaneError, type Halogen } from "@/chem-engine/hydrocarbons/radical";
import { SmilesError, parseSmiles } from "@/chem-engine/organic/molecule";
import { MechanismView, stepAt } from "@/components/chem/MechanismView";
import { MoleculeCard, nameOf } from "@/components/chem/ReactionScheme";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BENCH_ALKANES, CHECK_QUESTIONS, COMBUSTION_KJ, LESSON_STEPS, combustionText, crackText, halogenate } from "./lessonScript";
import { CombustionChart, GasJars, ShareBars } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "chlorine" | "cracking";

const BROMINE = "#f97316";
const rowsOf = (smiles: string, x: Halogen) => halogenate(smiles, x).map((p) => ({ name: nameOf(p.molecule), statistical: p.statistical, percent: p.percent, p }));

/** Lesson 9.2 — Reactions of alkanes. */
export function AlkanesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("chlorine");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("CC(C)C");
  const [halogen, setHalogen] = useState<Halogen>("Cl");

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
    setObs("chlorine");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "Molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "chlorine") {
      see = <GasJars t={t} />;
      seeSub = "Methane + chlorine, two gas jars";
      particles = <p className="text-sm">CH₄ has only C–H σ bonds: no lone pairs, no π electrons, nothing for an electrophile or nucleophile to grab.</p>;
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: "dark: no change" }, { text: "light: colour fades, oily drops, HCl (litmus red)", strong: true }] : [{ text: "waiting…" }]} />;
    } else {
      see = <TestTubes tubes={[{ label: "bromine water", sub: "+ gas from hot tube", water: t > 0.5 ? null : BROMINE }, { label: "bromine water", sub: "+ hexane", water: BROMINE }]} cols={2} caption="Hexane vapour over hot porcelain, the gas through bromine water" />;
      seeSub = "Cracking hexane";
      particles = <p className="text-sm">Hexane itself doesn&apos;t touch bromine water. Something in the gas has a C=C.</p>;
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: "gas from the hot tube: decolourises bromine water", strong: true }, { text: "hexane: no change" }] : [{ text: "heating…" }]} />;
    }
  } else if (round?.id === "light") {
    const m = mechanism("radical");
    const s = stepAt(m.steps.length, prog);
    see = <MechanismView step={m.steps[s.index]} t={acted ? s.t * 1.3 : 0} label={m.title} />;
    seeSub = `Step ${s.index + 1} of ${m.steps.length}`;
    particles = <GasJars t={prog} />;
    particlesTitle = "On the bench";
    symbols = (
      <WorkingLines
        lines={[
          { text: "initiation: Cl₂ → 2Cl• (light)", strong: s.index === 0 && acted },
          ...(prog > 0.25 ? [{ text: "propagation: CH₄ + Cl• → CH₃• + HCl", strong: s.index === 1 }] : []),
          ...(prog > 0.5 ? [{ text: "propagation: CH₃• + Cl₂ → CH₃Cl + Cl•", strong: s.index === 2 }] : []),
          ...(done ? [{ text: "termination: Cl• + Cl•, CH₃• + CH₃•, CH₃• + Cl•" }, { text: "with more Cl₂: CH₂Cl₂, CHCl₃, CCl₄" }] : []),
        ]}
      />
    );
  } else if (round?.id === "propane") {
    const rows = rowsOf("CCC", "Cl");
    see = (
      <div className="flex w-full flex-col items-center gap-2">
        <SkeletalDrawing smiles="CCC" labelCarbons caption="propane: CH₃–CH₂–CH₃" scale={46} maxWidth={220} />
        <ShareBars rows={rows} t={acted ? prog : 0} />
      </div>
    );
    seeSub = "Monochlorination of propane";
    particles = <div className="flex w-full gap-2">{rows.map((r) => <MoleculeCard key={r.name} molecule={r.p.molecule} tag={done ? `${r.percent.toFixed(0)} %` : undefined} />)}</div>;
    particlesTitle = "Two products";
    symbols = <WorkingLines lines={rows.map((r) => ({ text: `${r.name}: ${r.p.hCount} ${r.p.kind} H × ${r.p.factor} = ${r.p.weight.toFixed(1)}${done ? ` → ${r.percent.toFixed(0)} %` : ""}`, strong: done }))} />;
  } else if (round?.id === "combustion") {
    const upTo = !acted ? 3 : Math.max(1, Math.ceil(prog * 8));
    see = <CombustionChart data={COMBUSTION_KJ} upTo={upTo} highlight={3} />;
    seeSub = "Heat given out per mole";
    particles = <WorkingLines lines={[1, 2, 3, 4].map((n) => ({ text: combustionText(n), strong: n === 3 && done }))} />;
    particlesTitle = "Balanced equations";
    symbols = <WorkingLines lines={done ? [{ text: "each CH₂ adds ≈ 650 kJ mol⁻¹", strong: true }, { text: "CₙH₂ₙ₊₂ + (3n+1)/2 O₂ → nCO₂ + (n+1)H₂O" }] : [{ text: "…" }]} />;
  } else if (round?.id === "cracking") {
    const lines = crackText(6);
    const upTo = !acted ? 0 : Math.ceil(prog * lines.length);
    see = <TestTubes tubes={[{ label: "bromine water", sub: "+ cracked gas", water: prog > 0.5 ? null : BROMINE }]} cols={1} />;
    seeSub = "The gas contains an alkene";
    particles = (
      <div className="flex w-full flex-wrap justify-center gap-2">
        {done && ["CCCC", "C=C"].map((s) => <div key={s} className="w-[9rem]"><MoleculeCard molecule={parseSmiles(s)} /></div>)}
        {!done && <p className="text-sm">C–C bonds snap at 773–973 K…</p>}
      </div>
    );
    particlesTitle = "One way it breaks";
    symbols = <WorkingLines lines={lines.slice(0, upTo).map((l) => ({ text: l }))} />;
  } else if (step.kind === "explore") {
    let rows: ReturnType<typeof rowsOf> | null = null;
    let err = "";
    try {
      rows = rowsOf(smiles, halogen);
    } catch (e) {
      if (e instanceof SmilesError || e instanceof AlkaneError) err = e.message;
      else throw e;
    }
    if (rows) {
      see = (
        <div className="flex w-full flex-wrap justify-center gap-2">
          {rows.map((r) => (
            <div key={r.name} className="w-[9.5rem]">
              <MoleculeCard molecule={r.p.molecule} tag={`${r.percent.toFixed(0)} %`} />
            </div>
          ))}
        </div>
      );
      seeSub = `${nameOf(parseSmiles(smiles))} + ${halogen}₂, light: ${rows.length} product${rows.length === 1 ? "" : "s"}`;
      particles = <ShareBars rows={rows} />;
      particlesTitle = "Counting H against reactivity";
      symbols = <WorkingLines lines={rows.map((r) => ({ text: `${r.name}: ${r.p.hCount} ${r.p.kind} H × ${r.p.factor} = ${r.p.weight.toFixed(1)} → ${r.percent.toFixed(1)} %` }))} />;
    } else {
      see = <p className="text-sm text-amber-300">{err}</p>;
      particles = null;
      symbols = null;
    }
  } else {
    see = <ShareBars rows={rowsOf("CC(C)C", "Cl")} />;
    seeSub = "2-methylpropane + Cl₂: counting against reactivity";
    particles = <MechanismView step={mechanism("radical").steps[1]} label="Propagation" />;
    particlesTitle = "A chain reaction";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "alkanes: substitution by free radicals", strong: true }, { text: "initiation → propagation → termination" }, { text: "share ∝ (number of H) × reactivity" }, { text: "burn completely to CO₂ + H₂O; crack to alkane + alkene" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Alkanes were once called paraffins, &ldquo;little affinity&rdquo;: they ignore acids, alkalis and KMnO₄. But not everything.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["chlorine", "Methane and chlorine"],
                ["cracking", "Hexane over hot porcelain"],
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
                see: "Methane and chlorine react only in light; hot hexane gives a gas that decolourises bromine water.",
                particles: "Light or heat is needed to break bonds evenly, into radicals or smaller fragments.",
                symbols: "CH₄ + Cl₂ → CH₃Cl + HCl (light);  C₆H₁₄ → smaller alkane + alkene (heat).",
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
          prompt={<p>How do alkanes react, and what decides the products?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Reactions of alkanes">
            <ul className="list-disc space-y-1 pl-5">
              <li>Halogenation (light or heat) is a free-radical chain: initiation (X₂ → 2X•), propagation (two steps that regenerate X•), termination (radicals combine).</li>
              <li>Every H can be replaced; the share of each product is (number of equivalent H) × (reactivity per H), with 3° &gt; 2° &gt; 1°. Bromine is much more selective than chlorine.</li>
              <li>Combustion: CₙH₂ₙ₊₂ + (3n+1)/2 O₂ → nCO₂ + (n+1)H₂O, about 650 kJ mol⁻¹ more per CH₂.</li>
              <li>Pyrolysis (cracking): heating breaks C–C bonds into smaller alkanes and alkenes.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">SMILES</span>
            <input value={smiles} onChange={(e) => setSmiles(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Alkane SMILES" />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alkane">
            {BENCH_ALKANES.map((p) => (
              <button key={p.smiles} type="button" aria-pressed={smiles === p.smiles} onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)}>
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Halogen">
            {(["Cl", "Br"] as const).map((x) => (
              <button key={x} type="button" aria-pressed={halogen === x} onClick={() => setHalogen(x)} className={pill(halogen === x)}>
                {x}₂
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.2" }]}
      title="Reactions of alkanes"
      chips={[{ label: "Syllabus · Unit 9: “free radical mechanism of halogenation, combustion and pyrolysis”" }, { label: "NCERT Class XI · Ch. 9" }]}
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
