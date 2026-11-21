"use client";

import { useEffect, useState } from "react";
import { AnalysisError, SILVER_HALIDE, copperOxideTest, elementsOf, fusionEquations, lassaigne, type Halogen, type LassaigneResult, type TestResult } from "@/chem-engine/organic/analysis";
import { FormulaError } from "@/chem-engine/basic-concepts/formula";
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
import { useRun } from "../../periodic/ionisation/Scenes";
import { ANALYSIS_COMPOUNDS, CHECK_QUESTIONS, LESSON_STEPS, OBS_COMPOUNDS, OBS_TESTS, analyse, compound, testOf } from "./lessonScript";
import { ExtractIons, TEST_LABEL, tubeFor } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "cuo" | "fusion";

const GLUCOSE = elementsOf("C6H12O6");
const HALIDE_ORDER: Halogen[] = ["Cl", "Br", "I"];
const HALIDE_COMPOUND: Record<Halogen, string> = { Cl: "chlorobenzene", Br: "bromobenzene", I: "iodoform" };

const SUMMARY: { element: string; test: string; result: string }[] = [
  { element: "C", test: "heat with CuO; gas into limewater", result: "milky (CaCO₃)" },
  { element: "H", test: "heat with CuO; anhydrous CuSO₄", result: "white → blue" },
  { element: "N", test: "extract + FeSO₄, boil; FeCl₃ + conc. H₂SO₄", result: "Prussian blue" },
  { element: "S", test: "extract + sodium nitroprusside", result: "violet" },
  { element: "S", test: "extract + ethanoic acid + lead ethanoate", result: "black PbS" },
  { element: "N + S", test: "extract + FeCl₃", result: "blood red" },
  { element: "Cl, Br, I", test: "extract + HNO₃ (boil) + AgNO₃", result: "white / pale yellow / yellow" },
];

function SummaryTable() {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="py-1 pr-2">element</th>
          <th className="pr-2">test</th>
          <th>positive</th>
        </tr>
      </thead>
      <tbody>
        {SUMMARY.map((r) => (
          <tr key={r.test} className="border-t border-panel-border align-top">
            <td className="py-1 pr-2 font-semibold text-amber-300">{r.element}</td>
            <td className="pr-2">{r.test}</td>
            <td className="text-foreground-muted">{r.result}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const resultLines = (tests: TestResult[]) => tests.map((t) => ({ text: `${t.element}: ${t.reagent} → ${t.result}`, strong: t.positive, muted: !t.positive }));

/** Lesson 8.7 — Qualitative analysis. */
export function AnalysisLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("cuo");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchId, setBenchId] = useState("sulfanilic");
  const [formula, setFormula] = useState("");
  const [excessSodium, setExcessSodium] = useState(false);
  const [boilWithNitric, setBoilWithNitric] = useState(true);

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
    setObs("cuo");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  // Bench: a typed formula overrides the chosen compound.
  let bench: { name: string; formula: string; elements: Record<string, number>; r: LassaigneResult } | { error: string } | null = null;
  if (step.kind === "explore") {
    const f = formula.trim() || compound(benchId).formula;
    try {
      const elements = elementsOf(f);
      bench = { name: formula.trim() ? f : compound(benchId).name, formula: f, elements, r: lassaigne(elements, { excessSodium, boilWithNitric }) };
    } catch (e) {
      if (e instanceof AnalysisError || e instanceof FormulaError) bench = { error: e.message };
      else throw e;
    }
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "In the extract";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "cuo") {
      const tests = copperOxideTest(GLUCOSE);
      see = <TestTubes tubes={tests.map((x) => tubeFor(x, t))} cols={2} caption="Glucose heated with copper(II) oxide" />;
      seeSub = "Glucose + CuO, heated; the gas bubbles through limewater";
      particles = <p className="text-sm">Hot CuO gives up its oxygen: the carbon leaves as CO₂ and the hydrogen as water vapour, and the copper oxide turns to red-brown copper.</p>;
      particlesTitle = "Oxidised by CuO";
      symbols = <WorkingLines lines={t > 0.5 ? tests.map((x) => ({ text: x.equation! })) : [{ text: "heating…" }]} />;
    } else {
      const tubes: Tube[] = OBS_COMPOUNDS.flatMap((c) => OBS_TESTS.map((id) => tubeFor(testOf(c, id), t, "")));
      see = <TestTubes tubes={tubes} cols={3} rowLabels={["aniline", "thiophene", "PhCl"]} colLabels={["FeSO₄/Fe³⁺", "nitroprusside", "HNO₃/AgNO₃"]} caption="Three sodium fusion extracts, three tests each" />;
      seeSub = "Each extract tried with each test";
      particles = (
        <div className="flex w-full flex-col gap-3">
          {OBS_COMPOUNDS.map((c) => (
            <ExtractIons key={c} ions={analyse(c).ions} caption={`${compound(c).name}, ${formatFormula(compound(c).formula)}`} />
          ))}
        </div>
      );
      symbols = <WorkingLines lines={t > 0.5 ? OBS_COMPOUNDS.map((c) => ({ text: `${compound(c).name}: ${analyse(c).tests.filter((x) => x.positive).map((x) => x.result).join(", ")}` })) : [{ text: "adding the reagents…" }]} />;
    }
  } else if (round?.id === "fusion") {
    const ag = testOf("chlorobenzene", "silver");
    see = (
      <TestTubes
        tubes={[
          { label: "AgNO₃", sub: "chlorobenzene itself", water: null },
          tubeFor(ag, prog, "AgNO₃", "fusion extract"),
        ]}
        cols={2}
        caption="Chlorobenzene, C₆H₅Cl"
      />
    );
    seeSub = "Silver nitrate, before and after fusion with sodium";
    particles = done ? <ExtractIons ions={["Cl⁻"]} caption="Cl⁻ in water: now Ag⁺ can find it" /> : <p className="text-sm">C₆H₅Cl: the chlorine is held by a covalent C–Cl bond. No Cl⁻ ions, so nothing for Ag⁺ to meet.</p>;
    symbols = <WorkingLines lines={done ? [{ text: "Na + Cl → NaCl (in the fusion)" }, { text: "Cl⁻ + Ag⁺ → AgCl↓ (white)", strong: true }] : [{ text: "C₆H₅Cl + AgNO₃(aq) → no reaction" }]} />;
  } else if (round?.id === "nitric") {
    const pair = (c: string) => [tubeFor(testOf(c, "silver", { boilWithNitric: false }), prog, "AgNO₃", "no HNO₃"), tubeFor(testOf(c, "silver"), prog, "AgNO₃", "boiled, HNO₃")];
    see = <TestTubes tubes={[...pair("aniline"), ...pair("thiophene")]} cols={4} colLabels={["aniline", "", "thiophene", ""]} caption="Neither compound contains a halogen" />;
    seeSub = "AgNO₃ with and without boiling in nitric acid";
    particles = (
      <div className="flex w-full flex-col gap-3">
        <ExtractIons ions={analyse("aniline").ions} caption="aniline's extract" />
        <ExtractIons ions={analyse("thiophene").ions} caption="thiophene's extract" />
      </div>
    );
    symbols = <WorkingLines lines={done ? [{ text: "without acid: Ag⁺ + CN⁻ → AgCN↓ (white); 2Ag⁺ + S²⁻ → Ag₂S↓ (black)", muted: true }, { text: "CN⁻ + H⁺ → HCN↑;  S²⁻ + 2H⁺ → H₂S↑", strong: true }] : [{ text: "adding AgNO₃…" }]} />;
  } else if (round?.id === "both") {
    const ids = ["prussian", "nitroprusside", "thiocyanate"];
    const row = (excess: boolean, amt: number) => ids.map((id) => tubeFor(testOf("thiourea", id, { excessSodium: excess }), amt, ""));
    see = <TestTubes tubes={[...row(false, prog * 2), ...row(true, prog * 2 - 1)]} cols={3} rowLabels={["some Na", "excess Na"]} colLabels={["FeSO₄/Fe³⁺", "nitroprusside", "FeCl₃"]} caption="Thiourea, (NH₂)₂CS" />;
    seeSub = "Thiourea's extract, made with a little and with excess sodium";
    particles = (
      <div className="flex w-full flex-col gap-3">
        <ExtractIons ions={analyse("thiourea").ions} caption="a little sodium" />
        {prog > 0.5 && <ExtractIons ions={analyse("thiourea", { excessSodium: true }).ions} caption="excess sodium" />}
      </div>
    );
    symbols = <WorkingLines lines={[{ text: "Na + C + N + S → NaSCN" }, { text: "Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺ (blood red)", strong: prog > 0.5 }, ...(done ? [{ text: "NaSCN + 2Na → NaCN + Na₂S" }] : [])]} />;
  } else if (round?.id === "halogen") {
    const ag = HALIDE_ORDER.map((x) => testOf(HALIDE_COMPOUND[x], "silver"));
    const left: Record<Halogen, number> = { Cl: 0, Br: 0.55, I: 1 };
    const amm = HALIDE_ORDER.map((x, i): Tube => ({ label: "", sub: SILVER_HALIDE[x].name, water: null, precipitate: ag[i].precipitate, precipitateAmount: 1 - prog * (1 - left[x]) }));
    see = <TestTubes tubes={[...ag.map((a, i) => tubeFor(a, 1, "", SILVER_HALIDE[HALIDE_ORDER[i]].name)), ...amm]} cols={3} rowLabels={["AgNO₃", "+ ammonia"]} colLabels={["Cl", "Br", "I"]} caption="Silver halides, then ammonia" />;
    seeSub = "Extracts of chlorobenzene, bromobenzene and iodoform";
    particlesTitle = "With ammonia";
    particles = <WorkingLines lines={HALIDE_ORDER.map((x) => ({ text: `${SILVER_HALIDE[x].name}, ${SILVER_HALIDE[x].look}: ${SILVER_HALIDE[x].ammonia}`, strong: done && x === "Cl" }))} />;
    symbols = <WorkingLines lines={[{ text: "Ksp: AgCl 1.8 × 10⁻¹⁰, AgBr 5.0 × 10⁻¹³, AgI 8.3 × 10⁻¹⁷" }, ...(done ? [{ text: "AgCl + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (bench && "r" in bench) {
      const cuo = copperOxideTest(bench.elements);
      const tests = [...cuo, ...bench.r.tests];
      see = <TestTubes tubes={tests.map((x) => tubeFor(x, 1))} cols={4} caption={bench.name === bench.formula ? formatFormula(bench.formula) : `${bench.name}, ${formatFormula(bench.formula)}`} />;
      seeSub = `Detected: ${bench.r.detected.join(", ")}`;
      particles = <ExtractIons ions={bench.r.ions} caption={fusionEquations(bench.r.ions).join(";  ") || "only C, H (and O): nothing for sodium to catch"} />;
      symbols = <WorkingLines lines={resultLines(tests)} />;
    } else {
      see = <p className="text-sm text-rose-300">{bench?.error}</p>;
      particles = null;
      symbols = null;
    }
  } else {
    see = <SummaryTable />;
    seeSub = "One test per element";
    particles = <WorkingLines lines={fusionEquations(["CN⁻", "S²⁻", "SCN⁻", "Cl⁻"]).map((t) => ({ text: t }))} />;
    particlesTitle = "Sodium fusion";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "C, H: oxidise with CuO", strong: true }, { text: "N, S, X: fuse with Na → ions", strong: true }, { text: "halogens: boil with HNO₃ first" }, { text: "N + S: SCN⁻ → blood red" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Which elements are in an organic compound? Two ways in: burn it with copper(II) oxide, or fuse it with sodium and test the water extract.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["cuo", "Heat with CuO"],
                ["fusion", "Sodium fusion extracts"],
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
                see: "Limewater milky, copper sulfate blue. Each extract lights up one test only: Prussian blue for aniline, violet for thiophene, a white precipitate for chlorobenzene.",
                particles: "CuO turns C and H into CO₂ and water. Sodium turns N, S and Cl into the ions CN⁻, S²⁻ and Cl⁻.",
                symbols: "Each ion has its own coloured product: Fe₄[Fe(CN)₆]₃, [Fe(CN)₅NOS]⁴⁻, AgCl.",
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
          prompt={<p>How do you show which elements a compound contains?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Detecting the elements">
            <ul className="list-disc space-y-1 pl-5">
              <li>Carbon and hydrogen: heat with CuO. CO₂ turns limewater milky; water turns anhydrous CuSO₄ blue.</li>
              <li>Nitrogen, sulfur and halogens are covalently bonded: fuse with sodium to turn them into NaCN, Na₂S and NaX, then boil with water (Lassaigne&apos;s extract).</li>
              <li>N: FeSO₄, then Fe³⁺ and acid → Prussian blue. S: sodium nitroprusside → violet, or lead ethanoate → black PbS. N and S together: FeCl₃ → blood red (SCN⁻).</li>
              <li>Halogens: boil with HNO₃ to remove CN⁻ and S²⁻, then AgNO₃: AgCl white (soluble in ammonia), AgBr pale yellow, AgI yellow.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">Compound</span>
            <select
              value={benchId}
              onChange={(e) => {
                setBenchId(e.target.value);
                setFormula("");
              }}
              className="w-full rounded border border-panel-border bg-panel px-2 py-1"
              aria-label="Compound"
            >
              {ANALYSIS_COMPOUNDS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatFormula(c.formula)})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="w-20 text-foreground-muted">or formula</span>
            <input value={formula} onChange={(e) => setFormula(e.target.value)} placeholder="e.g. C2H5Br" className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Formula" />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={excessSodium} onChange={(e) => setExcessSodium(e.target.checked)} aria-label="Excess sodium" />
            <span>Fuse with excess sodium</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={boilWithNitric} onChange={(e) => setBoilWithNitric(e.target.checked)} aria-label="Boil with nitric acid" />
            <span>Boil with HNO₃ before AgNO₃</span>
          </label>
          <p className="text-xs text-foreground-muted">Tubes: {Object.values(TEST_LABEL).join(", ")}.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.7" }]}
      title="Qualitative analysis"
      chips={[{ label: "Syllabus · Unit 8: “qualitative analysis”" }, { label: "NCERT Class XI · Ch. 8" }]}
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
