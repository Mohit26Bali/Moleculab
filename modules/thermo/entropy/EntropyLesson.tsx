"use client";

import { useEffect, useMemo, useState } from "react";
import { dSFromStandard, dStotal, hopRun, lnArrangements } from "@/chem-engine/thermo/entropy";
import { dHFromFormation, parseThermo } from "@/chem-engine/thermo/hess";
import { dissolve } from "@/chem-engine/thermo/calorimetry";
import { Calorimeter } from "@/components/chem/Calorimeter";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { kJ, prettyEquation } from "@/lib/thermoFormat";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { SignedBars } from "../../bonding/hydrogen/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { HeatFlowScene } from "../calorimetry/Scenes";
import { BA, BA_DH, BA_DS, BA_TOTAL, CHECK_QUESTIONS, ENTROPY_REACTIONS, LESSON_STEPS, OBSERVE, PHASES, type ObserveId } from "./lessonScript";
import { ArrangementGrid, EntropyCurve, FreezeScene, GasJarScene, ParticleBox, PhaseBoxes, WBars } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "box" | "calc";

const J = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);
const NITRATE = dissolve("NH4NO3", 8.0, 100);
const TICKS = 300;

/** Lesson 5.6 — Entropy: why cold packs work. */
export function EntropyLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObserveId>>(new Set());
  const [obs, setObs] = useState<ObserveId>("barium");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("box");
  const [N, setN] = useState(20);
  const [seed, setSeed] = useState(1);
  const [boxOn, setBoxOn] = useState(false);
  const [reaction, setReaction] = useState<string>(ENTROPY_REACTIONS[1]);
  const [T, setT] = useState(298);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const hops = useMemo(() => hopRun(N, TICKS, seed), [N, seed]);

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
    setObs("barium");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const totals = (dS: number, dH: number, t: number) => {
    const r = dStotal(dS, dH, t);
    return (
      <SignedBars
        title={`Entropy changes at ${t} K`}
        unit="J K⁻¹ mol⁻¹"
        items={[
          { label: "system", value: Math.round(dS * 10) / 10, colour: "#38bdf8" },
          { label: "surroundings", value: Math.round(r.surr * 10) / 10, colour: "#f97316" },
          { label: "total", value: Math.round(r.total * 10) / 10, colour: r.total > 0 ? "#4ade80" : "#f87171" },
        ]}
      />
    );
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Counting arrangements";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "barium") {
      see = <FreezeScene t={t} />;
      particles = <HeatFlowScene dT={-20 * Math.min(1, t / 0.75)} t={t} />;
      particlesSub = "Heat flows in from the board";
    } else if (obs === "nitrate") {
      see = <Calorimeter temp={25 + NITRATE.deltaT * Math.min(1, t / 0.7)} startTemp={25} label="8.0 g NH₄NO₃ in 100 g water" liquid="#e0f2fe" />;
      particles = <HeatFlowScene dT={NITRATE.deltaT * Math.min(1, t / 0.7)} t={t} />;
      particlesSub = "Heat flows in from the water";
    } else {
      see = <GasJarScene t={t} />;
      particles = <p className="text-sm">No heat to speak of, and nothing pushes the bromine upward. It spreads anyway, and never gathers back into the bottom jar.</p>;
      particlesSub = "Nothing drives it";
    }
    seeSub = OBSERVE.find((o) => o.id === obs)!.label;
    symbols = seen.size ? (
      <WorkingLines
        lines={[
          ...(seen.has("barium") ? [{ text: `Ba(OH)₂·8H₂O + NH₄Cl: down to about −20 °C (ΔH ${kJ(BA_DH)} kJ mol⁻¹)` }] : []),
          ...(seen.has("nitrate") ? [{ text: `NH₄NO₃ dissolving: ${J(NITRATE.deltaT)} °C (ΔH > 0)` }] : []),
          ...(seen.has("bromine") ? [{ text: "bromine: spreads through both jars, by itself" }] : []),
          { text: "all happen spontaneously, though none gives out heat", muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Try each.</p>
    );
  } else if (round?.id === "count") {
    see = <ArrangementGrid N={4} highlight={done ? 2 : undefined} />;
    seeSub = "4 particles, 16 arrangements";
    particles = (
      <div className="grid w-full gap-2">
        <WBars N={4} title="4 particles" />
        {prog > 0.5 && <WBars N={100} title="100 particles" />}
      </div>
    );
    particlesSub = "Arrangements against the split";
    symbols = <WorkingLines lines={[{ text: "W(4 left) = 1 · W(2 left) = 6" }, ...(done ? [{ text: `100 particles: W(50 left) ≈ 10^${Math.round(lnArrangements(100, 50) / Math.LN10)}; W(all left) = 1` }, { text: "S = k ln W", strong: true }] : [])]} />;
  } else if (round?.id === "phases") {
    see = <PhaseBoxes values={PHASES} />;
    seeSub = "Water in three states";
    particles = <EntropyCurve upTo={acted ? 400 * prog : 0} />;
    particlesSub = "Warming a mole of water";
    symbols = <WorkingLines lines={PHASES.map((p, i) => ({ text: `${p.label}: ${p.S} J K⁻¹ mol⁻¹`, strong: done && i === 2 }))} />;
  } else if (round?.id === "reaction") {
    see = <FreezeScene t={Math.max(0.3, prog)} />;
    seeSub = "The freezing beaker";
    particles = <SignedBars title="ΔrS°" unit="J K⁻¹ mol⁻¹" items={[{ label: "Ba(OH)₂ + NH₄Cl", value: acted ? Math.round(BA_DS * Math.min(1, prog * 1.5)) : 0, colour: "#38bdf8" }]} />;
    particlesSub = "The system's entropy";
    symbols = <WorkingLines lines={[{ text: prettyEquation(BA) }, ...(done ? [{ text: `ΔrS° = ${J(BA_DS)} J K⁻¹ mol⁻¹`, strong: true }, { text: `ΔrH° = ${kJ(BA_DH)} kJ mol⁻¹`, muted: true }] : [])]} />;
  } else if (round?.id === "surroundings") {
    see = acted ? totals(BA_DS * Math.min(1, prog * 1.3), BA_DH * Math.min(1, prog * 1.3), 298) : totals(0, 0, 298);
    seeSub = "System, surroundings, total";
    particles = <HeatFlowScene dT={-8} t={prog} />;
    particlesSub = "The surroundings lose heat";
    symbols = (
      <WorkingLines
        lines={[
          { text: `ΔS_surr = −ΔH/T = −(${BA_DH.toFixed(1)} × 1000)/298 = ${J(BA_TOTAL.surr)}` },
          ...(done ? [{ text: `ΔS_total = ${J(BA_DS)} ${J(BA_TOTAL.surr)} = ${J(BA_TOTAL.total)} J K⁻¹ mol⁻¹ > 0`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "third") {
    see = <EntropyCurve upTo={acted ? 400 * prog : 0} />;
    seeSub = "Water from 0 K";
    particles = <PhaseBoxes values={PHASES} />;
    particlesSub = "More freedom, more entropy";
    symbols = <WorkingLines lines={[{ text: "S(0 K, perfect crystal) = k ln 1 = 0" }, ...(done ? [{ text: "so S° values are absolute; ΔfH° values are relative to the elements", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "box") {
      const shown = boxOn ? Math.max(1, Math.round((run.running ? run.t : 1) * TICKS)) : 0;
      const hist = hops.slice(0, shown + 1);
      const left = hist[hist.length - 1];
      see = <ParticleBox N={N} history={hist} />;
      seeSub = "Particles hopping at random";
      particles = <WBars N={N} title={`${N} particles: arrangements against the split`} />;
      symbols = <WorkingLines lines={[{ text: `now: ${left} left, ${N - left} right` }, { text: `W = C(${N}, ${left}) ≈ ${Math.exp(lnArrangements(N, left)).toExponential(2)}` }, { text: `ln W = ${lnArrangements(N, left).toFixed(2)} (max ${lnArrangements(N, Math.floor(N / 2)).toFixed(2)})`, strong: true }]} />;
    } else {
      const eq = parseThermo(reaction);
      const dS = dSFromStandard(eq);
      const dH = dHFromFormation(eq);
      const r = dStotal(dS, dH, T);
      see = totals(dS, dH, T);
      seeSub = prettyEquation(eq);
      particles = <p className="text-sm">{r.spontaneous ? "Total entropy rises: spontaneous at this temperature." : "Total entropy falls: not spontaneous here (the reverse is)."} Change the temperature and watch the surroundings&apos; share.</p>;
      particlesSub = "Verdict";
      symbols = <WorkingLines lines={[{ text: `ΔrS° = ${J(dS)} J K⁻¹ mol⁻¹` }, { text: `ΔrH° = ${kJ(dH)} kJ mol⁻¹ → ΔS_surr = ${J(r.surr)}` }, { text: `ΔS_total = ${J(r.total)} (${r.spontaneous ? "> 0" : "< 0"})`, strong: true }]} />;
    }
  } else {
    see = <ArrangementGrid N={4} highlight={2} />;
    seeSub = "More ways, more likely";
    particles = totals(BA_DS, BA_DH, 298);
    particlesSub = "The second law at work";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "S = k ln W; S(s) < S(l) ≪ S(g)" }, { text: "ΔrS° = Σ S°(products) − Σ S°(reactants)" }, { text: "ΔS_surr = −ΔH/T", strong: true }, { text: "spontaneous ⇔ ΔS_total > 0 · S(0 K) = 0" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Three things that happen by themselves. Watch the temperature in the first two.</p>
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
                see: "Two reactions that go cold, one strongly enough to freeze water, and a gas that spreads. All three happen on their own.",
                particles: "None of them releases energy. Something else decides which way things go.",
                symbols: "ΔH < 0 isn't the rule for spontaneity. We need entropy.",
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
          prompt={<p>Arrangements, phases, surroundings: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Entropy and the second law">
            <ul className="list-disc space-y-1 pl-5">
              <li>Entropy S counts the ways particles (and their energy) can be arranged: S = k ln W. Spread out has far more ways than bunched up.</li>
              <li>S(solid) &lt; S(liquid) ≪ S(gas); S rises with temperature. Making gas usually means ΔS &gt; 0.</li>
              <li>ΔrS° = Σ S°(products) − Σ S°(reactants). The surroundings change by ΔS_surr = −ΔH/T.</li>
              <li>
                <strong>Second law:</strong> a change is spontaneous when ΔS_total = ΔS_sys + ΔS_surr &gt; 0. That&apos;s how endothermic reactions happen.
              </li>
              <li>
                <strong>Third law:</strong> a perfect crystal at 0 K has S = 0.
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bench tool">
            {(
              [
                ["box", "Particle box"],
                ["calc", "ΔS calculator"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "box" ? (
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Particles</span>
                <input
                  type="range"
                  min={4}
                  max={60}
                  step={2}
                  value={N}
                  onChange={(e) => {
                    setN(Number(e.target.value));
                    setBoxOn(false);
                  }}
                  className="w-full accent-[var(--accent)]"
                  aria-label="Number of particles"
                />
                <span className="w-8 text-right font-mono">{N}</span>
              </label>
              <button
                type="button"
                disabled={run.running}
                onClick={() => {
                  setSeed((x) => x + 1);
                  setBoxOn(true);
                  run.start();
                  pulse();
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                Start all on the left
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Reaction</span>
                <select id="ds-reaction" value={reaction} onChange={(e) => setReaction(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                  {ENTROPY_REACTIONS.map((r) => (
                    <option key={r} value={r}>
                      {prettyEquation(parseThermo(r))}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">T, K</span>
                <input type="range" min={200} max={1500} step={10} value={T} onChange={(e) => setT(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Temperature, kelvin" />
                <span className="w-12 text-right font-mono">{T}</span>
              </label>
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.6" }]}
      title="Entropy: why cold packs work"
      chips={[{ label: "Syllabus · Unit 5: “second law (brief): entropy as a state function; third law (brief)”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Counting entropy" }}
      pulseKey={pulseKey}
    />
  );
}
