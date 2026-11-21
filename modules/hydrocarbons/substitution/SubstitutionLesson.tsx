"use client";

import { useEffect, useState } from "react";
import { mechanism } from "@/chem-data/mechanisms";
import { benzeneName, commonName, type Group, type ReactionId } from "@/chem-engine/hydrocarbons/aromatic";
import { BenzeneRing } from "@/components/chem/BenzeneRing";
import { MechanismView, stepAt } from "@/components/chem/MechanismView";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { round3 } from "@/lib/round";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { Products } from "./Scenes";
import { CHECK_QUESTIONS, LESSON_STEPS, NITROBENZENE, REACTIONS, SUBSTITUENTS, substitute, substituent } from "./lessonScript";

type Stage = "idle" | "running" | "done";
type ObsId = "benzene" | "rates";

const RATE_ROWS: Group[] = ["CH3", "H", "Cl", "NO2"];

/** Relative rates of nitration on a log scale (benzene = 1). */
function RateBars({ t }: { t: number }) {
  const lo = -8;
  const hi = 2;
  const L = 108;
  const R = 300;
  const X = (v: number) => round3(L + ((Math.log10(v) - lo) / (hi - lo)) * (R - L));
  return (
    <figure className="flex w-full flex-col items-center gap-1">
      <svg viewBox="0 0 320 120" className="w-full max-w-md" role="img" aria-label={`Relative rates of nitration: ${RATE_ROWS.map((g) => `${name(g)} ${substituent(g).rate}`).join(", ")}`}>
        {[-8, -6, -4, -2, 0, 2].map((e) => (
          <text key={e} x={X(10 ** e)} y={112} fontSize={7} textAnchor="middle" fill="#9a9ca3">
            10{e === 0 ? "⁰" : e === 2 ? "²" : `⁻${"⁰¹²³⁴⁵⁶⁷⁸⁹"[-e]}`}
          </text>
        ))}
        {RATE_ROWS.map((g, i) => {
          const r = substituent(g).rate!;
          const w = (X(r) - L) * Math.min(1, t * 1.2);
          return (
            <g key={g}>
              <text x={L - 4} y={18 + i * 22} fontSize={8.5} textAnchor="end" fill="#ececec">
                {name(g)}
              </text>
              <rect x={L} y={9 + i * 22} width={round3(Math.max(1, w))} height={12} rx={2} fill={r >= 1 ? "#4ade80" : "#f87171"} opacity={0.8} />
              {t > 0.8 && (
                <text x={round3(L + w + 3)} y={18 + i * 22} fontSize={7.5} fill="#9a9ca3">
                  {r >= 0.01 ? r : r.toExponential(0)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[10px] text-foreground-muted">relative rate of nitration (benzene = 1), log scale</figcaption>
    </figure>
  );
}

const name = (g: Group) => benzeneName(g === "H" ? {} : { 1: g });

/** Percentages spread over the ring: ortho and meta are each two positions. */
function marksFor(g: Group, done: boolean): Partial<Record<number, string>> {
  const r = substituent(g).ratio;
  if (!r || !done) return {};
  const half = (x: number) => `${x / 2}%`;
  return { 2: half(r.ortho), 6: half(r.ortho), 3: half(r.meta), 5: half(r.meta), 4: `${r.para}%` };
}

/** Lesson 9.7 — Electrophilic substitution. */
export function SubstitutionLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("benzene");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [group, setGroup] = useState<Group>("CH3");
  const [rxn, setRxn] = useState<ReactionId>("nitration");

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
    setObs("benzene");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const nitration = REACTIONS[0];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "The ring";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "benzene") {
      const tubes: Tube[] = [
        { label: "benzene +", sub: "HNO₃/H₂SO₄, 50 °C", water: t > 0.2 ? "#fef3c7" : null, hexane: t > 0.2 ? undefined : null },
        { label: "poured into", sub: "cold water", water: null, precipitate: NITROBENZENE, precipitateAmount: t > 0.55 ? Math.min(1, (t - 0.55) * 2.2) : 0 },
      ];
      see = <TestTubes tubes={tubes} cols={2} caption="A pale yellow oil sinks: nitrobenzene" />;
      seeSub = "Benzene with nitrating mixture";
      particles = <BenzeneRing groups={t > 0.55 ? { 1: "NO2" } : {}} caption={t > 0.55 ? "nitrobenzene" : "benzene"} />;
      symbols = <WorkingLines lines={t > 0.55 ? [{ text: "C₆H₆ + HNO₃ → C₆H₅NO₂ + H₂O", strong: true }, { text: "one H replaced: substitution" }] : [{ text: "warming below 60 °C…" }]} />;
    } else {
      see = <RateBars t={t} />;
      seeSub = "Methylbenzene, benzene, chlorobenzene, nitrobenzene";
      particles = (
        <div className="flex flex-wrap justify-center gap-1">
          {RATE_ROWS.map((g) => (
            <BenzeneRing key={g} groups={g === "H" ? {} : { 1: g }} size={78} caption={name(g)} />
          ))}
        </div>
      );
      particlesTitle = "The four rings";
      symbols = <WorkingLines lines={t > 0.8 ? [{ text: "–CH₃ speeds it up (×25)", strong: true }, { text: "–Cl slows it (×1/30); –NO₂ almost stops it (×10⁻⁸)", strong: true }] : [{ text: "timing each reaction…" }]} />;
    }
  } else if (round?.id === "electrophile") {
    const m = mechanism("nitration");
    const s = stepAt(m.steps.length, acted ? 0.15 + prog * 0.85 : 0);
    see = <MechanismView step={m.steps[s.index]} t={acted ? s.t * 1.3 : 0} label={m.title} />;
    seeSub = `Nitration, step ${s.index + 1} of ${m.steps.length}`;
    particles = <WorkingLines lines={[{ text: "HNO₃ + H₂SO₄ ⇌ H₂NO₃⁺ + HSO₄⁻" }, { text: "H₂NO₃⁺ → NO₂⁺ + H₂O" }, { text: "overall: " + nitration.generation, strong: prog > 0.2 }]} />;
    particlesTitle = "Making the electrophile";
    symbols = <WorkingLines lines={done ? [{ text: "C₆H₆ + NO₂⁺ → [C₆H₆NO₂]⁺ → C₆H₅NO₂ + H⁺", strong: true }, { text: "electrophilic substitution" }] : [{ text: "…" }]} />;
  } else if (round?.id === "catalyst") {
    const upTo = !acted ? 0 : Math.ceil(prog * REACTIONS.length);
    see = (
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-foreground-muted">
            <th className="py-1 pr-2">reaction</th>
            <th className="pr-2">reagents</th>
            <th>electrophile</th>
          </tr>
        </thead>
        <tbody>
          {REACTIONS.map((r, i) => (
            <tr key={r.id} className={`border-t border-panel-border align-top transition-opacity duration-500 ${i < upTo ? "opacity-100" : "opacity-20"}`}>
              <td className="py-1 pr-2 font-semibold">{r.name}</td>
              <td className="pr-2">{r.reagents}</td>
              <td className="font-mono text-amber-300">{r.electrophile}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Every reaction needs a strong electrophile";
    particles = (
      <div className="flex flex-wrap justify-center gap-1">
        {REACTIONS.slice(0, Math.max(1, upTo)).map((r) => (
          <BenzeneRing key={r.id} groups={{ 1: r.adds }} size={78} caption={benzeneName({ 1: r.adds })} />
        ))}
      </div>
    );
    particlesTitle = "The products";
    symbols = <WorkingLines lines={REACTIONS.slice(0, upTo).map((r) => ({ text: r.generation }))} />;
  } else if (round?.id === "toluene" || round?.id === "nitrobenzene") {
    const g: Group = round.id === "toluene" ? "CH3" : "NO2";
    const s = substituent(g);
    const out = substitute(g, "nitration");
    see = <BenzeneRing groups={{ 1: g }} marks={marksFor(g, done)} hot={prog > 0.4 ? (s.directs === "meta" ? [3, 5] : [2, 4, 6]) : []} size={190} caption={`${name(g)}${commonName(g) ? ` (${commonName(g)})` : ""}`} />;
    seeSub = done ? "Where the NO₂ goes" : "Nitrating…";
    particles = prog > 0.5 ? <Products out={out} /> : <p className="text-sm">{s.why}.</p>;
    particlesTitle = prog > 0.5 ? "The products" : `${s.formula}: ${s.effect}`;
    symbols = <WorkingLines lines={[{ text: `${s.formula}: ${s.directs}, ${s.effect}` }, { text: `rate ×${s.rate! >= 0.01 ? s.rate : s.rate!.toExponential(0)} (benzene = 1)` }, ...(done ? [{ text: out.note ?? "", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    const s = substituent(group);
    const out = substitute(group, rxn);
    see = <Products out={out} />;
    seeSub = `${name(group)} + ${out.reaction.name.toLowerCase()}`;
    particles = <WorkingLines lines={[{ text: `${s.formula}: ${s.directs}, ${s.effect}`, strong: true }, { text: s.why }, ...(s.rate ? [{ text: `nitration rate ×${s.rate >= 0.01 ? s.rate : s.rate.toExponential(0)} (benzene = 1)` }] : [])]} />;
    particlesTitle = "The group already there";
    symbols = <WorkingLines lines={[{ text: `reagents: ${out.reaction.reagents}` }, { text: `electrophile: ${out.reaction.electrophile}` }, { text: out.reaction.generation }, ...(out.note ? [{ text: out.note, strong: true }] : [])]} />;
  } else {
    see = (
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-foreground-muted">
            <th className="py-1 pr-2">group</th>
            <th className="pr-2">directs</th>
            <th>effect on rate</th>
          </tr>
        </thead>
        <tbody>
          {SUBSTITUENTS.filter((x) => x.id !== "H").map((x) => (
            <tr key={x.id} className="border-t border-panel-border">
              <td className="py-1 pr-2 font-mono font-semibold">{x.formula}</td>
              <td className={`pr-2 ${x.directs === "meta" ? "text-rose-300" : "text-sky-300"}`}>{x.directs}</td>
              <td className="text-foreground-muted">{x.effect}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Directing groups";
    particles = <MechanismView step={mechanism("nitration").steps[1]} label="The arenium ion" />;
    particlesTitle = "The arenium ion decides";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "E⁺ attacks; H⁺ leaves: the ring survives", strong: true }, { text: "electron-releasing groups: o/p, faster" }, { text: "electron-withdrawing groups: m, slower" }, { text: "halogens: o/p but slower" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Benzene ignores bromine water (9.6), yet a mixture of concentrated nitric and sulfuric acids changes it within minutes. And what is already on the ring matters.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["benzene", "Nitrate benzene"],
                ["rates", "Compare four rings"],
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
                see: "A yellow oil, nitrobenzene, forms. Methylbenzene reacts faster than benzene; chlorobenzene and nitrobenzene slower.",
                particles: "One ring H is swapped for NO₂; the ring stays a ring. A group already on the ring speeds or slows the attack.",
                symbols: "C₆H₆ + HNO₃ → C₆H₅NO₂ + H₂O: electrophilic substitution.",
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
          prompt={<p>What decides how fast a substituted benzene reacts, and where?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Electrophilic substitution">
            <ul className="list-disc space-y-1 pl-5">
              <li>Three steps: make the electrophile (E⁺); the ring attacks it, giving the arenium ion (σ complex); a base removes H⁺ and the aromatic ring returns.</li>
              <li>Nitration (NO₂⁺), halogenation (X⁺ with FeX₃), sulphonation (SO₃), Friedel–Crafts alkylation (R⁺) and acylation (RCO⁺, with AlCl₃).</li>
              <li>Electron-releasing groups (–OH, –NH₂, –OCH₃, –CH₃) activate the ring and direct ortho/para.</li>
              <li>Electron-withdrawing groups (–NO₂, –CN, –CHO, –COOH, –SO₃H) deactivate and direct meta. Halogens deactivate but direct ortho/para.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Group on the ring">
            {SUBSTITUENTS.map((x) => (
              <button key={x.id} type="button" aria-pressed={group === x.id} onClick={() => setGroup(x.id)} className={pill(group === x.id)}>
                {x.id === "H" ? "benzene" : x.formula}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reaction">
            {REACTIONS.map((r) => (
              <button key={r.id} type="button" aria-pressed={rxn === r.id} onClick={() => setRxn(r.id)} className={pill(rxn === r.id)}>
                {r.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground-muted">Percentages are shown for nitration where data are quoted; otherwise the major products.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.7" }]}
      title="Electrophilic substitution"
      chips={[{ label: "Syllabus · Unit 9: “mechanism of electrophilic substitution… directive influence”" }, { label: "NCERT Class XI · Ch. 9" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Equations" }}
      pulseKey={pulseKey}
    />
  );
}
