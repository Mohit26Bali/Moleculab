"use client";

import { useEffect, useState } from "react";
import { couple, galvanicCell } from "@/chem-engine/redox/electrode";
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
import { ActivityLadder, ElectronTransfer } from "../displacement/Scenes";
import { halfEquations, prettyEquation } from "../displacement/lessonScript";
import { BENCH_METALS, CHECK_QUESTIONS, LESSON_STEPS } from "./lessonScript";
import { GalvanicCellScene, ZincBeaker } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "beaker" | "cell";

const f = formatFormula;
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;

/** Lines describing a cell: notation, half-equations, E°cell and ΔG°. */
function cellLines(a: string, b: string, bridge = true) {
  const c = galvanicCell(a, b);
  if (!c) return [{ text: "Two identical half-cells: no difference to drive a current (0 V)." }];
  const h = halfEquations(c.anode, c.cathode);
  return [
    { text: `${f(c.notation.anode)} | ${f(c.notation.anodeIon)} ‖ ${f(c.notation.cathodeIon)} | ${f(c.notation.cathode)}` },
    { text: `anode: ${h.oxidation}` },
    { text: `cathode: ${h.reduction}` },
    { text: `E°cell = ${signed(couple(c.cathode).E0)} − (${signed(couple(c.anode).E0)}) = ${c.emf.toFixed(2)} V`, strong: true },
    { text: `${prettyEquation(c.equation)} · ΔG° = −nFE° = ${c.dG.toFixed(0).replace("-", "−")} kJ` },
    ...(bridge ? [] : [{ text: "No salt bridge: the circuit is open, 0 V.", muted: true }]),
  ];
}

/** Lesson 7.7 — Redox reactions and electrode processes. */
export function CellsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("beaker");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [left, setLeft] = useState("Mg");
  const [right, setRight] = useState("Ag");
  const [bridge, setBridge] = useState(true);
  const flow = useRun(4000);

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
    setObs("beaker");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  // Keep the electrons moving: a looping clock from the animation progress.
  const loopT = (t: number) => (t * 3) % 1;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Where the electrons go";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "beaker") {
      see = <ZincBeaker t={t} />;
      seeSub = "Zinc rod straight into copper sulfate";
      particles = <ElectronTransfer metalId="Zn" ionId="Cu" t={t} />;
      particlesSub = "Electrons hop straight across at the surface";
      symbols = <WorkingLines lines={[{ text: "Zn + Cu²⁺ → Zn²⁺ + Cu" }, { text: "the energy comes out as heat" }]} />;
    } else {
      see = <GalvanicCellScene left="Zn" right="Cu" t={t > 0 ? loopT(t) + 0.01 : 0} />;
      seeSub = "The same two chemicals, kept apart: a Daniell cell";
      particles = <p className="text-sm">The electrons can&apos;t hop across any more: the zinc and the copper ions are in different beakers. They must go through the wire, and the voltmeter measures the push.</p>;
      symbols = <WorkingLines lines={[{ text: "Zn + Cu²⁺ → Zn²⁺ + Cu" }, { text: "the energy comes out as electricity: 1.10 V", strong: t >= 1 }]} />;
    }
  } else if (round?.id === "direction") {
    see = <GalvanicCellScene left="Zn" right="Cu" t={acted ? loopT(prog) + 0.01 : 0} />;
    seeSub = "The Daniell cell";
    particles = <ActivityLadder ids={["Zn", "H", "Cu"]} showE={done} highlight={done ? ["Zn"] : []} />;
    particlesTitle = "Who gives electrons more readily";
    symbols = <WorkingLines lines={done ? cellLines("Zn", "Cu") : [{ text: "Zn | Zn²⁺ ‖ Cu²⁺ | Cu" }]} />;
  } else if (round?.id === "bridge") {
    const out = acted && prog > 0.3;
    see = <GalvanicCellScene left="Zn" right="Cu" bridge={!out} t={loopT(prog) + 0.01} />;
    seeSub = out ? "Salt bridge lifted out" : "With the salt bridge";
    particles = done ? <p className="text-sm">Without the bridge, Zn²⁺ ions build up on the left (a positive charge) and Cu²⁺ is used up on the right (a negative charge). The charges stop the electrons within moments. The bridge&apos;s K⁺ and NO₃⁻ ions move in to cancel them.</p> : <p className="text-sm text-foreground-muted">Watch the meter.</p>;
    particlesTitle = "Why the bridge matters";
    symbols = <WorkingLines lines={[{ text: `voltmeter: ${out ? "0.00" : "1.10"} V`, strong: true }, { text: "electrons: through the wire · ions: through the bridge" }]} />;
  } else if (round?.id === "emf") {
    see = <GalvanicCellScene left="Zn" right="Cu" t={acted ? loopT(prog) + 0.01 : 0} />;
    seeSub = "1 M solutions at 298 K";
    particles = <ActivityLadder ids={["Mg", "Zn", "Fe", "H", "Cu", "Ag"]} showE highlight={["Zn", "Cu"]} />;
    particlesTitle = "Standard electrode potentials";
    particlesSub = "Measured against the hydrogen electrode (0 V)";
    symbols = <WorkingLines lines={done ? cellLines("Zn", "Cu") : [{ text: "E°cell = E°(cathode) − E°(anode)" }]} />;
  } else if (round?.id === "silver") {
    see = <GalvanicCellScene left="Cu" right="Ag" t={acted ? loopT(prog) + 0.01 : 0} />;
    seeSub = "Copper against silver";
    particles = <ActivityLadder ids={["Zn", "Cu", "Ag"]} showE highlight={["Cu", "Ag"]} />;
    particlesTitle = "Standard electrode potentials";
    symbols = <WorkingLines lines={done ? cellLines("Cu", "Ag") : [{ text: "Cu | Cu²⁺ ‖ Ag⁺ | Ag" }]} />;
  } else if (step.kind === "explore") {
    const t = flow.running ? flow.t : 0.5;
    see = <GalvanicCellScene left={left} right={right} bridge={bridge} t={loopT(t) + 0.01} />;
    seeSub = `${couple(left).name} and ${couple(right).name}`;
    particles = <ActivityLadder ids={[...new Set([...BENCH_METALS, "H"])]} showE highlight={[left, right]} />;
    particlesTitle = "Standard electrode potentials";
    particlesSub = "The further apart, the bigger the voltage";
    symbols = <WorkingLines lines={cellLines(left, right, bridge)} />;
  } else {
    see = <GalvanicCellScene left="Zn" right="Cu" t={0.4} />;
    seeSub = "The Daniell cell";
    particles = <ActivityLadder ids={["Mg", "Zn", "Fe", "H", "Cu", "Ag"]} showE />;
    particlesTitle = "Standard electrode potentials";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "anode: oxidation (−) · cathode: reduction (+)", strong: true }, { text: "e⁻ through the wire, ions through the bridge" }, { text: "E°cell = E°(cathode) − E°(anode)" }, { text: "ΔG° = −nFE°" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>The reaction from 7.1, set up two ways.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["beaker", "Zinc rod in copper sulfate"],
                ["cell", "Split into two half-cells"],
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
                see: "In one beaker the solution just warms up. Split into two half-cells, the same reaction drives a current: 1.10 V on the meter. (Two such cells in series light a red LED.)",
                particles: "Same electrons, same direction: from zinc to copper ions. Kept apart, they have to go through the wire.",
                symbols: "A galvanic cell turns the energy of a redox reaction into electricity.",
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
          prompt={<p>How does a galvanic cell work, and what sets its voltage?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Electrode processes">
            <ul className="list-disc space-y-1 pl-5">
              <li>A galvanic (voltaic) cell separates the oxidation and the reduction into two half-cells (electrode + solution), joined by a wire and a salt bridge.</li>
              <li>Oxidation happens at the anode (the negative electrode), reduction at the cathode (positive). Electrons flow through the wire from anode to cathode; ions move through the salt bridge.</li>
              <li>Each half-cell has a standard electrode potential E°, measured against the standard hydrogen electrode (0 V) with 1 M solutions at 298 K. E°cell = E°(cathode) − E°(anode).</li>
              <li>The more negative E°, the stronger the reducing agent: this is 7.2&apos;s activity series. A positive E°cell means a negative ΔG° = −nFE°: the reaction goes (5.7).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Build any cell from the table.</p>
          {(
            [
              ["Left", left, setLeft, "Left electrode"],
              ["Right", right, setRight, "Right electrode"],
            ] as const
          ).map(([label, value, set, aria]) => (
            <label key={label} className="flex items-center gap-2">
              <span className="w-16 text-foreground-muted">{label}</span>
              <select
                value={value}
                onChange={(e) => {
                  set(e.target.value);
                  flow.start();
                }}
                className="w-full rounded border border-panel-border bg-panel px-2 py-1"
                aria-label={aria}
              >
                {BENCH_METALS.map((id) => (
                  <option key={id} value={id}>
                    {couple(id).metal} in {f(couple(id).salt)} (E° {signed(couple(id).E0)} V)
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={bridge} onChange={(e) => setBridge(e.target.checked)} />
            <span>Salt bridge in place</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.7" }]}
      title="Redox reactions and electrode processes"
      chips={[{ label: "Syllabus · Unit 7: “applications of redox reactions”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Half-cells and E°" }}
      pulseKey={pulseKey}
    />
  );
}
