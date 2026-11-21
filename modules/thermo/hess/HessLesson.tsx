"use client";

import { useEffect, useState } from "react";
import { COMBUSTION_KJ, SOLUTION_KJ, species } from "@/chem-data/thermo";
import { combine, dHFromFormation, matches, parseThermo, solveHess, type Given } from "@/chem-engine/thermo/hess";
import { FORMATION_REACTIONS, HESS_PROBLEMS, hessProblem } from "@/chem-engine/thermo/hessProblems";
import { Calorimeter, LevelDiagram } from "@/components/chem/Calorimeter";
import { EnthalpyStairs, HessTriangle } from "@/components/chem/HessCycle";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { kJ, multiplierLabel, prettyCoef, prettyEquation, prettySpecies } from "@/lib/thermoFormat";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { ANHYDROUS, CH4, CH4_DH, CH4_KS, CHECK_QUESTIONS, CO_DH, HYDRATE, HYDRATION_DH, LESSON_STEPS, OBSERVE, THERMITE, THERMITE_DH, type ObserveId } from "./lessonScript";
import { HessWorkbench, HydrateScene, ThermiteScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "solver" | "calc";

const ROOM = 25;
const MULTIPLIERS = [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3];
const ease = (t: number) => 1 - (1 - Math.min(1, t / 0.7)) ** 2;

/** The workbench rows for a set of givens and multipliers. */
function workbench(givens: Given[], ks: number[], targetText: string, target: Parameters<typeof matches>[1]) {
  const c = combine(givens, ks);
  const reached = matches(c.vector, target);
  return {
    rows: givens.map((g, i) => ({ k: ks[i], label: multiplierLabel(ks[i]), eq: prettyEquation(g.eq), dH: `${kJ(g.dH)}${ks[i] && ks[i] !== 1 ? ` → ${kJ(ks[i] * g.dH)}` : ""}` })),
    sum: ks.some((k) => k !== 0) ? { eq: c.eq.reactants.length || c.eq.products.length ? prettyEquation(c.eq) : "", dH: kJ(c.dH) } : null,
    target: targetText,
    reached,
  };
}

/** Lesson 5.4 — Hess's law. */
export function HessLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObserveId>>(new Set());
  const [obs, setObs] = useState<ObserveId>("anhydrous");
  const run = useRun(3500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("solver");
  const [problemId, setProblemId] = useState("ethanol");
  const [ks, setKs] = useState<number[]>([0, 0, 0]);
  const [reaction, setReaction] = useState<string>(FORMATION_REACTIONS[0]);
  const [typed, setTyped] = useState("");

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
    setObs("anhydrous");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  /** Show the i-th of n parts of a round once progress passes it. */
  const upTo = (n: number) => (done ? n : acted ? Math.min(n, Math.floor(prog * n) + 1) : 0);

  const cuso4Triangle = (reveal: number) => (
    <HessTriangle
      a="CuSO₄(s) + 5H₂O"
      b="CuSO₄·5H₂O(s)"
      c="CuSO₄(aq)"
      ab={{ label: reveal >= 3 ? `${kJ(HYDRATION_DH)}` : "?", unknown: reveal < 3 }}
      ac={{ label: `dissolve: ${kJ(SOLUTION_KJ.CuSO4)}`, hidden: reveal < 1 }}
      cb={{ label: `crystallise: ${kJ(-SOLUTION_KJ["CuSO4·5H2O"])}`, hidden: reveal < 2 }}
      caption="Crystallising is the reverse of dissolving the blue crystals"
    />
  );
  const coStairs = (shown: number, solved: boolean) => (
    <EnthalpyStairs
      levels={[
        { id: "c", label: "C + O₂", value: 0, col: 0 },
        { id: "co", label: "CO + ½O₂", value: CO_DH, col: 1 },
        { id: "co2", label: "CO₂", value: COMBUSTION_KJ["C(graphite)"], col: 2 },
      ]}
      arrows={[
        { from: "c", to: "co2", label: kJ(COMBUSTION_KJ["C(graphite)"]) },
        { from: "co", to: "co2", label: kJ(COMBUSTION_KJ.CO) },
        { from: "c", to: "co", label: solved ? kJ(CO_DH) : "?", unknown: !solved },
      ]}
      shown={shown}
    />
  );
  const thermiteStairs = (solved: boolean) => (
    <EnthalpyStairs
      levels={[
        { id: "el", label: "2Al + 2Fe + 1½O₂ (elements)", value: 0, col: 1 },
        { id: "r", label: "Fe₂O₃ + 2Al", value: species("Fe2O3(s)").dfH, col: 0 },
        { id: "p", label: "Al₂O₃ + 2Fe", value: species("Al2O3(s)").dfH, col: 2 },
      ]}
      arrows={[
        { from: "el", to: "r", label: kJ(species("Fe2O3(s)").dfH) },
        { from: "el", to: "p", label: kJ(species("Al2O3(s)").dfH) },
        { from: "r", to: "p", label: solved ? kJ(THERMITE_DH) : "?", unknown: !solved },
      ]}
    />
  );
  const ch4End = COMBUSTION_KJ["C(graphite)"] + 2 * COMBUSTION_KJ.H2;
  const ch4Stairs = (solved: boolean) => (
    <EnthalpyStairs
      levels={[
        { id: "el", label: "C + 2H₂ + 2O₂", value: 0, col: 0 },
        { id: "ch4", label: "CH₄ + 2O₂", value: CH4_DH, col: 1 },
        { id: "end", label: "CO₂ + 2H₂O", value: ch4End, col: 2 },
      ]}
      arrows={[
        { from: "el", to: "end", label: kJ(ch4End) },
        { from: "ch4", to: "end", label: kJ(COMBUSTION_KJ.CH4) },
        { from: "el", to: "ch4", label: solved ? kJ(CH4_DH) : "?", unknown: !solved },
      ]}
    />
  );

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "The energy accounts";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "anhydrous" || obs === "hydrate") {
      const r = obs === "anhydrous" ? ANHYDROUS : HYDRATE;
      see = <Calorimeter temp={ROOM + r.deltaT * ease(t)} startTemp={ROOM} label={obs === "anhydrous" ? "7.98 g CuSO₄ (0.050 mol) in 100 g water" : "12.48 g CuSO₄·5H₂O (0.050 mol) in 100 g water"} liquid="#3b82f6" />;
      particles = <LevelDiagram reactants={obs === "anhydrous" ? "CuSO₄(s)" : "CuSO₄·5H₂O(s)"} products="CuSO₄(aq)" dH={obs === "anhydrous" ? SOLUTION_KJ.CuSO4 : SOLUTION_KJ["CuSO4·5H2O"]} />;
    } else if (obs === "water") {
      see = <HydrateScene t={t} />;
      particles = <p className="text-sm">The white powder turns blue and hot, but in a dish, in seconds, with steam escaping: no clean way to put it in a calorimeter.</p>;
      particlesSub = "Can we measure this?";
    } else {
      see = <ThermiteScene t={t} />;
      particles = <p className="text-sm">No calorimeter survives 2500 °C. Yet tables list ΔH for this reaction.</p>;
      particlesSub = "Can we measure this?";
    }
    seeSub = OBSERVE.find((o) => o.id === obs)!.label;
    symbols = seen.size ? (
      <WorkingLines
        lines={[
          ...(seen.has("anhydrous") ? [{ text: `white CuSO₄ dissolving: ΔT ${kJ(ANHYDROUS.deltaT)} °C` }] : []),
          ...(seen.has("hydrate") ? [{ text: `blue CuSO₄·5H₂O dissolving: ΔT ${kJ(HYDRATE.deltaT)} °C` }] : []),
          ...(seen.has("water") ? [{ text: "water on white CuSO₄: hot, but not measurable cleanly" }] : []),
          ...(seen.has("thermite") ? [{ text: "thermite: white-hot, far too violent to measure" }] : []),
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Try each.</p>
    );
  } else if (round?.id === "cuso4") {
    see = cuso4Triangle(upTo(3));
    seeSub = "A Hess cycle";
    particles = (
      <div className="flex flex-wrap justify-center gap-2">
        <Calorimeter temp={ROOM + ANHYDROUS.deltaT} startTemp={ROOM} label="white" size="sm" liquid="#3b82f6" />
        <Calorimeter temp={ROOM + HYDRATE.deltaT} startTemp={ROOM} label="blue" size="sm" liquid="#3b82f6" />
      </div>
    );
    particlesSub = "The two measurements";
    symbols = <WorkingLines lines={[{ text: `direct: ${kJ(SOLUTION_KJ.CuSO4)} = ΔH(hydrate) + ${kJ(SOLUTION_KJ["CuSO4·5H2O"])}` }, ...(done ? [{ text: `ΔH(hydrate) = ${kJ(HYDRATION_DH)} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "co") {
    see = coStairs(upTo(3), done);
    seeSub = "An enthalpy staircase";
    particles = <HessTriangle a="C + O₂" b="CO₂" c="CO + ½O₂" ab={{ label: kJ(COMBUSTION_KJ["C(graphite)"]) }} ac={{ label: done ? kJ(CO_DH) : "?", unknown: !done }} cb={{ label: kJ(COMBUSTION_KJ.CO) }} />;
    particlesSub = "The same, as a cycle";
    symbols = <WorkingLines lines={[{ text: `C + O₂ → CO₂  ${kJ(COMBUSTION_KJ["C(graphite)"])}` }, { text: `CO₂ → CO + ½O₂  ${kJ(-COMBUSTION_KJ.CO)} (reversed)` }, ...(done ? [{ text: `C + ½O₂ → CO  ${kJ(CO_DH)} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "formation") {
    see = <ThermiteScene t={prog} />;
    seeSub = "Thermite: never done in a school lab";
    particles = thermiteStairs(done);
    particlesSub = "Through the elements";
    symbols = (
      <WorkingLines
        lines={[
          { text: prettyEquation(THERMITE) },
          { text: `Σ products: ${kJ(species("Al2O3(s)").dfH)} + 2(0)` },
          { text: `Σ reactants: ${kJ(species("Fe2O3(s)").dfH)} + 2(0)` },
          ...(done ? [{ text: `ΔrH° = ${kJ(THERMITE_DH)} kJ mol⁻¹`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "solver") {
    const shown = upTo(3);
    const kNow = CH4_KS.map((k, i) => (i < shown ? k : 0));
    see = <HessWorkbench {...workbench(CH4.givens, kNow, prettyEquation(CH4.target), CH4.target)} />;
    seeSub = "Flip, scale, add";
    particles = ch4Stairs(done);
    particlesSub = "The staircase";
    symbols = <WorkingLines lines={[{ text: "ΔfH°(CH₄) = ΔH₁ + 2ΔH₂ − ΔH₃" }, ...(done ? [{ text: `= −393.5 + 2(−285.8) + 890.3 = ${kJ(CH4_DH)} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "solver") {
      const p = hessProblem(problemId);
      const ksNow = p.givens.map((_, i) => ks[i] ?? 0);
      const wb = workbench(p.givens, ksNow, prettyEquation(p.target), p.target);
      see = <HessWorkbench {...wb} />;
      seeSub = p.title;
      particles = <p className="text-sm">{wb.reached ? `Reached. ΔH = ${kJ(combine(p.givens, ksNow).dH)} kJ mol⁻¹.` : "Choose a multiplier for each equation until only the target is left."} <span className="text-foreground-muted">{p.note}</span></p>;
      particlesSub = wb.reached ? "Solved" : "Your move";
      symbols = <WorkingLines lines={[{ text: `ΔH = ${p.givens.map((g, i) => (ksNow[i] ? `${ksNow[i] < 0 ? "−" : "+"}${prettyCoef(Math.abs(ksNow[i])) || ""}(${kJ(g.dH)})` : "")).filter(Boolean).join(" ") || "0"}` }, { text: `= ${kJ(combine(p.givens, ksNow).dH)} kJ mol⁻¹`, strong: wb.reached }]} />;
    } else {
      let result: { eq: string; dH: number; terms: string[] } | { error: string };
      try {
        const eq = parseThermo(typed.trim() || reaction);
        const dH = dHFromFormation(eq);
        const term = (t: { id: string; n: number }) => `${prettyCoef(t.n) || "1"}(${kJ(species(t.id).dfH)})`;
        result = { eq: prettyEquation(eq), dH, terms: [`products: ${eq.products.map(term).join(" + ")}`, `reactants: ${eq.reactants.map(term).join(" + ")}`] };
      } catch (e) {
        result = { error: (e as Error).message };
      }
      if ("error" in result) {
        see = <p className="text-sm text-amber-300">{result.error}</p>;
        particles = <p className="text-sm text-foreground-muted">Species need a state and must be in the data table, e.g. CO2(g), H2O(l), Zn^2+(aq).</p>;
        symbols = null;
      } else {
        see = <LevelDiagram reactants="reactants" products="products" dH={result.dH} />;
        particles = <p className="text-sm">{result.eq}</p>;
        symbols = <WorkingLines lines={[...result.terms.map((t) => ({ text: t })), { text: `ΔrH° = ${kJ(result.dH)} kJ mol⁻¹`, strong: true }]} />;
      }
      seeSub = "ΔrH° from enthalpies of formation";
      particlesSub = "The equation";
    }
  } else {
    see = coStairs(3, true);
    seeSub = "Any route, same total";
    particles = cuso4Triangle(3);
    particlesSub = "A cycle";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "ΔH(route 1) = ΔH(route 2)" }, { text: "ΔrH° = Σ ΔfH°(products) − Σ ΔfH°(reactants)", strong: true }, { text: "reverse: change sign · ×k: multiply ΔH by k" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Copper sulfate comes white (anhydrous) or blue (with water of crystallisation). And then there&apos;s thermite. Try all four.</p>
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
                see: "White CuSO₄ dissolves hot; blue CuSO₄·5H₂O dissolves slightly cold. Turning white into blue is hot too, but can't be measured; nor can thermite.",
                particles: "Some reactions are too fast, too messy or too violent for a calorimeter.",
                symbols: "If ΔH is the same by any route, we can reach an unmeasurable ΔH by a route we can measure.",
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
          prompt={<p>Cycles, staircases and tables: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Hess's law">
            <ul className="list-disc space-y-1 pl-5">
              <li>The enthalpy change of a reaction is the same whether it happens in one step or many (enthalpy is a state function).</li>
              <li>Reversing an equation changes the sign of ΔH; multiplying it by k multiplies ΔH by k; adding equations adds their ΔH.</li>
              <li>
                <strong>ΔrH° = Σ ΔfH°(products) − Σ ΔfH°(reactants).</strong> Elements in their standard states have ΔfH° = 0.
              </li>
              <li>So reactions we can&apos;t measure (C → CO, hydrating CuSO₄, thermite) get their ΔH from ones we can.</li>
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
                ["solver", "Hess solver"],
                ["calc", "ΔrH° calculator"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "solver" ? (
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Problem</span>
                <select
                  id="hess-problem"
                  value={problemId}
                  onChange={(e) => {
                    setProblemId(e.target.value);
                    setKs([0, 0, 0]);
                  }}
                  className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                >
                  {HESS_PROBLEMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              {hessProblem(problemId).givens.map((g, i) => (
                <label key={i} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-foreground-muted">Equation {i + 1}</span>
                  <select
                    id={`hess-k-${i}`}
                    value={ks[i] ?? 0}
                    onChange={(e) => setKs((arr) => arr.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                    className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                  >
                    {MULTIPLIERS.map((k) => (
                      <option key={k} value={k}>
                        {multiplierLabel(k)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <button
                type="button"
                onClick={() => {
                  const p = hessProblem(problemId);
                  setKs(solveHess(p.target, p.givens) ?? [0, 0, 0]);
                }}
                className={pill(false)}
              >
                Show the answer
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">Reaction</span>
                <select
                  id="hess-reaction"
                  value={reaction}
                  onChange={(e) => {
                    setReaction(e.target.value);
                    setTyped("");
                  }}
                  className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                >
                  {FORMATION_REACTIONS.map((r) => (
                    <option key={r} value={r}>
                      {prettyEquation(parseThermo(r))}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-foreground-muted">or type one (states needed)</span>
                <input id="hess-typed" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="2 H2(g) + O2(g) -> 2 H2O(l)" className="rounded border border-panel-border bg-background px-2 py-1 font-mono text-xs" aria-label="Equation to evaluate" />
              </label>
              <p className="text-xs text-foreground-muted">In the table: {["CO2(g)", "H2O(l)", "CH4(g)", "NH3(g)", "CaCO3(s)", "C2H4(g)", "SO3(g)", "Zn^2+(aq)"].map(prettySpecies).join(", ")}…</p>
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.4" }]}
      title="Hess's law"
      chips={[{ label: "Syllabus · Unit 5: “Hess's law of constant heat summation, enthalpy of formation”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the energy goes" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Adding up ΔH" }}
      pulseKey={pulseKey}
    />
  );
}
