"use client";

import { useEffect, useState } from "react";
import { SmilesError, parseSmiles } from "@/chem-engine/organic/molecule";
import { nameOf } from "@/components/chem/ReactionScheme";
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
import { BENCH_PRESETS, CHECK_QUESTIONS, FUMARIC, LESSON_STEPS, MALEIC, PAIRS, cisTransNames, stereo } from "./lessonScript";
import { AlkeneDrawing, MeltScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "dissolve" | "melt";

const ACID: [string, string] = ["COOH", "H"];
const cisPair = (a: [string, string], b: [string, string]) => ({ left: a, right: b });
const transPair = (a: [string, string], b: [string, string]) => ({ left: a, right: [b[1], b[0]] as [string, string] });

/** Lesson 9.3 — The double bond and cis/trans. */
export function CisTransLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("dissolve");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("CC=CCC");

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
    setObs("dissolve");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const acids = (opts: { ring?: boolean; rotate?: number } = {}) => (
    <div className="flex w-full flex-wrap justify-center gap-2">
      <AlkeneDrawing {...cisPair(ACID, ACID)} caption="maleic acid (cis)" ring={opts.ring ? "top" : "none"} size={200} />
      <AlkeneDrawing {...transPair(ACID, ACID)} caption="fumaric acid (trans)" size={200} rotate={opts.rotate} />
    </div>
  );

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "dissolve") {
      see = (
        <TestTubes
          tubes={[
            { label: "maleic acid", sub: "1 g in 10 g water", water: null, precipitate: "#f5f5f4", precipitateAmount: Math.max(0, 1 - t * 2) },
            { label: "fumaric acid", sub: "1 g in 10 g water", water: null, precipitate: "#f5f5f4", precipitateAmount: Math.max(0.85, 1 - t * 0.2) },
          ]}
          cols={2}
          caption="Shaken with water at room temperature"
        />
      );
      seeSub = "Two white solids, both C₄H₄O₄";
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: `maleic acid: dissolves (≈ ${MALEIC.solubility} g per 100 g)`, strong: true }, { text: `fumaric acid: barely (≈ ${FUMARIC.solubility} g per 100 g)`, strong: true }] : [{ text: "shaking…" }]} />;
    } else {
      const tC = 20 + t * 280;
      see = <MeltScene tC={tC} items={[{ label: "maleic", mpC: MALEIC.mpC }, { label: "fumaric", mpC: FUMARIC.mpC }]} />;
      seeSub = "Heating in melting-point tubes";
      symbols = <WorkingLines lines={[{ text: `maleic acid melts at ≈ ${MALEIC.mpC} °C (and gives off water)` }, ...(tC >= FUMARIC.mpC ? [{ text: `fumaric acid at ≈ ${FUMARIC.mpC} °C`, strong: true }] : [])]} />;
    }
    particles = <p className="text-sm">Both are HOOC–CH=CH–COOH: the same atoms joined by the same bonds.</p>;
  } else if (round?.id === "locked") {
    const rot = acted ? Math.sin(prog * Math.PI) * 90 : 0;
    see = acids({ rotate: rot });
    seeSub = acted ? `Twisting one carbon by ${Math.round(rot)}°` : "cis and trans";
    particles = <p className="text-sm">{rot > 20 ? "Twisted: the p orbitals no longer overlap side-on, so the π bond (red, dashed) is broken." : "The π bond: two p orbitals overlapping side-on, above and below the plane. They only overlap while the two ends stay flat."}</p>;
    particlesTitle = "The π bond";
    symbols = <WorkingLines lines={[{ text: "rotating ethane: ≈ 12.5 kJ mol⁻¹ (9.1)" }, { text: "rotating a C=C: ≈ 250 kJ mol⁻¹ (break the π bond)", strong: done }, ...(done ? [{ text: "cis: same side · trans: opposite sides" }] : [])]} />;
  } else if (round?.id === "anhydride") {
    const tC = 20 + prog * 280;
    see = acids({ ring: prog > 0.45 });
    seeSub = prog > 0.45 ? "The two –COOH groups of maleic acid are neighbours" : "Heating…";
    particles = <MeltScene tC={tC} items={[{ label: "maleic", mpC: MALEIC.mpC }, { label: "fumaric", mpC: FUMARIC.mpC }]} />;
    particlesTitle = "Heating both";
    symbols = <WorkingLines lines={[...(tC > 140 ? [{ text: "maleic acid → maleic anhydride + H₂O", strong: true }] : []), ...(done ? [{ text: "fumaric acid: no anhydride; melts at ≈ 287 °C" }] : [])]} />;
  } else if (round?.id === "which") {
    const list = ["CC=CC", "CC=CCC", "C=CCC", "C=C(C)C", "CC=C(C)C"];
    const upTo = !acted ? 0 : Math.ceil(prog * list.length);
    see = (
      <ul className="w-full space-y-1 text-sm">
        {list.map((s, i) => {
          const d = stereo(s)[0];
          return (
            <li key={s} className={`rounded border border-panel-border px-2 py-1 transition-opacity ${i < upTo ? "" : "opacity-40"}`}>
              <span className="font-semibold">{nameOf(parseSmiles(s))}</span>
              {i < upTo && <span className={d.hasIsomers ? " text-emerald-300" : " text-foreground-muted"}>{d.hasIsomers ? " · cis/trans" : " · no isomers"}</span>}
              {i < upTo && <span className="block text-xs text-foreground-muted">{d.why}</span>}
            </li>
          );
        })}
      </ul>
    );
    seeSub = "The engine checks each carbon of the C=C";
    const d = stereo("C=CCC")[0];
    particles = <AlkeneDrawing left={[d.ends[0].groups[1].label, d.ends[0].groups[0].label]} right={[d.ends[1].groups[0].label, d.ends[1].groups[1].label]} caption="but-1-ene: flip the left carbon and nothing changes" size={190} />;
    particlesTitle = "Why but-1-ene can't";
    symbols = <WorkingLines lines={done ? [{ text: "abC=Cab or abC=Cxy: two isomers", strong: true }, { text: "aaC=C…: one compound" }] : [{ text: "…" }]} />;
  } else if (round?.id === "dipole") {
    const p = PAIRS[1];
    see = (
      <div className="flex w-full flex-wrap justify-center gap-2">
        <AlkeneDrawing left={["Cl", "H"]} right={["Cl", "H"]} caption={`cis · μ = ${p.cis.mu} D · bp ${p.cis.bp} °C`} dipoles={prog > 0.3} size={200} />
        <AlkeneDrawing left={["Cl", "H"]} right={["H", "Cl"]} caption={`trans · μ = ${p.trans.mu} D · bp ${p.trans.bp} °C`} dipoles={prog > 0.3} size={200} />
      </div>
    );
    seeSub = "1,2-dichloroethene";
    particles = <p className="text-sm">{prog > 0.5 ? "cis: both C–Cl dipoles point up, so they add. trans: one up-left, one down-right, so they cancel." : "Each C–Cl bond is polar: Cl takes the electrons (3.5)."}</p>;
    particlesTitle = "Bond dipoles";
    symbols = <WorkingLines lines={PAIRS.map((x) => ({ text: `${x.name}: bp cis ${x.cis.bp} °C, trans ${x.trans.bp} °C; mp cis ${x.cis.mp}, trans ${x.trans.mp} °C`, strong: done }))} />;
  } else if (step.kind === "explore") {
    let data: { name: string; all: ReturnType<typeof stereo>; names: ReturnType<typeof cisTransNames> } | null = null;
    let err = "";
    try {
      const m = parseSmiles(smiles);
      data = { name: nameOf(m), all: stereo(smiles), names: cisTransNames(m) };
    } catch (e) {
      if (!(e instanceof SmilesError)) throw e;
      err = e.message;
    }
    const d = data?.all[0];
    particlesTitle = "Groups on each carbon";
    seeSub = data?.name ?? "";
    if (!data) {
      see = <p className="text-sm text-amber-300">{err}</p>;
      particles = null;
      symbols = null;
    } else if (!d) {
      see = <p className="text-sm text-amber-300">No C=C between two carbons: nothing to lock.</p>;
      particles = null;
      symbols = null;
    } else {
      const L = d.ends[0].groups;
      const R = d.ends[1].groups;
      see = d.hasIsomers ? (
        <div className="flex w-full flex-wrap justify-center gap-2">
          <AlkeneDrawing left={[L[0].label, L[1].label]} right={[R[0].label, R[1].label]} caption={data.names?.cis} size={200} />
          <AlkeneDrawing left={[L[0].label, L[1].label]} right={[R[1].label, R[0].label]} caption={data.names?.trans} size={200} />
        </div>
      ) : (
        <AlkeneDrawing left={[L[0].label, L[1].label]} right={[R[0].label, R[1].label]} caption={`${data.name}: one compound`} size={220} />
      );
      particles = <WorkingLines lines={[{ text: `left carbon: ${L.map((g) => g.label).join(", ")}${d.ends[0].different ? "" : " (identical)"}` }, { text: `right carbon: ${R.map((g) => g.label).join(", ")}${d.ends[1].different ? "" : " (identical)"}` }]} />;
      symbols = <WorkingLines lines={[{ text: d.hasIsomers ? "two geometrical isomers" : "no geometrical isomers", strong: true }, { text: d.why }, ...(data.all.length > 1 ? [{ text: `(${data.all.length} C=C bonds; showing the first)` }] : [])]} />;
    }
  } else {
    see = (
      <div className="flex w-full flex-wrap justify-center gap-2">
        <AlkeneDrawing left={["CH₃", "H"]} right={["CH₃", "H"]} caption="cis-but-2-ene" size={180} />
        <AlkeneDrawing left={["CH₃", "H"]} right={["H", "CH₃"]} caption="trans-but-2-ene" size={180} />
      </div>
    );
    seeSub = "The simplest pair";
    particles = acids();
    particlesTitle = "Maleic and fumaric acid";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "no rotation about C=C (π bond)", strong: true }, { text: "two different groups on each carbon → cis + trans" }, { text: "cis: often polar, higher bp" }, { text: "trans: packs better, higher mp" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two white solids from the stockroom, both with the formula HOOC–CH=CH–COOH. Try them.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["dissolve", "Shake with water"],
                ["melt", "Heat them"],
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
                see: "Maleic acid dissolves easily and melts at about 135 °C; fumaric acid hardly dissolves and stays solid to about 287 °C.",
                particles: "Same atoms, same bonds: the difference must be in how the groups are arranged in space.",
                symbols: "Both HOOC–CH=CH–COOH, but two different compounds.",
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
          prompt={<p>When does an alkene come in two forms, and how do they differ?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Geometrical isomerism">
            <ul className="list-disc space-y-1 pl-5">
              <li>A C=C is a σ bond plus a π bond (sideways overlap of p orbitals on two sp² carbons); rotation would break the π bond, so it doesn&apos;t happen at room temperature.</li>
              <li>If each carbon of the C=C carries two different groups, two isomers exist: cis (like groups on the same side) and trans (opposite sides).</li>
              <li>They have different physical properties: cis isomers are often polar (higher bp); trans isomers pack better (higher mp). Only cis groups are close enough to react together (maleic anhydride).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">SMILES</span>
            <input value={smiles} onChange={(e) => setSmiles(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Alkene SMILES" />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alkene">
            {BENCH_PRESETS.map((p) => (
              <button key={p.smiles} type="button" aria-pressed={smiles === p.smiles} onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.3" }]}
      title="The double bond and cis/trans"
      chips={[{ label: "Syllabus · Unit 9: “structure of double bond (ethene), geometrical isomerism”" }, { label: "NCERT Class XI · Ch. 9" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Working" }}
      pulseKey={pulseKey}
    />
  );
}
