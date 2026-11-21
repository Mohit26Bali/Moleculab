"use client";

import { useEffect, useState } from "react";
import { PAULING } from "@/chem-data/electronegativity";
import { LATTICE_KJ, NACL_CYCLE } from "@/chem-data/lattice";
import { NACL_STEPS, SAMPLES, bondKind, cycleSum, ionsOf, sample, transferCost } from "@/chem-engine/bonding/ionic";
import { lewis } from "@/chem-engine/bonding/lewis";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { round3 } from "@/lib/round";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, LESSON_STEPS, OBSERVE_SAMPLES } from "./lessonScript";
import { BornHaberChart, BurnScene, ConductivityCell, IonsScene, ShareScene, TransferScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "conduct" | "sorter";

const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
const EN_ELEMENTS = Object.keys(PAULING);

/** Two electronegativities on one 0.7–4.0 line, with the gap marked. */
function ENLine({ a, b }: { a: string; b: string }) {
  const W = 300;
  const X = (v: number) => round3(20 + ((v - 0.7) / 3.3) * (W - 40));
  const ea = PAULING[a];
  const eb = PAULING[b];
  return (
    <svg viewBox={`0 0 ${W} 60`} className="w-full max-w-sm" role="img" aria-label={`Electronegativity: ${a} ${ea}, ${b} ${eb}; difference ${Math.abs(ea - eb).toFixed(2)}`}>
      <line x1={20} x2={W - 20} y1={34} y2={34} stroke="#6c6f76" />
      {[1, 2, 3, 4].map((v) => (
        <text key={v} x={X(v)} y={52} fontSize={8} textAnchor="middle" fill="#9a9ca3">
          {v}
        </text>
      ))}
      <line x1={X(Math.min(ea, eb))} x2={X(Math.max(ea, eb))} y1={34} y2={34} stroke="#facc15" strokeWidth={4} />
      {[
        [a, ea],
        [b, eb],
      ].map(([s, v], i) => (
        <g key={i}>
          <circle cx={X(v as number)} cy={34} r={5} fill="#ececec" />
          <text x={X(v as number)} y={i && Math.abs(ea - eb) < 0.3 ? 12 : 22} fontSize={9} textAnchor="middle" fill="#ececec" fontWeight={700}>
            {s} {v}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Lesson 4.1 — Why atoms bond. */
export function IonicLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [tested, setTested] = useState<Set<string>>(new Set());
  const [cell, setCell] = useState<string>("nacl-s");
  const run = useRun(2500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("conduct");
  const [benchCell, setBenchCell] = useState("hcl-aq");
  const [benchOn, setBenchOn] = useState(false);
  const [elA, setElA] = useState("Mg");
  const [elB, setElB] = useState("O");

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
  if (step.kind === "observe") canNext = tested.size === OBSERVE_SAMPLES.length && !run.running;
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
    setTested(new Set());
    setCell("nacl-s");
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
  let seeSub = "On the bench";
  let particlesSub = "Inside the sample";

  if (step.kind === "observe") {
    const s = sample(cell);
    const on = tested.has(cell) ? (run.running ? run.t : 1) : 0;
    see = <ConductivityCell s={s} on={on} />;
    seeSub = `Testing ${s.name}`;
    particles = <IonsScene kind={s.particles} t={run.running ? run.t : 0.5} on={on > 0 && s.conducts} />;
    symbols = tested.size ? (
      <WorkingLines lines={OBSERVE_SAMPLES.filter((id) => tested.has(id)).map((id) => ({ text: `${sample(id).formula}: ${sample(id).conducts ? "bulb lights" : "dark"}`, strong: sample(id).conducts }))} />
    ) : (
      <p className="text-sm text-foreground-muted">Test a sample.</p>
    );
  } else if (round?.id === "ions") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        <ConductivityCell s={sample("nacl-aq")} on={prog} size="sm" />
        <ConductivityCell s={sample("sugar-aq")} on={prog} size="sm" />
      </div>
    );
    seeSub = "Salt water and sugar water";
    particles = <IonsScene kind="free" t={prog} on={acted} />;
    particlesSub = "NaCl solution, current on";
    symbols = <WorkingLines lines={[{ text: "NaCl(s) → Na⁺(aq) + Cl⁻(aq)" }, ...(done ? [{ text: "ions move → current; molecules don't", strong: true }, { text: "solid: ions locked · molten or dissolved: ions free", muted: true }] : [])]} />;
  } else if (round?.id === "octet") {
    see = <BurnScene t={prog} />;
    seeSub = "Sodium in chlorine: never done in a school lab";
    particles = <TransferScene t={prog} />;
    particlesSub = "Outer shells only";
    symbols = (
      <WorkingLines
        lines={[
          { text: "Na 2,8,1 → Na⁺ 2,8 (like Ne) + e⁻" },
          { text: "Cl 2,8,7 + e⁻ → Cl⁻ 2,8,8 (like Ar)" },
          ...(done ? [{ text: `cost of transfer: ${signed(NACL_CYCLE.ionisation)} ${signed(NACL_CYCLE.electronGain)} = ${signed(transferCost())} kJ mol⁻¹`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "lattice") {
    const shown = done ? NACL_STEPS.length : acted ? Math.min(NACL_STEPS.length, Math.floor(prog * NACL_STEPS.length) + 1) : 0;
    see = <BornHaberChart steps={NACL_STEPS} shown={shown} formation={NACL_CYCLE.formation} />;
    seeSub = "An energy staircase from the elements";
    particles = <IonsScene kind="lattice" t={prog} />;
    particlesSub = "Each ion surrounded by opposite charges";
    symbols = (
      <WorkingLines
        lines={[
          ...NACL_STEPS.slice(0, shown).map((s) => ({ text: `${s.equation}: ${signed(s.kJ)}`, strong: s.id === "lattice" })),
          ...(done ? [{ text: `sum ${signed(cycleSum())} ≈ Δ_fH ${signed(NACL_CYCLE.formation)} kJ mol⁻¹` }] : []),
        ]}
      />
    );
  } else if (round?.id === "share") {
    see = <ShareScene t={prog} />;
    seeSub = "Two chlorine atoms";
    particles = done ? (
      <div className="flex flex-wrap justify-center gap-3">
        {["H2", "Cl2", "O2", "N2"].map((f) => (
          <LewisDiagram key={f} s={lewis(f)} size="sm" />
        ))}
      </div>
    ) : (
      <p className="text-sm text-foreground-muted">Each Cl has seven outer electrons.</p>
    );
    particlesSub = done ? "Single, single, double, triple" : "Lewis symbols";
    symbols = <WorkingLines lines={[{ text: "Cl· + ·Cl → Cl:Cl, written Cl–Cl" }, ...(done ? [{ text: "H–H · Cl–Cl · O=O · N≡N", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "conduct") {
      const s = sample(benchCell);
      const on = benchOn ? (run.running ? run.t : 1) : 0;
      see = <ConductivityCell s={s} on={on} />;
      seeSub = s.name;
      particles = <IonsScene kind={s.particles} t={run.running ? run.t : 0.5} on={on > 0 && s.conducts} />;
      symbols = benchOn ? <WorkingLines lines={[{ text: `${s.formula}: ${s.conducts ? "bulb lights" : "dark"}`, strong: true }, { text: s.why }]} /> : <p className="text-sm text-foreground-muted">Switch on.</p>;
    } else {
      const { dEN, kind } = bondKind(elA, elB);
      let ions: ReturnType<typeof ionsOf> | null = null;
      if (kind === "ionic") {
        const [m, n] = PAULING[elA] < PAULING[elB] ? [elA, elB] : [elB, elA];
        try {
          ions = ionsOf(m, n);
        } catch {
          ions = null;
        }
      }
      see = <ENLine a={elA} b={elB} />;
      seeSub = "Pauling electronegativity";
      particles = <p className="text-sm">{kind === "ionic" ? "A big gap: one atom takes the electron outright." : kind === "polar covalent" ? "A middling gap: shared, but unequally (δ+ and δ−)." : "Little or no gap: shared equally."}</p>;
      particlesSub = "Tug of war for electrons";
      symbols = (
        <WorkingLines
          lines={[
            { text: `ΔEN = ${dEN.toFixed(2)} → ${kind}`, strong: true },
            ...(ions ? [{ text: `${ions.cation} + ${ions.anion} → ${formatFormula(ions.formula)}` }] : []),
            { text: "rule of thumb: > 1.7 ionic, 0.4–1.7 polar, < 0.4 non-polar; bonding is a continuum (4.4)", muted: true },
          ]}
        />
      );
    }
  } else {
    see = <TransferScene t={1} />;
    seeSub = "Transfer: Na⁺ Cl⁻";
    particles = <ShareScene t={1} />;
    particlesSub = "Share: Cl–Cl";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "metal + non-metal, big ΔEN → ions (transfer)" }, { text: "non-metal + non-metal → shared pairs (covalent)" }, { text: `lattice enthalpy (NaCl ${LATTICE_KJ.NaCl} kJ mol⁻¹) is why ionic solids form`, strong: true }, { text: "octet: a tendency, not a law" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const switchOn = (mark: () => void) => {
    mark();
    run.start();
    pulse();
  };

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>A bulb, a battery and two electrodes. Test each sample in turn: does the bulb light?</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sample to test">
            {OBSERVE_SAMPLES.map((id) => (
              <button
                key={id}
                type="button"
                disabled={run.running}
                aria-pressed={cell === id}
                onClick={() =>
                  switchOn(() => {
                    setCell(id);
                    setTested((s) => new Set(s).add(id));
                  })
                }
                className={pill(cell === id)}
              >
                Test {sample(id).name}
                {tested.has(id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {tested.size === OBSERVE_SAMPLES.length && !run.running && (
            <LevelLines
              levels={{
                see: "Only dissolved and molten NaCl light the bulb. Solid NaCl and sugar, solid or dissolved, don't.",
                particles: "Something in NaCl carries charge, but only when it's free to move. Sugar has nothing charged at all.",
                symbols: "Two kinds of substance, so perhaps two kinds of bond.",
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
          prompt={<p>From the bulb to the shared pair: why do atoms bond?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Ionic and covalent bonds">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Ionic:</strong> a metal gives electrons to a non-metal (a big electronegativity gap). The ions attract and pack into a lattice. Conducts when molten or dissolved; high melting points.
              </li>
              <li>
                <strong>Covalent:</strong> non-metals share pairs of electrons. Single, double and triple bonds share one, two and three pairs. Molecules: no ions, no conduction (unless they react with water, like HCl).
              </li>
              <li>Atoms often end with eight outer electrons (the octet; two for H). That is a pattern to use, not a force.</li>
              <li>Ionic solids exist because the lattice enthalpy repays the cost of making the ions.</li>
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
                ["conduct", "Conductivity"],
                ["sorter", "Ionic or covalent?"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "conduct" ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label htmlFor="cond-sample" className="text-foreground-muted">
                  Sample
                </label>
                <select
                  id="cond-sample"
                  value={benchCell}
                  onChange={(e) => {
                    setBenchCell(e.target.value);
                    setBenchOn(false);
                  }}
                  className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                >
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" disabled={run.running} onClick={() => switchOn(() => setBenchOn(true))} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50">
                Switch on
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["el-a", "First", elA, setElA],
                  ["el-b", "Second", elB, setElB],
                ] as const
              ).map(([id, l, v, set]) => (
                <label key={id} htmlFor={id} className="flex items-center gap-2">
                  <span className="text-foreground-muted">{l}</span>
                  <select id={id} value={v} onChange={(e) => set(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                    {EN_ELEMENTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.1" }]}
      title="Why atoms bond"
      chips={[{ label: "Syllabus · Unit 4: “valence electrons, ionic bond, covalent bond, Lewis structure”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Charges, energies, shared pairs" }}
      pulseKey={pulseKey}
    />
  );
}
