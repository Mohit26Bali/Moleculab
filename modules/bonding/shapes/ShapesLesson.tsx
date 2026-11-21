"use client";

import { useEffect, useState } from "react";
import { ANGLE_DEG, DIPOLE_D } from "@/chem-data/bonds";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { Molecule3D } from "@/components/chem/Molecule3D";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { BALLOON_FOR, CHECK_QUESTIONS, DOMAIN_COUNTS, DOMAIN_NAMES, LESSON_STEPS } from "./lessonScript";
import { SHAPE_LIBRARY, modelFor } from "./model";
import { Model, StreamScene } from "./Scenes";

type Stage = "idle" | "running" | "done";

const pretty = (f: string) => formatFormula(f.replace("^", ""));

/** Lesson 4.3 — The shapes of molecules. */
export function ShapesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [domains, setDomains] = useState(2);
  const [seen, setSeen] = useState<Set<number>>(new Set([2]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchF, setBenchF] = useState("SF4");
  const [benchDipole, setBenchDipole] = useState(true);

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
  if (step.kind === "observe") canNext = seen.size === DOMAIN_COUNTS.length;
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
    setDomains(2);
    setSeen(new Set([2]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  /** During a round, cycle through a list as progress advances. */
  const cycle = (list: string[]) => list[done ? list.length - 1 : acted ? Math.min(list.length - 1, Math.floor(prog * list.length)) : 0];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "A model you can turn";
  let particlesSub = "The Lewis structure";

  if (step.kind === "observe") {
    const m = modelFor(BALLOON_FOR[domains]);
    see = <Molecule3D centre={m.centre} outer={m.outer} lonePairs={m.lonePairs} mode="domains" caption={`${domains} balloons: ${DOMAIN_NAMES[domains]}`} label={`${domains} balloons tied at the middle, spreading into a ${DOMAIN_NAMES[domains]} arrangement`} />;
    seeSub = "Balloons tied together at their knots";
    particles = <p className="text-sm text-foreground-muted">Balloons tied at the middle push each other as far apart as they can. Electron pairs around a central atom do the same: they repel.</p>;
    particlesSub = "Why balloons?";
    symbols = <WorkingLines lines={[...seen].sort().map((n) => ({ text: `${n} → ${DOMAIN_NAMES[n]}`, strong: n === domains }))} />;
  } else if (round?.id === "noLp" || round?.id === "lonePairs") {
    const list = round.id === "noLp" ? ["BeCl2", "BF3", "CH4"] : ["CH4", "NH3", "H2O"];
    const f = acted ? cycle(list) : list[0];
    const m = modelFor(f);
    see = <Model f={f} />;
    seeSub = `${pretty(f)}: ${m.shape.notation}`;
    particles = <LewisDiagram s={m.structure} size="sm" />;
    symbols = (
      <WorkingLines
        lines={list.slice(0, done ? 3 : list.indexOf(f) + 1).map((x) => {
          const xm = modelFor(x);
          return { text: `${pretty(x)}: ${xm.shape.notation}, ${xm.shape.shape}, ${ANGLE_DEG[x] !== undefined ? `${ANGLE_DEG[x]}° measured` : `${xm.shape.idealAngles[0]}° ideal`}`, strong: x === f };
        })}
      />
    );
  } else if (round?.id === "seesaw") {
    const f = done ? cycle(["SF4"]) : "SF4";
    see = acted ? <Model f={f} /> : <Molecule3D centre="S" outer={modelFor("PCl5").outer.map((o) => ({ ...o, el: "F" })).slice(0, 4)} lonePairs={[]} caption="SF₄: where does the lone pair go?" label="SF₄ without its lone pair placed yet" />;
    seeSub = "Turn it: axial or equatorial?";
    particles = (
      <div className="flex flex-wrap justify-center gap-2">
        {(done ? ["ClF3", "XeF2", "XeF4"] : []).map((x) => (
          <Model key={x} f={x} size="sm" />
        ))}
        {!done && <p className="text-sm text-foreground-muted">Axial: three neighbours at 90°. Equatorial: two.</p>}
      </div>
    );
    particlesSub = done ? "More lone pairs, same rule" : "Counting 90° neighbours";
    symbols = <WorkingLines lines={done ? ["SF4", "ClF3", "XeF2", "XeF4"].map((x) => ({ text: `${pretty(x)}: ${modelFor(x).shape.notation}, ${modelFor(x).shape.shape}` })) : [{ text: "5 pairs: 4 bonds + 1 lone pair (AX₄E)" }]} />;
  } else if (round?.id === "co2") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        <Model f="CO2" dipole={acted} size="sm" caption={acted ? `CO₂: μ = ${DIPOLE_D.CO2} D` : "CO₂"} />
        <Model f="H2O" dipole={acted} size="sm" caption={acted ? `H₂O: μ = ${DIPOLE_D.H2O} D` : "H₂O"} />
      </div>
    );
    seeSub = "Yellow arrow: the net dipole";
    particles = <p className="text-sm">{acted ? "CO₂: two equal arrows in a straight line, opposite ways: they cancel. H₂O: two arrows at 104.5°, plus the lone pairs: they add, pointing towards O." : "Each polar bond is an arrow towards the more electronegative atom."}</p>;
    particlesSub = "Adding arrows";
    symbols = <WorkingLines lines={[{ text: "μ (molecule) = vector sum of the bond dipoles (and lone pairs)" }, ...(done ? [{ text: `CO₂ ${DIPOLE_D.CO2} D, BF₃ ${DIPOLE_D.BF3} D, CCl₄ ${DIPOLE_D.CCl4} D: non-polar`, strong: true }] : [])]} />;
  } else if (round?.id === "stream") {
    see = <StreamScene progress={prog} />;
    seeSub = "A rubbed plastic rod near two streams";
    particles = <Model f="H2O" dipole size="sm" caption="Water: a polar molecule" />;
    particlesSub = "Why water responds";
    symbols = <WorkingLines lines={[{ text: `water μ = ${DIPOLE_D.H2O} D; hexane ≈ 0 D` }, ...(done ? [{ text: "caveat: induced charge on the stream also matters; dipole moments are the real evidence", muted: true }] : [])]} />;
  } else if (round?.id === "nf3") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        <Model f="NH3" dipole={acted} size="sm" caption={`NH₃: ${DIPOLE_D.NH3} D`} />
        <Model f="NF3" dipole={acted} size="sm" caption={`NF₃: ${DIPOLE_D.NF3} D`} />
      </div>
    );
    seeSub = "Same shape, different polarity";
    particles = (
      <div className="flex flex-wrap justify-center gap-3">
        <LewisDiagram s={modelFor("NH3").structure} size="sm" />
        <LewisDiagram s={modelFor("NF3").structure} size="sm" />
      </div>
    );
    symbols = <WorkingLines lines={[{ text: "N–H dipoles point towards N (with the lone pair)" }, { text: "N–F dipoles point away from N (against the lone pair)" }, ...(done ? [{ text: `model sum: NH₃ ${modelFor("NH3").dipole.magnitude.toFixed(2)}, NF₃ ${modelFor("NF3").dipole.magnitude.toFixed(2)}`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const m = modelFor(benchF);
    see = <Model f={benchF} dipole={benchDipole} />;
    seeSub = `${pretty(benchF)}: drag or use the arrow keys`;
    particles = <LewisDiagram s={m.structure} size="sm" />;
    symbols = (
      <WorkingLines
        lines={[
          { text: `${m.shape.notation}: ${m.shape.bonded} bonded atom${m.shape.bonded > 1 ? "s" : ""}, ${m.shape.lonePairs} lone pair${m.shape.lonePairs === 1 ? "" : "s"} (steric number ${m.shape.steric})` },
          { text: `electron geometry ${m.shape.electronGeometry}; shape ${m.shape.shape}`, strong: true },
          { text: `ideal angle${m.shape.idealAngles.length > 1 ? "s" : ""}: ${m.shape.idealAngles.map((a) => `${a}°`).join(" and ")}${ANGLE_DEG[benchF] !== undefined ? `; measured ${ANGLE_DEG[benchF]}°` : ""}` },
          { text: `${m.dipole.polar ? "polar" : "non-polar"}${DIPOLE_D[benchF] !== undefined ? ` (μ = ${DIPOLE_D[benchF]} D)` : ""}`, muted: !m.dipole.polar },
        ]}
      />
    );
  } else {
    see = (
      <div className="flex flex-wrap justify-center gap-1">
        {["BF3", "NH3", "SF4", "XeF4"].map((x) => (
          <Model key={x} f={x} size="sm" />
        ))}
      </div>
    );
    seeSub = "Four of the shapes";
    particles = <p className="text-sm">Count the pairs around the central atom; arrange them as far apart as possible; name the shape by where the atoms are.</p>;
    particlesSub = "The recipe";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "2 linear · 3 trigonal planar · 4 tetrahedral · 5 trigonal bipyramidal · 6 octahedral" }, { text: "lp–lp > lp–bp > bp–bp: lone pairs squeeze angles", strong: true }, { text: "polar = polar bonds + an unsymmetrical shape" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Tie 2, 3, 4, 5 and then 6 balloons together at their knots and let them settle. Try each; turn the model by dragging it.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Number of balloons">
            {DOMAIN_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={domains === n}
                onClick={() => {
                  setDomains(n);
                  setSeen((s) => new Set(s).add(n));
                  pulse();
                }}
                className={pill(domains === n)}
              >
                {n} balloons{seen.has(n) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === DOMAIN_COUNTS.length && (
            <LevelLines
              levels={{
                see: "Each number of balloons settles into one shape: a line, a triangle, a tetrahedron, a double pyramid, an octahedron.",
                particles: "Electron pairs around an atom repel just as the balloons crowd each other.",
                symbols: "VSEPR: valence shell electron pair repulsion.",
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
          prompt={<p>From balloons to bond angles to dipoles: what are the VSEPR rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="VSEPR theory">
            <ul className="list-disc space-y-1 pl-5">
              <li>Count the electron pairs (domains) on the central atom: each bonded atom counts once, whatever the bond order; each lone pair once.</li>
              <li>They spread as far apart as possible: 2 linear, 3 trigonal planar, 4 tetrahedral, 5 trigonal bipyramidal, 6 octahedral.</li>
              <li>Lone pairs repel most (lp–lp &gt; lp–bp &gt; bp–bp): they squeeze bond angles and take the roomiest positions (equatorial in a bipyramid; opposite each other in an octahedron).</li>
              <li>The shape is named by the atoms: bent, trigonal pyramidal, see-saw, T-shaped, square planar…</li>
              <li>
                <strong>Polarity:</strong> polar bonds in an unsymmetrical shape give a dipole moment; in a symmetrical shape they cancel.
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <label htmlFor="shape-formula" className="text-foreground-muted">
              Molecule
            </label>
            <select id="shape-formula" value={benchF} onChange={(e) => setBenchF(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
              {SHAPE_LIBRARY.map((f) => (
                <option key={f} value={f}>
                  {pretty(f)}
                </option>
              ))}
            </select>
          </div>
          <button type="button" aria-pressed={benchDipole} onClick={() => setBenchDipole((d) => !d)} className={pill(benchDipole)}>
            Show net dipole
          </button>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.3" }]}
      title="The shapes of molecules"
      chips={[{ label: "Syllabus · Unit 4: “geometry of covalent molecules, VSEPR theory”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the electrons are" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "VSEPR bookkeeping" }}
      pulseKey={pulseKey}
    />
  );
}
