"use client";

import { useEffect, useState } from "react";
import { iupacName } from "@/chem-engine/organic/iupac";
import { molecularFormula, neighbours, parseSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { condensedFormula } from "@/chem-engine/organic/representations";
import { CompleteFormula } from "@/components/chem/CompleteFormula";
import { Molecule3D } from "@/components/chem/Molecule3D";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { modelFor } from "../../bonding/shapes/model";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BENCH_PRESETS, BUTANOL, CHECK_QUESTIONS, COUNT_FORMULA, COUNT_MOL, COUNT_SMILES, ETHANOL, ETHER, LESSON_STEPS, condensedOf } from "./lessonScript";
import { TwoBottles, WedgeDash } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "bottles" | "sodium";

const METHANE = modelFor("CH4");
const ff = formatFormula;
const bondsTo = (m: Molecule, i: number) => neighbours(m, i).reduce((t, n) => t + n.order, 0);

function tryName(m: Molecule) {
  try {
    return iupacName(m).name;
  } catch {
    return null;
  }
}

/** Lesson 8.1 — Representing organic molecules. */
export function RepresentingLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("bottles");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("CC(O)C");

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
    setObs("bottles");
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
  let particlesTitle = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const sodium = seen.has("sodium");
    see = <TwoBottles fizz={obs === "sodium" ? t : sodium ? 1 : 0} sodium={sodium} />;
    seeSub = obs === "sodium" ? "A small piece of sodium in each" : "Two bottles at room temperature";
    particles = <p className="text-sm">Analyse either one: 2 carbons, 6 hydrogens, 1 oxygen per molecule, and the same molar mass, 46 g mol⁻¹.</p>;
    particlesTitle = "What's in them";
    symbols = <WorkingLines lines={[{ text: "A: C₂H₆O, liquid, bp 78 °C" }, { text: "B: C₂H₆O, gas, bp −24 °C" }, ...(sodium ? [{ text: "with Na: A fizzes, B doesn't", strong: true }] : [])]} />;
  } else if (round?.id === "isomers") {
    see = <TwoBottles fizz={1} sodium names={done} />;
    seeSub = "Same molecular formula, different behaviour";
    particles = (
      <div className="grid w-full grid-cols-2 gap-2">
        <CompleteFormula smiles={ETHANOL} highlight={prog > 0.5 ? ["O", "H"] : undefined} showH={prog > 0.25} caption={prog > 0.5 ? "ethanol: an O–H bond" : "A"} maxWidth={220} />
        <CompleteFormula smiles={ETHER} highlight={prog > 0.5 ? ["O", "C"] : undefined} showH={prog > 0.25} caption={prog > 0.5 ? "methoxymethane: C–O–C" : "B"} maxWidth={220} />
      </div>
    );
    particlesTitle = "Every bond drawn";
    symbols = <WorkingLines lines={done ? [{ text: `ethanol: ${ff(condensedOf(ETHANOL))}`, strong: true }, { text: `methoxymethane: ${ff(condensedOf(ETHER))}`, strong: true }, { text: "2CH₃CH₂OH + 2Na → 2CH₃CH₂ONa + H₂" }] : [{ text: "both C₂H₆O" }]} />;
  } else if (round?.id === "three") {
    const s = !acted ? 0 : prog < 0.34 ? 0 : prog < 0.67 ? 1 : 2;
    see =
      s === 0 ? (
        <CompleteFormula smiles={BUTANOL} caption="complete structural formula" />
      ) : s === 1 ? (
        <p className="py-8 text-center font-mono text-2xl">{ff(condensedOf(BUTANOL))}</p>
      ) : (
        <SkeletalDrawing smiles={BUTANOL} caption="bond-line formula" scale={52} />
      );
    seeSub = ["Complete", "Condensed", "Bond-line"][s] + " · butan-1-ol";
    particles = done ? <SkeletalDrawing smiles={BUTANOL} labelCarbons caption="each corner and end is a carbon with its hydrogens" /> : <p className="text-sm">One molecule: 4 C, 10 H, 1 O, joined by 14 bonds.</p>;
    particlesTitle = "Reading the zigzag";
    symbols = (
      <WorkingLines
        lines={[
          { text: "complete: all 15 atoms, all 14 bonds", strong: s === 0 },
          ...(s >= 1 ? [{ text: `condensed: ${ff(condensedOf(BUTANOL))} = CH₃(CH₂)₃OH`, strong: s === 1 }] : []),
          ...(s >= 2 ? [{ text: "bond-line: C and H on C left out; OH written", strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "count") {
    const carbons = COUNT_MOL.atoms.map((a, i) => ({ a, i })).filter((x) => x.a.el === "C");
    const numbered = acted && prog > 0.15;
    const filled = acted && prog > 0.55;
    const locants = numbered ? Object.fromEntries(carbons.map((x, k) => [x.i, k + 1])) : {};
    see = <SkeletalDrawing smiles={COUNT_SMILES} locants={locants} labelCarbons={filled} scale={52} caption={filled ? "hydrogens filled in" : "the bond-line drawing"} />;
    seeSub = numbered ? `${carbons.length} carbons` : "Read it back into a formula";
    particles = <WorkingLines lines={filled ? carbons.map((x, k) => ({ text: `C${k + 1}: ${bondsTo(COUNT_MOL, x.i)} bond${bondsTo(COUNT_MOL, x.i) > 1 ? "s" : ""} drawn → ${x.a.h} H` })).concat([{ text: "O: 1 bond → 1 H" }]) : [{ text: numbered ? "every corner and end: a carbon" : "…" }]} />;
    particlesTitle = "4 − bonds = hydrogens";
    symbols = <WorkingLines lines={done ? [{ text: "H: 3 + 2 + 0 + 3 + 3 + 1 (on O) = 12" }, { text: `${ff(COUNT_FORMULA)}`, strong: true }] : [{ text: "counting…" }]} />;
  } else if (round?.id === "wedge") {
    see = <Molecule3D centre="C" outer={METHANE.outer} lonePairs={[]} caption="CH₄ in 3D: drag to turn" label="Methane, tetrahedral, 109.5° between bonds" />;
    seeSub = "Methane, a tetrahedron";
    particles = acted ? <WedgeDash labels={prog > 0.5} /> : <p className="text-sm">How do you put this on flat paper?</p>;
    particlesTitle = "On paper";
    symbols = <WorkingLines lines={[{ text: "H–C–H = 109.5° (4.5)" }, ...(done ? [{ text: "line: in plane; wedge: towards you; hashes: away", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    let m: Molecule | null = null;
    let err = "";
    try {
      m = parseSmiles(smiles);
    } catch (e) {
      err = (e as Error).message;
    }
    if (m) {
      const name = tryName(m);
      const cond = condensedFormula(m);
      see = <CompleteFormula molecule={m} smiles={smiles} />;
      seeSub = name ? `${name}, complete structural formula` : "Complete structural formula";
      particles = <SkeletalDrawing molecule={m} />;
      particlesTitle = "Bond-line";
      symbols = <WorkingLines lines={[{ text: `molecular: ${ff(molecularFormula(m))}`, strong: true }, { text: cond ? `condensed: ${ff(cond)}` : "condensed: not written for rings here", muted: !cond }, ...(name ? [{ text: `name: ${name}` }] : [])]} />;
    } else {
      see = <p className="text-sm text-rose-300">{err}</p>;
      particles = null;
      symbols = null;
    }
  } else {
    see = (
      <div className="grid w-full grid-cols-3 items-center gap-2">
        <CompleteFormula smiles="CC(O)C" caption="complete" maxWidth={180} />
        <p className="text-center font-mono text-sm">{ff(condensedOf("CC(O)C"))}</p>
        <SkeletalDrawing smiles="CC(O)C" caption="bond-line" maxWidth={140} />
      </div>
    );
    seeSub = "Propan-2-ol, three ways";
    particles = <WedgeDash labels={false} />;
    particlesTitle = "3D on paper";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "molecular: C₃H₈O (atoms only)" }, { text: "condensed: CH₃CH(OH)CH₃", strong: true }, { text: "bond-line: corners = C" }, { text: "wedge/dash: towards/away" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  let bench: React.ReactNode = null;
  if (step.kind === "explore")
    bench = (
      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <span className="w-16 text-foreground-muted">SMILES</span>
          <input value={smiles} onChange={(e) => setSmiles(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="SMILES" />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets">
          {BENCH_PRESETS.map((p) => (
            <button key={p.smiles} type="button" aria-pressed={smiles === p.smiles} onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)}>
              {p.name}
            </button>
          ))}
        </div>
        <p className="text-xs text-foreground-muted">SMILES: atoms in a row are bonded; brackets are branches; = and # are double and triple bonds; digits close rings. CCO is ethanol.</p>
      </div>
    );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two bottles, both labelled C₂H₆O. Look at them, then drop a small piece of sodium into each.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["bottles", "Look at the bottles"],
                ["sodium", "Add sodium"],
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
                see: "A is a liquid that fizzes with sodium; B is a gas that does nothing.",
                particles: "Same atoms in the same numbers, so the difference must be in how they're joined.",
                symbols: "C₂H₆O can't tell them apart: a formula that shows the bonds is needed.",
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
          prompt={<p>What does each kind of formula tell you?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Representing organic molecules">
            <ul className="list-disc space-y-1 pl-5">
              <li>Molecular formula: which atoms and how many (C₂H₆O). Different compounds can share one.</li>
              <li>Complete structural formula: every atom and every bond (a dash per shared pair; = and ≡ for double and triple).</li>
              <li>Condensed formula: bonds left out, groups written in order: CH₃CH₂OH; repeats bracketed, CH₃(CH₂)₃OH.</li>
              <li>Bond-line formula: a zigzag; every corner and end is a carbon with enough H to make four bonds; heteroatoms and their H written in.</li>
              <li>3D: plain lines in the plane, solid wedges towards you, hashed wedges away.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {bench}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.1" }]}
      title="Representing organic molecules"
      chips={[{ label: "Syllabus · Unit 8: “tetravalence of carbon, shapes of simple molecules”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Formulas" }}
      pulseKey={pulseKey}
    />
  );
}
