"use client";

import { useEffect, useMemo, useState } from "react";
import { isomerKind } from "@/chem-engine/organic/isomers";
import { parseSmiles } from "@/chem-engine/organic/molecule";
import { condensedFormula } from "@/chem-engine/organic/representations";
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
import { BENCH_FORMULAS, BUTANES, C2H6O, C4H10O, CHECK_QUESTIONS, LESSON_STEPS, PENTANES, PROPANOLS, bars, cardsFor } from "./lessonScript";
import { BpBars, IsomerGrid, type IsomerCard } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "butanes" | "propanols" | "c2h6o";

const OBS: Record<ObsId, { label: string; cards: IsomerCard[]; formula: string }> = {
  butanes: { label: "Butane and 2-methylpropane", cards: BUTANES, formula: "C₄H₁₀" },
  propanols: { label: "The two propanols", cards: PROPANOLS, formula: "C₃H₈O" },
  c2h6o: { label: "Ethanol and methoxymethane", cards: C2H6O, formula: "C₂H₆O" },
};

const kindOf = (a: string, b: string) => isomerKind(parseSmiles(a), parseSmiles(b));
const cond = (s: string) => formatFormula(condensedFormula(parseSmiles(s)) ?? s);

const KINDS: { kind: string; meaning: string; example: string }[] = [
  { kind: "chain", meaning: "different carbon skeleton", example: "butane / 2-methylpropane" },
  { kind: "position", meaning: "same skeleton, group in a different place", example: "propan-1-ol / propan-2-ol" },
  { kind: "functional group", meaning: "different functional group", example: "ethanol / methoxymethane" },
  { kind: "metamerism", meaning: "different alkyl groups either side of the functional group", example: "ethoxyethane / 1-methoxypropane" },
  { kind: "stereo (preview)", meaning: "same bonds, different arrangement in space", example: "the two mirror forms of butan-2-ol" },
];

function KindTable() {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2">isomerism</th>
          <th className="pr-2">what differs</th>
          <th>example</th>
        </tr>
      </thead>
      <tbody>
        {KINDS.map((k) => (
          <tr key={k.kind} className="border-t border-panel-border align-top">
            <td className="py-1 pr-2 font-semibold text-amber-300">{k.kind}</td>
            <td className="pr-2">{k.meaning}</td>
            <td className="text-foreground-muted">{k.example}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Lesson 8.3 — Isomerism. */
export function IsomerismLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("butanes");
  const run = useRun(3000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchIx, setBenchIx] = useState(7);
  const [picked, setPicked] = useState<string[]>([]);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const benchF = BENCH_FORMULAS[benchIx];
  const benchCards = useMemo(() => (step.kind === "explore" ? cardsFor(benchF.carbons, benchF.oxygens) : []), [step.kind, benchF]);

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
  const done = stage === "done";

  let canNext = false;
  if (step.kind === "observe") canNext = seen.size === 3 && !run.running;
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
    setObs("butanes");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const pairLines = (cards: IsomerCard[], strong: boolean) => [{ text: cards.map((c) => `${c.name}: ${cond(c.smiles)}`).join(";  ") }, { text: `engine: ${kindOf(cards[0].smiles, cards[1].smiles)} isomers`, strong }];

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  const particlesTitle = "Boiling points";

  if (step.kind === "observe") {
    const o = OBS[obs];
    const shown = seen.has(obs) ? (run.running ? (run.t > 0.4 ? 2 : 1) : 2) : 0;
    see = <IsomerGrid cards={o.cards} upTo={shown} cols={2} />;
    seeSub = `Both ${o.formula}`;
    particles = shown === 2 ? <BpBars items={bars(o.cards)} /> : <p className="text-sm">…</p>;
    symbols = <WorkingLines lines={[{ text: `molecular formula: ${o.formula} (both)` }, ...o.cards.slice(0, shown).map((c) => ({ text: `${c.name}: ${cond(c.smiles)}` }))]} />;
  } else if (round?.id === "pentanes") {
    const upTo = !done && prog === 0 ? 0 : Math.min(3, Math.floor(prog * 3.6) + 1);
    see = <IsomerGrid cards={PENTANES} upTo={upTo} cols={3} />;
    seeSub = "C₅H₁₂";
    particles = <BpBars items={bars(PENTANES.slice(0, upTo))} />;
    symbols = <WorkingLines lines={[...PENTANES.slice(0, upTo).map((c) => ({ text: `${c.name}: ${cond(c.smiles)}` })), ...(done ? [{ text: "three chain isomers; more branching, lower bp", strong: true }] : [])]} />;
  } else if (round?.id === "position" || round?.id === "functional") {
    const cards = round.id === "position" ? PROPANOLS : C2H6O;
    see = <IsomerGrid cards={cards} cols={2} />;
    seeSub = round.id === "position" ? "C₃H₈O: the OH moved" : "C₂H₆O: alcohol and ether";
    particles = prog > 0.4 ? <BpBars items={bars(cards)} /> : <p className="text-sm">…</p>;
    symbols = <WorkingLines lines={pairLines(cards, done)} />;
  } else if (round?.id === "c4h10o") {
    const upTo = prog === 0 ? 0 : Math.min(7, Math.floor(prog * 8.5) + 1);
    see = <IsomerGrid cards={C4H10O} upTo={upTo} cols={4} />;
    seeSub = `C₄H₁₀O: ${upTo} so far`;
    particles = done ? <BpBars items={bars(C4H10O)} /> : <p className="text-sm">Alcohols first, then ethers.</p>;
    const by = (n: string) => C4H10O.find((c) => c.name === n)!.smiles;
    symbols = (
      <WorkingLines
        lines={
          done
            ? [
                { text: `butan-1-ol / 2-methylpropan-1-ol: ${kindOf(by("butan-1-ol"), by("2-methylpropan-1-ol"))}` },
                { text: `butan-1-ol / butan-2-ol: ${kindOf(by("butan-1-ol"), by("butan-2-ol"))}` },
                { text: `butan-1-ol / ethoxyethane: ${kindOf(by("butan-1-ol"), by("ethoxyethane"))}` },
                { text: `ethoxyethane / 1-methoxypropane: ${kindOf(by("ethoxyethane"), by("1-methoxypropane"))}` },
                { text: "4 alcohols + 3 ethers = 7", strong: true },
              ]
            : [{ text: "enumerating…" }]
        }
      />
    );
  } else if (step.kind === "explore") {
    see = <IsomerGrid cards={benchCards} cols={benchCards.length > 9 ? 4 : 3} picked={picked} onPick={(s) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s].slice(-2)))} />;
    seeSub = `${formatFormula(benchF.label)}: ${benchCards.length} isomer${benchCards.length === 1 ? "" : "s"}. Pick two to compare.`;
    const known = bars(benchCards);
    particles = known.length ? <BpBars items={known} /> : <p className="text-sm text-foreground-muted">No boiling points in the table for these.</p>;
    const two = picked.length === 2 ? picked.map((s) => benchCards.find((c) => c.smiles === s)!) : null;
    symbols = (
      <WorkingLines
        lines={
          two
            ? [{ text: `${two[0].name}: ${cond(two[0].smiles)}` }, { text: `${two[1].name}: ${cond(two[1].smiles)}` }, { text: `${kindOf(two[0].smiles, two[1].smiles)} isomers`, strong: true }]
            : [{ text: `${benchCards.length} structures`, strong: true }, ...(benchCards.some((c) => c.tag?.includes("★")) ? [{ text: "★: a carbon with four different groups" }] : [])]
        }
      />
    );
  } else {
    see = <KindTable />;
    seeSub = "Structural isomerism, and a preview of stereoisomerism";
    particles = <BpBars items={bars(PENTANES)} />;
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "isomers: same molecular formula", strong: true }, { text: "structural: atoms joined differently" }, { text: "branching lowers the bp" }, { text: "C₄H₁₀O: 7; C₆H₁₄: 5; C₇H₁₆: 9" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Three pairs of compounds. Each pair shares one molecular formula, and each pair has two different boiling points.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pair">
            {(Object.keys(OBS) as ObsId[]).map((id) => (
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
                {OBS[id].label}
                {seen.has(id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 3 && !run.running && (
            <LevelLines
              levels={{
                see: "Each pair: one formula, two compounds with different boiling points.",
                particles: "The same atoms, joined in different orders: a chain or a branch, the OH here or there, C–O–H or C–O–C.",
                symbols: "Compounds with the same molecular formula but different structures are isomers.",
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
          prompt={<p>In how many ways can two compounds share a formula?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Isomerism">
            <ul className="list-disc space-y-1 pl-5">
              <li>Isomers have the same molecular formula but different structures, and so different properties.</li>
              <li>Structural isomers differ in which atoms are bonded: chain, position, functional group, metamerism.</li>
              <li>Stereoisomers have the same bonds but a different arrangement in space (geometrical and optical; Class XII). A carbon with four different groups (★) has two mirror-image forms.</li>
              <li>Among chain isomers, branching makes the molecule more compact and lowers the boiling point.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Formula">
            {BENCH_FORMULAS.map((f, i) => (
              <button
                key={f.label}
                type="button"
                aria-pressed={benchIx === i}
                onClick={() => {
                  setBenchIx(i);
                  setPicked([]);
                }}
                className={pill(benchIx === i)}
              >
                {formatFormula(f.label)}
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground-muted">Every isomer is found by building the skeletons atom by atom, not looked up. Tap two cards to classify the pair.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.3" }]}
      title="Isomerism"
      chips={[{ label: "Syllabus · Unit 8: “isomerism”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Formulas" }}
      pulseKey={pulseKey}
    />
  );
}
