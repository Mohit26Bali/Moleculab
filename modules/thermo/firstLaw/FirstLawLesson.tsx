"use client";

import { useEffect, useState } from "react";
import { workReversible, workSteps } from "@/chem-engine/thermo/firstLaw";
import { parseThermo } from "@/chem-engine/thermo/hess";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { kJ, prettyEquation } from "@/lib/thermoFormat";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, CYANAMIDE, CYANAMIDE_DH, CYANAMIDE_DU, LESSON_STEPS, SYRINGE_REACTIONS, ZN, ZN_RUN, syringeRun } from "./lessonScript";
import { PVDiagram, PistonScene, SignDiagram, SyringeScene, type ExpansionKind } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "syringe" | "pv";

const J = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : x.toFixed(1));
const KINDS: ExpansionKind[] = ["free", 1, 2, 4, "rev"];
const kindLabel = (k: ExpansionKind) => (k === "free" ? "into a vacuum" : k === "rev" ? "reversibly" : `${k} step${k === 1 ? "" : "s"}`);

/** Lesson 5.2 — The first law: work, heat and ΔU. */
export function FirstLawLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState(false);
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("syringe");
  const [rid, setRid] = useState("mg");
  const [grams, setGrams] = useState(0.1);
  const [benchRan, setBenchRan] = useState(false);
  const [kind, setKind] = useState<ExpansionKind>(2);
  const [v2, setV2] = useState(20);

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
  if (step.kind === "observe") canNext = seen && !run.running;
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
    setSeen(false);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const zn = (t: number, show: "both" | "syringe" | "sealed" = "both") => <SyringeScene t={t} volumeMl={ZN_RUN.volumeMl} dTp={ZN_RUN.dTp} dTv={ZN_RUN.dTv} show={show} />;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "What the gas does";

  if (step.kind === "observe") {
    const t = seen ? (run.running ? run.t : 1) : 0;
    see = zn(t);
    seeSub = "0.26 g of zinc in 50 g of dilute acid, twice";
    particles = <PistonScene t={t} />;
    particlesSub = "Hydrogen pushing out";
    symbols = seen ? (
      <WorkingLines
        lines={[
          { text: `syringe flask: ${Math.round(ZN_RUN.volumeMl)} mL of H₂, +${ZN_RUN.dTp.toFixed(2)} °C` },
          { text: `sealed flask: no gas escapes, +${ZN_RUN.dTv.toFixed(2)} °C` },
          { text: "same reaction, same amounts, a little less heat in one", muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Drop in the zinc.</p>
    );
  } else if (round?.id === "work") {
    see = zn(prog);
    seeSub = "Constant pressure against constant volume";
    particles = <PistonScene t={prog} />;
    symbols = (
      <WorkingLines
        lines={[
          { text: `heat out, sealed flask (q_V): ${(ZN_RUN.qv * Math.min(1, prog * 1.3)).toFixed(1)} J` },
          { text: `heat out, syringe flask (q_p): ${(ZN_RUN.qp * Math.min(1, prog * 1.3)).toFixed(1)} J` },
          ...(done ? [{ text: `difference ${(ZN_RUN.qv - ZN_RUN.qp).toFixed(1)} J = p ΔV = 1 bar × ${(ZN_RUN.volumeMl / 1000).toFixed(4)} L × 100 J/(L bar)`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "signs") {
    see = <SignDiagram q={acted ? -20 : 0} w={acted ? 50 : 0} />;
    seeSub = "Into the system: positive";
    particles = <PistonScene t={prog} compress label="50 J of work in; 20 J of heat out" />;
    particlesSub = "Compressing the gas";
    symbols = <WorkingLines lines={[{ text: "ΔU = q + w" }, ...(done ? [{ text: "= (−20 J) + (+50 J) = +30 J", strong: true }] : [])]} />;
  } else if (round?.id === "dhdu") {
    see = zn(Math.max(0.5, prog));
    seeSub = "q_V = ΔU (sealed) · q_p = ΔH (open to the air)";
    particles = (
      <WorkingLines
        lines={[
          { text: prettyEquation(parseThermo(ZN.equation)) },
          { text: `ΔH = ${kJ(ZN.dH)} · Δn_g = +1 · ΔU = ${kJ(ZN_RUN.dU)} kJ mol⁻¹` },
          ...(prog > 0.5 ? [{ text: prettyEquation(CYANAMIDE) }, { text: `bomb: ΔU = ${kJ(CYANAMIDE_DU)} · Δn_g = +½ · ΔH = ${kJ(CYANAMIDE_DH)} kJ mol⁻¹`, strong: done }] : []),
        ]}
      />
    );
    particlesSub = "Two worked examples";
    symbols = <WorkingLines lines={[{ text: "H = U + pV" }, ...(done ? [{ text: "ΔH = ΔU + Δn_g RT", strong: true }, { text: "Δn_g = 0 (no gases change): ΔH = ΔU", muted: true }] : [])]} />;
  } else if (round?.id === "expansion") {
    const k = done ? "rev" : acted ? KINDS[Math.min(KINDS.length - 1, Math.floor(prog * KINDS.length))] : "free";
    see = <PVDiagram n={1} T={298} V1={10} V2={20} kind={k} />;
    seeSub = `1 mol, 298 K, 10 → 20 L: ${kindLabel(k)}`;
    particles = <PistonScene t={prog} label={k === "free" ? "nothing to push against: w = 0" : undefined} />;
    particlesSub = "The same expansion, different paths";
    symbols = (
      <WorkingLines
        lines={KINDS.slice(0, KINDS.indexOf(k) + 1).map((kk) => ({
          text: `${kindLabel(kk)}: w = ${J(kk === "free" ? 0 : kk === "rev" ? workReversible(1, 298, 10, 20) : workSteps(1, 298, 10, 20, kk))} J`,
          strong: kk === k,
        }))}
      />
    );
  } else if (step.kind === "explore") {
    if (benchMode === "syringe") {
      const r = SYRINGE_REACTIONS.find((x) => x.id === rid)!;
      const res = syringeRun(r, grams);
      const t = benchRan ? (run.running ? run.t : 1) : 0;
      see = <SyringeScene t={t} volumeMl={res.volumeMl} dTp={res.dTp} dTv={res.dTv} gas={r.gas ?? "gas"} />;
      seeSub = `${grams} g ${formatFormula(r.solid)}: ${r.label.toLowerCase()}`;
      particles = <p className="text-sm">{r.gas ? `${res.n.toFixed(4)} mol of ${r.gas} pushes back the air: that work is the difference between the two flasks.` : "No gas made, so no expansion work: both flasks get exactly as warm (ΔH = ΔU)."}</p>;
      symbols = (
        <WorkingLines
          lines={[
            { text: `ΔH = ${kJ(r.dH)} kJ mol⁻¹ · Δn_g = ${res.dng} · ΔU = ${kJ(res.dU)} kJ mol⁻¹` },
            { text: `q_p = ${res.qp.toFixed(1)} J · q_V = ${res.qv.toFixed(1)} J` },
            { text: `work by the gas = ${(-res.work).toFixed(1)} J (${Math.round(res.volumeMl)} mL at 1 bar)`, strong: true },
          ]}
        />
      );
    } else {
      const w = kind === "free" ? 0 : kind === "rev" ? workReversible(1, 298, 10, v2) : workSteps(1, 298, 10, v2, kind);
      see = <PVDiagram n={1} T={298} V1={10} V2={v2} kind={kind} />;
      seeSub = `1 mol at 298 K, 10 → ${v2} L, ${kindLabel(kind)}`;
      particles = <PistonScene t={1} label={kind === "free" ? "into a vacuum: no work" : undefined} />;
      symbols = <WorkingLines lines={[{ text: `w = ${J(w)} J`, strong: true }, { text: `reversible limit: ${J(workReversible(1, 298, 10, v2))} J`, muted: kind === "rev" }]} />;
    }
  } else {
    see = <SignDiagram q={-20} w={50} />;
    seeSub = "ΔU = q + w";
    particles = <PVDiagram n={1} T={298} V1={10} V2={20} kind={2} />;
    particlesSub = "Work depends on the path";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "ΔU = q + w (in: +, out: −)", strong: true }, { text: "w = −p_ext ΔV; reversible: −nRT ln(V₂/V₁)" }, { text: "q_V = ΔU · q_p = ΔH" }, { text: "ΔH = ΔU + Δn_g RT" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two identical flasks of dilute acid, 0.26 g of zinc in each. One has a gas syringe on top; the other is sealed shut with a pressure gauge.</p>
          <button
            type="button"
            disabled={run.running}
            onClick={() => {
              setSeen(true);
              run.start();
              pulse();
            }}
            className={pill(seen)}
          >
            Drop in the zinc{seen ? " ✓" : ""}
          </button>
          {seen && !run.running && (
            <LevelLines
              levels={{
                see: "The syringe fills with hydrogen; the sealed flask's gauge climbs instead, and it ends a shade warmer.",
                particles: "In the syringe flask the gas had to push something out of its way.",
                symbols: "Energy can leave a system as heat or as work. Let's count both.",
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
          prompt={<p>Heat, work and the energy inside: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="The first law">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>ΔU = q + w.</strong> Energy is conserved: the internal energy changes only by heat and work crossing the boundary. Into the system is positive.
              </li>
              <li>Expansion work: w = −p_ext ΔV. Into a vacuum, w = 0. Reversibly (isothermal ideal gas), w = −nRT ln(V₂/V₁): the most work possible.</li>
              <li>q and w depend on the path; ΔU doesn&apos;t (a state function).</li>
              <li>Constant volume: q_V = ΔU (bomb calorimeter). Constant pressure: q_p = ΔH (coffee cup, open flask).</li>
              <li>ΔH = ΔU + Δn_g RT; for reactions without gases, ΔH ≈ ΔU.</li>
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
                ["syringe", "Gas syringe"],
                ["pv", "p–V diagram"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "syringe" ? (
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Reaction</span>
                <select
                  id="fl-reaction"
                  value={rid}
                  onChange={(e) => {
                    setRid(e.target.value);
                    setBenchRan(false);
                  }}
                  className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                >
                  {SYRINGE_REACTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Mass, g</span>
                <input
                  type="range"
                  min={0.02}
                  max={0.4}
                  step={0.02}
                  value={grams}
                  onChange={(e) => {
                    setGrams(Number(e.target.value));
                    setBenchRan(false);
                  }}
                  className="w-full accent-[var(--accent)]"
                  aria-label="Mass of solid, g"
                />
                <span className="w-10 text-right font-mono">{grams.toFixed(2)}</span>
              </label>
              <button
                type="button"
                disabled={run.running}
                onClick={() => {
                  setBenchRan(true);
                  run.start();
                  pulse();
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                Run
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Expansion path">
                {KINDS.map((k) => (
                  <button key={String(k)} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>
                    {kindLabel(k)}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="w-24 text-foreground-muted">Final V, L</span>
                <input type="range" min={12} max={40} step={1} value={v2} onChange={(e) => setV2(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Final volume, litres" />
                <span className="w-8 text-right font-mono">{v2}</span>
              </label>
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.2" }]}
      title="The first law: work, heat and ΔU"
      chips={[{ label: "Syllabus · Unit 5: “first law of thermodynamics: internal energy and enthalpy, work, heat”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "ΔU = q + w" }}
      pulseKey={pulseKey}
    />
  );
}
