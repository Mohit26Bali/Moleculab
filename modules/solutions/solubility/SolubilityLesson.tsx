"use client";

import { sci } from "@/lib/formatScientific";
import { useEffect, useState } from "react";
import { HENRY_KBAR } from "@/chem-data/solutions";
import { henryMoles } from "@/chem-engine/solutions/composition";
import { molarMass } from "@/chem-engine/basic-concepts/formula";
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
import { CHECK_QUESTIONS, EX14, EX14_DOUBLE, KH, KNO3_DH, LESSON_STEPS, O2_20C, O2_30C, O2_MG, kno3At } from "./lessonScript";
import { GasPiston, HenryLines, Pond, SolubilityCurve, TubeRack } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "saturate" | "soda";

const f = (x: number, d = 1) => x.toFixed(d);
const BENCH_GASES = HENRY_KBAR.filter((h) => h.formula !== "HCHO" && h.formula !== "CH4" && h.formula !== "C2H3Cl");

/** Class XII lesson 1.2: solubility of solids and gases in liquids (Henry's law). */
export function SolubilityLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("saturate");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [frame, setFrame] = useState(0);
  const [benchGas, setBenchGas] = useState(2);
  const [benchP, setBenchP] = useState(1);
  const [benchT, setBenchT] = useState(20);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const start = performance.now();
    let id = 0;
    const loop = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / round.runMs));
      setProgress(t);
      setFrame((x) => x + 1);
      if (t < 1) id = requestAnimationFrame(loop);
      else setStage("done");
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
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
    setObs("saturate");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const gas = BENCH_GASES[benchGas];
  const benchRows = BENCH_GASES.filter((h) => h.formula === gas.formula);
  const benchKH = benchRows.length > 1 ? (benchT >= 25 ? benchRows[1] : benchRows[0]) : benchRows[0];
  const benchSol = henryMoles(benchP, benchKH.kbar);
  const benchMg = benchSol.exact * molarMass(gas.formula) * 1000;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "In and out of solution";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "saturate") {
      see = <SolubilityCurve marks={t > 0.5 ? [20] : []} />;
      seeSub = "Stir KNO₃ into 100 g of water at 20 °C until crystals stay";
      particles = <p className="text-sm">Crystals keep dissolving, and dissolved ions keep landing back on the crystals. {t >= 1 ? "Once the two rates match, the amount dissolved stops changing: the solution is saturated." : "…"}</p>;
      particlesTitle = "A dynamic balance";
      symbols = <WorkingLines lines={[{ text: "solute + solvent ⇌ solution (NCERT eq. 1.10)" }, ...(t >= 1 ? [{ text: `saturated at 20 °C: about ${f(kno3At(20))} g KNO₃ per 100 g water`, strong: true }, { text: "solubility = the concentration of a saturated solution", muted: true }] : [])]} />;
    } else {
      see = (
        <div className="grid w-full grid-cols-2 gap-1">
          <GasPiston p={1} dissolved={Math.round(12 * t)} frame={run.running ? Math.round(run.t * 200) : 0} label="cold" />
          <GasPiston p={1} dissolved={Math.round(9 * t)} frame={run.running ? Math.round(run.t * 200) : 0} label="warm" />
        </div>
      );
      seeSub = "CO₂ over cold and warm water, same pressure";
      particles = <p className="text-sm">Gas molecules hit the surface and some enter; dissolved ones escape. {t >= 1 ? "The cold water ends up holding more gas: a warm soda goes flat faster." : "…"}</p>;
      symbols = <WorkingLines lines={[{ text: "gas + water ⇌ dissolved gas" }, ...(t >= 1 ? [{ text: "more pressure → more dissolved; warmer → less", strong: true }] : [])]} />;
    }
  } else if (round?.id === "like") {
    see = <TubeRack t={acted ? prog : 0} />;
    seeSub = "Salt and naphthalene, in water and in benzene";
    particles = <p className="text-sm">{done ? "Water molecules cluster round Na⁺ (O end in) and Cl⁻ (H end in). Naphthalene and benzene are both flat, non-polar rings: they mix freely." : "Polar water, non-polar benzene: who pairs with whom?"}</p>;
    particlesTitle = "Matching attractions";
    symbols = <WorkingLines lines={[{ text: "NaCl: ionic → dissolves in polar water" }, { text: "C₁₀H₈ (naphthalene): non-polar → dissolves in benzene" }, ...(done ? [{ text: "like dissolves like", strong: true }] : [])]} />;
  } else if (round?.id === "hot") {
    const T = acted ? 20 + 40 * prog : 20;
    see = <SolubilityCurve T={T} marks={[20]} />;
    seeSub = acted ? `Heating to ${f(T, 0)} °C` : "Saturated at 20 °C";
    particles = <p className="text-sm">Dissolving KNO₃ takes in heat. Supplying heat pushes the balance towards dissolving{done ? `: ${f(kno3At(60), 0)} g per 100 g water at 60 °C, ${f(kno3At(60) / kno3At(20), 1)} times as much as at 20 °C.` : "…"}</p>;
    particlesTitle = "Le Chatelier at work";
    symbols = <WorkingLines lines={[{ text: `KNO₃(s) ⇌ K⁺(aq) + NO₃⁻(aq), ΔsolH = +${KNO3_DH} kJ mol⁻¹` }, { text: `at ${f(T, 0)} °C: ${f(kno3At(T), 0)} g per 100 g water`, strong: done }]} />;
  } else if (round?.id === "pressure") {
    const p = acted ? 1 + Math.min(1, prog * 2.5) : 1;
    const settle = acted ? Math.min(1, Math.max(0, (prog - 0.3) / 0.6)) : 0;
    const dots = Math.round(12 + 12 * settle);
    see = <GasPiston p={p} dissolved={dots} frame={frame} label={`${f(0.987 * p, 3)} bar`} />;
    seeSub = acted ? "Piston pushed: pressure doubled" : "N₂ over water at 293 K, 0.987 bar";
    particles = <HenryLines lines={[{ label: "N₂, 293 K", kbar: KH.N2_293, colour: "#93c5fd" }]} point={{ p: 0.987 * (done ? 2 : 1), kbar: KH.N2_293 }} />;
    particlesTitle = "Henry's law";
    particlesSub = "p against x: a straight line through zero";
    symbols = (
      <WorkingLines
        lines={[
          { text: `x = p ÷ K_H = 0.987 ÷ ${KH.N2_293 * 1000} = ${sci(EX14.x, 3)}` },
          { text: `n ≈ x × 55.5 mol = ${f(EX14.approx * 1000, 3)} mmol per litre` },
          ...(done ? [{ text: `at ${f(2 * 0.987, 3)} bar: ${f(EX14_DOUBLE.approx * 1000, 3)} mmol per litre`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "pond") {
    const T = acted ? 20 + 10 * prog : 20;
    const kbar = KH.O2_293 + (KH.O2_303 - KH.O2_293) * ((T - 20) / 10);
    const mg = O2_MG(kbar);
    see = <Pond T={T} o2mg={mg} />;
    seeSub = acted ? "The afternoon sun warms it" : "Morning, 20 °C";
    particles = <HenryLines lines={[{ label: "O₂ 293 K", kbar: KH.O2_293, colour: "#93c5fd" }, { label: "O₂ 303 K", kbar: KH.O2_303, colour: "#f97316" }]} />;
    particlesTitle = "Henry's law at two temperatures";
    particlesSub = "Steeper line: less gas for the same pressure";
    symbols = <WorkingLines lines={[{ text: `K_H(O₂): ${KH.O2_293} kbar at 293 K, ${KH.O2_303} kbar at 303 K` }, { text: `dissolved O₂: ${f(mg)} mg L⁻¹`, strong: done }, ...(done ? [{ text: `${f(O2_20C)} → ${f(O2_30C)} mg L⁻¹` }] : [])]} />;
  } else if (step.kind === "explore") {
    see = <GasPiston p={Math.max(0.5, benchP)} dissolved={Math.min(60, Math.round((benchSol.exact / henryMoles(1, KH.N2_293).exact) * 12))} frame={0} label={`${f(benchP, 2)} bar ${formatFormula(gas.formula)}`} />;
    seeSub = `${gas.gas} over water`;
    particles = (
      <div className="grid w-full gap-2">
        <HenryLines lines={[{ label: `${formatFormula(gas.formula)}, ${benchKH.T} K`, kbar: benchKH.kbar, colour: "#fbbf24" }, ...(benchKH.kbar === KH.N2_293 ? [] : [{ label: "N₂, 293 K", kbar: KH.N2_293, colour: "#93c5fd" }])]} point={{ p: benchP, kbar: benchKH.kbar }} />
        <SolubilityCurve T={benchT} />
      </div>
    );
    particlesTitle = "Henry's law, and KNO₃";
    symbols = (
      <WorkingLines
        lines={[
          { text: `K_H(${formatFormula(gas.formula)}, ${benchKH.T} K) = ${benchKH.kbar} kbar (NCERT Table 1.2)` },
          { text: `x = ${sci(benchSol.x, 3)}` },
          { text: `${f(benchSol.exact * 1000, 3)} mmol L⁻¹ = ${f(benchMg, 1)} mg L⁻¹`, strong: true },
          ...(benchRows.length === 1 ? [{ text: `NCERT gives ${formatFormula(gas.formula)} only at ${benchKH.T} K`, muted: true }] : []),
          { text: `KNO₃ at ${benchT} °C: ${f(kno3At(benchT), 0)} g per 100 g water (data-book table)` },
        ]}
      />
    );
  } else {
    see = <TubeRack t={1} />;
    seeSub = "Like dissolves like";
    particles = <HenryLines lines={[{ label: "O₂ 293 K", kbar: KH.O2_293, colour: "#93c5fd" }, { label: "O₂ 303 K", kbar: KH.O2_303, colour: "#f97316" }]} />;
    particlesTitle = "Henry's law";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "solids: like dissolves like; T by the sign of ΔsolH; pressure: no effect", strong: true }, { text: "gases: p = K_H x; less soluble when warm" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>How much will dissolve? Two kitchen experiments: one with a solid, one with a gas.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["saturate", "Stir in saltpetre (KNO₃) until it stops"],
                ["soda", "Cold soda and warm soda"],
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
                see: "Past a point, extra crystals sit undissolved at the bottom. The warm soda holds less gas than the cold one.",
                particles: "In both, particles leave the solution and return to it; the amount dissolved stops changing when the rates match.",
                symbols: "Solubility is the amount in a saturated solution, at a stated temperature (and, for a gas, pressure).",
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
          prompt={<p>What decides how much of a solid, or a gas, will dissolve?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Solubility">
            <ul className="list-disc space-y-1 pl-5">
              <li>A saturated solution is in dynamic equilibrium with undissolved solute; its concentration is the solubility, at that temperature and pressure.</li>
              <li>Solids: like dissolves like (polar in polar, non-polar in non-polar). Temperature acts through Le Chatelier: if ΔsolH &gt; 0 more dissolves when hot, if ΔsolH &lt; 0 less. Pressure has no significant effect.</li>
              <li>Gases: Henry&apos;s law, p = K_H x. The mole fraction dissolved is proportional to the gas&apos;s partial pressure; a larger K_H means a less soluble gas.</li>
              <li>Gases dissolve exothermically, so they are less soluble when warm (K_H rises with T). Uses and dangers: soda bottling, the bends, anoxia at altitude, fish in warm water.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Any gas from NCERT Table 1.2, at any pressure; and KNO₃ at any temperature.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gas">
            {BENCH_GASES.filter((g, i, a) => a.findIndex((x) => x.formula === g.formula) === i).map((g) => {
              const i = BENCH_GASES.indexOf(g);
              return (
                <button key={g.formula} type="button" aria-pressed={gas.formula === g.formula} onClick={() => setBenchGas(i)} className={pill(gas.formula === g.formula)}>
                  {formatFormula(g.formula)}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2">
            <span className="w-28 text-foreground-muted">Pressure, bar</span>
            <input type="range" min={0} max={4} step={0.05} value={benchP} onChange={(e) => setBenchP(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Partial pressure of the gas, bar" />
            <span className="w-12 text-right font-mono">{f(benchP, 2)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-28 text-foreground-muted">Water, °C</span>
            <input type="range" min={0} max={100} step={1} value={benchT} onChange={(e) => setBenchT(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Water temperature, degrees Celsius" />
            <span className="w-12 text-right font-mono">{benchT}</span>
          </label>
          <p className="text-xs text-foreground-muted">For N₂ and O₂ the gas uses NCERT&apos;s 293 K or 303 K constant (whichever is nearer); the other gases have only one temperature in the table.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XII" }, { label: "Unit 1 Solutions" }, { label: "1.2" }]}
      title="How much will dissolve?"
      chips={[{ label: "Syllabus · Unit 1: “solubility of gases in liquids”" }, { label: "NCERT Class XII · Ch. 1 · 1.3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Henry's law and solubility" }}
      pulseKey={pulseKey}
    />
  );
}
