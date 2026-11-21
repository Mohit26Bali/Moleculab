"use client";

import { useEffect, useState } from "react";
import { DROP_AG, SALTS, salt } from "@/chem-data/solubility";
import { afterMixing, molarSolubility, solubilityWithCommonIon } from "@/chem-engine/equilibrium/solubility";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { QKGauge } from "../qk/Scenes";
import { AG2CRO4, AGCL, BACL2_G_PER_L, BASO4_G_PER_L, BRINE, BRINE_AFTER, CHECK_QUESTIONS, HCL_ADDED, LESSON_STEPS, S_AG2CRO4, S_AGCL, S_AGCL_NACL, S_BASO4, TUBES } from "./lessonScript";
import { BrineBeaker, IonProductLadder, ValueBars } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "silver" | "brine";

const f = formatFormula;
const KSP_LABELS = { Q: "Q", K: "Ksp", forward: "Q < Ksp: all stays dissolved", reverse: "Q > Ksp: a precipitate forms", equilibrium: "Q = Ksp: just saturated" };
const BRINE_LABELS = { Q: "Q", K: "saturation", forward: "below saturation: dissolves", reverse: "Q > saturation: NaCl crystallises", equilibrium: "saturated" };
const BRINE_SAT_TEXT = `${Math.sqrt(BRINE.Ksp).toFixed(1)}² = ${BRINE.Ksp.toFixed(1)} (about 6.1 M NaCl)`;
const expLabel = (c: number) => `${sci(c, 0).replace(/^1×/, "")} M`;

/** AgCl tubes: `shown` tubes have had their drop; the precipitate grows with t. */
function silverTubes(rows: typeof TUBES, shown: number, t: number): Tube[] {
  return rows.map((r, i) => {
    const has = i < shown;
    const frac = r.solid / DROP_AG;
    return { label: `${expLabel(r.cl)} NaCl`, sub: has ? (r.precipitates ? (frac < 0.5 ? "faintly cloudy" : "white precipitate") : "clear") : undefined, water: null, precipitate: has && r.precipitates ? AGCL.colour : undefined, precipitateAmount: has ? Math.max(0.12, frac) * t : 0 };
  });
}

/** Lesson 6.10 — Solubility equilibria. */
export function SolubilityLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("silver");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchSalt, setBenchSalt] = useState("AgCl");
  const [logCat, setLogCat] = useState(-4);
  const [logAn, setLogAn] = useState(-5);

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
    setObs("silver");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const brineLines = (t: number) => [
    { text: `saturated: [Na⁺][Cl⁻] = ${BRINE_SAT_TEXT}` },
    ...(t > 0 ? [{ text: `+ ${HCL_ADDED.toFixed(1)} M Cl⁻ from HCl: Q = ${(BRINE_AFTER.Q).toFixed(1)} > ${BRINE.Ksp.toFixed(1)}` }] : []),
    ...(t >= 1 ? [{ text: `NaCl(s) ⇌ Na⁺ + Cl⁻ pushed back: ≈ ${BRINE_AFTER.solid.toFixed(2)} mol L⁻¹ crystallises`, strong: true }] : []),
  ];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Ionic product against Ksp";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "silver") {
      const two = [TUBES[0], TUBES[2]];
      see = <TestTubes tubes={silverTubes(two, t > 0 ? 2 : 0, t)} cols={2} caption="One drop of AgNO₃ in each" />;
      seeSub = "AgNO₃ into very dilute and dilute NaCl";
      particles = t >= 1 ? <IonProductLadder rows={two.map((r) => ({ label: `${expLabel(r.cl)} NaCl`, Q: r.Q }))} Ksp={AGCL.Ksp} /> : <p className="text-sm text-foreground-muted">Watch the two tubes.</p>;
      symbols = <WorkingLines lines={[{ text: "Ag⁺(aq) + Cl⁻(aq) → AgCl(s)" }, ...(t >= 1 ? [{ text: "Same reaction, different result: it depends on how many ions meet." }] : [])]} />;
    } else {
      see = <BrineBeaker t={t} crystals={1} />;
      seeSub = "Hydrogen chloride into saturated brine";
      particles = <QKGauge Q={t > 0 ? BRINE_AFTER.Q : BRINE.Ksp} K={BRINE.Ksp} decades={1} labels={BRINE_LABELS} />;
      particlesTitle = "[Na⁺][Cl⁻] against saturation";
      particlesSub = "Qualitative: brine is far from ideal";
      symbols = <WorkingLines lines={brineLines(t)} />;
    }
  } else if (round?.id === "threshold") {
    const shown = acted ? Math.min(3, Math.floor(prog * 3) + 1) : 0;
    see = <TestTubes tubes={silverTubes(TUBES, shown, done ? 1 : Math.min(1, prog * 1.5))} cols={3} caption="One drop of AgNO₃ in each" />;
    seeSub = `[Ag⁺] = ${sci(DROP_AG, 0)} M after the drop`;
    particles = <IonProductLadder rows={TUBES.slice(0, Math.max(shown, 0)).map((r) => ({ label: `${expLabel(r.cl)} NaCl`, Q: r.Q }))} Ksp={AGCL.Ksp} />;
    particlesSub = "Q = [Ag⁺][Cl⁻] in each tube";
    symbols = <WorkingLines lines={[{ text: "Q = [Ag⁺][Cl⁻] compared with Ksp = 1.8×10⁻¹⁰" }, ...TUBES.slice(0, shown).map((r) => ({ text: `${expLabel(r.cl)}: Q = ${sci(DROP_AG, 0)} × ${sci(r.cl, 0)} = ${sci(r.Q, 1)} ${r.precipitates ? "> Ksp: precipitate" : "< Ksp: clear"}`, strong: r.precipitates }))]} />;
  } else if (round?.id === "solubility") {
    const t = done ? 1 : prog;
    see = (
      <TestTubes
        tubes={[
          { label: "AgCl", sub: acted ? `s = ${sci(S_AGCL * t, 1)} M` : "excess solid", water: null, precipitate: AGCL.colour, precipitateAmount: 0.6 },
          { label: "Ag₂CrO₄", sub: acted ? `s = ${sci(S_AG2CRO4 * t, 1)} M` : "excess solid", water: acted ? "#fde68a" : null, precipitate: AG2CRO4.colour, precipitateAmount: 0.6 },
        ]}
        cols={2}
        caption="Excess solid shaken with water until saturated"
      />
    );
    seeSub = "Two saturated solutions";
    particles = acted ? <ValueBars bars={[{ label: "AgCl", value: S_AGCL * t, colour: "#d6d3d1", note: "Ksp 1.8×10⁻¹⁰" }, { label: "Ag₂CrO₄", value: S_AG2CRO4 * t, colour: "#dc2626", note: "Ksp 1.1×10⁻¹²" }]} unit="M" caption="Molar solubility" /> : <p className="text-sm text-foreground-muted">Shake both to saturation.</p>;
    particlesTitle = "How much dissolves";
    particlesSub = "Moles of salt per litre";
    symbols = <WorkingLines lines={[{ text: "AgCl ⇌ Ag⁺ + Cl⁻: Ksp = s², s = √Ksp" }, { text: "Ag₂CrO₄ ⇌ 2Ag⁺ + CrO₄²⁻: Ksp = (2s)²s = 4s³" }, ...(done ? [{ text: `s: ${sci(S_AGCL, 2)} against ${sci(S_AG2CRO4, 2)} M`, strong: true }] : [])]} />;
  } else if (round?.id === "brine") {
    see = <BrineBeaker t={prog} crystals={1} />;
    seeSub = acted ? "Hydrogen chloride bubbling in" : "Saturated brine";
    particles = <QKGauge Q={BRINE.Ksp + (BRINE_AFTER.Q - BRINE.Ksp) * (prog < 0.5 ? prog * 2 : (1 - prog) * 2)} K={BRINE.Ksp} decades={1} labels={BRINE_LABELS} />;
    particlesTitle = "[Na⁺][Cl⁻] against saturation";
    particlesSub = done ? "Back to saturation once the salt has crystallised" : "Qualitative: brine is far from ideal";
    symbols = <WorkingLines lines={[...brineLines(prog), ...(done ? [{ text: `AgCl: s = ${sci(S_AGCL, 1)} M in water, ${sci(S_AGCL_NACL, 1)} M in 0.10 M NaCl` }] : [])]} />;
  } else if (round?.id === "barium") {
    see = <TestTubes tubes={[{ label: "BaSO₄ in water", sub: acted ? "white suspension" : "a spoonful of powder", water: acted ? "#f5f5f4" : null, precipitate: "#fafaf9", precipitateAmount: acted ? 0.5 : 1 }]} cols={1} caption="Barium meal: BaSO₄ stirred into water" />;
    seeSub = "Insoluble, but not zero";
    particles = done ? <ValueBars bars={[{ label: "BaSO₄", value: BASO4_G_PER_L, colour: "#e7e5e4" }, { label: "BaCl₂", value: BACL2_G_PER_L, colour: "#f97316" }]} log unit="g L⁻¹" caption="Grams that dissolve in a litre" /> : <p className="text-sm text-foreground-muted">{acted ? "Stirring…" : "Make your prediction, then stir."}</p>;
    particlesTitle = "How much dissolves";
    particlesSub = "BaSO₄ against soluble BaCl₂";
    symbols = <WorkingLines lines={[{ text: "BaSO₄(s) ⇌ Ba²⁺(aq) + SO₄²⁻(aq)" }, { text: "Ksp = [Ba²⁺][SO₄²⁻] = s² = 1.1×10⁻¹⁰" }, ...(done ? [{ text: `s = ${sci(S_BASO4, 2)} M = ${(BASO4_G_PER_L * 1000).toFixed(1)} mg L⁻¹`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const s = salt(benchSalt);
    const cat = 10 ** logCat;
    const an = 10 ** logAn;
    const r = afterMixing(s, cat, an);
    const frac = r.solid / Math.min(cat / s.p, an / s.q);
    see = <TestTubes tubes={[{ label: f(s.formula), sub: r.precipitates ? `${(frac * 100).toFixed(frac < 0.1 ? 2 : 1)} % precipitated` : "clear", water: null, precipitate: r.precipitates ? s.colour : undefined, precipitateAmount: r.precipitates ? Math.max(0.12, frac) : 0 }]} cols={1} caption={`[${f(s.cation)}] = ${sci(cat, 1)} M, [${f(s.anion)}] = ${sci(an, 1)} M after mixing`} />;
    seeSub = `${s.name}, mixed from its ions`;
    particles = (
      <div className="grid w-full gap-2">
        <QKGauge Q={r.Q} K={s.Ksp} decades={4} labels={KSP_LABELS} />
        <ValueBars bars={SALTS.map((x) => ({ label: f(x.formula), value: molarSolubility(x), colour: x.formula === s.formula ? "#f97316" : "#6c6f76" }))} log unit="M" caption="Molar solubility in pure water" />
      </div>
    );
    particlesTitle = "Q against Ksp";
    particlesSub = "and the Ksp table, as solubilities";
    const common = solubilityWithCommonIon(s, { ion: "anion", C: an });
    symbols = (
      <WorkingLines
        lines={[
          { text: `Ksp = [${f(s.cation)}]${s.p > 1 ? "²" : ""}[${f(s.anion)}]${s.q > 1 ? "²" : ""} = ${sci(s.Ksp, 1)}` },
          { text: `Q = ${sci(r.Q, 2)} ${r.precipitates ? "> Ksp: precipitate" : "≤ Ksp: stays dissolved"}`, strong: true },
          ...(r.precipitates ? [{ text: `${sci(r.solid, 2)} mol L⁻¹ of solid forms; left: [${f(s.cation)}] ${sci(r.cation, 2)}, [${f(s.anion)}] ${sci(r.anion, 2)}` }] : []),
          { text: `s in water ${sci(molarSolubility(s), 2)} M · with ${sci(an, 1)} M ${f(s.anion)}: ${sci(common, 2)} M` },
        ]}
      />
    );
  } else {
    see = <TestTubes tubes={silverTubes(TUBES, 3, 1)} cols={3} caption="One drop of AgNO₃ in each" />;
    seeSub = "The three silver tubes";
    particles = <IonProductLadder rows={TUBES.map((r) => ({ label: `${expLabel(r.cl)} NaCl`, Q: r.Q }))} Ksp={AGCL.Ksp} />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "MₚXq(s) ⇌ pMⁿ⁺ + qXᵐ⁻: Ksp = [M]ᵖ[X]^q", strong: true }, { text: "Q > Ksp precipitate · Q < Ksp dissolves · Q = Ksp saturated" }, { text: "1:1 s = √Ksp · 1:2 or 2:1 s = (Ksp/4)^⅓" }, { text: "common ion: s falls (s ≈ Ksp/[common ion] for 1:1)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two experiments where a solid either appears or doesn&apos;t.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["silver", "AgNO₃ into two NaCl solutions"],
                ["brine", "HCl gas into brine"],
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
                see: "The same drop of silver nitrate: nothing in very dilute salt, a white precipitate in dilute salt. And adding HCl to saturated brine makes salt come out.",
                particles: "Even an 'insoluble' salt dissolves a little, and the dissolved ions are in equilibrium with the solid.",
                symbols: "Ksp and the ionic product Q decide which way it goes.",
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
          prompt={<p>When does a solid dissolve, and when does it come out?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="The solubility product">
            <ul className="list-disc space-y-1 pl-5">
              <li>A sparingly soluble salt in contact with its saturated solution is at equilibrium: MₚXq(s) ⇌ pM + qX. The solid is left out, so Ksp = [M]ᵖ[X]^q.</li>
              <li>The ionic product Q has the same form for any mixture. Q &gt; Ksp: a precipitate forms until Q = Ksp. Q &lt; Ksp: more solid can dissolve.</li>
              <li>Molar solubility s comes from Ksp: s = √Ksp for a 1:1 salt, s = (Ksp/4)^⅓ for a 1:2 or 2:1 salt. Compare Ksp values directly only for salts of the same type.</li>
              <li>A common ion lowers the solubility (Le Chatelier). This purifies salt, and makes precipitation in qualitative analysis complete.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Mix the two ions of a sparingly soluble salt at any concentrations (after mixing). Concentrations stand in for activities.</p>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">Salt</span>
            <select value={benchSalt} onChange={(e) => setBenchSalt(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Salt">
              {SALTS.map((s) => (
                <option key={s.formula} value={s.formula}>
                  {f(s.formula)} ({s.name})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">log [cation]</span>
            <input type="range" min={-8} max={-1} step={0.5} value={logCat} onChange={(e) => setLogCat(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Cation concentration, log of mol per litre" />
            <span className="w-20 text-right font-mono">{sci(10 ** logCat, 1)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-24 text-foreground-muted">log [anion]</span>
            <input type="range" min={-8} max={-1} step={0.5} value={logAn} onChange={(e) => setLogAn(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Anion concentration, log of mol per litre" />
            <span className="w-20 text-right font-mono">{sci(10 ** logAn, 1)}</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 6 Equilibrium" }, { label: "6.10" }]}
      title="Solubility equilibria"
      chips={[{ label: "Syllabus · Unit 6: “solubility product, common ion effect”" }, { label: "NCERT Class XI · Ch. 6" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Ksp and Q" }}
      pulseKey={pulseKey}
    />
  );
}
