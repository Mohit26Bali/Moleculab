"use client";

import { useEffect, useState } from "react";
import { KA_ETHANOIC } from "@/chem-data/acidBase";
import { additionCurve, afterAdding, hendersonPH, type Reagent } from "@/chem-engine/equilibrium/buffer";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { IndicatorBeaker } from "../ph/Scenes";
import { BLOOD, BLOOD_CURVES, BLOOD_MAX_MMOL, BLOOD_PKA, BUFFER, BUFFER_2, CAPACITY, CAPACITY_MAX_ML, CHECK_QUESTIONS, LESSON_STEPS, PKA, REAGENT_M, TEN_DROPS, WATER, drops } from "./lessonScript";
import { AdditionChart, BufferBars } from "./Scenes";

type Stage = "idle" | "running" | "done";

const WATER_COLOUR = "#9a9ca3";
const BUFFER_COLOUR = "#38bdf8";
const mmol = (mol: number) => mol * 1000;

/** Water and buffer side by side, each with universal indicator and a meter. */
function TwoBeakers({ water, buffer, bufferLabel = "buffer" }: { water: number; buffer: number; bufferLabel?: string }) {
  return (
    <div className="grid w-full grid-cols-2 gap-1">
      <IndicatorBeaker pH={water} label="water" />
      <IndicatorBeaker pH={buffer} label={bufferLabel} />
    </div>
  );
}

/** Lesson 6.8 — Buffers. */
export function BufferLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<Reagent>>(new Set());
  const [obs, setObs] = useState<Reagent>("HCl");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [logRatio, setLogRatio] = useState(0);
  const [logC, setLogC] = useState(-1);
  const [reagent, setReagent] = useState<Reagent>("HCl");
  const [addedMl, setAddedMl] = useState(0);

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
    setObs("HCl");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  /** The ten-drop experiment at time t: drops arrive one by one. */
  const tenDrops = (r: Reagent, t: number) => {
    const n = Math.min(10, Math.floor(t * 11));
    const ml = n * (TEN_DROPS / 10);
    return { n, w: drops(WATER, r, ml), b: drops(BUFFER, r, ml) };
  };
  const dropLines = (r: Reagent, d: ReturnType<typeof tenDrops>) => [
    { text: `${d.n} drop${d.n === 1 ? "" : "s"} of 0.10 M ${r} into 25 mL` },
    { text: `water: pH ${d.w.pH.toFixed(2)}` },
    { text: `buffer: pH ${d.b.pH.toFixed(2)}`, strong: true },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "What the buffer holds";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const d = tenDrops(obs, t);
    see = <TwoBeakers water={d.w.pH} buffer={d.b.pH} />;
    seeSub = `25 mL each, universal indicator; drops of 0.10 M ${obs}`;
    particles = <BufferBars acid={mmol(d.b.molHA)} base={mmol(d.b.molA)} acidLabel="CH₃COOH" baseLabel="CH₃COO⁻" max={2.6} />;
    particlesSub = "In the buffer beaker";
    symbols = <WorkingLines lines={dropLines(obs, d)} />;
  } else if (round?.id === "resist") {
    const d = tenDrops("HCl", prog);
    see = <TwoBeakers water={d.w.pH} buffer={d.b.pH} />;
    seeSub = "Ten drops of 0.10 M HCl into each";
    particles = <BufferBars acid={mmol(d.b.molHA)} base={mmol(d.b.molA)} acidLabel="CH₃COOH" baseLabel="CH₃COO⁻" max={2.6} />;
    particlesSub = "Moles in the buffer beaker";
    symbols = <WorkingLines lines={[...dropLines("HCl", d), ...(done ? [{ text: "CH₃COO⁻ + H⁺ → CH₃COOH" }, { text: "CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O (for added alkali)" }] : [])]} />;
  } else if (round?.id === "henderson") {
    const b1 = afterAdding(BUFFER, "HCl", 1, 0);
    const b2 = afterAdding(BUFFER_2, "HCl", 1, 0);
    see = (
      <div className="grid w-full grid-cols-2 gap-1">
        <IndicatorBeaker pH={acted ? b1.pH : 7} label={acted ? "1 : 1" : "water"} />
        <IndicatorBeaker pH={prog > 0.5 ? b2.pH : 7} label={prog > 0.5 ? "2 : 1 salt : acid" : "water"} />
      </div>
    );
    seeSub = "Ethanoate buffers, universal indicator";
    particles = <BufferBars acid={acted ? 2.5 : 0} base={acted ? (prog > 0.5 ? 5 : 2.5) : 0} acidLabel="CH₃COOH" baseLabel="CH₃COO⁻" max={5.2} />;
    particlesSub = prog > 0.5 ? "The 2 : 1 buffer, mmol in 25 mL" : "The 1 : 1 buffer, mmol in 25 mL";
    symbols = (
      <WorkingLines
        lines={[
          { text: "pH = pKa + log([A⁻]/[HA])", strong: true },
          ...(acted ? [{ text: `1 : 1: ${PKA.toFixed(2)} + log 1 = ${hendersonPH(PKA, 0.1, 0.1).toFixed(2)} · exact ${b1.pH.toFixed(2)}` }] : []),
          ...(prog > 0.5 ? [{ text: `2 : 1: ${PKA.toFixed(2)} + log 2 = ${hendersonPH(PKA, 0.2, 0.1).toFixed(2)} · exact ${b2.pH.toFixed(2)}` }] : []),
        ]}
      />
    );
  } else if (round?.id === "capacity") {
    const ml = prog * CAPACITY_MAX_ML;
    const w = drops(WATER, "HCl", ml);
    const b = drops(BUFFER, "HCl", ml);
    see = <TwoBeakers water={w.pH} buffer={b.pH} />;
    seeSub = `${ml.toFixed(1)} mL of 0.10 M HCl added to each`;
    particles = (
      <div className="grid w-full gap-1">
        <AdditionChart curves={[{ label: "water", colour: WATER_COLOUR, points: CAPACITY.water }, { label: "buffer", colour: BUFFER_COLOUR, points: CAPACITY.buffer }]} maxMl={CAPACITY_MAX_ML} upToMl={ml} xLabel="0.10 M HCl added, mL" />
        <BufferBars acid={mmol(b.molHA)} base={mmol(b.molA)} acidLabel="CH₃COOH" baseLabel="CH₃COO⁻" max={5.2} />
      </div>
    );
    particlesTitle = "pH as acid is added";
    particlesSub = "and what is left in the buffer";
    symbols = <WorkingLines lines={[{ text: `water: pH ${w.pH.toFixed(2)} · buffer: pH ${b.pH.toFixed(2)}`, strong: true }, { text: b.henderson !== null ? `Henderson: ${b.henderson.toFixed(2)} (ratio ${(b.molA / b.molHA).toFixed(2)})` : "ethanoate used up: no longer a buffer" }]} />;
  } else if (round?.id === "blood") {
    const mm = prog * BLOOD_MAX_MMOL;
    const b = afterAdding(BLOOD, "HCl", 1, mm);
    see = <BufferBars acid={mmol(b.molHA)} base={mmol(b.molA)} acidLabel="H₂CO₃" baseLabel="HCO₃⁻" unit="mmol L⁻¹" max={25} />;
    seeSub = "Blood plasma, per litre (closed beaker)";
    particles = <AdditionChart curves={[{ label: "saline", colour: WATER_COLOUR, points: BLOOD_CURVES.saline }, { label: "blood", colour: "#ef4444", points: BLOOD_CURVES.blood }]} maxMl={BLOOD_MAX_MMOL} upToMl={acted ? mm : 0} xLabel="strong acid added, mmol per litre" band={[7.35, 7.45]} />;
    particlesTitle = "pH as acid is added";
    particlesSub = "Green band: healthy 7.35–7.45";
    symbols = <WorkingLines lines={[{ text: `pH = ${BLOOD_PKA} + log([HCO₃⁻]/[H₂CO₃])` }, { text: `${BLOOD_PKA} + log(24/1.2) = ${hendersonPH(BLOOD_PKA, 24, 1.2).toFixed(2)}`, strong: true }, ...(acted ? [{ text: `after ${mm.toFixed(1)} mmol L⁻¹ of acid: pH ${b.pH.toFixed(2)}` }] : [])]} />;
  } else if (step.kind === "explore") {
    const ratio = 10 ** logRatio;
    const C = 10 ** logC;
    const beaker = { ...BUFFER, acid: C / (1 + ratio), salt: (C * ratio) / (1 + ratio) };
    const w = afterAdding(WATER, reagent, REAGENT_M, addedMl);
    const b = afterAdding(beaker, reagent, REAGENT_M, addedMl);
    see = <TwoBeakers water={w.pH} buffer={b.pH} />;
    seeSub = `${addedMl} mL of 0.10 M ${reagent} added to 25 mL of each`;
    particles = <AdditionChart curves={[{ label: "water", colour: WATER_COLOUR, points: additionCurve(WATER, reagent, REAGENT_M, 50, 100) }, { label: "buffer", colour: BUFFER_COLOUR, points: additionCurve(beaker, reagent, REAGENT_M, 50, 100) }]} maxMl={50} upToMl={50} marker={addedMl} xLabel={`0.10 M ${reagent} added, mL`} />;
    particlesTitle = "pH against volume added";
    particlesSub = `Whole curve; you are at ${addedMl} mL`;
    symbols = (
      <WorkingLines
        lines={[
          { text: `buffer: [CH₃COOH] ${beaker.acid.toPrecision(2)} M, [CH₃COO⁻] ${beaker.salt.toPrecision(2)} M (ratio ${ratio.toPrecision(2)})` },
          { text: `Henderson before adding: ${hendersonPH(-Math.log10(KA_ETHANOIC), beaker.salt, beaker.acid).toFixed(2)}` },
          { text: `water pH ${w.pH.toFixed(2)} · buffer pH ${b.pH.toFixed(2)}`, strong: true },
          { text: b.henderson !== null ? `Henderson now: ${b.henderson.toFixed(2)}` : `${reagent === "HCl" ? "ethanoate" : "ethanoic acid"} used up: the buffer has given way` },
        ]}
      />
    );
  } else {
    see = <TwoBeakers water={drops(WATER, "HCl", TEN_DROPS).pH} buffer={drops(BUFFER, "HCl", TEN_DROPS).pH} />;
    seeSub = "After ten drops of HCl";
    particles = <AdditionChart curves={[{ label: "water", colour: WATER_COLOUR, points: CAPACITY.water }, { label: "buffer", colour: BUFFER_COLOUR, points: CAPACITY.buffer }]} maxMl={CAPACITY_MAX_ML} upToMl={CAPACITY_MAX_ML} xLabel="0.10 M HCl added, mL" />;
    particlesTitle = "pH as acid is added";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "pH = pKa + log([A⁻]/[HA])", strong: true }, { text: "acid + base pair: A⁻ takes H⁺, HA takes OH⁻" }, { text: "ratio sets pH · amounts set capacity" }, { text: "useful range: pKa ± 1" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two beakers with universal indicator: plain water, and a buffer of 0.10 M ethanoic acid with 0.10 M sodium ethanoate. Add ten drops to each.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["HCl", "Ten drops of HCl"],
                ["NaOH", "Ten drops of NaOH"],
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
                see: "The water swings from green to red with acid and to violet with alkali. The buffer stays orange-yellow both times.",
                particles: "Something in the buffer takes up added H⁺ and added OH⁻.",
                symbols: "Henderson's equation says what pH a buffer holds, and why.",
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
          prompt={<p>What makes a buffer, what pH does it hold, and how long does it last?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Buffers">
            <ul className="list-disc space-y-1 pl-5">
              <li>A buffer is a weak acid with its conjugate base (CH₃COOH/CH₃COO⁻) or a weak base with its conjugate acid (NH₃/NH₄⁺). The base takes up added H⁺; the acid takes up added OH⁻.</li>
              <li>Henderson: pH = pKa + log([A⁻]/[HA]) (for a basic buffer, pOH = pKb + log([BH⁺]/[B])). Equal amounts give pH = pKa.</li>
              <li>The ratio sets the pH; the amounts set the capacity. Once one component is used up, the pH collapses.</li>
              <li>A buffer works best within about one unit of its pKa. Blood (H₂CO₃/HCO₃⁻, pH 7.4) and many lab and industrial processes depend on buffers.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">25 mL of water beside 25 mL of an ethanoate buffer of your choice. Add 0.10 M acid or alkali.</p>
          <label className="flex items-center gap-2">
            <span className="w-28 text-foreground-muted">log(salt : acid)</span>
            <input type="range" min={-1} max={1} step={0.25} value={logRatio} onChange={(e) => setLogRatio(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Log of salt to acid ratio" />
            <span className="w-16 text-right font-mono">{(10 ** logRatio).toPrecision(2)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-28 text-foreground-muted">log C (total)</span>
            <input type="range" min={-2} max={0} step={0.5} value={logC} onChange={(e) => setLogC(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Total buffer concentration, log of mol per litre" />
            <span className="w-16 text-right font-mono">{(10 ** logC).toPrecision(2)}</span>
          </label>
          <div className="flex gap-1.5" role="group" aria-label="Reagent">
            {(["HCl", "NaOH"] as const).map((r) => (
              <button key={r} type="button" aria-pressed={reagent === r} onClick={() => setReagent(r)} className={pill(reagent === r)}>
                0.10 M {r}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="w-28 text-foreground-muted">Added, mL</span>
            <input type="range" min={0} max={50} step={0.5} value={addedMl} onChange={(e) => setAddedMl(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Volume added, mL" />
            <span className="w-16 text-right font-mono">{addedMl}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.8" }]}
      title="Buffers"
      chips={[{ label: "Syllabus · Unit 6: “buffer solution, Henderson equation”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Henderson against exact" }}
      pulseKey={pulseKey}
    />
  );
}
