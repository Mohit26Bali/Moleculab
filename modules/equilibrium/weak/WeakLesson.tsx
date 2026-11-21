"use client";

import { useEffect, useState } from "react";
import { KA_ETHANOIC, KB_AMMONIA, KW_298, WEAK_ACIDS, WEAK_BASES, type IndicatorId } from "@/chem-data/acidBase";
import { indicatorColour, weakSolution, type WeakKind } from "@/chem-engine/equilibrium/acidBase";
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
import { IonGrid } from "../ph/Scenes";
import { ACID_C, CHECK_QUESTIONS, DILUTE, E01, KA_NH4, LESSON_STEPS, NH3, NH3_C, NH3_SALT, NH4CL_S, SALTED } from "./lessonScript";
import { OstwaldChart } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "ethanoate" | "ammonium";

const BASE_LEGEND = "● took an H⁺ from water (NH₄⁺ + OH⁻) · ○ still NH₃";
const pct = (a: number) => `${(a * 100).toFixed(2)} %`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const WEAKS = [...WEAK_ACIDS.map((a) => ({ id: a.id, formula: a.formula, name: a.name, kind: "acid" as WeakKind, K: a.Ka })), ...WEAK_BASES.map((b) => ({ id: b.id, formula: b.formula, name: b.name, kind: "base" as WeakKind, K: b.Kb }))];

/** A tube of solution with an indicator, labelled with its pH. */
const tube = (label: string, ind: IndicatorId, pH: number, sub?: string) => {
  const c = indicatorColour(ind, pH);
  return { label, sub: sub ?? `pH ${pH.toFixed(2)} · ${c.name}`, water: c.colour };
};

/** Lesson 6.7 — Weak acids and the common-ion effect. */
export function WeakLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("ethanoate");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [weakId, setWeakId] = useState("CH3COOH");
  const [logC, setLogC] = useState(-1);
  const [withSalt, setWithSalt] = useState(false);
  const [logS, setLogS] = useState(-1);
  const [ind, setInd] = useState<IndicatorId>("universal");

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
    setObs("ethanoate");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  /** The salt being stirred in: pH and ionised fraction along the way (t = 0–1). */
  const saltAt = (t: number) => {
    const S = SALTED[SALTED.length - 1].S * t;
    return weakSolution("acid", KA_ETHANOIC, ACID_C, S);
  };
  const nh4At = (t: number) => weakSolution("base", KB_AMMONIA, NH3_C, NH4CL_S * t);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "100 molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "ethanoate") {
      const w = saltAt(t);
      see = <TestTubes tubes={[tube("0.10 M CH₃COOH", "methylOrange", E01.pH), tube(t > 0 ? "+ CH₃COONa" : "0.10 M CH₃COOH", "methylOrange", w.pH)]} cols={2} caption="Methyl orange in both; sodium ethanoate stirred into the right-hand tube" />;
      seeSub = "Methyl orange in ethanoic acid";
      particles = <IonGrid groups={[{ label: "acid alone", ionised: E01.alphaExact }, { label: "with ethanoate", ionised: w.alphaExact }]} />;
      particlesSub = "How many acid molecules are ionised";
      symbols = <WorkingLines lines={[{ text: "CH₃COOH ⇌ H⁺ + CH₃COO⁻" }, { text: `pH ${E01.pH.toFixed(2)} → ${w.pH.toFixed(2)}`, strong: t >= 1 }]} />;
    } else {
      const w = nh4At(t);
      see = <TestTubes tubes={[tube("0.10 M NH₃", "phenolphthalein", NH3.pH), tube(t > 0 ? "+ NH₄Cl" : "0.10 M NH₃", "phenolphthalein", w.pH)]} cols={2} caption="Phenolphthalein in both; ammonium chloride stirred into the right-hand tube" />;
      seeSub = "Phenolphthalein in dilute ammonia";
      particles = <IonGrid groups={[{ label: "NH₃ alone", ionised: NH3.alphaExact }, { label: "with NH₄Cl", ionised: w.alphaExact }]} legend={BASE_LEGEND} />;
      particlesSub = "How many NH₃ molecules have taken an H⁺";
      symbols = <WorkingLines lines={[{ text: "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻" }, { text: `pH ${NH3.pH.toFixed(2)} → ${w.pH.toFixed(2)}`, strong: t >= 1 }]} />;
    }
  } else if (round?.id === "estimate") {
    see = <TestTubes tubes={[tube("0.10 M CH₃COOH", "methylOrange", E01.pH, acted ? undefined : "methyl orange")]} cols={1} caption="Methyl orange added" />;
    seeSub = "0.10 M ethanoic acid";
    particles = <IonGrid groups={[{ label: "CH₃COOH, 0.10 M", ionised: E01.alphaExact * prog }]} />;
    particlesSub = "How many have given their H⁺ to water";
    symbols = (
      <WorkingLines
        lines={[
          { text: "CH₃COOH ⇌ H⁺ + CH₃COO⁻" },
          { text: "C(1 − α)      Cα     Cα" },
          { text: "Ka = Cα²/(1 − α) ≈ Cα²  ⇒  α ≈ √(Ka/C)" },
          ...(acted ? [{ text: `α ≈ √(1.8×10⁻⁵ / 0.10) = ${pct(E01.alphaApprox)} · exact ${pct(E01.alphaExact)}` }, { text: `pH ≈ ${E01.approxPH.toFixed(2)} · exact ${E01.pH.toFixed(2)}`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "dilute") {
    const k = acted ? Math.min(2, Math.floor(prog * 3)) : 0;
    see = <TestTubes tubes={DILUTE.slice(0, k + 1).map((d) => tube(`${d.C} M`, "methylOrange", d.pH))} cols={3} caption="Methyl orange in each" />;
    seeSub = "Ethanoic acid, diluted tenfold each time";
    particles = <OstwaldChart kind="acid" K={KA_ETHANOIC} fromLog={-1} toLog={done ? -6 : lerp(-1, -3, prog)} point={{ C: DILUTE[k].C }} />;
    particlesTitle = "Ostwald's dilution law";
    particlesSub = done ? "Further on, the shortcut passes 100 %" : "α against concentration";
    symbols = <WorkingLines lines={DILUTE.slice(0, k + 1).map((d, i) => ({ text: `${d.C} M: α ${pct(d.alphaExact)} (shortcut ${pct(d.alphaApprox)}) · pH ${d.pH.toFixed(2)}`, strong: i === k }))} />;
  } else if (round?.id === "commonIon") {
    const w = saltAt(prog);
    see = <TestTubes tubes={[tube("0.10 M CH₃COOH", "methylOrange", E01.pH), tube(acted ? `+ ${(0.1 * prog).toFixed(2)} M CH₃COONa` : "0.10 M CH₃COOH", "methylOrange", w.pH)]} cols={2} caption="Methyl orange in both" />;
    seeSub = "Sodium ethanoate stirred in";
    particles = <IonGrid groups={[{ label: "acid alone", ionised: E01.alphaExact }, { label: "with ethanoate", ionised: w.alphaExact }]} />;
    particlesSub = "Ionised fraction of the acid";
    const shown = acted ? SALTED.filter((s) => s.S <= 0.1 * prog + 1e-9) : SALTED.slice(0, 1);
    symbols = <WorkingLines lines={[{ text: "[H⁺] = Ka × [CH₃COOH]/[CH₃COO⁻]" }, ...shown.map((s, i) => ({ text: `salt ${s.S.toFixed(2)} M: [H⁺] ${sci(s.H, 2)} M, pH ${s.pH.toFixed(2)}`, strong: i === shown.length - 1 }))]} />;
  } else if (round?.id === "base") {
    const w = nh4At(prog);
    see = <TestTubes tubes={[tube("0.10 M NH₃", "phenolphthalein", NH3.pH), tube(acted ? `+ ${(NH4CL_S * prog).toFixed(1)} M NH₄Cl` : "0.10 M NH₃", "phenolphthalein", w.pH)]} cols={2} caption="Phenolphthalein in both" />;
    seeSub = "Ammonium chloride stirred in";
    particles = <IonGrid groups={[{ label: "NH₃ alone", ionised: NH3.alphaExact }, { label: "with NH₄Cl", ionised: w.alphaExact }]} legend={BASE_LEGEND} />;
    particlesSub = "NH₃ that has taken an H⁺ from water";
    symbols = (
      <WorkingLines
        lines={[
          { text: "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻, Kb = 1.8×10⁻⁵" },
          { text: `[OH⁻] ${sci(w.OH, 2)} M · pH ${w.pH.toFixed(2)}`, strong: true },
          ...(done ? [{ text: `Ka(NH₄⁺) = Kw/Kb = ${sci(KW_298, 1)} / ${sci(KB_AMMONIA, 1)} = ${sci(KA_NH4, 1)}` }, { text: "Ka × Kb = Kw for a conjugate pair" }] : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    const wk = WEAKS.find((x) => x.id === weakId) ?? WEAKS[0];
    const C = 10 ** logC;
    const S = withSalt ? 10 ** logS : 0;
    const w = weakSolution(wk.kind, wk.K, C, S);
    const conj = KW_298 / wk.K;
    see = <TestTubes tubes={[tube(`${sci(C, 1)} M ${wk.formula}`, ind, w.pH)]} cols={1} caption={withSalt ? `with ${sci(S, 1)} M of its ${wk.kind === "acid" ? "sodium salt" : "chloride salt"}` : `${wk.name} in water`} />;
    seeSub = `${wk.name}, ${ind === "universal" ? "universal indicator" : ind === "methylOrange" ? "methyl orange" : "phenolphthalein"}`;
    particles = <OstwaldChart kind={wk.kind} K={wk.K} point={withSalt ? undefined : { C }} />;
    particlesTitle = "Ostwald's dilution law";
    particlesSub = withSalt ? "α in water (the salt suppresses it further)" : "Your solution marked";
    symbols = (
      <WorkingLines
        lines={[
          { text: `${wk.kind === "acid" ? "Ka" : "Kb"} = ${sci(wk.K, 2)} · conjugate ${wk.kind === "acid" ? "Kb" : "Ka"} = Kw/K = ${sci(conj, 2)}` },
          { text: `pH ${w.pH.toFixed(2)} (exact) · shortcut ${w.approxPH.toFixed(2)}`, strong: true },
          { text: `α ${pct(w.alphaExact)} (exact) · shortcut ${pct(w.alphaApprox)}` },
          ...(Math.abs(w.pH - w.approxPH) > 0.05 ? [{ text: "The shortcut is off here: the solution is too dilute, or the acid too strong, for (1 − α) ≈ 1.", muted: true }] : []),
        ]}
      />
    );
  } else {
    see = <TestTubes tubes={[tube("CH₃COOH", "methylOrange", E01.pH), tube("+ CH₃COONa", "methylOrange", SALTED[3].pH), tube("NH₃", "phenolphthalein", NH3.pH), tube("+ NH₄Cl", "phenolphthalein", NH3_SALT.pH)]} cols={4} caption="Both common-ion tests" />;
    seeSub = "The two common-ion tests";
    particles = <OstwaldChart kind="acid" K={KA_ETHANOIC} />;
    particlesTitle = "Ostwald's dilution law";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "α ≈ √(Ka/C) · [H⁺] = √(Ka·C)", strong: true }, { text: "pH = ½(pKa − log C)" }, { text: "with salt: [H⁺] = Ka[HA]/[A⁻]" }, { text: "Ka × Kb = Kw (conjugate pair)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two test tubes, each with an indicator. Stir a salt into one of each pair.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["ethanoate", "Sodium ethanoate into ethanoic acid"],
                ["ammonium", "Ammonium chloride into ammonia"],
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
                see: "Methyl orange goes from red to yellow: the acid got weaker. Phenolphthalein's pink fades: the alkali got weaker. Neither salt is an acid or an alkali in the usual sense.",
                particles: "Each salt shares an ion with the weak acid or base, and that ion pushes its ionisation back.",
                symbols: "Ka and Kb, and the equilibrium they describe, explain both.",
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
          prompt={<p>How much does a weak acid ionise, and what pushes it back?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Weak acids and bases">
            <ul className="list-disc space-y-1 pl-5">
              <li>A weak acid sets up HA ⇌ H⁺ + A⁻ with Ka = [H⁺][A⁻]/[HA]. When α is small, α ≈ √(Ka/C) and [H⁺] ≈ √(Ka·C).</li>
              <li>Ostwald&apos;s dilution law: α rises as the solution is diluted (α ∝ 1/√C), though the pH still rises because there is less acid.</li>
              <li>A weak base: B + H₂O ⇌ BH⁺ + OH⁻, with Kb; the same formulas give [OH⁻]. For a conjugate pair Ka × Kb = Kw (pKa + pKb = 14 at 298 K).</li>
              <li>The common-ion effect: adding A⁻ (or BH⁺) pushes the ionisation back, so [H⁺] (or [OH⁻]) falls: [H⁺] = Ka[HA]/[A⁻].</li>
              <li>Polybasic acids ionise in steps, each much weaker than the last (Ka1 ≫ Ka2), so the first step sets the pH.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Any weak acid or base from NCERT&apos;s tables, at any concentration, with or without its salt.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Weak acid or base</span>
            <select value={weakId} onChange={(e) => setWeakId(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Weak acid or base">
              <optgroup label="Weak acids">
                {WEAKS.filter((x) => x.kind === "acid").map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.formula} ({x.name})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Weak bases">
                {WEAKS.filter((x) => x.kind === "base").map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.formula} ({x.name})
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">log C</span>
            <input type="range" min={-6} max={0} step={0.5} value={logC} onChange={(e) => setLogC(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Concentration, log of mol per litre" />
            <span className="w-20 text-right font-mono">{sci(10 ** logC, 1)}</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={withSalt} onChange={(e) => setWithSalt(e.target.checked)} aria-label="Add its salt" />
            <span>Add its salt (the common ion)</span>
          </label>
          {withSalt && (
            <label className="flex items-center gap-2">
              <span className="w-24 text-foreground-muted">log [salt]</span>
              <input type="range" min={-4} max={0} step={0.5} value={logS} onChange={(e) => setLogS(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Salt concentration, log of mol per litre" />
              <span className="w-20 text-right font-mono">{sci(10 ** logS, 1)}</span>
            </label>
          )}
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Indicator</span>
            <select value={ind} onChange={(e) => setInd(e.target.value as IndicatorId)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Indicator">
              <option value="universal">universal indicator</option>
              <option value="methylOrange">methyl orange (3.1–4.4)</option>
              <option value="phenolphthalein">phenolphthalein (8.3–10.0)</option>
            </select>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.7" }]}
      title="Weak acids and the common-ion effect"
      chips={[{ label: "Syllabus · Unit 6: “ionisation of weak acids and bases, common ion effect”" }, { label: "NCERT Class XI · Ch. 6" }, { label: "Practical C.2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Ka, α and the common ion" }}
      pulseKey={pulseKey}
    />
  );
}
