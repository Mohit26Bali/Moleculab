"use client";

import { useEffect, useState } from "react";
import { STATE_COLOURS } from "@/chem-data/redox";
import { fracEq, formatON, onOf, oxidationNumbers } from "@/chem-engine/redox/oxidationNumber";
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
import { blendSolution } from "../displacement/Scenes";
import { ACID_RUN, CHAMELEON, CHECK_QUESTIONS, EXCEPTIONS, FRACTIONS, LESSON_STEPS, MN, mnState, stageAt } from "./lessonScript";
import { Flask, FormulaON, ONLadder } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "alkali" | "acid";

const f = formatFormula;

/** The flask part-way through a colour sequence: blends into the next colour over the last third of each stage. */
function flaskAt(seq: string[], t: number) {
  const s = stageAt(seq, t);
  const cur = mnState(s.species);
  const next = mnState(seq[Math.min(seq.length - 1, s.i + 1)]);
  const blend = s.i < seq.length - 1 && s.f > 0.66 ? (s.f - 0.66) / 0.34 : 0;
  // Once MnO₂ forms, the liquid above it is pale yellow-brown and the solid settles.
  const liquid = (sp: string) => (sp === "MnO2" ? "#a16207" : sp === "Mn^2+" ? "#fbcfe8" : mnState(sp).colour);
  const b = blendSolution(liquid(cur.species), liquid(next.species), blend);
  const pale = (sp: string) => sp === "MnO2" || sp === "Mn^2+";
  const opacity = pale(cur.species) ? 0.25 : pale(next.species) ? 0.75 - 0.5 * blend : 0.75;
  const precipitate = cur.species === "MnO2" ? Math.min(1, 0.4 + s.f) : next.species === "MnO2" ? blend * 0.4 : 0;
  return { colour: b.colour, opacity, precipitate, species: blend > 0.5 ? next.species : cur.species };
}

/** Lesson 7.3 — Oxidation number. */
export function OxidationNumberLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("alkali");
  const run = useRun(6000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [formula, setFormula] = useState("K2Cr2O7");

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
    setObs("alkali");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const flaskLines = (species: string) => {
    const r = oxidationNumbers(species);
    return [{ text: `${f(species)}: ${mnState(species).name}` }, ...(r.working ? [{ text: r.working.replace(/\bx\b/g, "Mn") }] : [])];
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesSub = "";
  let particlesTitle = "Manganese's oxidation states";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const fl = flaskAt(obs === "alkali" ? CHAMELEON : ACID_RUN, t);
    see = <Flask colour={fl.colour} opacity={fl.opacity} precipitate={fl.precipitate} label={obs === "alkali" ? "KMnO₄ + NaOH + sugar" : "KMnO₄ + H₂SO₄ + FeSO₄"} />;
    seeSub = obs === "alkali" ? "Permanganate in alkali, with a little sugar" : "Permanganate in acid, with iron(II)";
    particles = t >= 1 ? <ONLadder element="Mn" states={MN} current={fl.species} /> : <p className="text-sm text-foreground-muted">Watch the colour.</p>;
    symbols = <WorkingLines lines={[{ text: `now: ${f(fl.species)} (${mnState(fl.species).name})` }]} />;
  } else if (round?.id === "permanganate") {
    see = <FormulaON formula="MnO4^-" reveal={done} highlight="Mn" />;
    seeSub = "The permanganate ion";
    particles = <ONLadder element="Mn" states={MN} current={done ? "MnO4^-" : undefined} />;
    symbols = <WorkingLines lines={done ? [{ text: "O: −2 (rule)" }, { text: "sum = charge of the ion = −1" }, { text: oxidationNumbers("MnO4^-").working!.replace(/\bx\b/g, "Mn"), strong: true }] : [{ text: acted ? "Applying the rules…" : "x + 4(O) = −1" }]} />;
  } else if (round?.id === "chameleon") {
    const fl = flaskAt(CHAMELEON, prog);
    see = <Flask colour={fl.colour} opacity={fl.opacity} precipitate={fl.precipitate} label="KMnO₄ + NaOH + sugar" />;
    seeSub = acted ? `Now: ${mnState(fl.species).name}` : "Purple permanganate in alkali";
    particles = <ONLadder element="Mn" states={MN} current={fl.species} />;
    symbols = <WorkingLines lines={flaskLines(fl.species)} />;
  } else if (round?.id === "exceptions") {
    const k = acted ? Math.min(2, Math.floor(prog * 3)) : -1;
    see = (
      <div className="grid w-full gap-3">
        {EXCEPTIONS.slice(0, Math.max(1, k + 1)).map((x, i) => (
          <FormulaON key={x} formula={x} reveal={i <= k} />
        ))}
      </div>
    );
    seeSub = "Three that break the usual values";
    particles = (
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li className={k >= 1 ? "text-amber-300" : ""}>F: always −1</li>
        <li>Group 1: +1; group 2: +2</li>
        <li className={k >= 2 ? "text-amber-300" : ""}>H: +1 (−1 with metals)</li>
        <li className={k >= 0 ? "text-amber-300" : ""}>O: −2 (−1 in peroxides, −½ in superoxides, +2 with F)</li>
        <li>The rest: from the charge</li>
      </ol>
    );
    particlesTitle = "The rules, in priority order";
    particlesSub = "Higher rules win";
    symbols = <WorkingLines lines={EXCEPTIONS.slice(0, k + 1).map((x) => ({ text: `${f(x)}: ${oxidationNumbers(x).elements.map((e) => `${e.element} ${formatON(e.on)}`).join(", ")}` }))} />;
  } else if (round?.id === "fractions") {
    see = (
      <div className="grid w-full gap-3">
        {FRACTIONS.map((x, i) => (
          <FormulaON key={x} formula={x} reveal={done || (acted && i === 0)} />
        ))}
      </div>
    );
    seeSub = "Magnetite and tetrathionate";
    particles = done ? <p className="text-sm">{oxidationNumbers("Fe3O4").note} {oxidationNumbers("S4O6^2-").note}</p> : <p className="text-sm text-foreground-muted">Solve for x.</p>;
    particlesTitle = "Averages";
    symbols = <WorkingLines lines={FRACTIONS.filter((_, i) => done || (acted && i === 0)).map((x) => ({ text: `${f(x)}: ${oxidationNumbers(x).working}`, strong: true }))} />;
  } else if (step.kind === "explore") {
    let r: ReturnType<typeof oxidationNumbers> | null = null;
    try {
      r = oxidationNumbers(formula);
    } catch {
      r = null;
    }
    const coloured = r?.elements.map((e) => e.element).find((el) => STATE_COLOURS[el]);
    see = <FormulaON formula={formula} />;
    seeSub = "Oxidation numbers, with the rule for each";
    particles = coloured ? <ONLadder element={coloured} states={STATE_COLOURS[coloured]} current={STATE_COLOURS[coloured].find((s) => fracEq(onOf(s.species, coloured), r!.elements.find((e) => e.element === coloured)!.on))?.species} /> : <p className="text-sm text-foreground-muted">Try a compound of Mn, Cr or Fe to see its colour card.</p>;
    particlesTitle = coloured ? `${coloured}'s oxidation states` : "Colour card";
    symbols = <WorkingLines lines={r ? [...(r.working ? [{ text: r.working, strong: true }] : []), ...(r.determined ? [] : [{ text: "The rules can't decide this one on their own: it needs the structure.", muted: true }]), ...(r.note ? [{ text: r.note }] : [])] : [{ text: "—" }]} />;
  } else {
    see = <FormulaON formula="K2Cr2O7" />;
    seeSub = "Potassium dichromate";
    particles = <ONLadder element="Mn" states={MN} />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "oxidation = rise in oxidation number", strong: true }, { text: "reduction = fall in oxidation number" }, { text: "sum of oxidation numbers = charge" }, { text: "F −1 · H +1 · O −2, with exceptions" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Purple potassium permanganate, two ways.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["alkali", "In alkali, with sugar"],
                ["acid", "In acid, with iron(II)"],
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
                see: "In alkali: purple, green, then a brown solid. In acid with iron(II): the purple simply vanishes.",
                particles: "The same manganese atom is gaining electrons in steps, and each step has its own colour.",
                symbols: "Oxidation numbers track those steps, even where no ion is a simple Mn⁷⁺.",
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
          prompt={<p>How do you assign oxidation numbers, and what do they tell you?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Oxidation number">
            <ul className="list-disc space-y-1 pl-5">
              <li>The charge an atom would have if every bond&apos;s electrons went to the more electronegative atom. Bookkeeping, not a real charge.</li>
              <li>An element on its own is 0; a simple ion is its charge. In a compound they add up to zero; in an ion, to its charge.</li>
              <li>In priority order: F −1; group 1 +1, group 2 +2; H +1 (−1 in metal hydrides); O −2 (−1 in peroxides, −½ in superoxides, +2 in OF₂); halogens −1 unless bonded to O or a more electronegative halogen; the last element from the charge.</li>
              <li>Oxidation is an increase in oxidation number; reduction is a decrease. Averages can be fractions (Fe₃O₄: +8/3).</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <p className="text-foreground-muted">Type any formula. Charges go after a caret: MnO4^-, Cr2O7^2-, NH4^+.</p>
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">Formula</span>
            <input value={formula} onChange={(e) => setFormula(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Formula" spellCheck={false} />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {["KMnO4", "MnO4^2-", "Cr2O7^2-", "Fe3O4", "H2O2", "KO2", "OF2", "NaH", "S4O6^2-", "K4Fe(CN)6", "CrO5", "CH3COOH"].map((x) => (
              <button key={x} type="button" onClick={() => setFormula(x)} className={pill(formula === x)}>
                {f(x)}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.3" }]}
      title="Oxidation number"
      chips={[{ label: "Syllabus · Unit 7: “oxidation number”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Working" }}
      pulseKey={pulseKey}
    />
  );
}
