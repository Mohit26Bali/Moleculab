"use client";

import { useEffect, useState } from "react";
import { METAL_COUPLES } from "@/chem-data/redox";
import { couple, displacementEquation, electronsTransferred, willDisplace } from "@/chem-engine/redox/electrode";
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
import { ACID_FIZZ, CHECK_QUESTIONS, LESSON_STEPS, SILVER, TILE_COUNTS, TILE_METALS, ZN_CU, halfEquations, prettyEquation } from "./lessonScript";
import { ActivityLadder, ElectronTransfer, MetalTile, SilverTree } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "tile" | "tree";

const f = formatFormula;
const BENCH_METALS = METAL_COUPLES.filter((c) => !["Li", "K", "Ca", "Na", "H"].includes(c.id)).map((c) => c.id);
const BENCH_SOLUTIONS = METAL_COUPLES.filter((c) => !["Li", "K", "Ca", "Na"].includes(c.id)).map((c) => c.id);
/** Wells light up row by row as t runs 0 → 1. */
const wave = (t: number, k: number, total: number) => Math.min(1, Math.max(0, t * (total + 2) - k));
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;

/** Lesson 7.2 — Competitive electron transfer. */
export function DisplacementLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("tile");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMetal, setBenchMetal] = useState("Fe");
  const [benchIon, setBenchIon] = useState("Cu");
  const bench = useRun(5000);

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
    setObs("tile");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const tileAt = (t: number) => <MetalTile metals={TILE_METALS} ions={TILE_METALS} progress={(r) => wave(t, r, TILE_METALS.length)} caption="Strips of each metal in 0.1 M solutions of each salt" />;
  const silverLines = (t: number) => [
    { text: "Cu → Cu²⁺ + 2e⁻  (oxidation)" },
    { text: "2Ag⁺ + 2e⁻ → 2Ag  (reduction)" },
    ...(t >= 1 ? [{ text: SILVER.eq, strong: true }] : []),
  ];
  const acidTubes = (t: number) => TILE_METALS.map((m) => ({ label: m, sub: ACID_FIZZ[m] > 0 ? "fizzes" : "no change", rate: t > 0 ? ACID_FIZZ[m] : 0, ribbon: 1 - 0.4 * t * ACID_FIZZ[m] }));

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "At the metal surface";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "tile") {
      see = tileAt(t);
      seeSub = "A spotting tile: five metals, five solutions";
      particles = <ElectronTransfer metalId="Zn" ionId="Cu" t={t} />;
      particlesSub = "Zinc in copper sulfate, close up";
      symbols = <WorkingLines lines={[{ text: "Some wells coat their strip; others stay clean." }, ...(t >= 1 ? [{ text: `e.g. ${ZN_CU}` }] : [])]} />;
    } else {
      see = <SilverTree t={t} />;
      seeSub = "Copper wire in silver nitrate";
      particles = <ElectronTransfer metalId="Cu" ionId="Ag" t={t} />;
      particlesSub = "Copper atoms, silver ions";
      symbols = <WorkingLines lines={silverLines(t)} />;
    }
  } else if (round?.id === "silver") {
    see = <SilverTree t={prog} />;
    seeSub = "Copper wire in silver nitrate (sped up)";
    particles = <ElectronTransfer metalId="Cu" ionId="Ag" t={prog} />;
    symbols = <WorkingLines lines={acted ? silverLines(prog) : [{ text: "Cu(s) + AgNO₃(aq) → ?" }]} />;
  } else if (round?.id === "reverse") {
    see = <MetalTile metals={["Zn", "Cu"]} ions={["Zn", "Cu"]} progress={() => prog} caption="Zinc and copper strips in each other's solutions" />;
    seeSub = "Zn in CuSO₄; Cu in ZnSO₄";
    particles = (
      <div className="grid w-full gap-1">
        <ElectronTransfer metalId="Zn" ionId="Cu" t={prog} />
        <ElectronTransfer metalId="Cu" ionId="Zn" t={prog} />
      </div>
    );
    particlesSub = "Top: Zn with Cu²⁺. Bottom: Cu with Zn²⁺.";
    symbols = <WorkingLines lines={[{ text: ZN_CU, strong: done }, { text: done ? "Cu + Zn²⁺ → no reaction" : "Cu + Zn²⁺ → ?" }]} />;
  } else if (round?.id === "rank") {
    see = tileAt(1);
    seeSub = "The full tile";
    const shown = acted ? Math.min(TILE_COUNTS.length, Math.floor(prog * TILE_COUNTS.length) + 1) : 0;
    particles = done ? <ActivityLadder ids={TILE_METALS} /> : <p className="text-sm text-foreground-muted">{acted ? "Counting the wells where each metal reacts…" : "Count the wells where each metal reacts."}</p>;
    particlesTitle = "The ranking";
    symbols = <WorkingLines lines={TILE_COUNTS.slice(0, shown).map((c) => ({ text: `${c.m}: reacts in ${c.count} well${c.count === 1 ? "" : "s"}` }))} />;
  } else if (round?.id === "hydrogen") {
    see = <MgTubes tubes={acidTubes(prog)} t={prog * 4} />;
    seeSub = "Strips in dilute hydrochloric acid";
    particles = <ActivityLadder ids={[...TILE_METALS, "H"]} showE={done} highlight={done ? ["H"] : []} />;
    particlesTitle = "The ranking, with hydrogen";
    particlesSub = done ? "With standard electrode potentials (7.7)" : "";
    symbols = <WorkingLines lines={[{ text: "Zn + 2H⁺ → Zn²⁺ + H₂" }, { text: "Cu + H⁺ → no reaction" }, ...(done ? [{ text: "Mg > Zn > Fe > H > Cu > Ag", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const t = bench.running ? bench.t : 1;
    const m = couple(benchMetal);
    const n = couple(benchIon);
    const reacts = willDisplace(benchMetal, benchIon);
    const same = benchMetal === benchIon;
    const halves = halfEquations(benchMetal, benchIon);
    see = benchIon === "H" ? <MgTubes tubes={[{ label: m.metal, sub: reacts ? "fizzes" : "no change", rate: reacts ? 0.6 : 0, ribbon: 1 - (reacts ? 0.3 * t : 0) }]} t={t * 4} /> : <MetalTile metals={[benchMetal]} ions={[benchIon]} progress={() => t} caption={`${m.name} in ${f(n.salt)} solution`} />;
    seeSub = `${m.name} strip in ${benchIon === "H" ? "dilute HCl" : `${f(n.salt)} solution`}`;
    particles = (
      <div className="grid w-full gap-1">
        {!same && <ElectronTransfer metalId={benchMetal} ionId={benchIon} t={t} />}
        <ActivityLadder ids={[...new Set([...TILE_METALS, benchMetal, benchIon])]} showE highlight={[benchMetal, benchIon]} />
      </div>
    );
    particlesSub = "Highlighted: your metal and your ion";
    symbols = (
      <WorkingLines
        lines={
          same
            ? [{ text: "A metal in a solution of its own ions: nothing to exchange." }]
            : [
                { text: `E°(${f(n.ion)}/${f(n.metal)}) = ${signed(n.E0)} V · E°(${f(m.ion)}/${f(m.metal)}) = ${signed(m.E0)} V` },
                ...(reacts
                  ? [
                      { text: halves.oxidation },
                      { text: halves.reduction },
                      { text: `${prettyEquation(displacementEquation(benchMetal, benchIon))} (${electronsTransferred(benchMetal, benchIon)} e⁻)`, strong: true },
                    ]
                  : [{ text: `${m.metal} is below ${n.id === "H" ? "hydrogen" : n.metal}: no reaction`, strong: true }]),
                ...(benchMetal === "Al" && reacts ? [{ text: "In practice aluminium's oxide layer slows this a lot.", muted: true }] : []),
              ]
        }
      />
    );
  } else {
    see = tileAt(1);
    seeSub = "The full tile";
    particles = <ActivityLadder ids={[...TILE_METALS, "H"]} showE />;
    particlesTitle = "The activity series";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "oxidation: loss of electrons · reduction: gain", strong: true }, { text: "a metal gives electrons to the ions of any metal below it" }, { text: "Mg > Zn > Fe > H > Cu > Ag" }, { text: "reducing agent: gives e⁻ (is oxidised)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Metals and the salts of other metals. Some pairs react, some don&apos;t.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["tile", "The spotting tile"],
                ["tree", "Copper wire in silver nitrate"],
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
                see: "Some strips get a coat of another metal; others stay clean. Copper wire grows silver crystals and turns the solution blue.",
                particles: "Where a reaction goes, electrons pass from the metal atoms to the ions of the other metal.",
                symbols: "Each reaction splits into two half-equations: one loses electrons, one gains them.",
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
          prompt={<p>Who gives electrons to whom, and why only one way?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Competitive electron transfer">
            <ul className="list-disc space-y-1 pl-5">
              <li>Oxidation is loss of electrons; reduction is gain. They always happen together: one species&apos; loss is another&apos;s gain.</li>
              <li>The species that gives electrons is the reducing agent (it is oxidised); the one that takes them is the oxidising agent (it is reduced).</li>
              <li>Metals compete for electrons. Ranked by how readily they give them up: Mg &gt; Zn &gt; Fe &gt; H &gt; Cu &gt; Ag. A metal displaces the ions of any metal below it, and hydrogen from acids if it is above hydrogen.</li>
              <li>The ranking is the order of standard electrode potentials E° (measured in 7.7): the more negative, the stronger the reducing agent.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Any metal in any solution. The E° values decide.</p>
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">Metal</span>
            <select
              value={benchMetal}
              onChange={(e) => {
                setBenchMetal(e.target.value);
                bench.start();
              }}
              className="w-full rounded border border-panel-border bg-panel px-2 py-1"
              aria-label="Metal"
            >
              {BENCH_METALS.map((id) => (
                <option key={id} value={id}>
                  {couple(id).metal} ({couple(id).name})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">Solution</span>
            <select
              value={benchIon}
              onChange={(e) => {
                setBenchIon(e.target.value);
                bench.start();
              }}
              className="w-full rounded border border-panel-border bg-panel px-2 py-1"
              aria-label="Solution"
            >
              {BENCH_SOLUTIONS.map((id) => (
                <option key={id} value={id}>
                  {id === "H" ? "HCl (dilute acid)" : `${f(couple(id).salt)} (${couple(id).name} ions)`}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.2" }]}
      title="Competitive electron transfer"
      chips={[{ label: "Syllabus · Unit 7: “redox reactions, in terms of loss and gain of electrons”" }, { label: "NCERT Class XI · Ch. 7" }]}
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
