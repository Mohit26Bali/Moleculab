"use client";

import { useEffect, useState } from "react";
import { ISOMER_BP, NITROPHENOL, WATER_DENSITY } from "@/chem-data/boilingPoints";
import { HYDRIDE_GROUPS, extrapolate, hBondSites, type HydrideGroup } from "@/chem-engine/bonding/hydrogen";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CHECK_QUESTIONS, FINDER, LESSON_STEPS, OBSERVE, minus, type ObserveId } from "./lessonScript";
import { FloatScene, GROUP_COLOUR, HydrideChart, NitrophenolScene, SignedBars, SteamScene, WaterNetwork } from "./Scenes";

type Stage = "idle" | "running" | "done";

type BenchMode = "chart" | "finder";

/** Lesson 4.7 — Hydrogen bonds. */
export function HydrogenLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObserveId>>(new Set());
  const [obs, setObs] = useState<ObserveId>("ice");
  const run = useRun(3200);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("chart");
  const [groups, setGroups] = useState<Set<HydrideGroup>>(new Set(HYDRIDE_GROUPS));
  const [benchTrend, setBenchTrend] = useState(true);
  const [benchF, setBenchF] = useState<string>("C2H5OH");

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
  if (step.kind === "observe") canNext = seen.size === OBSERVE.length && !run.running;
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
    setObs("ice");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const sitesLines = (f: string) => {
    const s = hBondSites(f);
    const name = (i: number) => s.structure.atoms[i].el;
    return [
      { text: `donors (H on N, O or F): ${s.donors.length}` },
      { text: `acceptors (N, O or F with a lone pair): ${s.acceptors.length ? s.acceptors.map(name).join(", ") : "none"}` },
      { text: s.selfBonds ? "hydrogen-bonds to its own kind" : s.acceptors.length ? "can't bond to itself; can accept from water" : "no hydrogen bonding", strong: s.selfBonds },
    ];
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "chart") {
      see = <HydrideChart groups={HYDRIDE_GROUPS} />;
      seeSub = "Hydrides of groups 14–17";
      particles = <p className="text-sm">Heavier molecules usually boil higher: more electrons, stronger attractions between molecules. Group 14 follows that all the way. Look at period 2 in the other three.</p>;
      particlesSub = "What to expect";
    } else {
      see = <FloatScene t={t} which={obs} />;
      seeSub = obs === "ice" ? "Ice and water" : "Solid wax and molten wax";
      particles = <p className="text-sm">{obs === "ice" ? "A solid is usually denser than its liquid: its particles pack tighter." : "Wax behaves like almost every substance: the solid is denser and sinks."}</p>;
      particlesSub = "The usual rule";
    }
    symbols = seen.size ? (
      <WorkingLines
        lines={[
          ...(seen.has("ice") ? [{ text: "ice floats on water" }] : []),
          ...(seen.has("wax") ? [{ text: "solid wax sinks in molten wax" }] : []),
          ...(seen.has("chart") ? [{ text: "H₂O, HF, NH₃ boil far above their groups' trends", strong: true }] : []),
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Try an experiment.</p>
    );
  } else if (round?.id === "water") {
    see = <HydrideChart groups={acted ? (done ? HYDRIDE_GROUPS : [16]) : [16]} trend={prog} />;
    seeSub = done ? "All four groups, extended" : "Group 16";
    particles = <WaterNetwork t={0.7} />;
    particlesSub = "Water molecules, hydrogen-bonded";
    symbols = <WorkingLines lines={done ? HYDRIDE_GROUPS.map((g) => ({ text: `${formatFormula(extrapolate(g).formula)}: trend ${minus(extrapolate(g).predicted)} °C, actual ${minus(extrapolate(g).actual)} °C (${extrapolate(g).gap > 0 ? "+" : "−"}${Math.abs(extrapolate(g).gap)})`, strong: extrapolate(g).gap > 40 })) : [{ text: "extend H₂Te → H₂Se → H₂S back to period 2…" }]} />;
  } else if (round?.id === "ice") {
    see = <WaterNetwork t={prog} />;
    seeSub = prog < 0.5 ? "Ice" : "Liquid water";
    particles = <FloatScene t={1} which="ice" />;
    particlesSub = "Why it floats";
    symbols = <WorkingLines lines={[{ text: `ice ${WATER_DENSITY.ice} g cm⁻³` }, { text: `liquid water ${WATER_DENSITY.liquid.toFixed(3)} g cm⁻³` }, ...(done ? [{ text: "open network → less dense solid", strong: true }] : [])]} />;
  } else if (round?.id === "isomers") {
    see = (
      <SignedBars
        title="Boiling point"
        unit="°C"
        items={[
          { label: "ethanol", value: acted ? Math.round(ISOMER_BP.C2H5OH * Math.min(1, prog * 1.4)) : 0, colour: "#4ade80" },
          { label: "dimethyl ether", value: acted ? Math.round(ISOMER_BP.CH3OCH3 * Math.min(1, prog * 1.4)) : 0, colour: "#a78bfa" },
        ]}
      />
    );
    seeSub = "Both C₂H₆O";
    particles = (
      <div className="flex flex-wrap justify-center gap-3">
        <LewisDiagram s={hBondSites("C2H5OH").structure} size="sm" />
        <LewisDiagram s={hBondSites("CH3OCH3").structure} size="sm" />
      </div>
    );
    particlesSub = "Ethanol has O–H; the ether doesn't";
    symbols = <WorkingLines lines={[...sitesLines("C2H5OH").map((l, i) => ({ ...l, text: i === 0 ? `ethanol: ${l.text}` : l.text })), ...(done ? sitesLines("CH3OCH3").map((l, i) => ({ ...l, text: i === 0 ? `ether: ${l.text}` : l.text, strong: false })) : [])]} />;
  } else if (round?.id === "nitro") {
    see = <SteamScene t={prog} />;
    seeSub = "Steam distillation";
    particles = <NitrophenolScene />;
    particlesSub = "Where the hydrogen bond goes";
    symbols = <WorkingLines lines={[{ text: `ortho: intramolecular · bp ${NITROPHENOL.ortho.bpC} °C · steam-volatile` }, { text: `para: intermolecular · bp ${NITROPHENOL.para.bpC} °C · stays behind`, strong: done }]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "chart") {
      const gs = HYDRIDE_GROUPS.filter((g) => groups.has(g));
      see = gs.length ? <HydrideChart groups={gs} trend={benchTrend ? 1 : 0} /> : <p className="text-sm text-foreground-muted">Pick a group.</p>;
      seeSub = "Hydride boiling points";
      particles = <p className="text-sm">The gap between the dashed trend and the real period-2 value is the extra hold from hydrogen bonding. Group 14 has no gap: CH₄ has no N–H, O–H or F–H.</p>;
      particlesSub = "Reading the gap";
      symbols = <WorkingLines lines={gs.map((g) => ({ text: `${formatFormula(extrapolate(g).formula)}: ${extrapolate(g).gap > 0 ? "+" : "−"}${Math.abs(extrapolate(g).gap)} °C above trend`, strong: extrapolate(g).gap > 40 }))} />;
    } else {
      const s = hBondSites(benchF);
      see = <LewisDiagram s={s.structure} />;
      seeSub = formatFormula(benchF);
      particles = <p className="text-sm">{s.selfBonds ? "Its molecules link up: higher boiling point, mixes with water." : s.acceptors.length ? "It has an acceptor but no donor: no hydrogen bonds between its own molecules, but water can bond to it." : "No N, O or F with H: no hydrogen bonds."}</p>;
      particlesSub = "What that means";
      symbols = <WorkingLines lines={sitesLines(benchF)} />;
    }
  } else {
    see = <HydrideChart groups={HYDRIDE_GROUPS} trend={1} />;
    seeSub = "The jumps at period 2";
    particles = <NitrophenolScene />;
    particlesSub = "Inter- and intramolecular";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "X–H···Y with X, Y = N, O or F" }, { text: "intermolecular → higher bp, solubility in water, open ice", strong: true }, { text: "intramolecular → more volatile (o-nitrophenol)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two quick tests and one chart. Try each.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {OBSERVE.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={run.running}
                aria-pressed={obs === o.id}
                onClick={() => {
                  setObs(o.id);
                  setSeen((s) => new Set(s).add(o.id));
                  run.start();
                  pulse();
                }}
                className={pill(obs === o.id)}
              >
                {o.label}
                {seen.has(o.id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === OBSERVE.length && !run.running && (
            <LevelLines
              levels={{
                see: "Ice floats where solid wax sinks. And water, HF and NH₃ boil far higher than their heavier relatives would suggest.",
                particles: "All three have H attached to a small, very electronegative atom with lone pairs.",
                symbols: "Something extra holds these molecules to each other.",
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
          prompt={<p>Ice, boiling points, isomers and nitrophenols: what are the rules of hydrogen bonding?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Hydrogen bonds">
            <ul className="list-disc space-y-1 pl-5">
              <li>H bonded to F, O or N (small and very electronegative) is attracted to a lone pair on F, O or N nearby: X–H···Y.</li>
              <li>
                <strong>Intermolecular</strong> hydrogen bonds hold molecules together: high boiling points (H₂O, HF, NH₃), solubility in water (ethanol, ammonia), and ice&apos;s open, less dense structure.
              </li>
              <li>
                <strong>Intramolecular</strong> hydrogen bonds tie a molecule to itself, leaving less to hold its neighbours: o-nitrophenol is more volatile than p-nitrophenol.
              </li>
              <li>Weaker than covalent bonds, stronger than ordinary attractions between molecules.</li>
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
                ["chart", "Boiling-point chart"],
                ["finder", "Hydrogen-bond finder"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "chart" ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Groups">
              {HYDRIDE_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={groups.has(g)}
                  onClick={() =>
                    setGroups((s) => {
                      const n = new Set(s);
                      if (n.has(g)) n.delete(g);
                      else n.add(g);
                      return n;
                    })
                  }
                  className={pill(groups.has(g))}
                  style={{ color: GROUP_COLOUR[g] }}
                >
                  Group {g}
                </button>
              ))}
              <button type="button" aria-pressed={benchTrend} onClick={() => setBenchTrend((x) => !x)} className={pill(benchTrend)}>
                Show trend lines
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <label htmlFor="hb-formula" className="text-foreground-muted">
                Molecule
              </label>
              <select id="hb-formula" value={benchF} onChange={(e) => setBenchF(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {FINDER.map((f) => (
                  <option key={f} value={f}>
                    {formatFormula(f)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.7" }]}
      title="Hydrogen bonds"
      chips={[{ label: "Syllabus · Unit 4: “hydrogen bond”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Donors, acceptors, boiling points" }}
      pulseKey={pulseKey}
    />
  );
}
