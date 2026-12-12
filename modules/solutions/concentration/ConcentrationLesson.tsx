"use client";

import { useEffect, useMemo, useState } from "react";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
import { compose, warmed } from "@/chem-engine/solutions/composition";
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
import { ANTIFREEZE, BENCH_SOLUTES, CHECK_QUESTIONS, EXPANSION, GLUCOSE_25, GLUCOSE_50, GLYCOL_PER_100, LESSON_STEPS, M, SALINE, SEA_PPM, TYPES } from "./lessonScript";
import { Flask, MoleculeTally, PalladiumLattice, ShareBars, TypesGrid } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "antifreeze" | "saline";

const f = (x: number, d = 3) => x.toFixed(d);
const massShare = (c: { massPercent: number }) => c.massPercent / 100;

/** Every measure of one mixture, as working lines. */
function measureLines(c: ReturnType<typeof compose>, solute: string) {
  return [
    { text: `mass %: ${f(c.massPercent, 2)} %` },
    { text: `mole fraction x(${solute}): ${f(c.xSolute, 4)}` },
    { text: `molality: ${f(c.molality)} mol kg⁻¹`, strong: true },
    ...(c.molarity !== null ? [{ text: `molarity: ${f(c.molarity)} mol L⁻¹ (needs the density)` }, { text: `mass by volume: ${f(c.massByVolumePercent!, 2)} % (g per 100 mL)` }] : []),
    { text: `ppm by mass: ${Number(c.ppm.toPrecision(3)).toLocaleString("en-US")}`, muted: true },
  ];
}

/** Class XII lesson 1.1: types of solutions and expressing concentration. */
export function ConcentrationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("antifreeze");
  const run = useRun(3500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchSolute, setBenchSolute] = useState<(typeof BENCH_SOLUTES)[number]["id"]>("glucose");
  const [benchG, setBenchG] = useState(18);
  const [benchWater, setBenchWater] = useState(100);
  const [benchDensity, setBenchDensity] = useState(1.05);
  const [benchWarm, setBenchWarm] = useState(false);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  const benchPick = BENCH_SOLUTES.find((s) => s.id === benchSolute)!;
  const bench = useMemo(() => {
    const c = compose({ soluteG: benchG, solventG: benchWater, soluteM: molarMass(benchPick.formula), solventM: M.water, density: benchDensity });
    return benchWarm ? warmed(c, EXPANSION) : c;
  }, [benchG, benchWater, benchDensity, benchWarm, benchPick]);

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
    setObs("antifreeze");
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
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Counting the particles";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "antifreeze") {
      see = <Flask label="20 % glycol" sub="20 g glycol + 80 g water" />;
      seeSub = "Car antifreeze, made up by mass";
      particles = <ShareBars byMass={t * massShare(ANTIFREEZE)} byMolecules={t * ANTIFREEZE.xSolute} solute="glycol" solvent="water" />;
      particlesSub = "Same mixture, two ways of sharing it out";
      symbols = <WorkingLines lines={measureLines(ANTIFREEZE, "glycol")} />;
    } else {
      see = <Flask label="0.9 % NaCl" sub="normal saline, 0.9 g per 100 mL" tint="#bae6fd" />;
      seeSub = "A saline drip: made up by mass per volume";
      particles = <ShareBars byMass={t * massShare(SALINE)} byMolecules={t * SALINE.xSolute} solute="NaCl" solvent="water" />;
      particlesSub = "NaCl is a tiny share of the particles";
      symbols = <WorkingLines lines={measureLines(SALINE, "NaCl")} />;
    }
  } else if (round?.id === "molecules") {
    see = <Flask label="20 % glycol" sub="20 g glycol + 80 g water" />;
    seeSub = "100 g of antifreeze";
    particles = <MoleculeTally solute={GLYCOL_PER_100} t={acted ? prog : 0} soluteLabel="glycol" solventLabel="water" />;
    particlesSub = "A sample of 100 molecules";
    symbols = (
      <WorkingLines
        lines={[
          { text: `glycol: 20 g ÷ ${f(M.glycol, 2)} g mol⁻¹ = ${f(ANTIFREEZE.soluteMol)} mol` },
          { text: `water: 80 g ÷ ${f(M.water, 2)} g mol⁻¹ = ${f(ANTIFREEZE.solventMol)} mol` },
          ...(done ? [{ text: `x(glycol) = ${f(ANTIFREEZE.xSolute)}, x(water) = ${f(ANTIFREEZE.xSolvent)}`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "warm") {
    const tC = 25 + 25 * (acted ? prog : 0);
    const now = acted ? (done ? GLUCOSE_50 : warmed(GLUCOSE_25, EXPANSION * prog)) : GLUCOSE_25;
    see = <Flask label="0.50 M glucose" sub="made up to the mark at 25 °C" tempC={tC} rise={acted ? prog : 0} tint="#fde68a" />;
    seeSub = acted ? "Warming in a water bath" : "At 25 °C, filled to the mark";
    particles = <p className="text-sm">The same {f(GLUCOSE_25.soluteMol, 2)} mol of glucose and {f(GLUCOSE_25.solventMol, 1)} mol of water before and after. Warmer molecules take up a little more room{done ? `: the volume grew by ${(EXPANSION * 100).toFixed(2)} %.` : "…"}</p>;
    particlesTitle = "Same molecules, more room";
    symbols = (
      <WorkingLines
        lines={[
          { text: `molarity: ${f(now.molarity!, 4)} mol L⁻¹`, strong: done },
          { text: `molality: ${f(now.molality, 4)} mol kg⁻¹ (unchanged)` },
          { text: `volume: ${f(now.solutionMl! / 1000, 4)} L` },
        ]}
      />
    );
  } else if (round?.id === "ppm") {
    const t = acted ? prog : 0;
    see = <Flask label="1 L of sea water" sub="1030 g, about 6 mg O₂" tint="#5eead4" />;
    seeSub = "A litre of sea water";
    const xO2 = 6e-3 / 32 / (1030 / 18);
    particles = <ShareBars byMass={t * SEA_PPM * 1e-6} byMolecules={t * xO2} solute="O₂" solvent="water (and salts)" />;
    particlesSub = "Too small to see on the bars";
    symbols = <WorkingLines lines={[{ text: "ppm = mass of component ÷ mass of solution × 10⁶" }, ...(done ? [{ text: `0.006 g ÷ 1030 g × 10⁶ = ${SEA_PPM.toFixed(1)} ppm`, strong: true }, { text: `as a percentage: ${(SEA_PPM / 1e4).toFixed(5)} %`, muted: true }] : [])]} />;
  } else if (round?.id === "palladium") {
    see = <TypesGrid types={TYPES} highlight={done ? { solute: "gas", solvent: "solid" } : undefined} />;
    seeSub = "NCERT Table 1.1: nine types of solution";
    particles = <PalladiumLattice t={acted ? prog : 0} />;
    particlesTitle = "Inside the metal";
    particlesSub = "Hydrogen atoms fill the gaps";
    symbols = <WorkingLines lines={[{ text: "solvent: palladium (solid) · solute: hydrogen (gas)" }, ...(done ? [{ text: "a solid solution: the solvent sets the state", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    see = <Flask label={`${benchG} g ${benchPick.name}`} sub={`in ${benchWater} g water`} tempC={benchWarm ? 50 : 25} rise={benchWarm ? 1 : 0} tint="#fde68a" />;
    seeSub = `Made up at 25 °C${benchWarm ? ", then warmed to 50 °C" : ""}`;
    particles = <ShareBars byMass={massShare(bench)} byMolecules={bench.xSolute} solute={benchPick.name} solvent="water" />;
    particlesSub = `${formatFormula(benchPick.formula)}: ${f(molarMass(benchPick.formula), 2)} g mol⁻¹`;
    symbols = <WorkingLines lines={[...measureLines(bench, benchPick.name), ...(benchSolute === "NaCl" ? [{ text: "NaCl splits into Na⁺ and Cl⁻: lesson 1.7 counts the ions", muted: true }] : [])]} />;
  } else {
    see = <TypesGrid types={TYPES} />;
    seeSub = "NCERT Table 1.1";
    particles = <ShareBars byMass={massShare(ANTIFREEZE)} byMolecules={ANTIFREEZE.xSolute} solute="glycol" solvent="water" />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines
          lines={[
            { text: "mass %, ppm, mole fraction, molality: masses and moles only", strong: true },
            { text: "molarity, volume %, mass by volume: per volume of solution" },
            { text: "x₁ + x₂ = 1 · m = n₂ ÷ kg of solvent · M = n₂ ÷ L of solution" },
          ]}
        />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>A solution is a mixture that is the same all through. Two from everyday life, each labelled a different way.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Solution">
            {(
              [
                ["antifreeze", "Mix car antifreeze"],
                ["saline", "Read a saline drip"],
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
                see: "Antifreeze is sold by mass (20 %); saline by mass per volume (0.9 g in 100 mL). Both look like plain water.",
                particles: "In each, the solute is a small share of the mass and an even smaller share of the molecules.",
                symbols: "One mixture can be described seven ways: mass %, volume %, mass by volume, ppm, mole fraction, molarity and molality. Each answers a different question.",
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
          prompt={<p>Which measures survive warming, and which ways of counting tell you about molecules?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Expressing concentration">
            <ul className="list-disc space-y-1 pl-5">
              <li>A solution is a homogeneous mixture; the component present in the largest amount is the solvent, and it sets the state of the solution (gaseous, liquid or solid).</li>
              <li>Mass %, ppm, mole fraction and molality use only masses and amounts, so they don&apos;t change with temperature. Molarity, volume % and mass-by-volume use the solution&apos;s volume, which grows on warming.</li>
              <li>Mole fraction and molality count molecules: these are the measures the rest of this unit needs (vapour pressure, boiling and freezing points).</li>
              <li>A percentage by mass is not a share of the molecules: heavy solute molecules are fewer than their mass suggests.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Make any solution and read it every way. The density is yours to set: molarity needs it.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Solute">
            {BENCH_SOLUTES.map((s) => (
              <button key={s.id} type="button" aria-pressed={benchSolute === s.id} onClick={() => setBenchSolute(s.id)} className={pill(benchSolute === s.id)}>
                {s.name}
              </button>
            ))}
          </div>
          {(
            [
              ["Solute, g", benchG, 0, 60, 1, setBenchG, "Mass of solute, grams"],
              ["Water, g", benchWater, 50, 500, 10, setBenchWater, "Mass of water, grams"],
              ["Density, g mL⁻¹", benchDensity, 1, 1.3, 0.005, setBenchDensity, "Density of the solution, grams per millilitre"],
            ] as const
          ).map(([label, value, min, max, stepSize, set, aria]) => (
            <label key={label} className="flex items-center gap-2">
              <span className="w-28 text-foreground-muted">{label}</span>
              <input type="range" min={min} max={max} step={stepSize} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label={aria} />
              <span className="w-14 text-right font-mono">{label.startsWith("Density") ? value.toFixed(3) : value}</span>
            </label>
          ))}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Temperature">
            {([false, true] as const).map((w) => (
              <button key={String(w)} type="button" aria-pressed={benchWarm === w} onClick={() => setBenchWarm(w)} className={pill(benchWarm === w)}>
                {w ? "Warm to 50 °C" : "At 25 °C"}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XII" }, { label: "Unit 1 Solutions" }, { label: "1.1" }]}
      title="Mixing, and measuring how much"
      chips={[{ label: "Syllabus · Unit 1: “types of solutions, expression of concentration of solutions of solids in liquids, solid solutions”" }, { label: "NCERT Class XII · Ch. 1 · 1.1–1.2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The measures" }}
      pulseKey={pulseKey}
    />
  );
}
