"use client";

import { useEffect, useState } from "react";
import { DIAGONAL_PAIRS, otherFormulas, oxidationRange, typicalFormula, typicalValence } from "@/chem-engine/periodic/valence";
import { BURNING, OXIDES, burning, indicatorColour, oxide, oxideWith, type Oxide } from "@/chem-engine/reactions/oxides";
import { parseEquation } from "@/chem-engine/basic-concepts/balance";
import { ReactionLens } from "@/components/chem/ReactionLens";
import { ScaleRow } from "@/components/chem/ScaleRow";
import { ionRadius } from "@/chem-data/radii";
import { TestTubes, type Tube } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { QUANTITY_COLOR } from "@/constants/theme";
import { round3 } from "@/lib/round";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../ionisation/Scenes";
import { AMPHOTERIC_TESTS, CHECK_QUESTIONS, DIAGONAL_IONS, FORMULA_PAIRS, LESSON_STEPS, NEUTRAL_TEST, PERIOD_3_OXIDES, chargeDensity, signed } from "./lessonScript";
import { BurningScene, LitmusTest } from "./Scenes";

type Stage = "idle" | "running" | "done";

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const pretty = (f: string) => f.replace(/([A-Za-z)\]])(\d+)/g, (_m, a: string, d: string) => a + [...d].map((x) => SUB[Number(x)]).join("")).replace("->", "→");
const MAIN_GROUP = ["H", "Li", "Be", "B", "C", "N", "O", "F", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "K", "Ca", "Br", "I"];

/** One oxide in a tube with a reagent, at time t (0–1). */
function oxideTube(o: Oxide, reagent: "water" | "acid" | "alkali", t: number, label?: string): Tube {
  const r = oxideWith(o, reagent);
  const started = t > 0.25;
  const indicator = reagent === "water";
  const water = indicator ? (started && r.reacts ? indicatorColour(o.pH).colour : indicatorColour(7).colour) : null;
  const dissolved = started && r.reacts ? Math.min(1, (t - 0.25) / 0.5) : 0;
  const solidLeft = o.state === "solid" ? (reagent === "water" && o.formula === "MgO" ? 1 - 0.5 * dissolved : 1 - dissolved) : 0;
  return { label: label ?? pretty(o.formula), sub: reagent === "water" ? (o.state === "gas" ? "bubbled" : "+ water") : reagent === "acid" ? "+ dil. HCl" : "+ dil. NaOH", water, precipitate: o.state === "solid" ? "#f1f1f1" : undefined, precipitateAmount: solidLeft, demoOnly: o.demoOnly };
}

function lensFor(equation: string, after: boolean, caption: string) {
  const eq = parseEquation(equation);
  return <ReactionLens reactants={eq.reactants.map((t) => ({ formula: t.formula, count: t.coefficient }))} products={eq.products.map((t) => ({ formula: t.formula, count: t.coefficient }))} phase={after ? "after" : "before"} caption={caption} maxScale={1.6} />;
}

/** Lesson 3.6 — Valence and chemical behaviour. */
export function ValenceLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"oxides" | "burning">("oxides");
  const [seen, setSeen] = useState<Set<string>>(new Set(["oxides"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"oxide" | "formula" | "burn">("oxide");
  const [benchOxide, setBenchOxide] = useState("Al2O3");
  const [benchReagent, setBenchReagent] = useState<"water" | "acid" | "alkali">("alkali");
  const [fa, setFa] = useState("Al");
  const [fb, setFb] = useState("O");
  const [benchMetal, setBenchMetal] = useState("Mg");
  const obs = useRun(3500);
  const bench = useRun(4000);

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
  if (step.kind === "observe") canNext = seen.size === 2 && !obs.running;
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
    setView("oxides");
    setSeen(new Set(["oxides"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  /** Burn first (0–0.55), then the litmus test on the wetted ash (0.55–1). */
  const burnThenTest = (metals: string[], t: number) => (t < 0.55 ? <BurningScene metals={metals} progress={t / 0.55} /> : <LitmusTest metals={metals} progress={(t - 0.55) / 0.45} />);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Atoms rearranging";

  if (step.kind === "observe") {
    if (view === "oxides") {
      see = <TestTubes tubes={PERIOD_3_OXIDES.map((f) => ({ label: pretty(f), sub: oxide(f).state === "gas" ? "a gas" : "white solid", water: null, precipitate: oxide(f).state === "solid" ? "#f1f1f1" : undefined }))} cols={6} caption="The oxides of period 3, before anything is added" />;
      seeSub = "Period 3 oxides";
      particles = <p className="text-sm text-foreground-muted">From sodium to sulfur: metal oxides on the left, non-metal oxides on the right. Do they all behave alike with water?</p>;
      particlesSub = "Metals to non-metals";
      symbols = <WorkingLines lines={[{ text: "universal indicator: red (acid) · green (neutral) · blue / purple (alkali)" }]} />;
    } else {
      see = <BurningScene metals={["Mg"]} progress={obs.t} />;
      seeSub = "Magnesium ribbon burning in air";
      particles = <p className="text-sm text-foreground-muted">Air is about 78 % nitrogen and 21 % oxygen. Which does the magnesium react with?</p>;
      particlesSub = "What is in the air";
      symbols = <WorkingLines lines={[{ text: pretty(burning("Mg").oxideEquation) }, { text: "…and is that the only product? Keep the ash.", muted: true }]} />;
    }
  } else if (round?.id === "oxides") {
    see = <TestTubes tubes={PERIOD_3_OXIDES.map((f) => oxideTube(oxide(f), "water", prog))} cols={6} caption={done ? "Shaken with water and universal indicator" : acted ? "Shaking…" : "Indicator added"} />;
    particles = lensFor(oxide("Na2O").water!, prog > 0.5, "Na₂O + H₂O → 2NaOH: O²⁻ takes H⁺ from water, leaving OH⁻");
    particlesSub = "Sodium oxide with water";
    symbols = <WorkingLines lines={done ? PERIOD_3_OXIDES.map((f) => ({ text: `${pretty(f)}: ${indicatorColour(oxide(f).pH).name}${oxide(f).water ? `  ·  ${pretty(oxide(f).water!)}` : "  ·  doesn't dissolve"}` })) : [{ text: "metal oxide + water → hydroxide (alkali); non-metal oxide + water → acid" }]} />;
  } else if (round?.id === "amphoteric") {
    see = <TestTubes tubes={AMPHOTERIC_TESTS.map((x) => oxideTube(oxide(x.oxide), x.reagent, prog, pretty(x.oxide)))} cols={4} caption={done ? "Al₂O₃ dissolves in both; the controls don't" : "Al₂O₃ with acid and alkali; MgO and SiO₂ as controls"} />;
    particles = lensFor(oxide("Al2O3").acid!, prog > 0.5, "Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O");
    particlesSub = "Aluminium oxide acting as a base";
    symbols = <WorkingLines lines={done ? [{ text: pretty(oxide("Al2O3").acid!), strong: true }, { text: pretty(oxide("Al2O3").alkali!), strong: true }, { text: "amphoteric: reacts with both acids and bases", muted: true }] : [{ text: "with acid → behaves as a base;  with alkali → behaves as an acid" }]} />;
  } else if (round?.id === "neutral") {
    see = <TestTubes tubes={NEUTRAL_TEST.map((f) => oxideTube(oxide(f), "water", prog))} cols={4} caption="Each gas bubbled through water with universal indicator" />;
    particles = <p className="text-sm">{done ? "CO, NO and N₂O form no acid or base with water, and react with neither acids nor alkalis." : "CO₂ forms carbonic acid with water. Does CO form anything?"}</p>;
    particlesSub = "Do they react at all?";
    symbols = <WorkingLines lines={NEUTRAL_TEST.map((f) => ({ text: `${pretty(f)}: ${done ? oxide(f).character : "?"}`, strong: done && oxide(f).character === "neutral" }))} />;
  } else if (round?.id === "formula") {
    const n = done ? 3 : acted ? Math.ceil(prog * 3) : 0;
    see = (
      <div className="flex w-full flex-col gap-3 py-2">
        {FORMULA_PAIRS.map(([a, b], i) => (
          <div key={a} className={`flex items-center justify-center gap-3 font-mono text-lg ${i < n ? "" : "opacity-30"}`}>
            <span>
              {a}
              <sup className="text-xs text-accent">{typicalValence(a)}</sup>
            </span>
            <span>
              {b}
              <sup className="text-xs text-accent">{typicalValence(b)}</sup>
            </span>
            <span className="text-foreground-muted">→</span>
            <span className="font-semibold">{i < n ? pretty(typicalFormula(a, b).formula) : "?"}</span>
          </div>
        ))}
      </div>
    );
    seeSub = "Valences (superscript), swapped and cancelled";
    particles = <p className="text-sm">Every atom&apos;s valence is used up: in Al₂O₃, 2 × 3 = 6 bonds&apos; worth on aluminium matches 3 × 2 = 6 on oxygen.</p>;
    particlesSub = "Why it balances";
    symbols = <WorkingLines lines={[...FORMULA_PAIRS.slice(0, n).map(([a, b]) => ({ text: typicalFormula(a, b).working })), ...(done ? [{ text: "only typical: C forms CO and CO₂, S forms SO₂ and SO₃, P forms PCl₃ and PCl₅", muted: true }] : [])]} />;
  } else if (round?.id === "nitride") {
    see = burnThenTest(["Mg"], prog);
    seeSub = prog < 0.55 ? "Burning magnesium in air" : "Water on the ash; damp red litmus above";
    particles = lensFor(burning("Mg").ashWithWater!, prog > 0.75, "Mg₃N₂ + 6H₂O → 3Mg(OH)₂ + 2NH₃");
    particlesSub = "The nitride meets water";
    symbols = <WorkingLines lines={[{ text: pretty(burning("Mg").oxideEquation) }, ...(done ? [{ text: pretty(burning("Mg").nitrideEquation!), strong: true }, { text: pretty(burning("Mg").ashWithWater!), strong: true }] : [{ text: "Mg valence 2, N valence 3 → ?" }])]} />;
  } else if (round?.id === "oxstate") {
    const items = [
      { f: "H₂S", ox: -2 },
      { f: "SO₂", ox: 4 },
      { f: "SO₃", ox: 6 },
    ];
    const r = oxidationRange("S");
    see = (
      <div className="flex w-full flex-wrap justify-center gap-3 py-4">
        {items.map((it, i) => (
          <div key={it.f} className="flex w-24 flex-col items-center rounded-lg border border-panel-border p-3">
            <span className="font-mono text-xl">{it.f}</span>
            <span className="mt-1 text-sm text-foreground-muted">S: {acted && prog > i / 3 ? (it.ox > 0 ? `+${it.ox}` : `−${-it.ox}`) : "?"}</span>
          </div>
        ))}
      </div>
    );
    seeSub = "Three compounds of sulfur";
    particles = (
      <svg viewBox="0 0 340 70" className="w-full max-w-md" role="img" aria-label={`Sulfur's oxidation states from ${r.min} to +${r.max}`}>
        <line x1={20} x2={320} y1={35} y2={35} stroke="#6c6f76" />
        {Array.from({ length: r.max - r.min + 1 }, (_, k) => r.min + k).map((v) => {
          const x = round3(20 + ((v - r.min) / (r.max - r.min)) * 300);
          const hit = done && [-2, 4, 6].includes(v);
          return (
            <g key={v}>
              <circle cx={x} cy={35} r={hit ? 6 : 3} fill={hit ? QUANTITY_COLOR.curlyArrow : "#4b4e54"} />
              <text x={x} y={58} fontSize={9} textAnchor="middle" fill="#9a9ca3">
                {v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`}
              </text>
            </g>
          );
        })}
      </svg>
    );
    particlesSub = "Sulfur's oxidation-state range";
    symbols = <WorkingLines lines={[{ text: "H in H₂S: +1 each → S = −2;  O: −2 each → SO₂: S = +4, SO₃: S = +6" }, ...(done ? [{ text: `group 16: from (16 − 10) = ${signed(r.max)} down to (16 − 18) = ${signed(r.min)}`, strong: true }, { text: "valence = bonds used; oxidation state = signed bookkeeping charge (Unit 7)", muted: true }] : [])]} />;
  } else if (round?.id === "diagonal") {
    see = burnThenTest(["Li", "Na", "Mg"], prog);
    seeSub = prog < 0.55 ? "Burning in air" : "Water on each ash; damp red litmus above";
    particles = (
      <div className="flex w-full flex-col gap-1">
        <ScaleRow items={DIAGONAL_IONS.map((d) => ({ label: d.id.replace("2+", "²⁺").replace("+", "⁺"), pm: ionRadius(d.id).pm, kind: "ionic" as const, charge: d.charge }))} caption="Ionic radii (Shannon, CN 6): Li⁺ matches Mg²⁺ in size" />
        <p className="text-center text-[11px] text-foreground-muted">charge ÷ radius (×1000 pm⁻¹): {DIAGONAL_IONS.map((d) => `${d.id.replace("2+", "²⁺").replace("+", "⁺")} ${chargeDensity(d.id, d.charge).toFixed(1)}`).join(" · ")}: not close, so size is the better match</p>
      </div>
    );
    particlesSub = "Li⁺ and Mg²⁺: the same size";
    symbols = <WorkingLines lines={[...BURNING.filter((b) => ["Li", "Mg", "Na"].includes(b.metal)).map((b) => ({ text: `${b.metal}: ${pretty(b.oxideEquation)}${b.nitrideEquation ? `;  ${pretty(b.nitrideEquation)}` : "  (no nitride)"}`, strong: done && !!b.nitride })), ...(done ? [{ text: `diagonal pairs: ${DIAGONAL_PAIRS.map(([a, b]) => `${a}–${b}`).join(", ")}`, muted: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "oxide") {
      const o = oxide(benchOxide);
      const r = oxideWith(o, benchReagent);
      see = <TestTubes tubes={[oxideTube(o, benchReagent, bench.t)]} cols={1} caption={o.demoOnly ? "Data card: never done in a school lab" : o.note ?? `${pretty(o.formula)} with ${benchReagent === "water" ? "water + indicator" : benchReagent === "acid" ? "dilute HCl" : "dilute NaOH"}`} />;
      seeSub = `${pretty(o.formula)}: ${o.character} oxide`;
      particles = r.equation ? lensFor(r.equation, bench.t > 0.5, pretty(r.equation)) : <p className="text-sm text-foreground-muted">No reaction to draw.</p>;
      symbols = <WorkingLines lines={[{ text: r.equation ? pretty(r.equation) : `no reaction with ${benchReagent}`, strong: true }, ...(benchReagent === "water" ? [{ text: `indicator: ${indicatorColour(r.reacts ? o.pH : 7).name}` }] : []), ...(o.note ? [{ text: o.note, muted: true }] : [])]} />;
    } else if (benchMode === "formula") {
      let line: { text: string; strong?: boolean; muted?: boolean }[];
      try {
        const t = typicalFormula(fa, fb);
        const others = otherFormulas(fa, fb);
        line = [{ text: t.working }, { text: pretty(t.formula), strong: true }, ...(others.length ? [{ text: `also common: ${others.map(pretty).join(", ")}`, muted: true }] : [])];
      } catch (e) {
        line = [{ text: e instanceof Error ? e.message : String(e) }];
      }
      see = <p className="py-8 text-center font-mono text-3xl">{line.find((l) => l.strong)?.text ?? "—"}</p>;
      seeSub = "Typical formula";
      particles = <p className="text-sm text-foreground-muted">Typical valence: groups 1, 2, 13 → the group number (13 → 3); groups 14–17 → 18 − group.</p>;
      particlesSub = "The rule";
      symbols = <WorkingLines lines={line} />;
    } else {
      see = burnThenTest([benchMetal], bench.t);
      seeSub = `${benchMetal} burning in air`;
      const b = burning(benchMetal);
      particles = b.ashWithWater ? lensFor(b.ashWithWater, bench.t > 0.75, pretty(b.ashWithWater)) : lensFor(b.oxideEquation, bench.t > 0.4, pretty(b.oxideEquation));
      symbols = <WorkingLines lines={[{ text: pretty(b.oxideEquation) }, ...(b.nitrideEquation ? [{ text: pretty(b.nitrideEquation), strong: true }] : [{ text: "no nitride", muted: true }]), ...(b.ashWithWater ? [{ text: pretty(b.ashWithWater) }] : [])]} />;
    }
  } else {
    see = <TestTubes tubes={["Na2O", "MgO", "Al2O3", "SiO2", "P4O10", "SO3", "Cl2O7"].map((f) => oxideTube(oxide(f), "water", 1))} cols={7} caption="Period 3 oxides with water and indicator (SO₃ and Cl₂O₇ as data)" />;
    seeSub = "Basic → amphoteric → acidic";
    particles = <p className="text-sm">The oxide trend follows metallic character: lower electronegativity → more ionic oxide (O²⁻) → basic; higher → covalent oxide → acidic.</p>;
    particlesSub = "Why the trend";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "oxides: basic → amphoteric → acidic across a period; some neutral (CO, NO, N₂O)" }, { text: "typical valence from the group; formulas by swap and cancel", strong: true }, { text: "oxidation states (p-block): group − 10 down to group − 18" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Two things on the bench: the oxides of period 3 in a row of tubes, and a strip of magnesium ribbon to burn.</p>
          <div className="flex gap-2">
            <button type="button" aria-pressed={view === "oxides"} onClick={() => setView("oxides")} className={pill(view === "oxides")}>
              The oxides ✓
            </button>
            <button
              type="button"
              aria-pressed={view === "burning"}
              disabled={obs.running}
              onClick={() => {
                setView("burning");
                setSeen((s) => new Set(s).add("burning"));
                obs.start();
                pulse();
              }}
              className={`${pill(view === "burning")} disabled:opacity-50`}
            >
              Burn the magnesium{seen.has("burning") ? " ✓" : ""}
            </button>
          </div>
          {seen.size === 2 && !obs.running && (
            <LevelLines
              levels={{
                see: "A row of white solids and gases; a ribbon that burns with a dazzling white light and leaves white ash.",
                particles: "Metal atoms give electrons to oxygen; but is oxygen the only thing in the air that takes them?",
                symbols: "Each reaction gets its equation, and the formulas follow from valences.",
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
          prompt={<p>The oxides of period 3 with water, side by side. Summarise what decides an oxide&apos;s behaviour, and how formulas and oxidation states follow from the group.</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Valence and chemical behaviour">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Oxides</strong> go basic → amphoteric → acidic across a period (Na₂O, MgO; Al₂O₃; SiO₂ to Cl₂O₇). Some are neutral (CO, NO, N₂O).
              </li>
              <li>
                <strong>Typical valence</strong>: groups 1, 2, 13 use the group number (13 → 3); groups 14–17 use 18 − group. Formulas: swap and cancel. Many elements have more than one.
              </li>
              <li>
                <strong>Oxidation state</strong> is not valence: for p-block group g it runs from g − 10 down to g − 18 (S: +6 to −2).
              </li>
              <li>
                <strong>Metallic character</strong> (and the vigour of metals) rises down a group; non-metal reactivity rises up a group.
              </li>
              <li>
                <strong>Second period anomalies</strong>: at most four covalent bonds, pπ–pπ multiple bonds, and diagonal relationships (Li–Mg, Be–Al, B–Si), seen when Li, like Mg, burns to a nitride.
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["oxide", "Oxide bench"],
                ["formula", "Formula predictor"],
                ["burn", "Burning bench"],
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
          {benchMode === "oxide" && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Oxide">
                {OXIDES.map((o) => (
                  <button key={o.formula} type="button" aria-pressed={benchOxide === o.formula} onClick={() => setBenchOxide(o.formula)} className={pill(benchOxide === o.formula)}>
                    {pretty(o.formula)}
                    {o.demoOnly ? " ⚠" : ""}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Reagent">
                {(
                  [
                    ["water", "water + indicator"],
                    ["acid", "dilute HCl"],
                    ["alkali", "dilute NaOH"],
                  ] as const
                ).map(([r, label]) => (
                  <button key={r} type="button" aria-pressed={benchReagent === r} onClick={() => setBenchReagent(r)} className={pill(benchReagent === r)}>
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={bench.running}
                  onClick={() => {
                    bench.start();
                    pulse();
                  }}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
                >
                  Add and shake
                </button>
              </div>
            </div>
          )}
          {benchMode === "formula" && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {[
                ["form-a", fa, setFa, "First element"],
                ["form-b", fb, setFb, "Second element"],
              ].map(([id, v, set, label]) => (
                <select key={id as string} id={id as string} aria-label={label as string} value={v as string} onChange={(e) => (set as (x: string) => void)(e.target.value)} className="rounded border border-panel-border bg-background px-2 py-1">
                  {MAIN_GROUP.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          )}
          {benchMode === "burn" && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Metal">
              {BURNING.map((b) => (
                <button key={b.metal} type="button" aria-pressed={benchMetal === b.metal} onClick={() => setBenchMetal(b.metal)} className={pill(benchMetal === b.metal)}>
                  {b.metal}
                </button>
              ))}
              <button
                type="button"
                disabled={bench.running}
                onClick={() => {
                  bench.start();
                  pulse();
                }}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                Burn and test
              </button>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.6" }]}
      title="Valence and chemical behaviour"
      chips={[{ label: "Syllabus · Unit 3: “valency”, periodic trends and chemical reactivity" }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Equations" }}
      pulseKey={pulseKey}
    />
  );
}
