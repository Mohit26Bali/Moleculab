"use client";

import { useEffect, useState } from "react";
import { BOTTLES, NAMING_PRESETS } from "@/chem-data/organic";
import { iupacName, type NameResult } from "@/chem-engine/organic/iupac";
import { molecularFormula, parseSmiles } from "@/chem-engine/organic/molecule";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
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
import { MgTubes } from "../../equilibrium/ph/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, LESSON_STEPS, named } from "./lessonScript";
import { BottleCards } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "nahco3" | "tollens";

const SILVER = "#d4d4d8";

/** The molecule with its parent chain highlighted and numbered once `show` is true. */
function ChainView({ smiles, r, show }: { smiles: string; r: NameResult; show: boolean }) {
  return <SkeletalDrawing smiles={smiles} spine={r.parent} highlight={show ? r.parent : []} locants={show ? r.locants : {}} caption={show ? "Parent chain highlighted and numbered" : "Find the longest chain"} />;
}

/** Lesson 8.2 — Classification and IUPAC names. */
export function NamingLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("nahco3");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("CCC(CC)CC(C)C");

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
    setObs("nahco3");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const fizzTubes = (t: number) => <MgTubes tubes={BOTTLES.map((b) => ({ label: b.name.split(" ")[0], sub: t >= 1 ? (b.nahco3 ? "fizzes" : "no change") : undefined, rate: t > 0 && b.nahco3 ? 0.8 : 0, ribbon: 0 }))} t={t * 4} />;
  const tollensTubes = (t: number) => <TestTubes tubes={BOTTLES.map((b) => ({ label: b.name.split(" ")[0], sub: t >= 1 ? (b.tollens ? "silver mirror" : "no change") : undefined, water: b.tollens && t > 0.5 ? SILVER : null }))} cols={5} caption="Tollens' reagent, warmed in a water bath" />;
  const stepLines = (r: NameResult, t: number) => {
    const shown = Math.max(1, Math.ceil(t * r.steps.length));
    return r.steps.slice(0, shown).map((text, i, arr) => ({ text, strong: i === arr.length - 1 && t >= 1 }));
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    see = obs === "nahco3" ? fizzTubes(t) : tollensTubes(t);
    seeSub = obs === "nahco3" ? "Sodium hydrogencarbonate added to each" : "Tollens' reagent, warmed";
    particles = t >= 1 ? <BottleCards bottles={BOTTLES} focus={obs === "nahco3" ? "acid" : "aldehyde"} /> : <p className="text-sm text-foreground-muted">Five bottles: ethanol, ethanoic acid, propanone, propanal, ethyl ethanoate.</p>;
    particlesSub = "Highlighted: the functional group";
    symbols = <WorkingLines lines={BOTTLES.map((b) => ({ text: `${b.name}: ${obs === "nahco3" ? (b.nahco3 ? "fizzes" : "–") : b.tollens ? "silver mirror" : "–"} · smells ${b.smell}`, strong: t >= 1 && (obs === "nahco3" ? b.nahco3 : b.tollens) }))} />;
  } else if (round?.id === "group") {
    see = fizzTubes(prog);
    seeSub = "Sodium hydrogencarbonate added to each";
    particles = <BottleCards bottles={BOTTLES} focus={acted ? "acid" : undefined} />;
    particlesSub = "Highlighted: the functional group";
    symbols = <WorkingLines lines={done ? [{ text: "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂", strong: true }, { text: "homologous series: HCOOH, CH₃COOH, CH₃CH₂COOH… (+CH₂ each)" }] : [{ text: "same skeleton family, different groups" }]} />;
  } else if (round) {
    const r = named(round.smiles);
    see = <ChainView smiles={round.smiles} r={r} show={acted && prog > 0.4} />;
    seeSub = `${formatFormula(molecularFormula(parseSmiles(round.smiles)))}`;
    particles = done ? <p className="text-center font-mono text-2xl">{r.name}</p> : <p className="text-sm text-foreground-muted">{acted ? "Working…" : "Your name?"}</p>;
    particlesTitle = "The name";
    symbols = <WorkingLines lines={acted ? stepLines(r, prog) : [{ text: "1. principal group · 2. parent chain · 3. numbering · 4. prefixes" }]} />;
  } else if (step.kind === "explore") {
    let r: NameResult | null = null;
    let err = "";
    try {
      r = iupacName(parseSmiles(smiles));
    } catch (e) {
      err = e instanceof Error ? e.message : "Can't name this.";
    }
    see = r ? <ChainView smiles={smiles} r={r} show /> : <SkeletalDrawing smiles={smiles} />;
    seeSub = (() => {
      try {
        return `Molecular formula ${formatFormula(molecularFormula(parseSmiles(smiles)))}`;
      } catch {
        return "—";
      }
    })();
    particles = r ? <p className="text-center font-mono text-2xl">{r.name}</p> : <p className="text-sm text-amber-300">{err}</p>;
    particlesTitle = "The name";
    symbols = <WorkingLines lines={r ? r.steps.map((text, i, arr) => ({ text, strong: i === arr.length - 1 })) : [{ text: "—" }]} />;
  } else {
    const r = named("CC(Cl)CC(=O)O");
    see = <ChainView smiles="CC(Cl)CC(=O)O" r={r} show />;
    seeSub = r.name;
    particles = <BottleCards bottles={BOTTLES} />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "principal group → suffix (-oic acid, -al, -one, -ol)", strong: true }, { text: "parent chain: longest, with the group and the C=C" }, { text: "lowest locants; prefixes A→Z" }, { text: r.name }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Five labelled bottles: ethanol, ethanoic acid, propanone, propanal and ethyl ethanoate. Two quick tests on a little of each.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["nahco3", "Sodium hydrogencarbonate"],
                ["tollens", "Tollens' reagent"],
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
                see: "Only the acid fizzes with NaHCO₃; only propanal gives a silver mirror. Each bottle smells different.",
                particles: "Each molecule has a different group of atoms attached to its carbon skeleton.",
                symbols: "Those functional groups classify organic compounds, and the IUPAC name says which group sits where.",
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
          prompt={<p>How do you classify and name an organic compound?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Classification">
            <ul className="list-disc space-y-1 pl-5">
              <li>Acyclic (open chain) or cyclic (alicyclic or aromatic); then by functional group. A homologous series differs by CH₂ from one member to the next, with similar chemistry and steadily changing properties.</li>
            </ul>
          </Principle>
          <Principle label="IUPAC names">
            <ul className="list-disc space-y-1 pl-5">
              <li>Find the principal characteristic group (priority: acid &gt; ester &gt; aldehyde &gt; ketone &gt; alcohol); it becomes the suffix: -oic acid, -oate, -al, -one, -ol. Halogens, alkoxy and alkyl groups are always prefixes.</li>
              <li>Parent chain: contains the principal group and as many multiple bonds as possible, then is the longest. Root: meth, eth, prop, but, pent, hex, hept, oct… + -ane, -ene or -yne.</li>
              <li>Number to give the lowest locants: first the principal group, then the multiple bonds, then all the prefixes.</li>
              <li>Prefixes in alphabetical order (ethyl before methyl; di-, tri- don&apos;t count), with locants and di/tri for repeats: 4-ethyl-2-methylhexane, 3-chlorobutanoic acid.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Type a molecule in SMILES (C, O, Cl, Br, I, F; ( ) for branches; = and # for double and triple bonds) or pick one.</p>
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">SMILES</span>
            <input value={smiles} onChange={(e) => setSmiles(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="SMILES" spellCheck={false} />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {NAMING_PRESETS.map((p) => (
              <button key={p.smiles} type="button" onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)} title={p.smiles}>
                {p.hint}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.2" }]}
      title="Classification and IUPAC names"
      chips={[{ label: "Syllabus · Unit 8: “classification and IUPAC nomenclature of organic compounds”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The naming steps" }}
      pulseKey={pulseKey}
    />
  );
}
