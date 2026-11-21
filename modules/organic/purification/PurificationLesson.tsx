"use client";

import { useEffect, useState } from "react";
import { BENZOIC_SOLUBILITY, CHROMA_SOLVENTS, type ChromaSolvent } from "@/chem-data/organic";
import { benzoicSolubility, frontAt, recrystallise, resolved } from "@/chem-engine/organic/purification";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, CHROMA_MIXTURES, LESSON_STEPS, METHOD_CASES, RECRYST, SAMPLE_G, WATER_G, inkIn } from "./lessonScript";
import { ChromaPaper, CrystalBeaker, SolubilityCurve } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "ink" | "crystals";
type BenchMode = "chroma" | "crystal";

const RUN_MIN = 20;
/** Cooling from 100 °C to 20 °C as t runs 0 → 1, and the crystals present at each moment. */
const cooling = (t: number, massG = SAMPLE_G, waterG = WATER_G, coldC = 20) => {
  const T = 100 - (100 - coldC) * t;
  const r = recrystallise(massG, waterG, 100, T);
  return { T, crystals: r.crystals, r };
};

function MethodTable({ upTo }: { upTo: number }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2">mixture</th>
          <th className="pr-2">method</th>
          <th>why</th>
        </tr>
      </thead>
      <tbody>
        {METHOD_CASES.map((m, i) => (
          <tr key={m.id} className="border-t border-panel-border align-top">
            <td className="py-1 pr-2">{m.mixture}</td>
            <td className="pr-2 font-semibold text-amber-300">{i < upTo ? m.method : "?"}</td>
            <td className="text-foreground-muted">{i < upTo ? m.why : ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Lesson 8.6 — Purification. */
export function PurificationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("ink");
  const run = useRun(5500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [mode, setMode] = useState<BenchMode>("chroma");
  const [mixId, setMixId] = useState("leaf");
  const [solvent, setSolvent] = useState<ChromaSolvent>("propanone–petroleum ether");
  const [minutes, setMinutes] = useState(20);
  const [massG, setMassG] = useState(5);
  const [waterG, setWaterG] = useState(100);
  const [coldC, setColdC] = useState(20);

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
    setObs("ink");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const ink = inkIn("water");
  const inkLines = (front: number) => [{ text: `solvent front: ${front.toFixed(0)} mm` }, ...ink.map((c) => ({ text: `${c.name}: ${(c.rf * front).toFixed(0)} mm → Rf = ${(c.rf * front).toFixed(0)} / ${front.toFixed(0)} = ${c.rf.toFixed(2)}` }))];
  const crystalView = (t: number) => {
    const c = cooling(t);
    return { see: <CrystalBeaker T={c.T} crystals={c.crystals * 8} />, curve: <SolubilityCurve points={BENZOIC_SOLUBILITY} marks={[Math.round(c.T)]} loading={(SAMPLE_G / WATER_G) * 100} />, c };
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  const particlesSub = "";
  let particlesTitle = "Behind it";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "ink") {
      const front = frontAt(t * RUN_MIN);
      see = <ChromaPaper components={ink} frontMm={front} label="black ink, water" />;
      seeSub = "A dot of black ink, the strip standing in water";
      particles = <p className="text-sm">One dot, three colours: the ink was a mixture all along.</p>;
      symbols = <WorkingLines lines={[{ text: `solvent front: ${front.toFixed(0)} mm` }]} />;
    } else {
      const v = crystalView(t);
      see = v.see;
      seeSub = "5.0 g of impure benzoic acid in 100 g of boiling water, cooling";
      particles = v.curve;
      particlesTitle = "Solubility of benzoic acid";
      symbols = <WorkingLines lines={[{ text: `${v.c.T.toFixed(0)} °C: ${v.c.crystals.toFixed(2)} g of crystals` }]} />;
    }
  } else if (round?.id === "rf") {
    const front = frontAt(prog * RUN_MIN);
    see = <ChromaPaper components={ink} frontMm={front} label="black ink, water" showRf={done} />;
    seeSub = "Chromatography of black ink";
    particles = <p className="text-sm">Paper fibres (cellulose, with water held on them) are the stationary phase; the solvent climbing the strip is the mobile phase. Each dye shares its time between the two.</p>;
    particlesTitle = "Two phases";
    symbols = <WorkingLines lines={done ? inkLines(front) : [{ text: `solvent front: ${front.toFixed(0)} mm` }]} />;
  } else if (round?.id === "longer") {
    const shortFront = frontAt(prog * 10);
    const longFront = frontAt(prog * 20);
    see = (
      <div className="flex w-full justify-center gap-6">
        <ChromaPaper components={ink} frontMm={shortFront} label="10 minutes" showRf={done} />
        <ChromaPaper components={ink} frontMm={longFront} label="20 minutes" showRf={done} />
      </div>
    );
    seeSub = "The same ink, two run times";
    particles = <p className="text-sm">The front climbs fast at first, then slows (distance ∝ √time). The spots keep pace with it.</p>;
    particlesTitle = "Keeping pace";
    symbols = <WorkingLines lines={done ? ink.map((c) => ({ text: `${c.name}: ${(c.rf * shortFront).toFixed(0)}/${shortFront.toFixed(0)} and ${(c.rf * longFront).toFixed(0)}/${longFront.toFixed(0)} → Rf ${c.rf.toFixed(2)} both times` })) : [{ text: `fronts: ${shortFront.toFixed(0)} and ${longFront.toFixed(0)} mm` }]} />;
  } else if (round?.id === "crystals") {
    const v = crystalView(prog);
    see = v.see;
    seeSub = `${SAMPLE_G.toFixed(1)} g of impure benzoic acid in ${WATER_G} g of water, cooling`;
    particles = v.curve;
    particlesTitle = "Solubility of benzoic acid";
    symbols = <WorkingLines lines={[{ text: `${v.c.T.toFixed(0)} °C: holds ${((benzoicSolubility(v.c.T) * WATER_G) / 100).toFixed(2)} g, so ${v.c.crystals.toFixed(2)} g has crystallised` }, ...(done ? [{ text: `recovery ${RECRYST.recovery.toFixed(0)} %; ${RECRYST.coldMax.toFixed(2)} g stays dissolved`, strong: true }] : [])]} />;
  } else if (round?.id === "method") {
    const upTo = acted ? Math.min(METHOD_CASES.length, Math.floor(prog * (METHOD_CASES.length + 1))) : 0;
    see = <MethodTable upTo={upTo} />;
    seeSub = "Eight mixtures, eight methods";
    particles = <p className="text-sm">Every method exploits one difference between the components: solubility, boiling point, volatility in steam, subliming, solubility in another solvent, or attraction to a stationary phase.</p>;
    particlesTitle = "The difference used";
    symbols = <WorkingLines lines={[{ text: "aniline: steam distillation (distils below 100 °C, doesn't decompose)", strong: done }]} />;
  } else if (step.kind === "explore") {
    if (mode === "chroma") {
      const mix = CHROMA_MIXTURES.find((m) => m.id === mixId)!;
      const comps = mix.components.map((c) => ({ name: c.name, colour: c.colour, rf: c.rf[solvent] }));
      const front = frontAt(minutes);
      const sorted = [...comps].sort((a, b) => b.rf - a.rf);
      const pairs = sorted.slice(1).map((c, i) => ({ a: sorted[i], b: c, ok: resolved(sorted[i].rf, c.rf, front) }));
      see = <ChromaPaper components={comps} frontMm={front} label={`${mix.name}, ${solvent}`} showRf />;
      seeSub = `${minutes} min in ${solvent}`;
      particles = <WorkingLines lines={pairs.map((p) => ({ text: `${p.a.name} / ${p.b.name}: ${p.ok ? "separated" : "still overlapping"}`, muted: !p.ok }))} />;
      particlesTitle = "Are they separated?";
      symbols = <WorkingLines lines={[{ text: `front ${front.toFixed(0)} mm` }, ...comps.map((c) => ({ text: `${c.name}: ${(c.rf * front).toFixed(0)} mm, Rf ${c.rf.toFixed(2)}` }))]} />;
    } else {
      const r = recrystallise(massG, waterG, 100, coldC);
      see = <CrystalBeaker T={coldC} crystals={r.crystals * 8} solid={r.undissolved > 0 ? Math.min(1, r.undissolved / 3) : 0} />;
      seeSub = `${massG} g in ${waterG} g of water, cooled to ${coldC} °C`;
      particles = <SolubilityCurve points={BENZOIC_SOLUBILITY} marks={[coldC, 100]} loading={(massG / waterG) * 100} />;
      particlesTitle = "Solubility of benzoic acid";
      symbols = (
        <WorkingLines
          lines={[
            { text: `at 100 °C: up to ${r.hotMax.toFixed(2)} g dissolves${r.undissolved > 0 ? ` (${r.undissolved.toFixed(2)} g left over: add more water)` : ""}` },
            { text: `at ${coldC} °C: ${r.coldMax.toFixed(2)} g stays dissolved` },
            { text: `crystals: ${r.crystals.toFixed(2)} g (recovery ${r.recovery.toFixed(0)} %)`, strong: true },
          ]}
        />
      );
    }
  } else {
    see = <MethodTable upTo={METHOD_CASES.length} />;
    seeSub = "Methods of purification";
    particles = <SolubilityCurve points={BENZOIC_SOLUBILITY} />;
    particlesTitle = "Solubility of benzoic acid";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "Rf = spot distance ÷ front distance", strong: true }, { text: "crystallisation: soluble hot, not cold" }, { text: "distillation: by boiling point" }, { text: "steam distillation: volatile, immiscible" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Before an organic compound can be identified, it has to be pure. Two ways of getting there.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["ink", "Ink on filter paper"],
                ["crystals", "Benzoic acid, hot then cold"],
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
                see: "Black ink separates into three coloured bands. Needle crystals grow as hot benzoic acid solution cools.",
                particles: "Each method uses a difference between the substances: how they share between two phases, or how their solubility changes with temperature.",
                symbols: "Rf values and solubility curves put numbers on those differences.",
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
          prompt={<p>How do you choose a purification method?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Methods of purification">
            <ul className="list-disc space-y-1 pl-5">
              <li>Sublimation: solids that turn straight to vapour (camphor, naphthalene) from non-subliming impurities.</li>
              <li>Crystallisation: a solvent that dissolves the compound well hot and poorly cold; filter hot, cool, filter the crystals.</li>
              <li>Distillation: simple for boiling points far apart; fractional for close ones; under reduced pressure for liquids that decompose at their boiling point; steam distillation for steam-volatile, water-immiscible liquids (aniline).</li>
              <li>Differential extraction: shake with a solvent in which the compound is much more soluble, that doesn&apos;t mix with water.</li>
              <li>Chromatography: separation between a stationary and a mobile phase; Rf = distance of spot ÷ distance of solvent front, fixed for a given substance, solvent and paper.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex gap-1.5" role="group" aria-label="Bench">
            {(
              [
                ["chroma", "Chromatography"],
                ["crystal", "Crystallisation"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={pill(mode === id)}>
                {l}
              </button>
            ))}
          </div>
          {mode === "chroma" ? (
            <>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Mixture</span>
                <select value={mixId} onChange={(e) => setMixId(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Mixture">
                  {CHROMA_MIXTURES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Solvent</span>
                <select value={solvent} onChange={(e) => setSolvent(e.target.value as ChromaSolvent)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Solvent">
                  {CHROMA_SOLVENTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Time, min</span>
                <input type="range" min={1} max={30} step={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Run time, minutes" />
                <span className="w-10 text-right font-mono">{minutes}</span>
              </label>
            </>
          ) : (
            (
              [
                ["Sample, g", massG, setMassG, 1, 10, 0.5, "Sample mass, g"],
                ["Water, g", waterG, setWaterG, 25, 200, 25, "Water mass, g"],
                ["Cool to, °C", coldC, setColdC, 0, 60, 5, "Cool to, degrees C"],
              ] as const
            ).map(([label, value, set, min, max, stepV, aria]) => (
              <label key={label} className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">{label}</span>
                <input type="range" min={min} max={max} step={stepV} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label={aria} />
                <span className="w-10 text-right font-mono">{value}</span>
              </label>
            ))
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.6" }]}
      title="Purification"
      chips={[{ label: "Syllabus · Unit 8: “methods of purification”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Numbers" }}
      pulseKey={pulseKey}
    />
  );
}
