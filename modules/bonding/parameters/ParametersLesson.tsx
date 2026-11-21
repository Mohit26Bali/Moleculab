"use client";

import { useEffect, useState } from "react";
import { BOND_DATA, COVALENT_CHARACTER_BENCH } from "@/chem-data/bonds";
import { COVALENT_RADIUS_PM, IONIC_RADIUS_PM, ionRadius } from "@/chem-data/radii";
import { bondDatum, covalentCharacter, fullyIonicD, percentIonic, series } from "@/chem-engine/bonding/parameters";
import { SILVER } from "@/chem-engine/reactions/halogens";
import { Model3D } from "@/components/chem/Model3D";
import { ScaleRow, type ScaleItem } from "@/components/chem/ScaleRow";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { HYDROCARBONS } from "../overlap/hydrocarbons";
import { CHECK_QUESTIONS, EXPERIMENTS, FAJANS_PAIRS, HCL, HCL_FULL, HCL_PERCENT, LESSON_STEPS, type ExperimentId } from "./lessonScript";
import { BondBars, HeatScene, IonicBar, PolariseScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "bonds" | "fajans" | "percent";

const ionName = (id: string) => {
  const i = ionRadius(id);
  return `${i.symbol}${Math.abs(i.charge) > 1 ? ["", "", "²", "³"][Math.abs(i.charge)] : ""}${i.charge > 0 ? "⁺" : "⁻"}`;
};
const ionItems = (ids: string[]): ScaleItem[] => ids.map((id) => ({ label: ionName(id), pm: ionRadius(id).pm, kind: "ionic", charge: ionRadius(id).charge }));
const CATIONS = IONIC_RADIUS_PM.filter((i) => i.charge > 0).map((i) => i.id);
const ANIONS = IONIC_RADIUS_PM.filter((i) => i.charge < 0).map((i) => i.id);
const HALIDES = ["F", "Cl", "Br", "I"] as const;
const H_X = ["H–F", "H–Cl", "H–Br", "H–I"];
const C_C = ["C–C", "C=C", "C≡C"];

/** Lesson 4.4 — Bond parameters and polarity. */
export function ParametersLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ExperimentId>>(new Set());
  const [exp, setExp] = useState<ExperimentId>("ethanol");
  const run = useRun(3500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("bonds");
  const [benchBond, setBenchBond] = useState("N–N");
  const [cation, setCation] = useState("Li+");
  const [anion, setAnion] = useState("I-");
  const [mu, setMu] = useState(HCL.mu);
  const [dPm, setDPm] = useState(HCL.pm);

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
  if (step.kind === "observe") canNext = seen.size === EXPERIMENTS.length && !run.running;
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
    setExp("ethanol");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  /** How many of n items to show as a round runs. */
  const reveal = (n: number) => (done ? n : acted ? Math.min(n, Math.floor(prog * n) + 1) : 0);
  const bars = (bonds: string[], shown: number, highlight: string[] = []) => (
    <div className="grid w-full gap-2 sm:grid-cols-2">
      <BondBars title="Bond length" unit="pm" items={bonds.slice(0, Math.max(shown, 0)).map((b) => ({ label: b, value: bondDatum(b).pm }))} highlight={highlight} />
      <BondBars title="Bond enthalpy" unit="kJ mol⁻¹" items={bonds.slice(0, Math.max(shown, 0)).map((b) => ({ label: b, value: bondDatum(b).kJ }))} highlight={highlight} />
    </div>
  );

  const experiment = (id: ExperimentId, t: number) => {
    if (id === "ethanol")
      return (
        <TestTubes
          cols={2}
          caption="LiCl and NaCl, each shaken with ethanol"
          tubes={COVALENT_CHARACTER_BENCH.ethanol.map((e) => ({ label: e.salt, sub: t > 0.6 ? (e.dissolves ? "dissolves" : "barely dissolves") : "in ethanol", water: null, precipitate: "#f5f5f4", precipitateAmount: e.dissolves ? Math.max(0, 1 - t * 1.4) : 1 - 0.15 * t }))}
        />
      );
    if (id === "heat") return <HeatScene t={t} sublimeC={COVALENT_CHARACTER_BENCH.sublimesAtC.AlCl3} meltC={COVALENT_CHARACTER_BENCH.meltsAtC.NaCl} />;
    return (
      <TestTubes
        cols={4}
        caption="Silver nitrate added to each sodium halide"
        tubes={HALIDES.map((h) => ({ label: `Ag${h}`, sub: SILVER[h].precipitate ? SILVER[h].colourName : "no precipitate", water: null, precipitate: SILVER[h].precipitate ? SILVER[h].colour : undefined, precipitateAmount: SILVER[h].precipitate ? Math.min(1, t * 1.3) : 0 }))}
      />
    );
  };
  const EXP_IONS: Record<ExperimentId, string[]> = { ethanol: ["Li+", "Na+", "Cl-"], heat: ["Al3+", "Na+", "Cl-"], silver: ["Ag+", "F-", "Cl-", "Br-", "I-"] };
  const EXP_LINES: Record<ExperimentId, string> = {
    ethanol: "LiCl dissolves in ethanol; NaCl barely does",
    heat: `AlCl₃ sublimes ≈ ${COVALENT_CHARACTER_BENCH.sublimesAtC.AlCl3} °C; NaCl still solid (melts ${COVALENT_CHARACTER_BENCH.meltsAtC.NaCl} °C)`,
    silver: "AgF soluble · AgCl white · AgBr cream · AgI yellow, least soluble",
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "The ions, to scale";

  if (step.kind === "observe") {
    const t = seen.has(exp) ? (run.running ? run.t : 1) : 0;
    see = experiment(exp, t);
    seeSub = EXPERIMENTS.find((e) => e.id === exp)!.label;
    particles = <ScaleRow items={ionItems(EXP_IONS[exp])} caption="Shannon ionic radii (lesson 3.3)" />;
    symbols = seen.size ? <WorkingLines lines={EXPERIMENTS.filter((e) => seen.has(e.id)).map((e) => ({ text: EXP_LINES[e.id] }))} /> : <p className="text-sm text-foreground-muted">Run an experiment.</p>;
  } else if (round?.id === "order") {
    const shown = reveal(3);
    const f = (["C2H6", "C2H4", "C2H2"] as const)[Math.max(0, shown - 1)];
    const h = HYDROCARBONS[f]();
    see = bars(C_C, shown);
    seeSub = "Carbon–carbon bonds";
    particles = <Model3D atoms={h.atoms} bonds={h.bonds} scale={58} size="sm" caption={["ethane: C–C", "ethene: C=C", "ethyne: C≡C"][Math.max(0, shown - 1)]} label={`${f}: carbon–carbon bond order ${Math.max(1, shown)}`} />;
    particlesSub = "The molecules";
    symbols = <WorkingLines lines={C_C.slice(0, shown).map((b) => ({ text: `${b}: order ${bondDatum(b).order}, ${bondDatum(b).pm} pm, ${bondDatum(b).kJ} kJ mol⁻¹` }))} />;
  } else if (round?.id === "halides") {
    const shown = reveal(4);
    see = bars(H_X, shown, done ? ["H–Cl", "H–I"] : []);
    seeSub = "Hydrogen halides";
    particles = <ScaleRow items={["H", ...HALIDES].map((s) => ({ label: s, pm: COVALENT_RADIUS_PM[s], kind: "covalent" as const }))} caption="Covalent radii (lesson 3.3)" />;
    particlesSub = "The atoms, to scale";
    symbols = <WorkingLines lines={H_X.slice(0, shown).map((b) => ({ text: `${b}: ${bondDatum(b).pm} pm, ${bondDatum(b).kJ} kJ mol⁻¹`, strong: done && (b === "H–Cl" || b === "H–I") }))} />;
  } else if (round?.id === "fajans") {
    const ix = done ? FAJANS_PAIRS.length - 1 : acted ? Math.min(FAJANS_PAIRS.length - 1, Math.floor(prog * FAJANS_PAIRS.length)) : 0;
    const [c, a] = FAJANS_PAIRS[ix];
    const local = acted && !done ? (prog * FAJANS_PAIRS.length) % 1 : 1;
    see = <PolariseScene cation={c} anion={a} t={acted ? Math.min(1, local * 1.6) : 0.2} />;
    seeSub = `${ionName(c)} and ${ionName(a)}`;
    particles = <ScaleRow items={ionItems(["Na+", "Li+", "Al3+", "Ag+", "Cl-", "I-"])} caption="Small, highly charged cations; large anions" />;
    symbols = (
      <WorkingLines
        lines={FAJANS_PAIRS.slice(0, ix + 1).map(([cc, aa]) => {
          const r = covalentCharacter(cc, aa);
          return { text: `${ionName(cc)} ${ionName(aa)}: Fajans rank ${r.score.toFixed(1)}${r.d10 ? " (+ d¹⁰)" : ""}`, strong: cc === c };
        })}
      />
    );
  } else if (round?.id === "percent") {
    see = acted ? <IonicBar muD={HCL.mu * Math.min(1, prog * 1.5)} fullD={HCL_FULL} percent={HCL_PERCENT * Math.min(1, prog * 1.5)} /> : <IonicBar muD={0} fullD={HCL_FULL} percent={0} />;
    seeSub = "Dipole moments of H–Cl";
    particles = <p className="text-sm">{done ? `δ+ H–Cl δ−: about ${HCL_PERCENT.toFixed(0)} % of a full charge at each end.` : "Fully ionic would mean H⁺ and Cl⁻: a whole electron's charge at each end."}</p>;
    particlesSub = "Fractions of a charge";
    symbols = <WorkingLines lines={[{ text: `μ (fully ionic) = 4.803 D × ${(HCL.pm / 100).toFixed(2)} Å = ${HCL_FULL.toFixed(2)} D` }, ...(done ? [{ text: `% ionic = ${HCL.mu} / ${HCL_FULL.toFixed(2)} × 100 = ${HCL_PERCENT.toFixed(1)} %`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "bonds") {
      const s = series(benchBond).map((b) => b.bond);
      see = bars(s, s.length, [benchBond]);
      seeSub = s.length > 1 ? "The same two atoms, different orders" : "One bond";
      particles = <p className="text-sm text-foreground-muted">All bonds in the table, by length: {[...BOND_DATA].sort((a, b) => a.pm - b.pm).map((b) => b.bond).join(", ")}.</p>;
      particlesSub = "Shortest to longest";
      symbols = <WorkingLines lines={series(benchBond).map((b) => ({ text: `${b.bond}: order ${b.order}, ${b.pm} pm, ${b.kJ} kJ mol⁻¹ (${b.source})`, strong: b.bond === benchBond }))} />;
    } else if (benchMode === "fajans") {
      const r = covalentCharacter(cation, anion);
      see = <PolariseScene cation={cation} anion={anion} />;
      seeSub = `${ionName(cation)} with ${ionName(anion)}`;
      particles = <ScaleRow items={ionItems([cation, anion])} caption="To scale" />;
      symbols = (
        <WorkingLines
          lines={[
            { text: `polarising power ∝ charge / r² = ${r.cation.charge} / ${(r.cation.pm / 100).toFixed(2)}²` },
            { text: `Fajans rank ${r.score.toFixed(1)} (NaCl ≈ ${covalentCharacter("Na+", "Cl-").score.toFixed(1)})`, strong: true },
            ...(r.d10 ? [{ text: "d¹⁰ cation: more covalent than the number suggests", muted: true }] : []),
            { text: "a ranking aid, not a measured quantity", muted: true },
          ]}
        />
      );
    } else {
      const ok = mu >= 0 && dPm > 0;
      const p = ok ? percentIonic(mu, dPm) : 0;
      see = <IonicBar muD={mu} fullD={fullyIonicD(Math.max(1, dPm))} percent={p} />;
      seeSub = "Measured against fully ionic";
      particles = <p className="text-sm text-foreground-muted">Try HF ({bondDatum("H–F").pm} pm, 1.78 D) or HI ({bondDatum("H–I").pm} pm, 0.38 D).</p>;
      particlesSub = "Suggestions";
      symbols = <WorkingLines lines={[{ text: `μ fully ionic = 4.803 × ${(dPm / 100).toFixed(2)} = ${fullyIonicD(Math.max(1, dPm)).toFixed(2)} D` }, { text: `% ionic = ${p.toFixed(1)} %`, strong: true }]} />;
    }
  } else {
    see = bars(C_C, 3);
    seeSub = "Order → length and strength";
    particles = <PolariseScene cation="Al3+" anion="Cl-" />;
    particlesSub = "Covalent character in an ionic bond";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "bond order ↑ → length ↓, enthalpy ↑" }, { text: "Fajans: small, highly charged cation + large anion → covalent", strong: true }, { text: "% ionic = μ / (e·d) × 100" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Three small experiments with compounds we&apos;d call ionic. Run each.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {EXPERIMENTS.map((e) => (
              <button
                key={e.id}
                type="button"
                disabled={run.running}
                aria-pressed={exp === e.id}
                onClick={() => {
                  setExp(e.id);
                  setSeen((s) => new Set(s).add(e.id));
                  run.start();
                  pulse();
                }}
                className={pill(exp === e.id)}
              >
                {e.label}
                {seen.has(e.id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === EXPERIMENTS.length && !run.running && (
            <LevelLines
              levels={{
                see: "LiCl dissolves in an organic solvent; AlCl₃ turns to vapour at a temperature where NaCl hasn't even softened; the silver halides darken and become less soluble from F to I.",
                particles: "These don't behave like a lattice of hard, separate ions. Look at the sizes: Li⁺ and Al³⁺ are small; I⁻ is large.",
                symbols: "First, some numbers for bonds in general; then the covalent side of ionic bonds.",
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
          prompt={<p>Bond length, strength and polarity: what are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Bond parameters">
            <ul className="list-disc space-y-1 pl-5">
              <li>Bond order ↑ (single → double → triple): length ↓, enthalpy ↑.</li>
              <li>Bonds to larger atoms are longer and weaker (H–F &gt; H–Cl &gt; H–Br &gt; H–I in strength).</li>
              <li>A difference in electronegativity makes a bond polar; % ionic character = μ / (e·d) × 100.</li>
              <li>
                <strong>Fajans&apos; rules:</strong> an ionic bond gains covalent character when the cation is small or highly charged (or d¹⁰), and when the anion is large. Bonding runs from ionic to covalent with no sharp line.
              </li>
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
                ["bonds", "Bond data"],
                ["fajans", "Fajans comparer"],
                ["percent", "% ionic"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "bonds" && (
            <div className="flex items-center gap-2">
              <label htmlFor="bond-pick" className="text-foreground-muted">
                Bond
              </label>
              <select id="bond-pick" value={benchBond} onChange={(e) => setBenchBond(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {BOND_DATA.map((b) => (
                  <option key={b.bond} value={b.bond}>
                    {b.bond}
                  </option>
                ))}
              </select>
            </div>
          )}
          {benchMode === "fajans" && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["cat-pick", "Cation", cation, setCation, CATIONS],
                  ["an-pick", "Anion", anion, setAnion, ANIONS],
                ] as const
              ).map(([id, l, v, set, list]) => (
                <label key={id} htmlFor={id} className="flex items-center gap-2">
                  <span className="text-foreground-muted">{l}</span>
                  <select id={id} value={v} onChange={(e) => set(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                    {list.map((x) => (
                      <option key={x} value={x}>
                        {ionName(x)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {benchMode === "percent" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">μ, D</span>
                <input type="number" step={0.01} min={0} value={mu} onChange={(e) => setMu(Number(e.target.value))} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1" aria-label="Measured dipole moment, debye" />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-foreground-muted">d, pm</span>
                <input type="number" step={1} min={1} value={dPm} onChange={(e) => setDPm(Number(e.target.value))} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1" aria-label="Bond length, pm" />
              </label>
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.4" }]}
      title="Bond parameters and polarity"
      chips={[{ label: "Syllabus · Unit 4: “bond parameters, covalent character of ionic bond, polar character of covalent bond”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Lengths, enthalpies, percentages" }}
      pulseKey={pulseKey}
    />
  );
}
