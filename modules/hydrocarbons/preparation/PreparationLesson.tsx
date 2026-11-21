"use client";

import { useEffect, useState } from "react";
import { SmilesError, type Molecule } from "@/chem-engine/organic/molecule";
import { ReactionScheme, nameOf } from "@/components/chem/ReactionScheme";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BENCH_MODES, CARCINOGENS, CHECK_QUESTIONS, COMPOUNDS, LESSON_STEPS, PreparationError, decarboxylate, eliminate, kolbe, mol, route, wurtz, type BenchMode } from "./lessonScript";
import { RouteMap, SodaLimeScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "sodalime" | "map";

const DEMO_ROUTE = route("ethanol", "benzene")!;
const nameOfId = (id: string) => COMPOUNDS.find((c) => c.id === id)!.name;

/** Lesson 9.8 — Making hydrocarbons; toxicity. */
export function PreparationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("sodalime");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [mode, setMode] = useState<BenchMode>("route");
  const [from, setFrom] = useState("cac2");
  const [to, setTo] = useState("butane");
  const [smiles, setSmiles] = useState("CC(Br)CC");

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
    setObs("sodalime");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const routeLines = (path: NonNullable<ReturnType<typeof route>>) => path.map((s, i) => ({ text: `${i + 1}. ${nameOfId(s.from)} → ${nameOfId(s.to)}: ${s.reagent} (${s.kind})` }));

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "Molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "sodalime") {
      see = <SodaLimeScene t={t} />;
      seeSub = "Sodium ethanoate heated with soda lime";
      particles = <ReactionScheme reactant={mol("CC(=O)O")} reagent="as the Na salt, + NaOH/CaO, heat" products={[decarboxylate(mol("CC(=O)O"))]} show={t > 0.4} />;
      particlesTitle = "Two carbons in, one out";
      symbols = <WorkingLines lines={t > 0.4 ? [{ text: "CH₃COONa + NaOH → CH₄ + Na₂CO₃ (CaO, heat)", strong: true }] : [{ text: "heating…" }]} />;
    } else {
      const upTo = Math.ceil(t * DEMO_ROUTE.length);
      see = <RouteMap path={DEMO_ROUTE.slice(0, upTo)} from="ethanol" to={t > 0.95 ? "benzene" : undefined} />;
      seeSub = "From ethanol to benzene";
      particles = <p className="text-sm">Each arrow is a reaction you have met in Units 8 and 9. Chained together they turn one compound into another.</p>;
      particlesTitle = "A map of reactions";
      symbols = <WorkingLines lines={routeLines(DEMO_ROUTE.slice(0, upTo))} />;
    }
  } else if (round?.id === "decarboxylation") {
    const r = mol("CCC(=O)O");
    see = <SodaLimeScene t={prog} />;
    seeSub = "Sodium propanoate with soda lime";
    particles = (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={r} reagent="(Na salt) soda lime, heat" products={[decarboxylate(r)]} show={prog > 0.5} />
        {done && <ReactionScheme reactant={mol("CC(=O)O")} reagent="(Na salt) Kolbe electrolysis" products={[kolbe(mol("CC(=O)O"))]} />}
      </div>
    );
    particlesTitle = "Decarboxylation";
    symbols = <WorkingLines lines={done ? [{ text: "CH₃CH₂COONa + NaOH → CH₃CH₃ + Na₂CO₃", strong: true }, { text: "Kolbe: 2CH₃COONa + 2H₂O → CH₃CH₃ + 2CO₂ + H₂ + 2NaOH" }] : [{ text: "…" }]} />;
  } else if (round?.id === "wurtz") {
    const ps = wurtz(mol("CCBr"));
    const mix = wurtz(mol("CBr"), mol("CCBr"));
    see = <ReactionScheme reactant={mol("CCBr")} reagent="× 2, Na, dry ether" products={ps} show={prog > 0.4} />;
    seeSub = "The Wurtz reaction";
    particles = done ? <ReactionScheme reactant={mol("CBr")} reagent="+ CH₃CH₂Br, Na" products={mix} /> : <p className="text-sm">Two carbon–bromine bonds break; one carbon–carbon bond forms.</p>;
    particlesTitle = done ? "With two different halides" : "Joining";
    symbols = <WorkingLines lines={done ? [{ text: "2CH₃CH₂Br + 2Na → CH₃(CH₂)₂CH₃ + 2NaBr", strong: true }, { text: `CH₃Br + CH₃CH₂Br → ${mix.map(nameOf).join(" + ")}` }] : [{ text: "…" }]} />;
  } else if (round?.id === "elimination") {
    const first = eliminate(mol("BrCCBr"))[0].alkene;
    see = (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={mol("BrCCBr")} reagent="alc. KOH, heat" products={[first]} show={prog > 0.3} />
        <ReactionScheme reactant={first} reagent="NaNH₂" products={[mol("C#C")]} show={prog > 0.65} />
      </div>
    );
    seeSub = "Two eliminations";
    const s = eliminate(mol("CC(Br)CC"));
    particles = done ? <ReactionScheme reactant={mol("CC(Br)CC")} reagent="alc. KOH" products={s.map((e) => e.alkene)} tags={["major (Saytzeff)", "minor"]} /> : <p className="text-sm">A base takes H⁺ from one carbon as Br⁻ leaves the next: a new π bond between them.</p>;
    particlesTitle = done ? "When there's a choice" : "β-elimination";
    symbols = <WorkingLines lines={done ? [{ text: "BrCH₂CH₂Br → CH₂=CHBr → HC≡CH", strong: true }, { text: "CH₃CH₂OH → CH₂=CH₂ + H₂O (conc. H₂SO₄, 443 K)" }] : [{ text: "…" }]} />;
  } else if (round?.id === "toxicity") {
    const upTo = Math.ceil(prog * CARCINOGENS.length);
    see = (
      <ul className="w-full space-y-1 text-sm">
        {CARCINOGENS.map((c, i) => (
          <li key={c.name} className={`rounded border border-panel-border px-2 py-1 transition-opacity ${i < upTo ? "" : "opacity-20"}`}>
            <span className="font-semibold text-rose-300">{c.name}</span>
            <span className="block text-xs text-foreground-muted">{c.where}</span>
          </li>
        ))}
      </ul>
    );
    seeSub = "Hydrocarbons that cause cancer";
    particles = <p className="text-sm">Large, flat fused-ring molecules slip between the base pairs of DNA once the body has oxidised them to reactive forms.</p>;
    particlesTitle = "Why they harm";
    symbols = <WorkingLines lines={done ? [{ text: "benzene → methylbenzene in school labs", strong: true }, { text: "avoid soot, smoke and burnt food: polynuclear hydrocarbons" }] : [{ text: "…" }]} />;
  } else if (step.kind === "explore") {
    particlesTitle = "Working";
    if (mode === "route") {
      const path = route(from, to);
      see = <RouteMap path={path ?? []} from={from} to={to} />;
      seeSub = path === null ? `No route on this map from ${nameOfId(from)} to ${nameOfId(to)}` : `${path.length} step${path.length === 1 ? "" : "s"}`;
      particles = <WorkingLines lines={path === null ? [{ text: "these reactions don't run backwards on the map", muted: true }] : path.length ? routeLines(path) : [{ text: "same compound" }]} />;
      symbols = <WorkingLines lines={[{ text: "shortest route by number of steps (breadth-first search)" }]} />;
    } else {
      const m = BENCH_MODES.find((b) => b.id === mode)!;
      let out: { reactant: Molecule; products: Molecule[]; tags?: string[] } | null = null;
      let err = "";
      try {
        const r = mol(smiles);
        if (mode === "decarboxylate") out = { reactant: r, products: [decarboxylate(r)] };
        else if (mode === "kolbe") out = { reactant: r, products: [kolbe(r)] };
        else if (mode === "wurtz") out = { reactant: r, products: wurtz(r) };
        else {
          const es = eliminate(r);
          out = { reactant: r, products: es.map((e) => e.alkene), tags: es.map((_, i) => (i === 0 && es.length > 1 ? "major (Saytzeff)" : es.length > 1 ? "minor" : "")) };
        }
      } catch (e) {
        if (e instanceof SmilesError || e instanceof PreparationError) err = e.message;
        else throw e;
      }
      const reagent = { decarboxylate: "Na salt, soda lime, heat", kolbe: "Na salt, electrolysis", wurtz: "Na, dry ether", eliminate: "alc. KOH or conc. H₂SO₄, heat" }[mode];
      if (out) {
        see = <ReactionScheme reactant={out.reactant} reagent={reagent} products={out.products} tags={out.tags} />;
        seeSub = `${m.label}: ${nameOf(out.reactant)}`;
        particles = <WorkingLines lines={out.products.map((p, i) => ({ text: `${nameOf(p)}${out!.tags?.[i] ? ` (${out!.tags[i]})` : ""}` }))} />;
        symbols = <WorkingLines lines={[{ text: { decarboxylate: "RCOONa + NaOH → RH + Na₂CO₃", kolbe: "2RCOONa → R–R (+ 2CO₂, at the anode)", wurtz: "2RX + 2Na → R–R + 2NaX", eliminate: "H and OH/X leave neighbouring carbons → C=C" }[mode], strong: true }]} />;
      } else {
        see = <p className="text-sm text-amber-300">{err}</p>;
        particles = null;
        symbols = null;
      }
    }
  } else {
    see = <RouteMap path={DEMO_ROUTE} from="ethanol" to="benzene" />;
    seeSub = "Preparations as a map";
    particles = <ReactionScheme reactant={mol("CCBr")} reagent="Na, dry ether" products={wurtz(mol("CCBr"))} />;
    particlesTitle = "Joining carbons";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "alkanes: decarboxylation (−1 C), Kolbe and Wurtz (×2)", strong: true }, { text: "alkenes: dehydration, dehydrohalogenation, Zn on vicinal dihalides" }, { text: "alkynes: CaC₂ + water; double elimination" }, { text: "benzene: from ethyne, benzoate, phenol" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Hydrocarbons come from petroleum, but the lab can make each one from something else, and turn one into another.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["sodalime", "Sodium ethanoate + soda lime"],
                ["map", "From ethanol to benzene"],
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
                see: "A salt gives a gas that burns blue (methane). Four reactions take ethanol to benzene.",
                particles: "Each preparation breaks or makes particular bonds: C–COO⁻ breaks, C–X and C–H leave to make C=C, carbons join.",
                symbols: "CH₃COONa → CH₄; CH₃CH₂OH → CH₂=CH₂ → BrCH₂CH₂Br → HC≡CH → C₆H₆.",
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
          prompt={<p>How is each kind of hydrocarbon made?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Preparing hydrocarbons">
            <ul className="list-disc space-y-1 pl-5">
              <li>Alkanes: hydrogenating alkenes and alkynes (Ni); reducing haloalkanes (Zn/H⁺); Wurtz (2RX + 2Na → R–R); decarboxylation (RCOONa + soda lime → RH); Kolbe electrolysis (2RCOONa → R–R).</li>
              <li>Alkenes: partial hydrogenation of alkynes (Lindlar); dehydrohalogenation (alc. KOH) and dehydration (conc. H₂SO₄, 443 K), more substituted alkene favoured; Zn on vicinal dihalides.</li>
              <li>Alkynes: CaC₂ + water (ethyne); double dehydrohalogenation of vicinal dihalides.</li>
              <li>Benzene: ethyne through a red-hot iron tube; sodium benzoate + soda lime; phenol + zinc dust. Benzene and polynuclear hydrocarbons are carcinogenic.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bench">
            {BENCH_MODES.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={mode === b.id}
                onClick={() => {
                  setMode(b.id);
                  if (b.example) setSmiles(b.example);
                }}
                className={pill(mode === b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
          {mode === "route" ? (
            <>
              {(
                [
                  ["From", from, setFrom],
                  ["To", to, setTo],
                ] as const
              ).map(([label, value, set]) => (
                <label key={label} className="flex items-center gap-2">
                  <span className="w-12 text-foreground-muted">{label}</span>
                  <select value={value} onChange={(e) => set(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label={`Route ${label.toLowerCase()}`}>
                    {COMPOUNDS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </>
          ) : (
            <label className="flex items-center gap-2">
              <span className="w-16 text-foreground-muted">SMILES</span>
              <input value={smiles} onChange={(e) => setSmiles(e.target.value)} placeholder={BENCH_MODES.find((b) => b.id === mode)!.placeholder} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Starting SMILES" />
            </label>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.8" }]}
      title="Making hydrocarbons"
      chips={[{ label: "Syllabus · Unit 9: “methods of preparation… carcinogenicity and toxicity”" }, { label: "NCERT Class XI · Ch. 9" }]}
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
