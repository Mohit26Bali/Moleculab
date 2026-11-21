"use client";

import { useEffect, useState } from "react";
import { acidPH, strengthRatio } from "@/chem-engine/organic/acidity";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { SkeletalDrawing } from "@/components/chem/SkeletalDrawing";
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
import { IndicatorBeaker } from "../../equilibrium/ph/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { ACIDS, CARBOCATIONS, CHECK_QUESTIONS, CHLORO, CLOUDY, DISTANCE, LESSON_STEPS, ph01 } from "./lessonScript";
import { CarbocationBars, PKaBars, PhenoxideResonance } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "acids" | "phenol";

const BENCH_ACIDS = ACIDS.filter((a) => a.smiles && a.family !== "alcohol");
/** Atom indices of the halogens in a SMILES (for highlighting). */
const halogens = (smiles: string) => {
  try {
    return parseSmiles(smiles).atoms.flatMap((a, i) => (["F", "Cl", "Br", "I"].includes(a.el) ? [i] : []));
  } catch {
    return [];
  }
};

/** Lesson 8.4 — Electronic effects. */
export function EffectsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("acids");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchId, setBenchId] = useState("dichloro");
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
    setObs("acids");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const beakers = (shown: number) => (
    <div className="grid w-full grid-cols-2 gap-1">
      {CHLORO.map((a, i) => (
        <IndicatorBeaker key={a.id} pH={i < shown ? ph01(a.id) : 7} label={i < shown ? a.name.replace(" acid", "") : "…"} />
      ))}
    </div>
  );
  const drawings = (acids: typeof CHLORO, caption: string) => (
    <div className="grid w-full grid-cols-2 gap-1">
      {acids.map((a) => (
        <SkeletalDrawing key={a.id} smiles={a.smiles} highlight={halogens(a.smiles)} scale={28} maxWidth={150} caption={a.name} />
      ))}
      <p className="col-span-2 text-center text-[11px] text-foreground-muted">{caption}</p>
    </div>
  );
  const phenolTubes = (t: number) => (
    <TestTubes
      tubes={[
        { label: "phenol + water", sub: "cloudy", water: CLOUDY },
        { label: "phenol + NaOH", sub: t > 0.5 ? "clear: dissolved" : "shaking…", water: t > 0.5 ? null : CLOUDY },
        { label: "ethanol + NaOH", sub: "no change", water: null },
      ]}
      cols={3}
      caption="Shaken, then left to stand: watch the cloudiness"
    />
  );
  const agTubes = (t: number) => (
    <TestTubes
      tubes={[
        { label: "(CH₃)₃CCl", sub: t > 0.2 ? "white ppt at once" : "…", water: null, precipitate: "#f5f5f4", precipitateAmount: Math.min(1, t * 3) },
        { label: "CH₃CH₂CH₂CH₂Cl", sub: t >= 1 ? "faint, slowly" : "…", water: null, precipitate: "#f5f5f4", precipitateAmount: 0.12 * t },
      ]}
      cols={2}
      caption="Ethanolic silver nitrate added to each"
    />
  );

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "acids") {
      const shown = Math.min(4, Math.floor(t * 5));
      see = beakers(shown);
      seeSub = "0.10 M of each, with a pH meter";
      particles = drawings(CHLORO, "Chlorine atoms in green");
      symbols = <WorkingLines lines={CHLORO.slice(0, shown).map((a) => ({ text: `${a.name}: pH ${ph01(a.id).toFixed(2)}` }))} />;
    } else {
      see = phenolTubes(t);
      seeSub = "Phenol and ethanol with sodium hydroxide";
      particles = <p className="text-sm">Both have an –OH group. Only phenol&apos;s gives up its H⁺ to hydroxide ions.</p>;
      symbols = <WorkingLines lines={[{ text: "C₆H₅OH + NaOH → C₆H₅O⁻Na⁺ + H₂O" }, { text: "CH₃CH₂OH + NaOH → no reaction" }]} />;
    }
  } else if (round?.id === "inductive") {
    const shown = acted ? Math.min(4, Math.floor(prog * 5)) : 0;
    see = beakers(shown);
    seeSub = "0.10 M of each, with a pH meter";
    particles = done ? <PKaBars acids={CHLORO} /> : drawings(CHLORO, "Chlorine atoms in green");
    particlesTitle = done ? "Acid strength" : "The molecules";
    symbols = <WorkingLines lines={CHLORO.slice(0, shown).map((a) => ({ text: `${a.name}: pKa ${a.pKa.toFixed(2)}, pH ${ph01(a.id).toFixed(2)}` }))} />;
  } else if (round?.id === "distance") {
    const shown = acted ? Math.min(4, Math.floor(prog * 5)) : 1;
    see = <PKaBars acids={DISTANCE.slice(0, shown)} />;
    seeSub = "Butanoic acid with a chlorine on C4, C3 or C2";
    particles = drawings(DISTANCE.slice(1), "Chlorine in green; the COOH carbon is C1");
    symbols = <WorkingLines lines={DISTANCE.slice(0, shown).map((a) => ({ text: `${a.name}: pKa ${a.pKa.toFixed(2)}` }))} />;
  } else if (round?.id === "resonance") {
    see = phenolTubes(prog);
    seeSub = "Phenol and ethanol with sodium hydroxide";
    particles = <PhenoxideResonance upTo={acted ? 1 + Math.floor(prog * 4) : 1} />;
    particlesTitle = "Where the charge goes";
    symbols = <WorkingLines lines={[{ text: "phenol pKa 10.0 · ethanol pKa ≈ 16" }, ...(done ? [{ text: `Ka ratio 10^(16 − 10) = ${strengthRatio(10, 16).toExponential(0).replace("e+", " × 10^")}: phenol is about a million times more acidic`, strong: true }] : [])]} />;
  } else if (round?.id === "hyper") {
    see = agTubes(prog);
    seeSub = "A tertiary and a primary chloride";
    particles = <CarbocationBars items={CARBOCATIONS} upTo={acted ? 1 + Math.floor(prog * 4) : 0} />;
    particlesTitle = "Carbocation stability";
    symbols = <WorkingLines lines={[{ text: "(CH₃)₃C–Cl → (CH₃)₃C⁺ + Cl⁻ (then Ag⁺ + Cl⁻ → AgCl↓)" }, ...(done ? [{ text: "3° > 2° > 1° > CH₃⁺", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const a = BENCH_ACIDS.find((x) => x.id === benchId) ?? BENCH_ACIDS[0];
    const C = 10 ** logC;
    const r = acidPH(a.pKa, C);
    see = (
      <div className="grid w-full gap-1">
        <SkeletalDrawing smiles={a.smiles} highlight={halogens(a.smiles)} caption={a.name} />
        <IndicatorBeaker pH={r.pH} label={`${sci(C, 1)} M`} />
      </div>
    );
    seeSub = `${a.name}, ${sci(C, 1)} M`;
    particles = <PKaBars acids={BENCH_ACIDS} highlight={a.id} />;
    particlesTitle = "Acid strength";
    particlesSub = "pH column at 0.10 M";
    symbols = <WorkingLines lines={[{ text: `pKa ${a.pKa.toFixed(2)} · Ka ${sci(r.Ka, 2)}` }, { text: `pH ${r.pH.toFixed(2)} · ionised ${(r.alpha * 100).toPrecision(3)} %`, strong: true }, { text: `${strengthRatio(a.pKa, 4.76) >= 1 ? `${strengthRatio(a.pKa, 4.76).toPrecision(2)} times stronger` : `${(1 / strengthRatio(a.pKa, 4.76)).toPrecision(2)} times weaker`} than ethanoic acid` }]} />;
  } else {
    see = <PKaBars acids={CHLORO} />;
    seeSub = "The chloroethanoic acids";
    particles = <PhenoxideResonance />;
    particlesTitle = "Resonance";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "inductive (±I): through σ bonds, permanent, short-range", strong: true }, { text: "resonance (±R): through π systems, permanent" }, { text: "electromeric (±E): temporary, on attack" }, { text: "hyperconjugation: C–H σ into an empty p or π" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Electrons don&apos;t sit still in a bond. Two experiments that show it.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["acids", "pH meter in four acids"],
                ["phenol", "Phenol and ethanol with NaOH"],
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
                see: "Each chlorine on ethanoic acid lowers the pH. Phenol dissolves in alkali; ethanol doesn't react.",
                particles: "Atoms elsewhere in the molecule change how firmly the O–H hydrogen is held, by pulling or spreading electron density.",
                symbols: "Inductive, resonance and hyperconjugation effects explain acid strengths, carbocation stability and where reagents attack.",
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
          prompt={<p>How do electrons shift within a molecule?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Electronic effects">
            <ul className="list-disc space-y-1 pl-5">
              <li>Inductive effect: a permanent shift of σ-bond electrons towards the more electronegative atom, passed along the chain and fading with distance. −I: halogens, –NO₂, –CN, –COOH. +I: alkyl groups.</li>
              <li>Resonance (mesomeric) effect: π electrons or lone pairs spread over a conjugated system. The real structure is a hybrid of the resonance structures; spreading charge stabilises an ion (phenoxide, carboxylate).</li>
              <li>Electromeric effect: a temporary, complete shift of π electrons to one atom when an attacking reagent approaches.</li>
              <li>Hyperconjugation: C–H bonds next to a carbocation (or a double bond) share their electron density with it. More α-hydrogens, more stable: 3° &gt; 2° &gt; 1° &gt; CH₃⁺.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Any substituted acid at any concentration; pH from Unit 6&apos;s exact solver.</p>
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">Acid</span>
            <select value={benchId} onChange={(e) => setBenchId(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Acid">
              {BENCH_ACIDS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (pKa {a.pKa})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">log C</span>
            <input type="range" min={-4} max={0} step={0.5} value={logC} onChange={(e) => setLogC(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Concentration, log of mol per litre" />
            <span className="w-16 text-right font-mono">{sci(10 ** logC, 1)}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.4" }]}
      title="Electronic effects"
      chips={[{ label: "Syllabus · Unit 8: “inductive effect, electromeric effect, resonance and hyperconjugation”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "pKa, pH and structure" }}
      pulseKey={pulseKey}
    />
  );
}
