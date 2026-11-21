"use client";

import { useEffect, useState } from "react";
import { mechanism } from "@/chem-data/mechanisms";
import { AdditionError, type Reagent } from "@/chem-engine/hydrocarbons/addition";
import { SmilesError, toSmiles, type Molecule } from "@/chem-engine/organic/molecule";
import { condensedFormula } from "@/chem-engine/organic/representations";
import { MechanismView, stepAt } from "@/components/chem/MechanismView";
import { ReactionScheme, nameOf } from "@/components/chem/ReactionScheme";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CarbocationBars } from "../../organic/effects/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { CARBOCATIONS } from "@/chem-data/organic";
import { BROMINE, CHECK_QUESTIONS, LESSON_STEPS, MNO2, PERMANGANATE, PRESETS, REAGENTS, mol, react } from "./lessonScript";

type Stage = "idle" | "running" | "done";
type ObsId = "ethene" | "hbr";

const cond = (m: Molecule) => formatFormula(condensedFormula(m) ?? toSmiles(m));

/** Ethene through bromine water and Baeyer's reagent, with ethane as a control. */
const unsaturationTubes = (t: number): Tube[] => [
  { label: "bromine water", sub: "+ ethene", water: t > 0.4 ? null : BROMINE },
  { label: "cold KMnO₄", sub: "+ ethene", water: t > 0.5 ? "#a8a29e" : PERMANGANATE, precipitate: MNO2, precipitateAmount: t > 0.5 ? Math.min(1, (t - 0.5) * 2) : 0 },
  { label: "bromine water", sub: "+ ethane", water: BROMINE },
  { label: "cold KMnO₄", sub: "+ ethane", water: PERMANGANATE },
];

/** Lesson 9.4 — Addition to alkenes. */
export function AdditionLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("ethene");
  const run = useRun(4500);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("C=CC");
  const [reagent, setReagent] = useState<Reagent>("HBr");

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
    setObs("ethene");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const play = (id: string, p: number) => {
    const m = mechanism(id);
    const s = stepAt(m.steps.length, p);
    return <MechanismView step={m.steps[s.index]} t={s.t * 1.3} label={m.title} />;
  };
  const equation = (reactant: Molecule, products: Molecule[], reagentText: string) => `${cond(reactant)} + ${reagentText} → ${products.map(cond).join(" + ")}`;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "Electrons";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "ethene") {
      see = <TestTubes tubes={unsaturationTubes(t)} cols={4} caption="Ethene (from ethanol + conc. H₂SO₄, 443 K) against ethane" />;
      seeSub = "Tests for a C=C bond";
      particles = <p className="text-sm">Ethene, CH₂=CH₂, has a π bond; ethane, CH₃–CH₃, has only σ bonds.</p>;
      particlesTitle = "The difference";
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: "ethene: bromine water decolourised; KMnO₄ purple → brown MnO₂", strong: true }, { text: "ethane: no change" }] : [{ text: "bubbling the gases through…" }]} />;
    } else {
      const plain = react("C=CC", "HBr");
      const perox = react("C=CC", "HBr-peroxide");
      see = (
        <div className="flex w-full flex-col gap-2">
          <ReactionScheme reactant={mol("C=CC")} reagent="HBr" products={plain.products} show={t > 0.3} tags={["major"]} />
          <ReactionScheme reactant={mol("C=CC")} reagent="HBr + peroxide" products={perox.products} show={t > 0.65} tags={["major"]} />
        </div>
      );
      seeSub = "Propene and hydrogen bromide, without and with a peroxide";
      particles = <p className="text-sm">Same alkene, same reagent, opposite results: the Br lands on the middle carbon, or on the end.</p>;
      particlesTitle = "The puzzle";
      symbols = <WorkingLines lines={[...(t > 0.3 ? [{ text: equation(mol("C=CC"), plain.products, "HBr") }] : []), ...(t > 0.65 ? [{ text: `${equation(mol("C=CC"), perox.products, "HBr")} (peroxide)` }] : [])]} />;
    }
  } else if (round?.id === "bromine") {
    see = <TestTubes tubes={unsaturationTubes(Math.min(1, prog * 1.5)).slice(0, 1).concat(unsaturationTubes(0).slice(2, 3))} cols={2} caption="Bromine water: ethene against ethane" />;
    seeSub = "Decolourised by ethene";
    particles = play("bromine", prog);
    particlesTitle = "Electrophilic addition";
    symbols = <WorkingLines lines={done ? [{ text: equation(mol("C=C"), react("C=C", "Br2").products, "Br₂"), strong: true }, { text: `product: ${nameOf(react("C=C", "Br2").products[0])}` }] : [{ text: "CH₂=CH₂ + Br₂ → ?" }]} />;
  } else if (round?.id === "markovnikov") {
    const r = react("C=CC", "HBr");
    const wrong = react("C=CC", "HBr-peroxide").products[0];
    see = (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={mol("C=CC")} reagent="HBr" products={done ? r.products : [r.products[0], wrong]} show={prog > 0.3} tags={done ? ["almost only product"] : ["?", "?"]} />
      </div>
    );
    seeSub = "Two possible products";
    particles = acted ? play("markovnikov", prog) : <CarbocationBars items={CARBOCATIONS} />;
    particlesTitle = acted ? "The mechanism" : "Carbocation stability (8.4)";
    symbols = <WorkingLines lines={done && r.intermediate ? [{ text: `H⁺ to CH₂ → ${r.intermediate.kind} carbocation; to CH → ${r.intermediate.otherKind}` }, { text: `${equation(mol("C=CC"), r.products, "HBr")}`, strong: true }] : [{ text: "H⁺ adds first…" }]} />;
  } else if (round?.id === "peroxide") {
    const p = react("C=CC", "HBr-peroxide");
    see = (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={mol("C=CC")} reagent="HBr" products={react("C=CC", "HBr").products} />
        <ReactionScheme reactant={mol("C=CC")} reagent="HBr + peroxide" products={p.products} show={prog > 0.3} />
      </div>
    );
    seeSub = "The peroxide reverses the orientation";
    particles = (
      <WorkingLines
        lines={[
          { text: "initiation: peroxide → 2 RO•;  RO• + HBr → ROH + Br•" },
          ...(prog > 0.35 ? [{ text: "Br• + CH₂=CHCH₃ → BrCH₂ĊHCH₃ (secondary radical, not primary)" }] : []),
          ...(prog > 0.7 ? [{ text: "BrCH₂ĊHCH₃ + HBr → BrCH₂CH₂CH₃ + Br• (the chain goes on)" }] : []),
        ]}
      />
    );
    particlesTitle = "A radical chain";
    symbols = <WorkingLines lines={done ? [{ text: equation(mol("C=CC"), p.products, "HBr") + " (peroxide)", strong: true }, { text: "HBr only" }] : [{ text: "…" }]} />;
  } else if (round?.id === "ozonolysis") {
    const three = ["C=CCC", "CC=CC", "C=C(C)C"];
    const upTo = !acted ? 0 : Math.ceil(prog * 3.2);
    see = (
      <div className="flex w-full flex-col gap-2">
        {three.map((s, i) => (
          <ReactionScheme key={s} reactant={mol(s)} reagent="O₃; Zn/H₂O" products={react(s, "ozonolysis").products} show={i < upTo} />
        ))}
      </div>
    );
    seeSub = "The three C₄H₈ alkenes";
    particles = <p className="text-sm">Each C=C is cut in two; each of its carbons gets a C=O. Nothing else in the molecule changes.</p>;
    particlesTitle = "Cutting the double bond";
    symbols = <WorkingLines lines={three.slice(0, upTo).map((s) => ({ text: `${nameOf(mol(s))} → ${react(s, "ozonolysis").products.map(nameOf).join(" + ")}`, strong: done && s === "C=CCC" }))} />;
  } else if (step.kind === "explore") {
    let r: { reactant: Molecule; out: ReturnType<typeof react> } | { error: string };
    try {
      r = { reactant: mol(smiles), out: react(smiles, reagent) };
    } catch (e) {
      if (e instanceof SmilesError || e instanceof AdditionError) r = { error: e.message };
      else throw e;
    }
    const rg = REAGENTS.find((x) => x.id === reagent)!;
    if ("error" in r) {
      see = <p className="text-sm text-amber-300">{r.error}</p>;
      particles = null;
      symbols = null;
    } else {
      see = <ReactionScheme reactant={r.reactant} reagent={rg.long} products={r.out.products} />;
      seeSub = `${nameOf(r.reactant)} + ${rg.label}`;
      particles = <p className="text-sm">{r.out.note ?? "Each carbon of the multiple bond gets one new group."}</p>;
      particlesTitle = r.out.intermediate ? "Which carbocation?" : "What happens";
      symbols = <WorkingLines lines={[{ text: equation(r.reactant, r.out.products, rg.label), strong: true }, ...r.out.products.map((p) => ({ text: `${nameOf(p)}: ${cond(p)}` }))]} />;
    }
  } else {
    see = (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={mol("C=CC")} reagent="HBr" products={react("C=CC", "HBr").products} />
        <ReactionScheme reactant={mol("C=CC")} reagent="H₂O / H⁺" products={react("C=CC", "H2O").products} />
      </div>
    );
    seeSub = "Markovnikov additions to propene";
    particles = play("markovnikov", 0.4);
    particlesTitle = "The carbocation decides";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "C=C + XY → C(X)–C(Y)", strong: true }, { text: "H⁺ first → more stable carbocation" }, { text: "HBr + peroxide: the reverse" }, { text: "O₃: C=C → C=O + O=C" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Ethene is made by heating ethanol with excess concentrated sulfuric acid. What does it do that ethane can&apos;t?</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["ethene", "Ethene through two reagents"],
                ["hbr", "Propene and HBr"],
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
                see: "Ethene decolourises bromine water and turns cold KMnO₄ brown; ethane does neither. HBr puts Br on propene's middle carbon, unless a peroxide is present.",
                particles: "The C=C's π electrons are exposed and reactive; which carbon gets which group depends on the intermediate that forms.",
                symbols: "Addition: the π bond opens and two new σ bonds form.",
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
          prompt={<p>What do all these reactions have in common, and what decides the product?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Addition to alkenes">
            <ul className="list-disc space-y-1 pl-5">
              <li>Alkenes undergo electrophilic addition: H₂ (Ni), X₂, HX, H₂O (acid) add across the C=C. Bromine water and Baeyer&apos;s reagent are the tests for unsaturation.</li>
              <li>Markovnikov&apos;s rule: in adding HX to an unsymmetrical alkene, X goes to the carbon with fewer hydrogens, because H⁺ adds first to give the more stable carbocation.</li>
              <li>Peroxide effect (HBr only): a radical chain; Br• adds first, so Br ends on the carbon with more hydrogens.</li>
              <li>Ozonolysis cuts the C=C into two C=O compounds, which locate the double bond; cold KMnO₄ gives a diol; hot acidic KMnO₄ cuts it to acids or ketones.</li>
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
            {PRESETS.map((p) => (
              <button key={p.smiles} type="button" aria-pressed={smiles === p.smiles} onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)}>
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reagent">
            {REAGENTS.map((x) => (
              <button key={x.id} type="button" aria-pressed={reagent === x.id} onClick={() => setReagent(x.id)} className={pill(reagent === x.id)}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.4" }]}
      title="Addition to alkenes"
      chips={[{ label: "Syllabus · Unit 9: “addition… Markovnikov's addition and peroxide effect, ozonolysis, oxidation”" }, { label: "NCERT Class XI · Ch. 9" }]}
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
