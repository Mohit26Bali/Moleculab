"use client";

import { useEffect, useState } from "react";
import { M_CACO3, kpLime, vesselEquilibrium, type VesselState } from "@/chem-engine/equilibrium/limestone";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { AFTER_SQUEEZE, BEFORE_SQUEEZE, CHECK_QUESTIONS, HEAT_UP, KP0, K_ROWS, LESSON_STEPS, LITTLE, LOT, N, SQUEEZED_P, SQUEEZE_TRACE, T0, TEMPS, V0 } from "./lessonScript";
import { KTable, KpCurve, PressureTrace, Vessel } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "little" | "lot";

const idx = (t: number) => Math.min(N, Math.round(t * N));
/** A vessel part-way to equilibrium: the gauge follows the heating curve and the solids follow the gauge. */
const heating = (eq: VesselState, t: number) => {
  const p = HEAT_UP[idx(t)];
  const f = p / eq.Kp;
  const moved = eq.CaO * f;
  return { caco3: eq.CaCO3 + eq.CaO - moved, cao: moved, p };
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Lesson 6.4 — Heterogeneous equilibria. */
export function HeterogeneousLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("little");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [grams, setGrams] = useState(5);
  const [vol, setVol] = useState(1);
  const [temp, setTemp] = useState(1073);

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
    setObs("little");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const stateLines = (s: { caco3: number; cao: number; p: number }) => [
    { text: `CaCO₃ ${s.caco3.toFixed(4)} mol · CaO ${s.cao.toFixed(4)} mol` },
    { text: `p(CO₂) = ${s.p.toFixed(3)} bar`, strong: true },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "The gauge over time";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const eq = obs === "little" ? LITTLE : LOT;
    const s = heating(eq, t);
    see = <Vessel caco3={s.caco3} cao={s.cao} p={s.p} T={t > 0 ? T0 : 298} V={V0} label={obs === "little" ? "2 g limestone" : "10 g limestone"} />;
    seeSub = obs === "little" ? "A little limestone (2 g), heated to 1073 K" : "A lot of limestone (10 g), heated to 1073 K";
    particles = <PressureTrace series={[{ label: obs === "little" ? "2 g" : "10 g", colour: "#38bdf8", values: HEAT_UP }]} upTo={idx(t)} Kp={KP0} />;
    symbols = <WorkingLines lines={[{ text: "CaCO₃(s) ⇌ CaO(s) + CO₂(g)" }, ...stateLines(s)]} />;
  } else if (round?.id === "amount") {
    const a = heating(BEFORE_SQUEEZE, prog);
    const b = heating(LOT, prog);
    see = (
      <div className="grid w-full grid-cols-2 gap-1">
        <Vessel caco3={a.caco3} cao={a.cao} p={a.p} T={acted ? T0 : 298} V={V0} label="5 g" />
        <Vessel caco3={b.caco3} cao={b.cao} p={b.p} T={acted ? T0 : 298} V={V0} label="10 g" />
      </div>
    );
    seeSub = "Same vessel, same furnace";
    particles = (
      <PressureTrace
        series={[
          { label: "5 g", colour: "#38bdf8", values: HEAT_UP },
          { label: "10 g", colour: "#f97316", values: HEAT_UP },
        ]}
        upTo={idx(prog)}
        Kp={KP0}
      />
    );
    symbols = <WorkingLines lines={[{ text: `5 g: p = ${a.p.toFixed(3)} bar · 10 g: p = ${b.p.toFixed(3)} bar` }, ...(done ? [{ text: "Kp = p(CO₂): the solids drop out", strong: true }] : [])]} />;
  } else if (round?.id === "squeeze") {
    const i = idx(prog);
    const V = prog < 0.15 ? lerp(1, 0.5, prog / 0.15) : 0.5;
    const back = prog < 0.15 ? 0 : (SQUEEZED_P - SQUEEZE_TRACE[i]) / (SQUEEZED_P - AFTER_SQUEEZE.p);
    const caco3 = acted ? lerp(BEFORE_SQUEEZE.CaCO3, AFTER_SQUEEZE.CaCO3, back) : BEFORE_SQUEEZE.CaCO3;
    const cao = acted ? lerp(BEFORE_SQUEEZE.CaO, AFTER_SQUEEZE.CaO, back) : BEFORE_SQUEEZE.CaO;
    const p = acted ? SQUEEZE_TRACE[i] : KP0;
    see = <Vessel caco3={caco3} cao={cao} p={p} T={T0} V={acted ? V : 1} label="5 g" />;
    seeSub = acted ? (prog < 0.15 ? "Halving the volume…" : "Half the volume") : "At equilibrium, 1 L";
    particles = <PressureTrace series={[{ label: "gauge", colour: "#38bdf8", values: SQUEEZE_TRACE }]} upTo={acted ? i : 0} Kp={KP0} />;
    symbols = <WorkingLines lines={[...stateLines({ caco3, cao, p }), ...(done ? [{ text: `squeezed: Q = ${SQUEEZED_P.toFixed(2)} > Kp → CaO + CO₂ → CaCO₃` }] : [])]} />;
  } else if (round?.id === "temperature") {
    const k = acted ? Math.min(2, Math.floor(prog * 3)) : 0;
    const T = TEMPS[k];
    const s = vesselEquilibrium({ CaCO3: 0.1, V: V0, T });
    see = <Vessel caco3={s.CaCO3} cao={s.CaO} p={s.p} T={T} V={V0} label="10 g" />;
    seeSub = `At ${T} K`;
    particles = <KpCurve marks={TEMPS.slice(0, k + 1)} />;
    particlesTitle = "Kp = p(CO₂) against temperature";
    particlesSub = "From Unit 5's ΔH° and ΔS°";
    symbols = <WorkingLines lines={TEMPS.slice(0, k + 1).map((tt, j) => ({ text: `${tt} K: Kp = p(CO₂) = ${kpLime(tt).toFixed(2)} bar`, strong: j === k }))} />;
  } else if (round?.id === "writeK") {
    const shown = acted ? Math.min(K_ROWS.length, Math.floor(prog * K_ROWS.length) + 1) : 0;
    see = shown ? <KTable rows={K_ROWS.slice(0, shown)} /> : <p className="text-sm text-foreground-muted">Five equilibria, each with a pure solid or liquid.</p>;
    seeSub = "Heterogeneous equilibria";
    particles = <Vessel caco3={LOT.CaCO3} cao={LOT.CaO} p={LOT.p} T={T0} V={V0} label="10 g" />;
    particlesTitle = "The limestone vessel";
    symbols = <WorkingLines lines={[{ text: "pure solids and liquids: left out of K", strong: true }, { text: "gases: partial pressures (Kp) or concentrations (Kc)" }, { text: "dissolved species: concentrations" }]} />;
  } else if (step.kind === "explore") {
    const s = vesselEquilibrium({ CaCO3: grams / M_CACO3, V: vol, T: temp });
    see = <Vessel caco3={s.CaCO3} cao={s.CaO} p={s.p} T={temp} V={vol} label={`${grams} g`} maxMol={0.2} />;
    seeSub = `${grams} g of limestone, ${vol} L, ${temp} K`;
    particles = <KpCurve marks={[temp]} />;
    particlesTitle = "Kp = p(CO₂) against temperature";
    symbols = (
      <WorkingLines
        lines={[
          ...stateLines({ caco3: s.CaCO3, cao: s.CaO, p: s.p }),
          { text: `Kp at ${temp} K = ${s.Kp.toFixed(3)} bar` },
          { text: s.atEquilibrium ? "at equilibrium: some of each solid present" : "all the limestone decomposed before p reached Kp: no equilibrium", muted: !s.atEquilibrium },
        ]}
      />
    );
  } else {
    see = <KTable rows={K_ROWS} />;
    seeSub = "Heterogeneous equilibria";
    particles = <KpCurve marks={TEMPS} />;
    particlesTitle = "Kp = p(CO₂) against temperature";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "leave out pure solids and liquids", strong: true }, { text: "CaCO₃ ⇌ CaO + CO₂: Kp = p(CO₂)" }, { text: "amount of solid: no effect (if some remains)" }, { text: "volume: shifts the mixture; temperature: changes K" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Limestone (CaCO₃) sealed in a 1 L steel vessel with a pressure gauge, heated to 1073 K (800 °C). Try a little and a lot.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["little", "Heat 2 g"],
                ["lot", "Heat 10 g"],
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
                see: `Both gauges settle at the same ${KP0.toFixed(2)} bar, though one vessel has five times as much limestone.`,
                particles: "Some limestone breaks into lime and CO₂ until the CO₂ is recombining as fast as it forms.",
                symbols: "Two solids and a gas: a heterogeneous equilibrium. Only the gas sets K.",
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
          prompt={<p>How do you write K when solids or liquids take part?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Heterogeneous equilibria">
            <ul className="list-disc space-y-1 pl-5">
              <li>A heterogeneous equilibrium has more than one phase (solid and gas, liquid and vapour, solid and solution).</li>
              <li>Pure solids and pure liquids are left out of K: their &quot;concentration&quot; is fixed by their density. CaCO₃ ⇌ CaO + CO₂ has Kp = p(CO₂).</li>
              <li>So the amount of a pure solid doesn&apos;t move the equilibrium, as long as some is present. Too little, and it is all used up before equilibrium is reached.</li>
              <li>Changing the volume shifts the mixture (towards fewer gas molecules when squeezed); only temperature changes K.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">The sealed vessel: any amount of limestone, volume and temperature. Try very little limestone in a big hot vessel.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">CaCO₃, g</span>
            <input type="range" min={0.5} max={20} step={0.5} value={grams} onChange={(e) => setGrams(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Limestone, grams" />
            <span className="w-12 text-right font-mono">{grams}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Volume, L</span>
            <input type="range" min={0.5} max={5} step={0.5} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Vessel volume, litres" />
            <span className="w-12 text-right font-mono">{vol}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">T, K</span>
            <input type="range" min={973} max={1223} step={25} value={temp} onChange={(e) => setTemp(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Temperature, kelvin" />
            <span className="w-12 text-right font-mono">{temp}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.4" }]}
      title="Heterogeneous equilibria"
      chips={[{ label: "Syllabus · Unit 6: “law of mass action, equilibrium constant”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "K without the solids" }}
      pulseKey={pulseKey}
    />
  );
}
