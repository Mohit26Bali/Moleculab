"use client";

import { useEffect, useState } from "react";
import { DIATOMIC, DIOXYGEN_PM } from "@/chem-data/bonds";
import { lewis } from "@/chem-engine/bonding/lewis";
import { MO_ELEMENTS, moCapacity, bondOrder, bondingElectrons, configuration, electronCount, moDiagram, speciesLabel, unpaired, type MOElement } from "@/chem-engine/bonding/mo";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { MODiagram } from "@/components/chem/MODiagram";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, LESSON_STEPS } from "./lessonScript";
import { LcaoScene, MagnetScene, type Liquid } from "./Scenes";

type Stage = "idle" | "running" | "done";

/** Electrons in the 1s core, which the diagram leaves out beyond He₂. */
const coreOf = (el: MOElement) => (el === "H" || el === "He" ? 0 : 4);
const CHARGES = [-2, -1, 0, 1, 2] as const;
const validCharge = (el: MOElement, c: number) => {
  const n = electronCount(el, c);
  return n >= 1 && n <= moCapacity(el);
};
const IONS: [MOElement, number][] = [
  ["O", 1],
  ["O", 0],
  ["O", -1],
];
const pmKey = (c: number) => (c === 0 ? "O2" : c === 1 ? "O2+" : c === -1 ? "O2-" : "O2^2-");

/** Bond order, electrons and magnetism, in lines. */
function summary(el: MOElement, charge: number, placed?: number) {
  const d = moDiagram(el, charge, placed);
  const { nb, na } = bondingElectrons(d);
  const un = unpaired(d);
  return [
    { text: configuration(d) },
    { text: `bond order = ½(${nb} − ${na}) = ${bondOrder(d)}`, strong: true },
    { text: `${un} unpaired: ${un ? "paramagnetic" : "diamagnetic"}`, muted: !un },
  ];
}

/** Lesson 4.6 — Molecular orbitals. */
export function MOLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [poured, setPoured] = useState<Set<Liquid>>(new Set());
  const [liquid, setLiquid] = useState<Liquid>("N2");
  const pour = useRun(4200);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchEl, setBenchEl] = useState<MOElement>("O");
  const [benchCharge, setBenchCharge] = useState(0);
  const [benchPlaced, setBenchPlaced] = useState<number | null>(null);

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
  if (step.kind === "observe") canNext = poured.size === 2 && !pour.running;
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
    setPoured(new Set());
    setLiquid("N2");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  /** Electrons placed so far in a round that fills `el` (core first, at once). */
  const fill = (el: MOElement, charge = 0) => {
    const total = electronCount(el, charge);
    const core = coreOf(el);
    return !acted ? core : core + Math.round(prog * (total - core));
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "The MO diagram";
  let particlesSub = "Where the electrons are";

  if (step.kind === "observe") {
    const t = poured.has(liquid) ? (pour.running ? pour.t : 1) : 0;
    see = <MagnetScene liquid={liquid} t={t} />;
    seeSub = "A strong magnet; the liquid is poured into the gap";
    particles = <LewisDiagram s={lewis("O2")} size="sm" />;
    particlesSub = "O₂ as Lewis drew it";
    symbols = (
      <WorkingLines
        lines={[
          ...(poured.has("N2") ? [{ text: "liquid N₂: falls straight through" }] : []),
          ...(poured.has("O2") ? [{ text: "liquid O₂: held between the poles", strong: true }] : []),
          { text: "Lewis O=O: every electron paired, so no magnetism expected", muted: true },
        ]}
      />
    );
  } else if (round?.id === "h2") {
    see = <LcaoScene t={prog} />;
    seeSub = "Blue +, orange −: the sign of the wave";
    particles = <MODiagram d={moDiagram("H", 0, done ? 2 : 0)} />;
    particlesSub = "H₂";
    symbols = <WorkingLines lines={done ? summary("H", 0) : [{ text: "2 atomic orbitals in → ? molecular orbitals out" }]} />;
  } else if (round?.id === "he2") {
    const n = fill("He");
    see = <MODiagram d={moDiagram("He", 0, n)} />;
    seeSub = "He₂, if it formed";
    particles = <p className="text-sm">{done ? "Two electrons in σ*1s cancel the two in σ1s. Helium stays as single atoms." : "Pauli: two electrons per orbital, opposite spins."}</p>;
    particlesSub = "Bonding against antibonding";
    symbols = <WorkingLines lines={summary("He", 0, n)} />;
  } else if (round?.id === "o2") {
    const n = fill("O");
    see = <MODiagram d={moDiagram("O", 0, n)} />;
    seeSub = `O₂: ${n} of 16 electrons placed`;
    particles = <MagnetScene liquid="O2" t={done ? 1 : 0.6 * prog} />;
    particlesSub = "So that's why it sticks";
    symbols = <WorkingLines lines={summary("O", 0, n)} />;
  } else if (round?.id === "n2o2") {
    see = <MODiagram d={moDiagram("N", 0, fill("N"))} />;
    seeSub = "N₂: π2p below σ2pz";
    particles = <MODiagram d={moDiagram("O", 0, fill("O"))} />;
    particlesSub = "O₂: σ2pz below π2p";
    symbols = (
      <WorkingLines
        lines={
          done
            ? [
                { text: `N₂: bond order 3, diamagnetic; ${DIATOMIC.N2.kJ} kJ mol⁻¹, ${DIATOMIC.N2.pm} pm`, strong: true },
                { text: `O₂: bond order 2, paramagnetic; ${DIATOMIC.O2.kJ} kJ mol⁻¹, ${DIATOMIC.O2.pm} pm` },
                { text: `F₂: bond order 1; ${DIATOMIC.F2.kJ} kJ mol⁻¹, ${DIATOMIC.F2.pm} pm`, muted: true },
                { text: "the σ2pz/π2p swap: 2s–2p mixing, strongest for B₂, C₂, N₂ (NCERT draws both orders)", muted: true },
              ]
            : [{ text: "filling…" }]
        }
      />
    );
  } else if (round?.id === "ions") {
    const ix = done ? 2 : acted ? Math.min(2, Math.floor(prog * 3)) : 0;
    const [el, c] = IONS[ix];
    see = <MODiagram d={moDiagram(el, c)} />;
    seeSub = speciesLabel(el, c);
    particles = <p className="text-sm">The electron that changes sits in π*, an antibonding orbital.</p>;
    particlesSub = "Which orbital changes?";
    symbols = (
      <WorkingLines
        lines={IONS.slice(0, ix + 1).map(([e, ch]) => ({ text: `${speciesLabel(e, ch)}: bond order ${bondOrder(moDiagram(e, ch))}${done ? `, ${DIOXYGEN_PM[pmKey(ch)]} pm` : ""}`, strong: ch === c }))}
      />
    );
  } else if (step.kind === "explore") {
    const total = electronCount(benchEl, benchCharge);
    const n = benchPlaced ?? total;
    const d = moDiagram(benchEl, benchCharge, n);
    const key = `${benchEl}2`;
    see = <MODiagram d={d} />;
    seeSub = `${speciesLabel(benchEl, benchCharge)}: ${n} of ${total} electrons`;
    particles = (
      <div className="w-full space-y-1 text-sm">
        <p>{d.mixed && d.levels.length > 2 ? "Mixed order (B₂, C₂, N₂ and lighter): π2p below σ2pz." : d.levels.length > 2 ? "Unmixed order (O₂, F₂, Ne₂): σ2pz below π2p." : "Only the 1s orbitals take part."}</p>
        {benchCharge === 0 && DIATOMIC[key] && (
          <p className="text-foreground-muted">
            Measured: {DIATOMIC[key].pm} pm, {DIATOMIC[key].kJ} kJ mol⁻¹
          </p>
        )}
        {benchEl === "C" && benchCharge === 0 && <p className="text-foreground-muted">C₂: both of its bonds are π bonds in this simple picture (NCERT).</p>}
      </div>
    );
    particlesSub = "Notes";
    symbols = <WorkingLines lines={summary(benchEl, benchCharge, n)} />;
  } else {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        <MODiagram d={moDiagram("N")} size="sm" />
        <MODiagram d={moDiagram("O")} size="sm" />
      </div>
    );
    seeSub = "N₂ and O₂";
    particles = <MagnetScene liquid="O2" t={1} />;
    particlesSub = "The test Lewis failed";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "n atomic orbitals → n molecular orbitals" }, { text: "bond order = ½(N_b − N_a)", strong: true }, { text: "0: no molecule · higher: shorter, stronger" }, { text: "unpaired electrons → paramagnetic" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const benchTotal = electronCount(benchEl, benchCharge);

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>A strong magnet with a narrow gap between its poles. Pour liquid nitrogen through the gap, then liquid oxygen. (A demonstration for a lecture theatre, done with protection: never in a school lab.)</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Liquid to pour">
            {(["N2", "O2"] as const).map((l) => (
              <button
                key={l}
                type="button"
                disabled={pour.running}
                onClick={() => {
                  setLiquid(l);
                  setPoured((s) => new Set(s).add(l));
                  pour.start();
                  pulse();
                }}
                className={pill(liquid === l && poured.has(l))}
              >
                Pour liquid {l === "N2" ? "nitrogen" : "oxygen"}
                {poured.has(l) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {poured.size === 2 && !pour.running && (
            <LevelLines
              levels={{
                see: "Liquid oxygen is caught by the magnet and bridges the gap. Liquid nitrogen falls straight through.",
                particles: "Something attracted to a magnet has unpaired electrons: O₂ is paramagnetic. But the Lewis structure O=O pairs every electron.",
                symbols: "The Lewis model can't explain this. We need orbitals that belong to the whole molecule.",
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
          prompt={<p>From H₂ to the magnet: what are the rules of molecular orbital theory?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Molecular orbital theory">
            <ul className="list-disc space-y-1 pl-5">
              <li>Atomic orbitals combine (LCAO) into as many molecular orbitals, spread over the whole molecule: bonding ones below, antibonding (*) above.</li>
              <li>Fill them as you fill atoms: Aufbau, Pauli, Hund.</li>
              <li>
                <strong>Bond order = ½(N_b − N_a).</strong> 0: the molecule doesn&apos;t exist (He₂, Be₂, Ne₂). Higher: shorter and stronger.
              </li>
              <li>Unpaired electrons: paramagnetic (B₂, O₂). All paired: diamagnetic.</li>
              <li>Order of levels: π2p below σ2pz up to N₂; σ2pz below π2p from O₂ on.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Element">
            {MO_ELEMENTS.map((el) => (
              <button
                key={el}
                type="button"
                aria-pressed={benchEl === el}
                onClick={() => {
                  setBenchEl(el);
                  if (!validCharge(el, benchCharge)) setBenchCharge(0);
                  setBenchPlaced(null);
                }}
                className={pill(benchEl === el)}
              >
                {el}₂
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Charge">
            {CHARGES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={benchCharge === c}
                disabled={!validCharge(benchEl, c)}
                onClick={() => {
                  setBenchCharge(c);
                  setBenchPlaced(null);
                }}
                className={pill(benchCharge === c)}
              >
                {c === 0 ? "neutral" : `${c > 0 ? "+" : "−"}${Math.abs(c)}`}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="text-foreground-muted">Electrons placed</span>
            <input
              type="range"
              min={coreOf(benchEl)}
              max={benchTotal}
              value={benchPlaced ?? benchTotal}
              onChange={(e) => setBenchPlaced(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
              aria-label="Electrons placed in the diagram"
            />
            <span className="w-12 text-right font-mono">
              {benchPlaced ?? benchTotal}/{benchTotal}
            </span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.6" }]}
      title="Molecular orbitals"
      chips={[{ label: "Syllabus · Unit 4: “molecular orbital theory of homonuclear diatomic molecules (qualitative idea only)”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the electrons are" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Bond order, counted" }}
      pulseKey={pulseKey}
    />
  );
}
