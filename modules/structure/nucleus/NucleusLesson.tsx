"use client";

import { useEffect, useMemo, useState } from "react";
import { elementByZ } from "@/chem-data/elements";
import { seededRng } from "@/chem-engine/structure/noise";
import { FOIL_ATOMS_PER_M2, closestApproach, fractionBeyond, histogram, nuclide, simulateNuclear } from "@/chem-engine/structure/rutherford";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { LogLengths } from "../waves/Scenes";
import {
  ALPHAS,
  ALUMINIUM,
  ALUMINIUM_HIST,
  CHECK_QUESTIONS,
  COLLAPSE_S,
  D_GOLD_FM,
  FOILS,
  FOIL_UM,
  GOLD,
  GOLD_BACK,
  GOLD_HIST,
  LESSON_STEPS,
  MOSELEY,
  THOMSON_HIST,
  beyond,
} from "./lessonScript";
import { AngleHistogram, CollapseSpiral, MoseleyPlot, NucleusPaths, NuclideSymbol, ScatterRing, ThomsonAtom } from "./Scenes";

type Stage = "idle" | "running" | "done";

/** A display sample of flashes: every large deflection, plus a thin sprinkling of the many small ones. */
function flashes(angles: number[], upTo: number): number[] {
  const shown = angles.slice(0, upTo);
  return [...shown.filter((a) => a > 5), ...shown.filter((a) => a <= 5).filter((_, i) => i % 400 === 0)];
}

/** Lesson 2.2 — The nuclear atom. */
export function NucleusLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"model" | "setup">("model");
  const [seen, setSeen] = useState<Set<string>>(new Set(["model"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"scatter" | "nuclide">("scatter");
  const [foil, setFoil] = useState(79);
  const [ke, setKe] = useState(5);
  const [p, setP] = useState(6);
  const [n, setN] = useState(6);
  const [e, setE] = useState(6);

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
  if (step.kind === "observe") canNext = seen.size === 2;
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
    setView("model");
    setSeen(new Set(["model"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const benchAngles = useMemo(() => simulateNuclear(ALPHAS, ke, foil, seededRng(77 + foil + ke * 10)), [foil, ke]);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "Rutherford, Geiger and Marsden, 1909–1911";
  let particlesSub = "Which model fits?";

  if (step.kind === "observe") {
    see =
      view === "model" ? (
        <ThomsonAtom />
      ) : (
        <ScatterRing angles={[]} label="An α source, a gold foil about 2000 atoms thick, and a zinc sulfide screen that flashes where each α particle lands" />
      );
    seeSub = view === "model" ? "The model to be tested" : "The apparatus, from above";
    particles = <p className="text-sm text-foreground-muted">{view === "model" ? "Thomson's atom: no part of it is dense enough to push hard on anything." : "α particles: helium nuclei, positive and heavy, shot out at about 5 MeV."}</p>;
    symbols = <WorkingLines lines={[{ text: "α particle: charge +2e, mass ≈ 4 u, about 7400 electrons' worth" }]} />;
  } else if (round?.id === "thomson") {
    const upTo = Math.round(prog * ALPHAS);
    see = <ScatterRing angles={acted ? flashes(GOLD, upTo) : []} label={acted ? `${upTo.toLocaleString("en-IN")} α particles counted` : "Ready to fire"} />;
    particles = <AngleHistogram series={[{ label: "Thomson's prediction", colour: "#9a9ca3", bins: THOMSON_HIST }, ...(done ? [{ label: "measured (simulated)", colour: "#fde047", bins: GOLD_HIST }] : [])]} />;
    particlesSub = "How many at each angle";
    symbols = <WorkingLines lines={[{ text: `counted: ${upTo.toLocaleString("en-IN")}` }, ...(done ? [{ text: `beyond 10°: ${beyond(GOLD, 10)};  beyond 90°: ${GOLD_BACK}`, strong: true }, { text: "Thomson's model predicts none beyond about 3°.", muted: true }] : [])]} />;
  } else if (round?.id === "empty") {
    see = acted ? <NucleusPaths impacts={[0.08, 0.3, 0.8, 1.6, 3, 5, -0.4, -1.2, -2.5, -4.5]} /> : <ScatterRing angles={flashes(GOLD, ALPHAS)} label="The flashes so far" />;
    seeSub = acted ? "Inside the foil, hugely magnified" : "The result";
    particles = <p className="text-sm">{acted ? "A tiny, dense, positive nucleus; the rest of the atom is nearly empty, with electrons far out." : "What must the atom be like?"}</p>;
    particlesSub = "The nuclear model";
    symbols = <WorkingLines lines={[{ text: "head-on: ½mv² = kZze²/d" }, ...(acted ? [{ text: `d = ${D_GOLD_FM.toFixed(1)} fm for 5 MeV α on gold: the nucleus is smaller than this`, strong: true }] : [])]} />;
  } else if (round?.id === "size") {
    see = acted ? (
      <LogLengths
        items={[
          { label: "nucleus", metres: 1e-15, colour: "#f97316" },
          { label: "atom", metres: 1e-10, colour: "#38bdf8" },
          { label: "cricket ball", metres: 0.07, colour: "#9a9ca3" },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Atom ~10⁻¹⁰ m. Nucleus?</p>
    );
    seeSub = "Sizes on a log scale";
    particles = <p className="text-sm">{acted ? "If the nucleus were a cricket ball, the atom would be about 5 km across." : ""}</p>;
    symbols = <WorkingLines lines={acted ? [{ text: "atom ≈ 10⁻¹⁰ m;  nucleus ≈ 10⁻¹⁵ m" }, { text: "ratio ≈ 10⁵", strong: true }] : [{ text: "?" }]} />;
  } else if (round?.id === "aluminium") {
    see = (
      <AngleHistogram
        series={[
          { label: "gold (Z = 79)", colour: "#fde047", bins: GOLD_HIST },
          ...(acted ? [{ label: "aluminium (Z = 13)", colour: "#9a9ca3", bins: ALUMINIUM_HIST.map((c, i) => (i * 10 < prog * 180 ? c : 0)) }] : []),
        ]}
      />
    );
    seeSub = "Same number of atoms in the beam's path";
    particles = <p className="text-sm">{acted ? "A smaller nuclear charge pushes less hard: an α must pass much closer to be thrown wide." : "Lighter atoms, smaller charge…"}</p>;
    symbols = (
      <WorkingLines
        lines={[
          { text: `beyond 30°: gold ${beyond(GOLD, 30)}, aluminium ${acted ? beyond(ALUMINIUM, 30) : "?"}` },
          ...(done ? [{ text: `Rutherford: count ∝ Z², so (79/13)² ≈ ${((79 / 13) ** 2).toFixed(0)} times fewer`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "collapse") {
    see = <CollapseSpiral progress={acted ? prog : 0} />;
    seeSub = "A classical electron in Rutherford's atom";
    particles = <p className="text-sm">{acted ? "Radiating continuously, the electron loses energy and falls inwards." : "An orbiting electron is always accelerating."}</p>;
    symbols = <WorkingLines lines={[{ text: "accelerating charge → radiates energy (classical electromagnetism)" }, ...(done ? [{ text: `collapse time ≈ ${sci(COLLAPSE_S, 1)} s`, strong: true }, { text: "Real atoms are stable, so something is missing: the quantum (2.3, 2.4).", muted: true }] : [])]} />;
  } else if (round?.id === "moseley") {
    const shown = Math.round(prog * MOSELEY.length);
    see = <MoseleyPlot points={MOSELEY} shown={acted ? shown : 0} byMass={false} />;
    seeSub = "√ν against position in the table";
    particles = done ? <MoseleyPlot points={MOSELEY} shown={MOSELEY.length} byMass /> : <p className="text-sm text-foreground-muted">Against atomic mass, Co and Ni swap places.</p>;
    particlesSub = "The same data against atomic mass";
    symbols = <WorkingLines lines={[{ text: "Kα: ν = ¾ R∞c (Z − 1)²" }, ...(done ? [{ text: "√ν ∝ Z − 1: equal steps; Z is measurable", strong: true }, { text: "Co: Z 27, 58.93 u; Ni: Z 28, 58.69 u", muted: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "scatter") {
      const f = FOILS.find((x) => x.Z === foil)!;
      const back = beyond(benchAngles, 90);
      const expected = fractionBeyond(Math.PI / 2, ke, foil, FOIL_ATOMS_PER_M2) * ALPHAS;
      see = <ScatterRing angles={flashes(benchAngles, ALPHAS)} label={`${f.name} foil, ${ke} MeV α particles`} />;
      seeSub = "Your run";
      particles = <AngleHistogram series={[{ label: f.name, colour: "#fde047", bins: histogram(benchAngles) }]} />;
      particlesSub = "Counts at each angle";
      symbols = (
        <WorkingLines
          lines={[
            { text: `closest approach d = kZze²/KE = ${(closestApproach(ke, foil) * 1e15).toFixed(1)} fm` },
            { text: `beyond 90°: ${back} counted; Rutherford's formula expects ${expected.toFixed(1)}`, strong: true },
            { text: `foil: ${FOIL_UM.toFixed(2)} µm of gold, or the same number of atoms of the others`, muted: true },
          ]}
        />
      );
    } else {
      const nu = nuclide(p, n, e);
      const el = elementByZ(p);
      see = <NuclideSymbol symbol={el.symbol} Z={nu.Z} A={nu.A} charge={nu.charge} />;
      seeSub = el.name;
      particles = <p className="text-sm">{nu.charge === 0 ? "A neutral atom" : nu.charge > 0 ? `A cation: ${nu.charge} electron${nu.charge > 1 ? "s" : ""} short` : `An anion: ${-nu.charge} extra electron${nu.charge < -1 ? "s" : ""}`}. Change n to make isotopes of {el.name.toLowerCase()}.</p>;
      particlesSub = "What you built";
      symbols = <WorkingLines lines={[{ text: `Z = protons = ${p} (${el.symbol})` }, { text: `A = protons + neutrons = ${nu.A}`, strong: true }, { text: `charge = protons − electrons = ${nu.charge > 0 ? "+" : ""}${nu.charge}` }]} />;
    }
  } else {
    see = <NuclideSymbol symbol="Cl" Z={17} A={37} charge={0} />;
    seeSub = "The notation";
    particles = (
      <div className="grid w-full grid-cols-2 gap-2 text-xs">
        <div className="rounded border border-panel-border p-2">
          <div className="font-semibold">Isotopes: same Z</div>
          <p className="text-foreground-muted">³⁵₁₇Cl, ³⁷₁₇Cl (lesson 1.5); ¹H, ²H, ³H</p>
        </div>
        <div className="rounded border border-panel-border p-2">
          <div className="font-semibold">Isobars: same A</div>
          <p className="text-foreground-muted">¹⁴₆C and ¹⁴₇N</p>
        </div>
      </div>
    );
    particlesSub = "Families of nuclides";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "Z = number of protons (atomic number)" }, { text: "A = protons + neutrons (mass number)", strong: true }, { text: "neutral atom: electrons = Z" }]} /> : <p className="text-sm text-foreground-muted">Reveal the summary.</p>;
  }

  const counter = (label: string, value: number, set: (v: number) => void, min: number, max: number) => (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-24 text-foreground-muted">{label}</span>
      <button type="button" aria-label={`Fewer ${label}`} onClick={() => set(Math.max(min, value - 1))} className="rounded border border-panel-border px-2 hover:border-accent">
        −
      </button>
      <span className="w-8 text-center font-mono">{value}</span>
      <button type="button" aria-label={`More ${label}`} onClick={() => set(Math.min(max, value + 1))} className="rounded border border-panel-border px-2 hover:border-accent">
        +
      </button>
    </div>
  );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>By 1904 the electron was known. Atoms are neutral, so they must also hold positive charge. Thomson suggested how. Rutherford set out to test it.</p>
          <div className="flex gap-2">
            {(
              [
                ["model", "Thomson's model"],
                ["setup", "Rutherford's apparatus"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  setSeen((s) => new Set(s).add(v));
                  pulse();
                }}
                className={`rounded-full border px-3 py-1 text-xs ${view === v ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && (
            <LevelLines
              levels={{
                see: "A thin gold foil in the path of α particles, and a screen all round to catch them.",
                particles: "In Thomson's atom the positive charge is spread thin, so it can only nudge an α particle.",
                symbols: "Prediction: every α particle deflected by at most a few degrees.",
              }}
            />
          )}
        </>
      )}

      {round && (
        <>
          {round.beyond && <p className="text-[10px] uppercase tracking-wide text-foreground-muted">Beyond NCERT: the experiment behind the idea</p>}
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
        </>
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={<p>The atom has a tiny nucleus holding its protons and neutrons, with electrons around it. How do we write down what an atom or ion contains?</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="The nuclear atom">
            <ul className="list-disc space-y-1 pl-5">
              <li>Almost all the mass and all the positive charge are in a nucleus about 10⁵ times smaller than the atom.</li>
              <li>
                <strong>Atomic number Z</strong> = protons (= electrons in the neutral atom); measured directly by Moseley.
              </li>
              <li>
                <strong>Mass number A</strong> = protons + neutrons. Written ᴬ_Z X.
              </li>
              <li>
                <strong>Isotopes</strong>: same Z, different A. <strong>Isobars</strong>: same A, different Z.
              </li>
              <li>Its flaw: classically, orbiting electrons should spiral into the nucleus.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["scatter", "Scattering"],
                ["nuclide", "Nuclide builder"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={benchMode === m}
                onClick={() => {
                  setBenchMode(m);
                  pulse();
                }}
                className={`rounded-full border px-3 py-1 text-xs ${benchMode === m ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {benchMode === "scatter" ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {FOILS.map((f) => (
                  <button
                    key={f.symbol}
                    type="button"
                    aria-pressed={foil === f.Z}
                    onClick={() => setFoil(f.Z)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${foil === f.Z ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {f.name} (Z = {f.Z})
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="ke" className="w-28 text-foreground-muted">
                  α energy
                </label>
                <input id="ke" type="range" min={2} max={8} step={0.5} value={ke} onChange={(ev) => setKe(Number(ev.target.value))} className="flex-1" />
                <span className="w-16 text-right font-mono text-xs">{ke} MeV</span>
              </div>
              <p className="text-xs text-foreground-muted">Each run fires {ALPHAS.toLocaleString("en-IN")} α particles; the counts carry natural statistical scatter.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {counter("protons", p, setP, 1, 36)}
              {counter("neutrons", n, setN, 0, 50)}
              {counter("electrons", e, setE, 0, 40)}
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.2" }]}
      title="The nuclear atom"
      chips={[{ label: "Syllabus · Unit 2: “Atomic Models”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the atom does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The numbers" }}
      pulseKey={pulseKey}
    />
  );
}
