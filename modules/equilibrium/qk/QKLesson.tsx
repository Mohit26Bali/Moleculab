"use client";

import { useEffect, useState } from "react";
import { reactionQuotient } from "@/chem-engine/equilibrium/massAction";
import { N2O4_REACTION, kcN2O4, kpN2O4, syringeEquilibrium } from "@/chem-engine/equilibrium/n2o4";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { ConcChart } from "../dynamic/Scenes";
import { AFTER, CHECK_QUESTIONS, COLD, HOT, JUMP, KPKC_ROWS, KPKC_T, LESSON_STEPS, N2O4_KP_NOTE, N_TOTAL, OFF_RUN, ROOM, SQUEEZE_RUN, START } from "./lessonScript";
import { KpKcTable, QKGauge, SyringeGas } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "squeeze" | "ice" | "hot";

const sig = (x: number, n = 3) => x.toPrecision(n);
const N = SQUEEZE_RUN.t.length - 1;
const q = (c: { N2O4: number; NO2: number }) => reactionQuotient(N2O4_REACTION, c);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const series = (run: typeof SQUEEZE_RUN) => [
  { id: "N2O4", label: "N₂O₄", values: run.c.N2O4 },
  { id: "NO2", label: "NO₂", values: run.c.NO2 },
];

/** The squeeze, as a function of animation progress t: the plunger moves in the first 15 %, then the mixture relaxes. */
function squeezeAt(t: number) {
  if (t < 0.15) {
    const V = lerp(100, 50, t / 0.15);
    const f = 100 / V;
    return { V, N2O4: START.N2O4 * f, NO2: START.NO2 * f };
  }
  const i = Math.min(N, Math.round(((t - 0.15) / 0.85) * N));
  return { V: 50, N2O4: SQUEEZE_RUN.c.N2O4[i], NO2: SQUEEZE_RUN.c.NO2[i] };
}

/** Lesson 6.3 — Kc, Kp and Q. */
export function QKLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("squeeze");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [vol, setVol] = useState(100);
  const [temp, setTemp] = useState(298);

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
  if (step.kind === "observe") canNext = seen.size === 3 && !run.running;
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
    setObs("squeeze");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const tempAt = (target: typeof COLD, Tt: number, t: number) => ({ T: lerp(ROOM, Tt, Math.min(1, t * 2)), N2O4: lerp(START.N2O4, target.N2O4, t), NO2: lerp(START.NO2, target.NO2, t) });
  const lines = (c: { N2O4: number; NO2: number }, K: number) => [
    { text: `[N₂O₄] = ${sig(c.N2O4)}, [NO₂] = ${sig(c.NO2)} mol L⁻¹` },
    { text: `Q = [NO₂]² / [N₂O₄] = ${sig(q(c))} · Kc = ${sig(K)}`, strong: true },
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "N₂O₄ (colourless) ⇌ 2NO₂ (brown)";
  let particlesSub = "Q against K";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "squeeze") {
      const s = squeezeAt(t);
      see = <SyringeGas no2={s.NO2} volumeMl={s.V} T={ROOM} />;
      particles = <QKGauge Q={q(s)} K={START.K} />;
      symbols = <WorkingLines lines={lines(s, START.K)} />;
    } else {
      const Tt = obs === "ice" ? 273 : 333;
      const s = tempAt(obs === "ice" ? COLD : HOT, Tt, t);
      see = <SyringeGas no2={s.NO2} volumeMl={100} T={s.T} />;
      particles = <QKGauge Q={q(s)} K={kcN2O4(Tt)} />;
      symbols = <WorkingLines lines={lines(s, kcN2O4(Tt))} />;
    }
    seeSub = obs === "squeeze" ? "Squeezed from 100 to 50 mL" : obs === "ice" ? "Into an ice bath" : "Into hot water";
  } else if (round?.id === "direction") {
    const i = Math.min(N, Math.round(prog * N));
    const c = { N2O4: OFF_RUN.c.N2O4[i], NO2: OFF_RUN.c.NO2[i] };
    see = <SyringeGas no2={c.NO2} volumeMl={100} T={ROOM} />;
    particles = <QKGauge Q={q(c)} K={START.K} />;
    symbols = <WorkingLines lines={lines(c, START.K)} />;
  } else if (round?.id === "squeeze") {
    const s = squeezeAt(prog);
    const i = prog < 0.15 ? 0 : Math.min(N, Math.round(((prog - 0.15) / 0.85) * N));
    see = (
      <div className="grid w-full gap-2">
        <SyringeGas no2={s.NO2} volumeMl={s.V} T={ROOM} />
        <ConcChart t={SQUEEZE_RUN.t} series={series(SQUEEZE_RUN)} upTo={acted ? i : 0} />
      </div>
    );
    seeSub = "After the squeeze";
    particles = <QKGauge Q={q(s)} K={START.K} />;
    symbols = (
      <WorkingLines
        lines={[
          { text: `before: [NO₂] ${sig(START.NO2)}` },
          { text: `just squeezed: [NO₂] ${sig(JUMP.NO2)}, Q = ${sig(JUMP.Q)} = 2K` },
          ...(done ? [{ text: `settled: [NO₂] ${sig(AFTER.NO2)}, Q = K again`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "kpkc") {
    const shown = done ? 3 : acted ? Math.min(3, Math.floor(prog * 3) + 1) : 0;
    see = <KpKcTable rows={KPKC_ROWS.slice(0, Math.max(1, shown))} T={KPKC_T} />;
    seeSub = "Three reactions, three values of Δn";
    particles = <p className="text-sm">Each gas: p = cRT. A concentration squared brings (RT)², and so on: the leftover power is Δn.</p>;
    particlesSub = "Where (RT)^Δn comes from";
    symbols = <WorkingLines lines={[{ text: "Kp = Kc (RT)^Δn", strong: true }, { text: "Δn = Σ(gas products) − Σ(gas reactants)" }, ...(done ? [{ text: "Δn = 0 ⇒ Kp = Kc (any T)" }] : [])]} />;
  } else if (round?.id === "temperature") {
    const phaseT = prog < 0.5 ? tempAt(COLD, 273, prog * 2) : tempAt(HOT, 333, (prog - 0.5) * 2);
    const Tnow = prog < 0.5 ? 273 : 333;
    see = <SyringeGas no2={phaseT.NO2} volumeMl={100} T={phaseT.T} />;
    seeSub = prog < 0.5 ? "In ice" : "In hot water";
    particles = <QKGauge Q={q(phaseT)} K={kcN2O4(Tnow)} decades={3} />;
    particlesSub = "K itself moves with T";
    symbols = <WorkingLines lines={[{ text: `Kp: 273 K ${sig(kpN2O4(273), 2)} · 298 K ${sig(kpN2O4(298), 2)} · 333 K ${sig(kpN2O4(333), 2)} bar` }, ...(done ? [{ text: "endothermic forward ⇒ K rises with T", strong: true }, { text: N2O4_KP_NOTE, muted: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const s = syringeEquilibrium(N_TOTAL, vol, temp);
    see = <SyringeGas no2={s.NO2} volumeMl={vol} T={temp} />;
    seeSub = `${vol} mL at ${temp} K, at equilibrium`;
    particles = <KpKcTable rows={KPKC_ROWS.map((r) => (r.label.startsWith("N₂O₄") ? { ...r, kc: kcN2O4(temp), kp: kpN2O4(temp) } : r))} T={KPKC_T} />;
    particlesSub = "Kc and Kp (N₂O₄ row at your temperature)";
    symbols = <WorkingLines lines={[...lines(s, s.K), { text: `Kp = ${sig(kpN2O4(temp))} bar at ${temp} K` }]} />;
  } else {
    see = <QKGauge Q={JUMP.Q} K={START.K} />;
    seeSub = "Q > K: back towards reactants";
    particles = <SyringeGas no2={AFTER.NO2} volumeMl={50} T={ROOM} />;
    particlesSub = "Squeezed and settled";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "Q < K forward · Q > K back · Q = K equilibrium", strong: true }, { text: "Kp = Kc (RT)^Δn" }, { text: "pressure/volume shifts the mixture, not K" }, { text: "temperature changes K (up with T if endothermic)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>A sealed gas syringe of brown nitrogen dioxide, mixed with its colourless dimer N₂O₄. Try three things (each from room temperature, 100 mL).</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["squeeze", "Squeeze the plunger"],
                ["ice", "Dip in ice"],
                ["hot", "Dip in hot water"],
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
          {seen.size === 3 && !run.running && (
            <LevelLines
              levels={{
                see: "Squeezed: darker at once, then a little paler. Iced: pale. Heated: dark brown.",
                particles: "The mixture of N₂O₄ and NO₂ shifts after every change.",
                symbols: "Comparing Q with K tells us which way, and why only temperature changes K.",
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
          prompt={<p>Q, K, pressure and temperature: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Using K">
            <ul className="list-disc space-y-1 pl-5">
              <li>The reaction quotient Q has the same form as K, for any mixture. Q &lt; K: the reaction goes forward; Q &gt; K: back; Q = K: equilibrium.</li>
              <li>For gases, Kp uses partial pressures: Kp = Kc (RT)^Δn, with Δn the change in moles of gas.</li>
              <li>Changing volume or pressure shifts the mixture (towards fewer gas molecules when compressed) but leaves K alone.</li>
              <li>Only temperature changes K: up with T for an endothermic reaction, down for an exothermic one.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">Volume, mL</span>
            <input type="range" min={25} max={100} step={5} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Syringe volume, mL" />
            <span className="w-10 text-right font-mono">{vol}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">T, K</span>
            <input type="range" min={273} max={373} step={5} value={temp} onChange={(e) => setTemp(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Temperature, kelvin" />
            <span className="w-10 text-right font-mono">{temp}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.3" }]}
      title="Kc, Kp and Q"
      chips={[{ label: "Syllabus · Unit 6: “equilibrium constant, factors affecting equilibrium”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Which way it moves" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Q against K" }}
      pulseKey={pulseKey}
    />
  );
}
