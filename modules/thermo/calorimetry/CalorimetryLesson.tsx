"use client";

import { useEffect, useState } from "react";
import { BASES, C_WATER, NEUTRALISATION_KJ, SOLUTION_KJ } from "@/chem-data/thermo";
import { dHFromReading, dissolve, neutralise, reading } from "@/chem-engine/thermo/calorimetry";
import { Calorimeter, LevelDiagram } from "@/components/chem/Calorimeter";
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
import { CHECK_QUESTIONS, COLD, LESSON_STEPS, NEUT, NEUT_2C, NEUT_2V, NEUT_WEAK, ROOM_C, TRIALS, type TrialId } from "./lessonScript";
import { HeatFlowScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchKind = "neutralise" | "dissolve";

const ACIDS = Object.keys(NEUTRALISATION_KJ);
const SALTS = Object.keys(SOLUTION_KJ);
const m = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : x.toFixed(1));
const signed = (x: number) => (x < 0 ? `−${(-x).toFixed(1)}` : `+${x.toFixed(1)}`);

/** Lesson 5.3 — Measuring heat: calorimetry. */
export function CalorimetryLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [tried, setTried] = useState<Set<TrialId>>(new Set());
  const [trial, setTrial] = useState<TrialId>("neut");
  const run = useRun(3000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [kind, setKind] = useState<BenchKind>("neutralise");
  const [acid, setAcid] = useState("HCl");
  const [base, setBase] = useState<string>("NaOH");
  const [vol, setVol] = useState(50);
  const [conc, setConc] = useState(1);
  const [salt, setSalt] = useState("CuSO4");
  const [grams, setGrams] = useState(8);
  const [water, setWater] = useState(100);
  const [seed, setSeed] = useState(0);
  const [ran, setRan] = useState(false);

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
  /** The thermometer climbs to its final reading over the first 70 % of a run. */
  const ease = (t: number) => 1 - (1 - Math.min(1, t / 0.7)) ** 2;

  let canNext = false;
  if (step.kind === "observe") canNext = tried.size === TRIALS.length && !run.running;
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
    setTried(new Set());
    setTrial("neut");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const cup = (deltaT: number, t: number, label: string, size: "sm" | "md" = "md", liquid?: string) => <Calorimeter temp={ROOM_C + deltaT * ease(t)} startTemp={ROOM_C} label={label} size={size} liquid={liquid} />;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "A coffee-cup calorimeter";
  let particlesSub = "Where the heat goes";

  if (step.kind === "observe") {
    const tr = TRIALS.find((x) => x.id === trial)!;
    const r = tr.result();
    const t = tried.has(trial) ? (run.running ? run.t : 1) : 0;
    see = cup(r.deltaT, t, tr.what);
    seeSub = tr.label;
    particles = <HeatFlowScene dT={r.deltaT * ease(t)} t={t} />;
    symbols = tried.size ? (
      <WorkingLines lines={TRIALS.filter((x) => tried.has(x.id)).map((x) => ({ text: `${x.what}: ${x.result().deltaT > 0 ? "+" : "−"}${Math.abs(x.result().deltaT).toFixed(1)} °C`, strong: x.id === trial }))} />
    ) : (
      <p className="text-sm text-foreground-muted">Run a trial.</p>
    );
  } else if (round?.id === "q") {
    see = cup(NEUT.deltaT, acted ? 1 : 0, "50 mL HCl + 50 mL NaOH");
    particles = <LevelDiagram reactants="H⁺(aq) + OH⁻(aq)" products="H₂O(l)" dH={NEUTRALISATION_KJ.HCl.dH} />;
    particlesSub = "Energy-level diagram";
    symbols = (
      <WorkingLines
        lines={[
          { text: `m = 100 g, c = ${C_WATER} J g⁻¹ K⁻¹, ΔT = ${NEUT.deltaT.toFixed(1)} K` },
          ...(prog > 0.3 ? [{ text: `q = m c ΔT = ${((100 * C_WATER * Math.round(NEUT.deltaT * 10)) / 10 / 1000).toFixed(2)} kJ` }] : []),
          ...(prog > 0.6 ? [{ text: "n(H₂O) = 0.050 mol" }] : []),
          ...(done ? [{ text: `ΔH = −q / n ≈ −${((100 * C_WATER * Math.round(NEUT.deltaT * 10)) / 10 / 1000 / 0.05).toFixed(1)} kJ mol⁻¹`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "double") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        {cup(NEUT.deltaT, prog, "50 + 50 mL, 1 M", "sm")}
        {cup(NEUT_2V.deltaT, prog, "100 + 100 mL, 1 M", "sm")}
        {cup(NEUT_2C.deltaT, prog, "50 + 50 mL, 2 M", "sm")}
      </div>
    );
    seeSub = "Three runs";
    particles = <p className="text-sm">{done ? "Heat per gram of solution decides ΔT. Twice the volume: twice the heat and twice the water. Twice the concentration: twice the heat, same water." : "Same reaction each time; only the amounts change."}</p>;
    particlesSub = "Heat per gram";
    symbols = <WorkingLines lines={[NEUT, NEUT_2V, NEUT_2C].map((n, i) => ({ text: `${["50 + 50 mL, 1 M", "100 + 100 mL, 1 M", "50 + 50 mL, 2 M"][i]}: n = ${n.mol.toFixed(3)} mol, m = ${n.massG} g → ΔT ${n.deltaT.toFixed(1)} °C`, strong: done && i === 1 }))} />;
  } else if (round?.id === "weak") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        {cup(NEUT.deltaT, prog, "HCl + NaOH", "sm")}
        {cup(NEUT_WEAK.deltaT, prog, "CH₃COOH + NaOH", "sm")}
      </div>
    );
    seeSub = "Strong and weak acid";
    particles = <LevelDiagram reactants="CH₃COOH + OH⁻" products="CH₃COO⁻ + H₂O" dH={NEUTRALISATION_KJ.CH3COOH.dH} />;
    particlesSub = "The weak acid's diagram";
    symbols = <WorkingLines lines={[{ text: `HCl: ΔH = ${signed(NEUTRALISATION_KJ.HCl.dH)} kJ mol⁻¹` }, ...(done ? [{ text: `CH₃COOH: ΔH = ${signed(NEUTRALISATION_KJ.CH3COOH.dH)} kJ mol⁻¹`, strong: true }, { text: "difference: energy to ionise the weak acid", muted: true }] : [])]} />;
  } else if (round?.id === "cold") {
    see = cup(COLD.deltaT, prog, "8.0 g NH₄NO₃ in 100 g water", "md", "#e0f2fe");
    seeSub = "An instant cold pack";
    particles = <HeatFlowScene dT={COLD.deltaT * ease(prog)} t={prog} />;
    symbols = <WorkingLines lines={[{ text: `n = 8.0 / 80.04 = ${COLD.mol.toFixed(3)} mol` }, { text: `q absorbed = n × ${SOLUTION_KJ.NH4NO3} kJ = ${(COLD.mol * SOLUTION_KJ.NH4NO3).toFixed(2)} kJ` }, ...(done ? [{ text: `ΔT = −q / (m c) = ${m(COLD.deltaT)} °C`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const r = kind === "neutralise" ? neutralise(acid, vol, conc, vol, conc) : dissolve(salt, grams, water);
    const read = reading(r.deltaT, seed);
    const t = ran ? (run.running ? run.t : 1) : 0;
    see = <Calorimeter temp={ROOM_C + read * ease(t)} startTemp={ROOM_C} label={kind === "neutralise" ? `${vol} mL ${conc} M ${acid} + ${vol} mL ${conc} M ${base}` : `${grams} g ${formatFormula(salt)} in ${water} g water`} liquid={kind === "dissolve" && salt.startsWith("CuSO4") ? "#3b82f6" : undefined} />;
    seeSub = "Run it, then read the thermometer";
    particles = <HeatFlowScene dT={read * ease(t)} t={t} />;
    const measured = ran && !run.running ? dHFromReading(read, r.massG, r.mol) : null;
    symbols = measured === null ? (
      <p className="text-sm text-foreground-muted">Press “Run” and wait for the reading.</p>
    ) : (
      <WorkingLines
        lines={[
          { text: `ΔT read: ${m(read)} °C; m = ${r.massG.toFixed(1)} g; n = ${r.mol.toFixed(4)} mol` },
          { text: `q = m c ΔT = ${((r.massG * C_WATER * read) / 1000).toFixed(3)} kJ` },
          { text: `ΔH = −q / n = ${signed(measured)} kJ mol⁻¹`, strong: true },
          { text: `data: ${signed(r.dH)} kJ mol⁻¹ (heat lost to the room, and reading error)`, muted: true },
        ]}
      />
    );
  } else {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        {cup(NEUT.deltaT, 1, "HCl + NaOH", "sm")}
        {cup(COLD.deltaT, 1, "NH₄NO₃", "sm", "#e0f2fe")}
      </div>
    );
    seeSub = "Exothermic and endothermic";
    particles = <LevelDiagram reactants="NH₄NO₃(s) + water" products="NH₄⁺(aq) + NO₃⁻(aq)" dH={SOLUTION_KJ.NH4NO3} />;
    particlesSub = "Products higher: heat taken in";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "q = m c ΔT" }, { text: "ΔH = −q / n (per mole of reaction)", strong: true }, { text: "ΔH < 0: surroundings warm · ΔH > 0: they cool" }, { text: "strong acid + strong base ≈ −57 kJ mol⁻¹" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const runBench = () => {
    setSeed((x) => x + 1);
    setRan(true);
    run.start();
    pulse();
  };
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setRan(false);
  };

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two polystyrene cups, a lid, a stirrer and a thermometer: a coffee-cup calorimeter. Everything starts at {ROOM_C.toFixed(1)} °C. Try all four.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trial">
            {TRIALS.map((x) => (
              <button
                key={x.id}
                type="button"
                disabled={run.running}
                aria-pressed={trial === x.id}
                onClick={() => {
                  setTrial(x.id);
                  setTried((s) => new Set(s).add(x.id));
                  run.start();
                  pulse();
                }}
                className={pill(trial === x.id)}
              >
                {x.label}
                {tried.has(x.id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {tried.size === TRIALS.length && !run.running && (
            <LevelLines
              levels={{
                see: "Neutralising and dissolving NaOH or CaCl₂ warm the water; dissolving NH₄NO₃ cools it.",
                particles: "The reaction (the system) gives heat to the water around it (the surroundings), or takes heat from it.",
                symbols: "The thermometer measures the surroundings. From its change, we can work out the reaction's ΔH.",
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
          prompt={<p>From a thermometer reading to an enthalpy change: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Calorimetry">
            <ul className="list-disc space-y-1 pl-5">
              <li>Heat taken in by the solution: q = m c ΔT (c of water 4.18 J g⁻¹ K⁻¹; dilute solutions treated as water).</li>
              <li>The reaction loses what the solution gains: ΔH = −q / n, per mole of the reaction as written. At constant pressure q_p = ΔH.</li>
              <li>Exothermic (ΔH &lt; 0): the surroundings warm. Endothermic (ΔH &gt; 0): they cool.</li>
              <li>ΔT depends on the amounts and the mass heated; ΔH per mole doesn&apos;t. Strong acid + strong base: always about −57 kJ mol⁻¹.</li>
              <li>A real cup leaks some heat, so measured |ΔH| comes out a little small.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-xs text-foreground-muted">A Class XII practical (thermochemistry), hosted here.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["neutralise", "Neutralisation"],
                ["dissolve", "Enthalpy of solution"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={kind === id} onClick={() => change(setKind)(id)} className={pill(kind === id)}>
                {l}
              </button>
            ))}
          </div>
          {kind === "neutralise" ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Acid</span>
                <select id="cal-acid" value={acid} onChange={(e) => change(setAcid)(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                  {ACIDS.map((a) => (
                    <option key={a} value={a}>
                      {formatFormula(a)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Base</span>
                <select id="cal-base" value={base} onChange={(e) => change(setBase)(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                  {BASES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-2 flex items-center gap-2">
                <span className="w-24 text-foreground-muted">Each, mL</span>
                <input type="range" min={25} max={100} step={25} value={vol} onChange={(e) => change(setVol)(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Volume of each solution, mL" />
                <span className="w-10 text-right font-mono">{vol}</span>
              </label>
              <label className="col-span-2 flex items-center gap-2">
                <span className="w-24 text-foreground-muted">Conc., M</span>
                <input type="range" min={0.5} max={2} step={0.5} value={conc} onChange={(e) => change(setConc)(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Concentration, mol per litre" />
                <span className="w-10 text-right font-mono">{conc.toFixed(1)}</span>
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Solid</span>
                <select id="cal-salt" value={salt} onChange={(e) => change(setSalt)(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                  {SALTS.map((x) => (
                    <option key={x} value={x}>
                      {formatFormula(x)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-24 text-foreground-muted">Mass, g</span>
                <input type="range" min={1} max={20} step={1} value={grams} onChange={(e) => change(setGrams)(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Mass of solid, g" />
                <span className="w-10 text-right font-mono">{grams}</span>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-24 text-foreground-muted">Water, g</span>
                <input type="range" min={50} max={200} step={25} value={water} onChange={(e) => change(setWater)(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Mass of water, g" />
                <span className="w-10 text-right font-mono">{water}</span>
              </label>
            </div>
          )}
          <button type="button" disabled={run.running} onClick={runBench} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50">
            Run
          </button>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.3" }]}
      title="Measuring heat: calorimetry"
      chips={[{ label: "Syllabus · Unit 5: “heat capacity and specific heat, measurement of ΔU and ΔH”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "q = m c ΔT" }}
      pulseKey={pulseKey}
    />
  );
}
