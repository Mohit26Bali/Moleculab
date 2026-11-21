"use client";

import { useEffect, useState } from "react";
import { KW_298, KW_310, SOLUTIONS, solution } from "@/chem-data/acidBase";
import { mixtureOf, naiveStrongAcidPH, solvePH, universalIndicator } from "@/chem-engine/equilibrium/acidBase";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, DILUTION, ETH, ETH_ALPHA, HCL, HOUSEHOLD, LESSON_STEPS, NAOH, NEUTRAL_310, fizz } from "./lessonScript";
import { DilutionChart, IndicatorBeaker, IonGrid, KwBars, MgTubes, PHScale } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "rainbow" | "magnesium";

const LOG_STEPS = [0.1, 0.01, 0.001];
const minus = (s: string) => s.replace(/-/g, "−");

/** The two magnesium tubes at time t (0–1). */
function mgTubes(t: number) {
  return [
    { label: "0.10 M HCl", sub: `pH ${HCL.pH.toFixed(2)}`, rate: t > 0 ? fizz(HCL.H) : 0, ribbon: 1 - 0.55 * t * fizz(HCL.H) },
    { label: "0.10 M CH₃COOH", sub: `pH ${ETH.pH.toFixed(2)}`, rate: t > 0 ? fizz(ETH.H) : 0, ribbon: 1 - 0.55 * t * fizz(ETH.H) },
  ];
}

/** Lesson 6.6 — Acids, bases and pH. */
export function PHLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("rainbow");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [solA, setSolA] = useState("CH3COOH");
  const [logA, setLogA] = useState(-1);
  const [solB, setSolB] = useState("none");
  const [logB, setLogB] = useState(-1);
  const [warm, setWarm] = useState(false);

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
    setObs("rainbow");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const householdTubes = (t: number) =>
    HOUSEHOLD.map((h, i) => ({ label: h.label.replace("household ", ""), sub: t > (i + 1) / 7 ? universalIndicator(h.pH).name : undefined, water: t > (i + 1) / 7 ? universalIndicator(h.pH).colour : null }));
  const mgLines = (t: number) => [
    { text: `0.10 M HCl: [H₃O⁺] = ${sci(HCL.H, 2)} M, pH ${HCL.pH.toFixed(2)}` },
    { text: `0.10 M CH₃COOH: [H₃O⁺] = ${sci(ETH.H, 2)} M, pH ${ETH.pH.toFixed(2)}` },
    ...(t >= 1 ? [{ text: `ethanoic acid ionised: ${(ETH_ALPHA * 100).toFixed(1)} %`, strong: true }] : []),
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Inside the solution";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "rainbow") {
      see = <TestTubes tubes={householdTubes(t)} cols={6} caption="Universal indicator added to each" />;
      seeSub = "Six household liquids";
      const shown = HOUSEHOLD.filter((_, i) => t > (i + 1) / 7);
      particles = <PHScale markers={shown.map((h) => ({ label: h.label.replace("household ", ""), pH: h.pH }))} />;
      particlesSub = "Where each sits on the pH scale";
      particlesTitle = "The pH scale";
      symbols = <WorkingLines lines={shown.length ? shown.map((h) => ({ text: `${h.label}: pH ≈ ${h.pH.toFixed(1)} (${universalIndicator(h.pH).name})` })) : [{ text: "Add the indicator." }]} />;
    } else {
      see = <MgTubes tubes={mgTubes(t)} t={run.running ? run.t * 4 : t} />;
      seeSub = "Magnesium ribbon in two acids, both 0.10 M";
      particles = t >= 1 ? <IonGrid groups={[{ label: "HCl", ionised: 1 }, { label: "CH₃COOH", ionised: ETH_ALPHA }]} /> : <p className="text-sm text-foreground-muted">Watch both tubes.</p>;
      particlesSub = "100 molecules of each";
      symbols = <WorkingLines lines={t >= 1 ? mgLines(1) : [{ text: "Mg + 2H₃O⁺ → Mg²⁺ + H₂ + 2H₂O" }]} />;
    }
  } else if (round?.id === "strong") {
    see = <MgTubes tubes={mgTubes(prog)} t={prog * 4} />;
    seeSub = "Magnesium ribbon in two acids, both 0.10 M";
    particles = done ? <IonGrid groups={[{ label: "HCl", ionised: 1 }, { label: "CH₃COOH", ionised: ETH_ALPHA }]} /> : <p className="text-sm text-foreground-muted">{acted ? "Counting the ions…" : "Make your prediction, then drop in the magnesium."}</p>;
    particlesSub = "100 molecules of each, dissolved in water";
    symbols = <WorkingLines lines={acted ? mgLines(prog) : [{ text: "HCl + H₂O → H₃O⁺ + Cl⁻" }, { text: "CH₃COOH + H₂O ⇌ H₃O⁺ + CH₃COO⁻" }]} />;
  } else if (round?.id === "log") {
    const k = acted ? Math.min(2, Math.floor(prog * 3)) : 0;
    const C = LOG_STEPS[k];
    const p = naiveStrongAcidPH(C);
    see = <IndicatorBeaker pH={p} label={`${C} M HCl`} />;
    seeSub = acted ? `Diluted ${k === 0 ? "—" : k === 1 ? "tenfold" : "a hundredfold"}` : "0.1 M HCl";
    particles = <PHScale pointer={p} markers={LOG_STEPS.slice(0, k + 1).map((c) => ({ label: `${c} M`, pH: naiveStrongAcidPH(c) }))} />;
    particlesSub = "Each tenfold step is one unit";
    particlesTitle = "The pH scale";
    symbols = <WorkingLines lines={LOG_STEPS.slice(0, k + 1).map((c, i) => ({ text: `[H₃O⁺] = ${c} M → pH = −log(${c}) = ${naiveStrongAcidPH(c).toFixed(0)}`, strong: i === k }))} />;
  } else if (round?.id === "dilute") {
    const k = acted ? Math.min(DILUTION.length - 1, Math.floor(prog * DILUTION.length)) : 0;
    const d = DILUTION[k];
    see = <IndicatorBeaker pH={d.exact} label={`${sci(d.C, 0)} M HCl`} />;
    seeSub = acted ? `Diluted ${k} time${k === 1 ? "" : "s"}` : "0.1 M HCl";
    particles = <DilutionChart points={DILUTION} upTo={k} />;
    particlesSub = "The exact pH against the shortcut";
    particlesTitle = "pH as it dilutes";
    symbols = (
      <WorkingLines
        lines={[
          { text: `C = ${sci(d.C, 1)} M: shortcut −log C = ${d.naive.toFixed(2)}` },
          { text: `exact (water counted): pH ${d.exact.toFixed(2)}`, strong: true },
          ...(done ? [{ text: "[H₃O⁺] = C + Kw/[H₃O⁺]: never below 10⁻⁷, so pH never above 7" }] : []),
        ]}
      />
    );
  } else if (round?.id === "kw") {
    const r = acted ? NAOH : solvePH({});
    see = <IndicatorBeaker pH={r.pH} label={acted ? "0.010 M NaOH" : "pure water"} />;
    seeSub = acted ? "0.010 M NaOH" : "Pure water first";
    particles = <KwBars pH={r.pH} pOH={r.pOH} />;
    particlesSub = "They always add up to 14 at 298 K";
    particlesTitle = "pH and pOH";
    symbols = (
      <WorkingLines
        lines={[
          { text: `[OH⁻] = ${sci(r.OH, 1)} M, [H₃O⁺] = ${sci(r.H, 1)} M` },
          { text: `Kw = [H₃O⁺][OH⁻] = ${sci(r.H * r.OH, 1)}` },
          { text: `pH ${r.pH.toFixed(2)} + pOH ${r.pOH.toFixed(2)} = 14.00`, strong: true },
          ...(done ? [{ text: `at 310 K: Kw ≈ 2.4 × 10⁻¹⁴, neutral pH ≈ ${NEUTRAL_310.toFixed(2)}` }] : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    const Kw = warm ? KW_310 : KW_298;
    const CA = 10 ** logA;
    const CB = 10 ** logB;
    const mixed = solB !== "none";
    const parts = mixed ? [{ id: solA, C: CA / 2 }, { id: solB, C: CB / 2 }] : [{ id: solA, C: CA }];
    const m = mixtureOf(parts, Kw);
    const r = solvePH(m);
    const sA = solution(solA);
    const name = mixed ? "the mixture" : `${sci(CA, 1)} M ${sA.formula}`;
    see = <IndicatorBeaker pH={r.pH} label={name} />;
    seeSub = mixed ? "Equal volumes mixed (each concentration halves)" : `${sA.label}, ${warm ? "310" : "298"} K`;
    particles = (
      <div className="grid w-full gap-1">
        <PHScale pointer={r.pH} />
        <KwBars pH={r.pH} pOH={r.pOH} />
      </div>
    );
    particlesSub = `pKw = ${(-Math.log10(Kw)).toFixed(2)} at ${warm ? 310 : 298} K`;
    particlesTitle = "pH and pOH";
    const single = !mixed && (sA.kind === "weakAcid" || sA.kind === "weakBase");
    symbols = (
      <WorkingLines
        lines={[
          ...parts.map((p) => ({ text: `${solution(p.id).formula}: ${sci(p.C, 2)} M` })),
          { text: `[H₃O⁺] = ${sci(r.H, 2)} M · [OH⁻] = ${sci(r.OH, 2)} M` },
          { text: minus(`pH ${r.pH.toFixed(2)} · pOH ${r.pOH.toFixed(2)}`), strong: true },
          ...(single ? [{ text: `ionised: ${((r.ionised[0] / CA) * 100).toPrecision(3)} %` }] : []),
          ...(!mixed && sA.kind === "strongAcid" ? [{ text: minus(`shortcut −log C = ${naiveStrongAcidPH(CA).toFixed(2)}`), muted: true }] : []),
        ]}
      />
    );
  } else {
    see = <PHScale markers={HOUSEHOLD.map((h) => ({ label: h.label.replace("household ", ""), pH: h.pH }))} />;
    seeSub = "The household rainbow";
    particles = <IonGrid groups={[{ label: "HCl (strong)", ionised: 1 }, { label: "CH₃COOH (weak)", ionised: ETH_ALPHA }]} />;
    particlesSub = "Strong against weak, both 0.10 M";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "pH = −log[H₃O⁺] · pOH = −log[OH⁻]", strong: true }, { text: "Kw = [H₃O⁺][OH⁻] = 1.0 × 10⁻¹⁴ (298 K)" }, { text: "pH + pOH = 14 (298 K)" }, { text: "acid: H⁺ donor · base: H⁺ acceptor (Brønsted–Lowry)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two quick experiments from the kitchen and the lab bench.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["rainbow", "Indicator in six liquids"],
                ["magnesium", "Magnesium in two acids"],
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
                see: "A rainbow from red (lemon juice) to violet (ammonia). Magnesium fizzes hard in HCl and barely in ethanoic acid at the same concentration.",
                particles: "Acidity depends on how many H₃O⁺ ions are in the solution, not just how much acid was added.",
                symbols: "pH puts a number on it, on a log scale.",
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
          prompt={<p>What is an acid, what makes one strong, and how does pH measure it?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Three definitions">
            <ul className="list-disc space-y-1 pl-5">
              <li>Arrhenius: an acid gives H⁺ (as H₃O⁺) in water; a base gives OH⁻.</li>
              <li>Brønsted–Lowry: an acid is an H⁺ donor, a base an H⁺ acceptor. An acid and the base it becomes form a conjugate pair (CH₃COOH/CH₃COO⁻, NH₄⁺/NH₃, H₃O⁺/H₂O). Water can act as either.</li>
              <li>Lewis: a base gives an electron pair, an acid accepts one (BF₃, AlCl₃, metal ions), so not every acid has an H.</li>
            </ul>
          </Principle>
          <Principle label="Strength and pH">
            <ul className="list-disc space-y-1 pl-5">
              <li>Strong acids and bases (HCl, HNO₃, H₂SO₄, NaOH, KOH) ionise completely; weak ones (CH₃COOH, NH₃) set up an equilibrium with only a small fraction ionised. Strong is not the same as concentrated.</li>
              <li>pH = −log[H₃O⁺]: one unit for each factor of 10. pOH = −log[OH⁻].</li>
              <li>Kw = [H₃O⁺][OH⁻] = 1.0 × 10⁻¹⁴ at 298 K, so pH + pOH = 14. Kw rises with temperature, so neutral is pH 7 only at 298 K.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">The pH meter for any solution, or equal volumes of two mixed. Activities are taken as concentrations.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Solution</span>
            <select value={solA} onChange={(e) => setSolA(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="First solution">
              {SOLUTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.formula} ({s.label})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">log C</span>
            <input type="range" min={-8} max={0} step={0.5} value={logA} onChange={(e) => setLogA(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="First concentration, log of mol per litre" />
            <span className="w-20 text-right font-mono">{sci(10 ** logA, 1)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Mix with</span>
            <select value={solB} onChange={(e) => setSolB(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Second solution">
              <option value="none">nothing</option>
              {SOLUTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.formula} ({s.label})
                </option>
              ))}
            </select>
          </label>
          {solB !== "none" && (
            <label className="flex items-center gap-2">
              <span className="w-24 text-foreground-muted">log C</span>
              <input type="range" min={-8} max={0} step={0.5} value={logB} onChange={(e) => setLogB(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Second concentration, log of mol per litre" />
              <span className="w-20 text-right font-mono">{sci(10 ** logB, 1)}</span>
            </label>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={warm} onChange={(e) => setWarm(e.target.checked)} />
            <span>At 310 K (body temperature, Kw ≈ 2.4 × 10⁻¹⁴)</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.6" }]}
      title="Acids, bases and pH"
      chips={[{ label: "Syllabus · Unit 6: “ionic equilibrium, ionisation of acids and bases, strong and weak electrolytes, concept of pH”" }, { label: "NCERT Class XI · Ch. 6" }, { label: "Practical C.1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "pH = −log[H₃O⁺]" }}
      pulseKey={pulseKey}
    />
  );
}
