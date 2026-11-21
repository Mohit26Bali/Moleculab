"use client";

import { useEffect, useMemo, useState } from "react";
import { AIR_P_CO2_ATM, SODA_P_ATM } from "@/chem-data/equilibrium";
import { evaporationRun, henryCO2, vapourPressureKPa } from "@/chem-engine/equilibrium/physical";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, LESSON_STEPS, OPEN, P_ROOM, P_WARM, ROOM, SEALED, STEPS, WARM, WARMED } from "./lessonScript";
import { EvapBox, HenryChart, IceFlask, RateTrace, SodaBottles, VapourPressureChart } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "bottle" | "soda";

const at = (t: number) => Math.min(STEPS, Math.round(t * STEPS));
/** Pressure above the opened drink falling from sealed to air, on a log scale. */
const sodaP = (t: number) => 10 ** (Math.log10(SODA_P_ATM) + (Math.log10(AIR_P_CO2_ATM) - Math.log10(SODA_P_ATM)) * Math.min(1, t * 1.6));

/** Lesson 6.1 — Equilibrium in physical processes. */
export function PhysicalLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("bottle");
  const run = useRun(6500);
  const bench = useRun(9000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchT, setBenchT] = useState(298);
  const [benchSealed, setBenchSealed] = useState(true);
  const [benchP, setBenchP] = useState(SODA_P_ATM);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const benchRun = useMemo(() => evaporationRun({ T: benchT, sealed: benchSealed, steps: STEPS, seed: 3 }), [benchT, benchSealed]);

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
    setObs("bottle");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const countLines = (s: (typeof SEALED)[number], i: number, label: string) => [
    { text: `${label}: liquid ${s.liquid}, vapour ${s.vapour}` },
    { text: `step ${i}: ${s.evaporated} left the liquid, ${s.condensed} returned` },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Leaving and returning";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "bottle") {
      const i = at(t);
      see = (
        <div className="grid w-full grid-cols-2 gap-1">
          <EvapBox step={SEALED[i]} sealed T={ROOM} frame={i} />
          <EvapBox step={OPEN[i]} sealed={false} T={ROOM} frame={i} />
        </div>
      );
      seeSub = "Sealed bottle (left) and open dish (right): time-lapse over days";
      particles = <RateTrace run={SEALED} upTo={i} />;
      particlesSub = "In the sealed bottle";
      symbols = <WorkingLines lines={[...countLines(SEALED[i], i, "sealed"), { text: `open: liquid ${Math.max(0, OPEN[i].liquid)}, still falling` }]} />;
    } else {
      see = <SodaBottles t={t} opened={t > 0} />;
      seeSub = "One bottle opened";
      particles = <HenryChart p={t > 0 ? sodaP(t) : SODA_P_ATM} />;
      particlesTitle = "Dissolved CO₂";
      particlesSub = "Equilibrium amount for the pressure above";
      symbols = <WorkingLines lines={[{ text: "CO₂(g) ⇌ CO₂(aq)" }, { text: `sealed: ${henryCO2(SODA_P_ATM).toFixed(2)} mol L⁻¹ at ${SODA_P_ATM} atm` }, ...(t >= 1 ? [{ text: `open: ${henryCO2(AIR_P_CO2_ATM).toExponential(1)} mol L⁻¹ at ${AIR_P_CO2_ATM} atm`, strong: true }] : [])]} />;
    }
  } else if (round?.id === "sealed") {
    const i = at(prog);
    see = <EvapBox step={SEALED[i]} sealed T={ROOM} frame={i} />;
    seeSub = "Sealed bottle of water, room temperature";
    particles = <RateTrace run={SEALED} upTo={i} />;
    particlesSub = "Molecules per step, smoothed";
    symbols = <WorkingLines lines={countLines(SEALED[i], i, "sealed")} />;
  } else if (round?.id === "warm") {
    const i = at(prog);
    const T = acted ? ROOM + (WARM - ROOM) * Math.min(1, prog * 4) : ROOM;
    see = <EvapBox step={acted ? WARMED[i] : SEALED[STEPS]} sealed T={T} frame={i} />;
    seeSub = acted ? `Warmed to ${WARM} K` : `At ${ROOM} K, at equilibrium`;
    particles = <VapourPressureChart marks={done ? [ROOM, WARM] : [ROOM]} T={acted && !done ? T : undefined} />;
    particlesTitle = "Vapour pressure of water";
    particlesSub = "Depends on temperature only";
    symbols = <WorkingLines lines={[{ text: `vapour molecules: ${acted ? WARMED[i].vapour : SEALED[STEPS].vapour}` }, { text: `p(H₂O): ${P_ROOM.toFixed(2)} kPa at ${ROOM} K` }, ...(done ? [{ text: `p(H₂O): ${P_WARM.toFixed(1)} kPa at ${WARM} K`, strong: true }] : [])]} />;
  } else if (round?.id === "soda") {
    see = <SodaBottles t={prog} opened={acted} />;
    seeSub = acted ? "The right-hand bottle opened" : "Two sealed bottles";
    particles = <HenryChart p={acted ? sodaP(prog) : SODA_P_ATM} />;
    particlesTitle = "Dissolved CO₂";
    particlesSub = "Henry's law";
    symbols = <WorkingLines lines={[{ text: "CO₂(g) ⇌ CO₂(aq)" }, { text: `p(CO₂) above: ${(acted ? sodaP(prog) : SODA_P_ATM).toPrecision(2)} atm`, strong: true }, { text: `dissolved at equilibrium: ${henryCO2(acted ? sodaP(prog) : SODA_P_ATM).toPrecision(2)} mol L⁻¹` }]} />;
  } else if (round?.id === "ice") {
    see = <IceFlask T={273} t={prog} />;
    seeSub = "Ice and water in a vacuum flask at 0 °C";
    particles = <p className="text-sm">At the ice surface, some molecules break free into the water and others lock into the crystal. At 273 K the two rates match{done ? ": the amounts never change, though molecules swap all the time." : "…"}</p>;
    particlesTitle = "At the ice surface";
    symbols = <WorkingLines lines={[{ text: "H₂O(s) ⇌ H₂O(l)" }, ...(done ? [{ text: "rate of melting = rate of freezing (273 K, 1 atm)", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const i = at(bench.running ? bench.t : 1);
    see = (
      <div className="grid w-full gap-2">
        <EvapBox step={benchRun[i]} sealed={benchSealed} T={benchT} frame={i} />
        <SodaBottles t={0} opened={false} />
      </div>
    );
    seeSub = `${benchSealed ? "Sealed" : "Open"} water at ${benchT} K; a sealed soda`;
    particles = (
      <div className="grid w-full gap-2">
        <RateTrace run={benchRun} upTo={i} />
        <HenryChart p={benchP} />
      </div>
    );
    particlesTitle = "Rates and dissolved gas";
    particlesSub = "The particle model, and Henry's law";
    symbols = <WorkingLines lines={[{ text: `vapour pressure at ${benchT} K: ${vapourPressureKPa(benchT).toFixed(2)} kPa`, strong: true }, { text: `${benchSealed ? "sealed" : "open"}: liquid ${Math.max(0, benchRun[i].liquid)}, vapour ${benchRun[i].vapour}` }, { text: `CO₂ dissolved at ${benchP.toFixed(2)} atm: ${henryCO2(benchP).toFixed(3)} mol L⁻¹` }]} />;
  } else {
    see = <EvapBox step={SEALED[STEPS]} sealed T={ROOM} frame={STEPS} />;
    seeSub = "A sealed bottle at equilibrium";
    particles = <RateTrace run={SEALED} upTo={STEPS} />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "H₂O(l) ⇌ H₂O(g) · H₂O(s) ⇌ H₂O(l)", strong: true }, { text: "CO₂(g) ⇌ CO₂(aq) · sugar(s) ⇌ sugar(aq)" }, { text: "forward rate = backward rate; amounts constant" }, { text: "only in a closed system" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two everyday observations, one sealed and one open each time.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["bottle", "Water: sealed bottle and open dish"],
                ["soda", "Open a fizzy drink"],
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
                see: "The open dish dries out; the sealed bottle's level stops falling, with droplets inside. The opened soda goes flat; the sealed one keeps its fizz.",
                particles: "In each sealed container, something leaves and something returns, at the same rate.",
                symbols: "These are physical equilibria: no new substances, just a balance between two phases.",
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
          prompt={<p>What do all these balances have in common?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Physical equilibria">
            <ul className="list-disc space-y-1 pl-5">
              <li>Equilibrium is reached only in a closed system, and it is dynamic: the forward and backward processes go on at equal rates.</li>
              <li>At equilibrium the measurable properties (vapour pressure, amount dissolved, amounts of ice and water) stay constant.</li>
              <li>Liquid ⇌ vapour: the vapour pressure is fixed at a given temperature and rises with temperature. Solid ⇌ liquid: possible only at the melting point (for a given pressure).</li>
              <li>Solid ⇌ solution: a saturated solution. Gas ⇌ solution: the amount dissolved is proportional to the gas pressure (Henry&apos;s law).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">The particle box (a model) and Henry&apos;s law for the soda.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">T, K</span>
            <input
              type="range"
              min={283}
              max={343}
              step={5}
              value={benchT}
              onChange={(e) => {
                setBenchT(Number(e.target.value));
                bench.start();
              }}
              className="w-full accent-[var(--accent)]"
              aria-label="Water temperature, kelvin"
            />
            <span className="w-12 text-right font-mono">{benchT}</span>
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lid">
            {([true, false] as const).map((sealed) => (
              <button
                key={String(sealed)}
                type="button"
                aria-pressed={benchSealed === sealed}
                onClick={() => {
                  setBenchSealed(sealed);
                  bench.start();
                }}
                className={pill(benchSealed === sealed)}
              >
                {sealed ? "Lid on" : "Lid off"}
              </button>
            ))}
            <button type="button" onClick={() => bench.start()} className={pill(false)}>
              Run again
            </button>
          </div>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">p(CO₂), atm</span>
            <input type="range" min={0} max={5} step={0.25} value={benchP} onChange={(e) => setBenchP(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="CO₂ pressure above the drink, atm" />
            <span className="w-12 text-right font-mono">{benchP.toFixed(2)}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.1" }]}
      title="Equilibrium in physical processes"
      chips={[{ label: "Syllabus · Unit 6: “equilibrium in physical and chemical processes, dynamic nature of equilibrium”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Two phases in balance" }}
      pulseKey={pulseKey}
    />
  );
}
