"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AVOGADRO } from "@/chem-engine/basic-concepts/mole";
import { solute, solutionFill } from "@/chem-data/solutes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { PRACTICAL_ACCENT } from "@/constants/theme";
import { sci } from "@/lib/formatScientific";
import { ConcentrationTool, ConcentrationWorking, DEFAULT_CONCENTRATION, solveConcentration, type ConcentrationState } from "../tools/ConcentrationTool";
import {
  CHECK_QUESTIONS,
  DILUTE_TO_ML,
  DISSOLVE_DECI_ML,
  DROP_DECI_ML,
  FLASK_ML,
  LESSON_STEPS,
  MOLALITY,
  MOLES,
  M_DILUTED,
  M_MADE,
  M_OVERSHOOT,
  M_OXALIC,
  M_WARM,
  NACL,
  NACL_DENSITY,
  NACL_M,
  NACL_WATER_MOLES,
  OVERSHOOT_ML,
  PIPETTE_ML,
  POUR_TO_DECI_ML,
  SQUIRT_DECI_ML,
  TARGET_CENTIGRAMS,
  TARGET_M,
  TARGET_MASS_EXACT,
  WARM_ML,
  WEIGHED_G,
  f3,
  f4,
  type RoundId,
} from "./lessonScript";
import { MassSplit, MeasuresTable, NeckCloseUp, SolutionLens, VolumetricFlask, WeighSee, WorkingLines } from "./Scenes";

type Stage = "idle" | "running" | "done";
const RUN_MS: Record<RoundId, number> = { overshoot: 1200, warm: 1600, dilute: 1600 };

type Practical = "weigh" | "transfer" | "dissolve" | "makeup" | "mixing" | "done";
const MARK_DECI_ML = FLASK_ML * 10;
const LENS_MARK = 0.75; // the lens's liquid height at the mark
const SOLUTE_DOTS = 24;
const WATER_DOTS = 60;
const EXAGGERATE = 10;

/** Lesson 1.9 — Concentration and standard solutions (Practical E.2). */
export function ConcentrationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [practical, setPractical] = useState<Practical>("weigh");
  const [centigrams, setCentigrams] = useState(0);
  const [deciML, setDeciML] = useState(0);
  const [eye, setEye] = useState(6);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [bench, setBench] = useState<ConcentrationState>(DEFAULT_CONCENTRATION);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const t = setTimeout(() => setStage("done"), RUN_MS[round.id]);
    return () => clearTimeout(t);
  }, [stage, round]);

  useEffect(() => {
    if (practical !== "mixing") return;
    const t = setTimeout(() => setPractical("done"), 1700);
    return () => clearTimeout(t);
  }, [practical]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";

  let canNext = false;
  if (step.kind === "observe") canNext = practical === "done";
  else if (round) canNext = stage === "done";
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = () => {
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
    setPractical("weigh");
    setCentigrams(0);
    setDeciML(0);
    setEye(6);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };
  const go = (p: Practical) => {
    setPractical(p);
    pulse();
  };

  // ── derived practical state ──
  const massG = centigrams / 100;
  const volumeML = deciML / 10;
  const eyeLevel = Math.abs(eye) < 0.5;
  const atMark = deciML === MARK_DECI_ML;
  const overshot = deciML > MARK_DECI_ML;
  const lensFill = (v: number) => (v / FLASK_ML) * LENS_MARK;
  const exaggerated = (v: number) => LENS_MARK * (1 + ((v - FLASK_ML) / FLASK_ML) * EXAGGERATE);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  const recipe = [
    { text: `Target: ${FLASK_ML} mL of ${TARGET_M} M oxalic acid` },
    { text: `n = M × V = ${TARGET_M} × ${(FLASK_ML / 1000).toFixed(3)} L = ${(TARGET_M * FLASK_ML) / 1000} mol` },
    { text: `mass = n × M = ${(TARGET_M * FLASK_ML) / 1000} × ${M_OXALIC.toFixed(2)} = ${TARGET_MASS_EXACT.toFixed(3)} g → weigh ${WEIGHED_G.toFixed(2)} g`, strong: true },
    { text: `M = 126.06 g mol⁻¹ is for (COOH)₂·2H₂O: you weigh the crystals with their water.`, muted: true },
  ];
  const made = [
    { text: `n = ${WEIGHED_G.toFixed(2)} ÷ ${M_OXALIC.toFixed(2)} = ${f4(MOLES)} mol` },
    { text: `M = n ÷ V = ${f4(MOLES)} ÷ 0.2500 L = ${f4(M_MADE)} M`, strong: true },
    { text: `= ${f3(M_MADE)} M to 3 significant figures (3.15 g has three). The bottle's label: "M/10 oxalic acid".`, muted: true },
  ];
  let seeSub = "On the bench";
  let particlesSub = "Inside the flask (oxalic acid among water)";

  if (step.kind === "observe") {
    const flaskFill = practical === "weigh" ? 0 : volumeML;
    const flask = (
      <VolumetricFlask
        capacityML={FLASK_ML}
        volumeML={flaskFill}
        solidG={practical === "transfer" || (practical === "dissolve" && deciML > 0) ? WEIGHED_G : 0}
        funnel={practical === "transfer"}
        stoppered={practical === "mixing" || practical === "done"}
        mixing={practical === "mixing"}
        label={`${FLASK_ML} mL volumetric flask`}
      />
    );
    if (practical === "weigh") {
      see = <WeighSee massG={massG} />;
      seeSub = "Weighing on a watch glass";
    } else if (practical === "makeup") {
      see = (
        <div className="grid grid-cols-[2fr_3fr] items-center gap-2">
          {flask}
          <NeckCloseUp volumeML={volumeML} capacityML={FLASK_ML} eye={eye} />
        </div>
      );
      seeSub = "The flask, and its neck magnified";
    } else see = flask;

    const dissolved = practical === "makeup" || practical === "mixing" || practical === "done";
    const span = practical === "makeup" ? Math.min(1, DISSOLVE_DECI_ML / Math.max(deciML, 1)) : 1;
    const water = Math.round((volumeML / FLASK_ML) * WATER_DOTS);
    particles = (
      <SolutionLens
        solute={SOLUTE_DOTS}
        water={practical === "weigh" ? 0 : water}
        fill={practical === "weigh" ? 0 : lensFill(volumeML)}
        clumped={!dissolved}
        span={practical === "mixing" || practical === "done" ? 1 : span}
        markAt={LENS_MARK}
        caption={
          practical === "weigh" ? (
            <>
              {WEIGHED_G.toFixed(2)} g is {f4(MOLES)} mol: about {sci(MOLES * AVOGADRO, 2)} molecules, still a solid
            </>
          ) : !dissolved ? (
            "Crystals on the bottom; the rinse water hasn't dissolved them yet"
          ) : practical === "makeup" ? (
            "Dissolved in the lower part; the water you add now sits on top, nearly pure"
          ) : practical === "mixing" ? (
            "Mixing…"
          ) : (
            "Evenly spread: every millilitre has the same concentration"
          )
        }
      />
    );
    symbols = <WorkingLines lines={[...recipe, ...(centigrams > 0 ? [{ text: `Weighed: ${massG.toFixed(2)} g` }] : []), ...(practical === "done" ? made : [])]} />;
  } else if (round?.id === "overshoot") {
    const v = stage === "idle" ? FLASK_ML : FLASK_ML + OVERSHOOT_ML;
    see = <VolumetricFlask capacityML={FLASK_ML} volumeML={v} label={`${v} mL in a ${FLASK_ML} mL flask`} />;
    particles = (
      <SolutionLens
        solute={SOLUTE_DOTS}
        water={stage === "idle" ? WATER_DOTS : Math.round(WATER_DOTS * (1 + (OVERSHOOT_ML / FLASK_ML) * EXAGGERATE))}
        fill={exaggerated(v)}
        markAt={LENS_MARK}
        caption={<>Same acid molecules, more water. Volume change exaggerated ×{EXAGGERATE} so you can see it.</>}
      />
    );
    symbols = (
      <WorkingLines
        lines={[
          { text: `At the mark: M = ${f4(MOLES)} ÷ 0.2500 L = ${f4(M_MADE)} M` },
          ...(stage !== "idle" ? [{ text: `Overshot: M = ${f4(MOLES)} ÷ ${((FLASK_ML + OVERSHOOT_ML) / 1000).toFixed(4)} L = ${f4(M_OVERSHOOT)} M`, strong: true }, { text: `${(((M_MADE - M_OVERSHOOT) / M_MADE) * 100).toFixed(1)} % too low: same n, bigger V.`, muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "warm") {
    const warm = stage !== "idle";
    const v = warm ? WARM_ML : FLASK_ML;
    see = <VolumetricFlask capacityML={FLASK_ML} volumeML={v} tempC={warm ? 50 : 25} stoppered label={`${v.toFixed(1)} mL at ${warm ? 50 : 25} °C`} />;
    particles = (
      <SolutionLens
        solute={SOLUTE_DOTS}
        water={WATER_DOTS}
        fill={exaggerated(v)}
        markAt={LENS_MARK}
        caption={<>Same acid molecules and same water molecules, slightly further apart. Expansion exaggerated ×{EXAGGERATE}.</>}
      />
    );
    symbols = (
      <WorkingLines
        lines={[
          { text: `25 °C: M = ${f4(M_MADE)} mol L⁻¹;  m ≈ ${f3(MOLALITY)} mol kg⁻¹` },
          ...(warm
            ? [
                { text: `50 °C: V = ${FLASK_ML} × 0.99705 ÷ 0.98804 = ${WARM_ML.toFixed(1)} mL` },
                { text: `50 °C: M = ${f4(M_WARM)} mol L⁻¹;  m ≈ ${f3(MOLALITY)} mol kg⁻¹`, strong: true },
                { text: "Molarity fell; molality didn't. Molality needs no volume, only moles and the water's mass.", muted: true },
              ]
            : []),
          { text: "Estimated from pure water's densities and mass; the solution is dilute enough for that.", muted: true },
        ]}
      />
    );
  } else if (round?.id === "dilute") {
    const done = stage !== "idle";
    see = (
      <div className="grid grid-cols-2 items-end gap-2">
        <VolumetricFlask capacityML={FLASK_ML} volumeML={done ? FLASK_ML - PIPETTE_ML : FLASK_ML} stoppered label={`Stock: ${f3(M_MADE)} M`} />
        <VolumetricFlask capacityML={DILUTE_TO_ML} volumeML={done ? DILUTE_TO_ML : 0} label={done ? `${PIPETTE_ML} mL made up to ${DILUTE_TO_ML} mL` : `Empty ${DILUTE_TO_ML} mL flask`} />
      </div>
    );
    particles = (
      <SolutionLens
        solute={SOLUTE_DOTS}
        water={done ? WATER_DOTS : Math.round(WATER_DOTS / 10)}
        fill={done ? LENS_MARK : LENS_MARK / 10}
        markAt={LENS_MARK}
        caption={done ? "The pipette's molecules, now spread through ten times the volume" : `The ${PIPETTE_ML} mL in the pipette`}
      />
    );
    particlesSub = "The pipetted portion, before and after";
    symbols = (
      <WorkingLines
        lines={[
          { text: `n in the pipette = ${f4(M_MADE)} × 0.0100 L = ${sci(M_MADE * 0.01, 3)} mol` },
          ...(done
            ? [
                { text: `same n in 0.1000 L: M₂ = ${sci(M_MADE * 0.01, 3)} ÷ 0.1000 = ${f3(M_DILUTED)} M`, strong: true },
                { text: `In one line: M₁V₁ = M₂V₂ → M₂ = ${f3(M_MADE)} × ${PIPETTE_ML} ÷ ${DILUTE_TO_ML}`, muted: true },
              ]
            : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    const r = solveConcentration(bench);
    const s = solute(bench.formula);
    if (r.ok) {
      const stockDots = 20; // only stock vs diluted is compared, so the stock gets a fixed count
      const dilDots = Math.round((stockDots * bench.pipetteML) / bench.dilutedFlaskML);
      see = (
        <div className="grid grid-cols-2 items-end gap-2">
          <VolumetricFlask capacityML={bench.flaskML} volumeML={bench.flaskML} fill={solutionFill(s, r.molarity)} stoppered label={`${bench.flaskML} mL of ${r.molarity} M`} />
          <VolumetricFlask capacityML={bench.dilutedFlaskML} volumeML={bench.dilutedFlaskML} fill={solutionFill(s, r.diluted)} stoppered label={`Diluted: ${r.diluted.toPrecision(3)} M`} />
        </div>
      );
      particles = (
        <div className="grid grid-cols-2 gap-2">
          <SolutionLens solute={stockDots} water={WATER_DOTS} fill={LENS_MARK} caption="Stock" />
          <SolutionLens solute={dilDots} water={WATER_DOTS} fill={LENS_MARK} caption={`Diluted ${(bench.dilutedFlaskML / bench.pipetteML).toFixed(bench.dilutedFlaskML % bench.pipetteML ? 1 : 0)}×`} />
        </div>
      );
      particlesSub = "Equal volumes from each flask";
    } else see = particles = null;
    symbols = <ConcentrationWorking value={bench} />;
  } else {
    // pattern and checks: NCERT's 3 M NaCl
    see = <MassSplit soluteG={NACL.soluteMassG} solventG={NACL.solventMassG} soluteLabel="NaCl" volumeML={1000} />;
    particles = (
      <SolutionLens
        solute={NACL_M}
        water={Math.round(NACL_WATER_MOLES)}
        fill={LENS_MARK}
        caption={
          <>
            {NACL_M} NaCl for every {NACL_WATER_MOLES.toFixed(1)} H₂O: here the dots are drawn in the true ratio
          </>
        }
        note="ratio to scale (mole fraction)"
      />
    );
    seeSub = `1 L of ${NACL_M} M NaCl, density ${NACL_DENSITY} g mL⁻¹`;
    particlesSub = "Counting particles";
    symbols = patternRevealed || step.kind !== "pattern" ? <MeasuresTable d={NACL} /> : <p className="text-sm text-foreground-muted">Reveal the summary to see all four measures for this solution.</p>;
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p className="text-xs uppercase tracking-wide text-yellow-500">Practical E.2: a standard solution of oxalic acid</p>
          {practical === "weigh" && (
            <>
              <p>
                A <strong>standard solution</strong> is one whose concentration you know exactly. Make 250 mL of 0.1 M oxalic acid. The working on the right
                says how much to weigh: add crystals to the watch glass until the balance reads <strong>{WEIGHED_G.toFixed(2)} g</strong>.
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Spatula scoop (+0.50 g)", d: 50 },
                  { label: "A few crystals (+0.05 g)", d: 5 },
                  { label: "Take some back (−0.05 g)", d: -5 },
                ].map((b) => (
                  <button key={b.label} type="button" onClick={() => setCentigrams((c) => Math.max(0, c + b.d))} className="rounded-lg border border-panel-border px-3 py-1.5 text-sm hover:border-accent">
                    {b.label}
                  </button>
                ))}
              </div>
              {centigrams > TARGET_CENTIGRAMS && <p className="text-xs text-orange-400">Too much: take some back (never return it to the bottle).</p>}
              <button
                type="button"
                disabled={centigrams !== TARGET_CENTIGRAMS}
                onClick={() => go("transfer")}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-40"
              >
                Tip it into the funnel
              </button>
            </>
          )}
          {practical === "transfer" && (
            <>
              <p>The crystals are in the flask, but some still cling to the watch glass and the funnel. Every grain matters: the molarity is worked out from the full 3.15 g.</p>
              <button
                type="button"
                onClick={() => {
                  setDeciML(300);
                  go("dissolve");
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
              >
                Rinse the watch glass and funnel into the flask
              </button>
            </>
          )}
          {practical === "dissolve" && (
            <>
              <p>Now dissolve it completely <em>before</em> making up to the mark: there&apos;s room to swirl while the flask is only partly full.</p>
              <button
                type="button"
                onClick={() => {
                  setDeciML(DISSOLVE_DECI_ML);
                  go("makeup");
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
              >
                Add water to about three-quarters and swirl
              </button>
            </>
          )}
          {practical === "makeup" && (
            <>
              <p>
                Fill to the mark: the <strong>bottom of the meniscus</strong> must sit on it, read with your eye level (lesson 1.3). The ring is etched all round
                the neck, so it only looks like a single line when your eye is level with it.
              </p>
              <div className="flex items-center gap-2 text-sm">
                <label htmlFor="eye" className="text-foreground-muted">
                  Eye height
                </label>
                <input id="eye" type="range" min={-10} max={10} step={1} value={eye} onChange={(e) => setEye(Number(e.target.value))} className="flex-1" aria-valuetext={eyeLevel ? "level with the mark" : eye > 0 ? "above the mark" : "below the mark"} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={deciML >= POUR_TO_DECI_ML} onClick={() => setDeciML(POUR_TO_DECI_ML)} className="rounded-lg border border-panel-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40">
                  Pour (to just below the neck mark)
                </button>
                <button type="button" disabled={overshot} onClick={() => setDeciML((v) => v + SQUIRT_DECI_ML)} className="rounded-lg border border-panel-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40">
                  Wash-bottle squirt (+0.5 mL)
                </button>
                <button type="button" disabled={overshot} onClick={() => setDeciML((v) => v + DROP_DECI_ML)} className="rounded-lg border border-panel-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40">
                  Dropper (+0.1 mL)
                </button>
              </div>
              <p className="text-xs text-foreground-muted">In the flask: {volumeML.toFixed(1)} mL</p>
              {overshot && (
                <div className="space-y-1 rounded-lg border border-orange-500/40 p-2 text-xs">
                  <p className="text-orange-400">Past the mark. In the lab you can&apos;t fix this: pouring some out also pours out acid. You&apos;d start again.</p>
                  <button type="button" onClick={() => setDeciML(POUR_TO_DECI_ML)} className="rounded border border-panel-border px-2 py-1 hover:border-accent">
                    Undo (only in the simulation)
                  </button>
                </div>
              )}
              {atMark && !eyeLevel && <p className="text-xs text-amber-400">Is it really on the mark? Bring your eye level with it to be sure.</p>}
              <button type="button" disabled={!(atMark && eyeLevel)} onClick={() => go("mixing")} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-40">
                Stopper it and turn it over to mix
              </button>
            </>
          )}
          {(practical === "mixing" || practical === "done") && <p>Stoppered and turned over several times, so the water added last mixes in.</p>}
          {practical === "done" && (
            <LevelLines
              levels={{
                see: `A clear, colourless solution, exactly at the ${FLASK_ML} mL mark.`,
                particles: "The acid molecules are spread evenly: a drop from the neck has as many per millilitre as a drop from the bulb.",
                symbols: `M = n ÷ V = ${f4(MOLES)} mol ÷ 0.2500 L = ${f3(M_MADE)} M. Molarity counts moles of solute per litre of solution.`,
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
          onChoose={(id) => setPredictions((p) => ({ ...p, [round.id]: id }))}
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
          prompt={
            <p>
              NCERT&apos;s problem: a 3 M NaCl solution has a density of 1.25 g mL⁻¹. One litre of it holds 3 mol of NaCl. Molarity is 3, but is its molality
              also 3? Which measures changed when you warmed your flask, and which didn&apos;t?
            </p>
          }
          buttonLabel="Reveal the four measures"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Four ways to say how much is dissolved">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Mass per cent</strong> = mass of solute ÷ mass of solution × 100
              </li>
              <li>
                <strong>Mole fraction</strong> x = moles of solute ÷ total moles (no units; all the fractions add to 1)
              </li>
              <li>
                <strong>Molarity</strong> M = moles of solute ÷ <em>litres of solution</em> (mol L⁻¹)
              </li>
              <li>
                <strong>Molality</strong> m = moles of solute ÷ <em>kilograms of solvent</em> (mol kg⁻¹)
              </li>
            </ul>
          </Principle>
          <p>
            Only molarity uses a volume, so only molarity changes with temperature. For this NaCl solution, the 1250 g litre holds {NACL.soluteMassG.toFixed(1)} g of
            salt and {NACL.solventMassG.toFixed(1)} g of water, so m = 3 ÷ {(NACL.solventMassG / 1000).toFixed(4)} kg = {NACL.molality.toFixed(2)} mol kg⁻¹, not 3.
            On dilution the moles stay the same: M₁V₁ = M₂V₂.
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Choose a solute and a molarity: the working says what to weigh. Then dilute part of it. Coloured solutes show the dilution by eye.</p>
          <ConcentrationTool
            value={bench}
            onChange={(s) => {
              setBench(s);
              pulse();
            }}
          />
          <p className="text-xs text-foreground-muted">
            Try making 100 mL of 0.02 M KMnO₄ and then diluting 10 mL to 100 mL: still purple, at a tenth of the strength. Also in the{" "}
            <Link href="/modules/basic-concepts/toolbox" className="underline hover:text-foreground">
              Unit 1 Toolbox
            </Link>
            .
          </p>
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.9" }]}
      title="Concentration and standard solutions"
      chips={[
        { label: "Syllabus · Unit 1: “Concentration of solutions”" },
        { label: "Practical E.2 · Standard solution of oxalic acid", colour: PRACTICAL_ACCENT },
        { label: "NCERT Class XI · Ch. 1" },
      ]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The working" }}
      pulseKey={pulseKey}
    />
  );
}
