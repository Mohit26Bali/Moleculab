"use client";

import { useEffect, useState } from "react";
import { RingError, type Ring } from "@/chem-engine/hydrocarbons/aromaticity";
import { BenzeneRing } from "@/components/chem/BenzeneRing";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BROMINE, CHECK_QUESTIONS, HETERO, LESSON_STEPS, PALE_BROMINE, PERMANGANATE, RING_PRESETS, huckel, resonanceEnergy, ringPreset } from "./lessonScript";
import { BondLengths, HydrogenationLadder, RingCard } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "tests" | "enthalpy";

const RE = resonanceEnergy();

const testTubes = (t: number): Tube[] => [
  { label: "bromine water", sub: "+ cyclohexene", water: t > 0.4 ? null : BROMINE, hexane: null },
  { label: "bromine water", sub: "+ benzene", water: t > 0.4 ? PALE_BROMINE : BROMINE, hexane: t > 0.4 ? BROMINE : null },
  { label: "cold KMnO₄", sub: "+ cyclohexene", water: t > 0.5 ? "#a8a29e" : PERMANGANATE, precipitate: "#78350f", precipitateAmount: t > 0.5 ? 0.7 : 0 },
  { label: "cold KMnO₄", sub: "+ benzene", water: PERMANGANATE, hexane: null },
];

/** Lesson 9.6 — Benzene and aromaticity. */
export function BenzeneLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("tests");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [presetId, setPresetId] = useState<string>("tropylium");
  const [ring, setRing] = useState<Ring>(() => ringPreset("tropylium"));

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
    setObs("tests");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const edit = (patch: Partial<Ring>) => {
    setPresetId("");
    setRing((r) => ({ ...r, ...patch }));
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "The ring";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "tests") {
      see = <TestTubes tubes={testTubes(t)} cols={4} caption="Tests for unsaturation: cyclohexene against benzene" />;
      seeSub = "Shaken and left to settle";
      particles = <BenzeneRing groups={{}} caption="benzene, C₆H₆: as unsaturated as three double bonds" />;
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: "cyclohexene: bromine decolourised; KMnO₄ → brown", strong: true }, { text: "benzene: bromine just moves into the benzene layer; KMnO₄ stays purple", strong: true }] : [{ text: "shaking…" }]} />;
    } else {
      const s = t < 0.3 ? 0 : t < 0.65 ? 1 : 2;
      see = <HydrogenationLadder stage={Math.min(s, 1)} />;
      seeSub = "Enthalpy of hydrogenation (Unit 5)";
      particles = <p className="text-sm">Each C=C that takes up H₂ releases about 120 kJ mol⁻¹. Count the double bonds in Kekulé&apos;s benzene, and compare.</p>;
      particlesTitle = "Counting double bonds";
      symbols = <WorkingLines lines={[{ text: "C₆H₁₀ + H₂ → C₆H₁₂   ΔH = −120 kJ mol⁻¹" }, ...(s >= 1 ? [{ text: "C₆H₆ + 3H₂ → C₆H₁₂   ΔH = −208 kJ mol⁻¹", strong: true }] : [])]} />;
    }
  } else if (round?.id === "energy") {
    const s = !acted ? 1 : prog < 0.35 ? 1 : prog < 0.7 ? 2 : 3;
    see = <HydrogenationLadder stage={s} />;
    seeSub = "Expected against measured";
    particles = <BenzeneRing groups={{}} caption="the real molecule sits 152 kJ mol⁻¹ lower" />;
    particlesTitle = "Delocalised";
    symbols = <WorkingLines lines={[{ text: `expected: 3 × (−120) = ${RE.expected} kJ mol⁻¹` }, { text: `measured: ${RE.actual} kJ mol⁻¹` }, ...(done ? [{ text: `resonance energy = ${RE.resonance} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "bonds") {
    see = (
      <div className="flex w-full justify-center gap-4">
        <BondLengths real={false} />
        {prog > 0.4 && <BondLengths real />}
      </div>
    );
    seeSub = "Predicted against measured";
    particles = <p className="text-sm">{done ? "Six p orbitals, one on each sp² carbon, overlap all round the ring: one continuous π cloud above and one below the plane." : "Each carbon is sp² (4.5): three σ bonds at 120°, one p orbital left over."}</p>;
    particlesTitle = "The π cloud";
    symbols = <WorkingLines lines={[{ text: "C–C 154 pm;  C=C 133 pm" }, ...(prog > 0.4 ? [{ text: "benzene: all six 139 pm", strong: true }] : []), ...(done ? [{ text: "Kekulé I ↔ Kekulé II: one hybrid, not a flip" }] : [])]} />;
  } else if (round?.id === "substitution") {
    see = (
      <div className="flex w-full flex-wrap items-center justify-center gap-3">
        <BenzeneRing groups={{}} size={110} caption="benzene" />
        <div className="flex flex-col gap-2 text-xs">
          <span className={prog > 0.2 ? "text-rose-300" : "opacity-30"}>✗ + Br₂ (bromine water): addition would lose 152 kJ mol⁻¹</span>
          <span className={prog > 0.6 ? "text-emerald-300" : "opacity-30"}>✓ + Br₂ / FeBr₃: substitution keeps the ring</span>
        </div>
        {prog > 0.6 && <BenzeneRing groups={{ 1: "Br" }} size={110} caption="bromobenzene" />}
      </div>
    );
    seeSub = "Two possible paths";
    particles = <p className="text-sm">After the electrophile attacks (9.7), the arenium ion can either add Br⁻ (no more aromatic ring) or lose H⁺ (aromatic again). Losing H⁺ wins easily.</p>;
    particlesTitle = "The arenium ion's choice";
    symbols = <WorkingLines lines={done ? [{ text: "C₆H₆ + Br₂ → C₆H₅Br + HBr (FeBr₃)", strong: true }, { text: "forced additions: + 3H₂ (Ni) → C₆H₁₂;  + 3Cl₂ (UV) → C₆H₆Cl₆" }] : [{ text: "…" }]} />;
  } else if (round?.id === "huckel") {
    const ids = ["cyclobutadiene", "benzene", "cot"];
    const upTo = !acted ? 0 : Math.ceil(prog * 3);
    see = (
      <div className="flex w-full flex-wrap justify-center gap-2">
        {ids.map((id, i) => (
          <RingCard key={id} ring={ringPreset(id)} title={ringPreset(id).name} judge={i < upTo} />
        ))}
      </div>
    );
    seeSub = "Three rings with alternating bonds";
    particles = <p className="text-sm">Only some electron counts fill a ring&apos;s π orbitals into a stable closed shell: 2, 6, 10, 14…</p>;
    particlesTitle = "Electron counts";
    symbols = <WorkingLines lines={ids.slice(0, upTo).map((id) => ({ text: `${ringPreset(id).name}: ${huckel(ringPreset(id)).reasons.join("; ")}`, strong: id === "benzene" }))} />;
  } else if (step.kind === "explore") {
    let result: ReturnType<typeof huckel> | null = null;
    let err = "";
    try {
      result = huckel(ring);
    } catch (e) {
      if (e instanceof RingError) err = e.message;
      else throw e;
    }
    const title = presetId ? ringPreset(presetId).name : "your ring";
    if (result) {
      see = <RingCard ring={ring} title={title} hetero={presetId ? HETERO[presetId] : ring.heteroLonePair ? "X" : undefined} size={190} />;
      seeSub = `${title}: ${result.verdict}`;
      particles = <WorkingLines lines={result.reasons.map((r) => ({ text: r }))} />;
      particlesTitle = "Hückel's test";
      symbols = <WorkingLines lines={[{ text: `π electrons: ${result.piElectrons}`, strong: true }, { text: `planar: ${ring.planar ? "yes" : "no"};  fully conjugated: ${result.fullyConjugated ? "yes" : "no"}` }, { text: `verdict: ${result.verdict}`, strong: true }]} />;
    } else {
      see = <p className="text-sm text-amber-300">{err}</p>;
      particles = null;
      symbols = null;
    }
  } else {
    see = (
      <div className="flex w-full flex-wrap justify-center gap-2">
        {["benzene", "cp-anion", "tropylium", "cyclobutadiene", "cot", "cpd"].map((id) => (
          <RingCard key={id} ring={ringPreset(id)} title={ringPreset(id).name} size={104} />
        ))}
      </div>
    );
    seeSub = "Aromatic, antiaromatic, non-aromatic";
    particles = <HydrogenationLadder stage={3} />;
    particlesTitle = "The payoff: 152 kJ mol⁻¹";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "planar + cyclic + fully conjugated", strong: true }, { text: "+ (4n + 2) π electrons → aromatic" }, { text: "4n → antiaromatic (if it stays flat)" }, { text: "aromatic rings substitute, not add" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Benzene, C₆H₆, has only one H per carbon: by its formula it is very unsaturated. Does it behave like an alkene?</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["tests", "Bromine water and KMnO₄"],
                ["enthalpy", "Hydrogenate it"],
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
                see: "Benzene ignores bromine water and KMnO₄, and gives out much less heat on hydrogenation than three C=C bonds should.",
                particles: "Its π electrons are not in three separate double bonds.",
                symbols: "C₆H₆ + 3H₂ → C₆H₁₂: ΔH = −208, not −360 kJ mol⁻¹.",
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
          prompt={<p>What makes benzene special, and which other rings share it?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Aromaticity">
            <ul className="list-disc space-y-1 pl-5">
              <li>Benzene&apos;s six π electrons are delocalised over all six carbons: all C–C bonds 139 pm; drawn as a circle in a hexagon, or as two Kekulé resonance structures.</li>
              <li>Delocalisation lowers its energy by about 150 kJ mol⁻¹ (resonance energy), so it resists addition and prefers substitution.</li>
              <li>Hückel&apos;s rule: a planar, cyclic, fully conjugated system with (4n + 2) π electrons is aromatic (benzene, C₅H₅⁻, C₇H₇⁺, pyridine, pyrrole).</li>
              <li>With 4n π electrons it is antiaromatic (cyclobutadiene); not planar or not fully conjugated, non-aromatic (cyclooctatetraene, cyclopentadiene).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ring">
            {RING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={presetId === p.id}
                onClick={() => {
                  setPresetId(p.id);
                  setRing(p);
                }}
                className={pill(presetId === p.id)}
              >
                {p.formula}
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground-muted">Or build your own:</p>
          {(
            [
              ["Ring atoms", ring.size, 3, 10, (v: number) => edit({ size: v, piBonds: Math.min(ring.piBonds, Math.floor(v / 2)) }), "Ring size"],
              ["Double bonds", ring.piBonds, 0, Math.floor(ring.size / 2), (v: number) => edit({ piBonds: v }), "Double bonds"],
            ] as const
          ).map(([label, value, min, max, set, aria]) => (
            <label key={label} className="flex items-center gap-2">
              <span className="w-24 text-foreground-muted">{label}</span>
              <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label={aria} />
              <span className="w-6 text-right font-mono">{value}</span>
            </label>
          ))}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Charge">
            {(
              [
                [-1, "anion (−)"],
                [0, "neutral"],
                [1, "cation (+)"],
              ] as const
            ).map(([c, l]) => (
              <button key={c} type="button" aria-pressed={ring.charge === c} onClick={() => edit({ charge: c, heteroLonePair: c !== 0 ? false : ring.heteroLonePair })} className={pill(ring.charge === c)}>
                {l}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!ring.heteroLonePair} onChange={(e) => edit({ heteroLonePair: e.target.checked, charge: e.target.checked ? 0 : ring.charge })} aria-label="Heteroatom lone pair" />
            <span>A ring N, O or S gives its lone pair</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={ring.planar} onChange={(e) => edit({ planar: e.target.checked })} aria-label="Planar" />
            <span>Planar</span>
          </label>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.6" }]}
      title="Benzene and aromaticity"
      chips={[{ label: "Syllabus · Unit 9: “benzene: resonance, aromaticity”" }, { label: "NCERT Class XI · Ch. 9" }]}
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
