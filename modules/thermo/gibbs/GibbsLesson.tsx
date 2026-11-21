"use client";

import { useEffect, useState } from "react";
import { WATER_PHASE } from "@/chem-data/thermo";
import { K_FESCN } from "@/chem-engine/equilibrium/thiocyanate";
import { SIGN_CASE_TEXT, dG, gibbs, kFromDG, signCase } from "@/chem-engine/thermo/gibbs";
import { parseThermo } from "@/chem-engine/thermo/hess";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { kJ, prettyEquation } from "@/lib/thermoFormat";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CACO3, CACO3_T, CHECK_QUESTIONS, FESCN_DG, GIBBS_REACTIONS, ICE_COLD, ICE_HOT, ICE_T, LESSON_STEPS, OBSERVE, type ObserveId } from "./lessonScript";
import { GibbsPlot, IceScene, KilnScene, SignTable, type GibbsLine } from "./Scenes";

type Stage = "idle" | "running" | "done";

const ICE_LINE: GibbsLine = { label: "ice → water", dH: WATER_PHASE.fusH, dS: WATER_PHASE.fusS, colour: "#7dd3fc" };
const CACO3_LINE: GibbsLine = { label: "CaCO₃ → CaO + CO₂", dH: CACO3.dH, dS: CACO3.dS, colour: "#fb923c" };
const line = (eq: string, label: string, colour: string): GibbsLine => {
  const g = gibbs(parseThermo(eq));
  return { label, dH: g.dH, dS: g.dS, colour };
};
const FOUR: GibbsLine[] = [
  line("2 O3(g) -> 3 O2(g)", "2O₃ → 3O₂", "#4ade80"),
  line("N2(g) + 3 H2(g) -> 2 NH3(g)", "N₂ + 3H₂ → 2NH₃", "#38bdf8"),
  CACO3_LINE,
  line("3 O2(g) -> 2 O3(g)", "3O₂ → 2O₃", "#f87171"),
];
const sci = (k: number) => (k > 1e4 || k < 1e-3 ? k.toExponential(2).replace("e+", " × 10^").replace("e-", " × 10^−") : k.toPrecision(3));

/** Lesson 5.7 — Gibbs energy: will it go? */
export function GibbsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObserveId>>(new Set());
  const [obs, setObs] = useState<ObserveId>("ice");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [reaction, setReaction] = useState<string>(GIBBS_REACTIONS[0]);
  const [T, setT] = useState(298);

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
  if (step.kind === "observe") canNext = seen.size === OBSERVE.length && !run.running;
  else if (round) canNext = done;
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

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
    setObs("ice");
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
  let seeSub = "On the bench";
  let particlesSub = "ΔG against temperature";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "ice") {
      see = <IceScene t={t} />;
      particles = <p className="text-sm">Same substance, same pressure. Above 0 °C ice melts; below it water freezes. One process, two directions, decided by temperature.</p>;
      particlesSub = "Which way?";
    } else {
      const kT = 300 + 1100 * t;
      see = <KilnScene T={kT} crossT={CACO3_T} t={t} />;
      particles = <p className="text-sm">Limestone sits unchanged in a hot oven for hours. Push the kiln past a certain temperature and it starts giving off CO₂ steadily.</p>;
      particlesSub = "A threshold";
    }
    seeSub = OBSERVE.find((o) => o.id === obs)!.label;
    symbols = seen.size ? (
      <WorkingLines
        lines={[
          ...(seen.has("ice") ? [{ text: "ice: melts at +10 °C, water freezes at −10 °C" }] : []),
          ...(seen.has("kiln") ? [{ text: `limestone: no CO₂ until about ${Math.round(CACO3_T - 273)} °C` }] : []),
          { text: "ΔH alone can't explain a switch at one temperature", muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Try each.</p>
    );
  } else if (round?.id === "ice") {
    see = <GibbsPlot lines={[ICE_LINE]} tMax={400} yRange={[-3, 7]} T={acted ? 200 + 120 * prog : undefined} />;
    seeSub = "ΔG for melting ice";
    particles = <IceScene t={done ? 1 : 0.3} />;
    particlesSub = "±10 °C";
    symbols = <WorkingLines lines={[{ text: `ΔG(283 K) = ${WATER_PHASE.fusH} − 283 × ${WATER_PHASE.fusS / 1000} = ${kJ(ICE_HOT)} kJ mol⁻¹` }, { text: `ΔG(263 K) = ${kJ(ICE_COLD)} kJ mol⁻¹` }, ...(done ? [{ text: `ΔG = 0 at T = ΔH/ΔS = ${ICE_T.toFixed(0)} K`, strong: true }] : [])]} />;
  } else if (round?.id === "signs") {
    const shown = done ? 4 : acted ? Math.min(4, Math.floor(prog * 4) + 1) : 0;
    see = <SignTable shown={shown} highlight={done ? "always" : undefined} />;
    seeSub = "Signs of ΔH and ΔS";
    particles = <GibbsPlot lines={FOUR.slice(0, Math.max(1, shown))} tMax={1500} yRange={[-500, 500]} />;
    particlesSub = "One line for each case";
    symbols = <WorkingLines lines={FOUR.slice(0, shown).map((l) => ({ text: `${l.label}: ΔH ${kJ(l.dH)}, ΔS ${kJ(l.dS)} → ${SIGN_CASE_TEXT[signCase(l.dH, l.dS)]}` }))} />;
  } else if (round?.id === "kiln") {
    const kT = acted ? 300 + 1100 * prog : 300;
    see = <KilnScene T={kT} crossT={CACO3_T} t={prog} />;
    seeSub = "Turning up the kiln";
    particles = <GibbsPlot lines={[CACO3_LINE]} tMax={1500} yRange={[-80, 200]} T={kT} />;
    symbols = <WorkingLines lines={[{ text: `ΔG(${Math.round(kT)} K) = ${kJ(CACO3.dH)} − ${Math.round(kT)} × ${(CACO3.dS / 1000).toFixed(4)} = ${kJ(dG(CACO3.dH, CACO3.dS, kT))} kJ mol⁻¹`, strong: dG(CACO3.dH, CACO3.dS, kT) < 0 }, ...(done ? [{ text: `crossover: ${Math.round(CACO3_T)} K (${Math.round(CACO3_T - 273)} °C)`, strong: true }] : [])]} />;
  } else if (round?.id === "k") {
    see = (
      <div className="w-full space-y-2 text-sm">
        <WorkingLines
          lines={[
            { text: `K (lesson 6.5) = ${K_FESCN}` },
            ...(prog > 0.3 ? [{ text: `ln K = ${Math.log(K_FESCN).toFixed(2)}` }] : []),
            ...(prog > 0.6 ? [{ text: `ΔG° = −8.314 × 298 × ${Math.log(K_FESCN).toFixed(2)} J mol⁻¹` }] : []),
            ...(done ? [{ text: `= ${kJ(FESCN_DG)} kJ mol⁻¹`, strong: true }] : []),
          ]}
        />
      </div>
    );
    seeSub = "From K to ΔG°";
    particles = <GibbsPlot lines={[{ label: "Fe³⁺ + SCN⁻", dH: FESCN_DG, dS: 0, colour: "#f87171" }]} tMax={400} yRange={[-20, 10]} T={298} />;
    particlesSub = "ΔG° at 298 K (ΔS not known here: drawn flat)";
    symbols = <WorkingLines lines={[{ text: "ΔG° = −RT ln K" }, { text: "−5.7 kJ mol⁻¹ ⇔ K ≈ 10 at 298 K" }, ...(done ? [{ text: "ΔG° < 0 ⇔ K > 1", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const g = gibbs(parseThermo(reaction));
    const gT = dG(g.dH, g.dS, T);
    const K = kFromDG(gT, T);
    const lines = [{ label: "this reaction", dH: g.dH, dS: g.dS, colour: "#facc15" }];
    const span = Math.max(50, Math.abs(g.dH), Math.abs(dG(g.dH, g.dS, 1500)));
    see = <GibbsPlot lines={lines} tMax={1500} yRange={[-span, span]} T={T} />;
    seeSub = prettyEquation(parseThermo(reaction));
    particles = reaction.startsWith("CaCO3") ? <KilnScene T={T} crossT={CACO3_T} t={0.6} /> : <SignTable highlight={g.case} />;
    particlesSub = SIGN_CASE_TEXT[g.case];
    symbols = (
      <WorkingLines
        lines={[
          { text: `ΔH° = ${kJ(g.dH)} kJ mol⁻¹ · ΔS° = ${kJ(g.dS)} J K⁻¹ mol⁻¹` },
          { text: `ΔG(${T} K) = ${kJ(gT)} kJ mol⁻¹`, strong: true },
          { text: `K(${T} K) ≈ ${sci(K)}` },
          { text: g.crossover ? `crossover: ${Math.round(g.crossover)} K` : "no crossover: the signs of ΔH and ΔS differ", muted: !g.crossover },
        ]}
      />
    );
  } else {
    see = <GibbsPlot lines={FOUR} tMax={1500} yRange={[-500, 500]} />;
    seeSub = "Four reactions, four fates";
    particles = <SignTable />;
    particlesSub = "The sign table";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "ΔG = ΔH − TΔS (constant T and p)", strong: true }, { text: "ΔG < 0 spontaneous · = 0 equilibrium · > 0 reverse goes" }, { text: "crossover T = ΔH/ΔS" }, { text: "ΔG° = −RT ln K" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two changes that flip at a particular temperature. Watch both.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {OBSERVE.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={run.running}
                aria-pressed={obs === o.id}
                onClick={() => {
                  setObs(o.id);
                  setSeen((s) => new Set(s).add(o.id));
                  run.start();
                  pulse();
                }}
                className={pill(obs === o.id)}
              >
                {o.label}
                {seen.has(o.id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === OBSERVE.length && !run.running && (
            <LevelLines
              levels={{
                see: "Ice melts above 0 °C, not below. Limestone gives off CO₂ only above about 840 °C.",
                particles: "Both changes cost energy (ΔH > 0) and gain entropy (ΔS > 0). Temperature sets which wins.",
                symbols: "We need one quantity that weighs ΔH against TΔS: the Gibbs energy.",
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
          prompt={<p>Enthalpy, entropy and temperature in one number: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Gibbs energy">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>ΔG = ΔH − TΔS</strong> (at constant temperature and pressure). It is −TΔS_total in disguise: ΔG &lt; 0 is the second law, counted from the system alone.
              </li>
              <li>ΔG &lt; 0: spontaneous. ΔG = 0: at equilibrium. ΔG &gt; 0: not spontaneous (the reverse is).</li>
              <li>Signs: ΔH &lt; 0 and ΔS &gt; 0, always; ΔH &gt; 0 and ΔS &lt; 0, never; same signs, temperature decides, switching at T = ΔH/ΔS.</li>
              <li>ΔG° = −RT ln K: a negative ΔG° means K &gt; 1.</li>
              <li>&quot;Spontaneous&quot; says nothing about speed: diamond → graphite has ΔG° &lt; 0.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-foreground-muted">Reaction</span>
            <select id="g-reaction" value={reaction} onChange={(e) => setReaction(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
              {GIBBS_REACTIONS.map((r) => (
                <option key={r} value={r}>
                  {prettyEquation(parseThermo(r))}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-14 text-foreground-muted">T, K</span>
            <input type="range" min={100} max={1500} step={10} value={T} onChange={(e) => setT(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Temperature, kelvin" />
            <span className="w-12 text-right font-mono">{T}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.7" }]}
      title="Gibbs energy: will it go?"
      chips={[{ label: "Syllabus · Unit 5: “Gibbs energy change for spontaneous and non-spontaneous processes”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the energy goes" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "ΔG = ΔH − TΔS" }}
      pulseKey={pulseKey}
    />
  );
}
