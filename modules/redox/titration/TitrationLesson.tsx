"use client";

import { useEffect, useState } from "react";
import { titrate, type TitrationResult } from "@/chem-engine/redox/titration";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { prettyEq } from "../balancing/Scenes";
import { blendSolution } from "../displacement/Scenes";
import { CHECK_QUESTIONS, CHLORIDE, COLOURS, FE, FE_TITRATION, LESSON_STEPS, OX, OX_TITRATION, PERM } from "./lessonScript";
import { EndpointChart, TitrationRig } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "iron" | "oxalic";
type Titrant = "KMnO4" | "K2Cr2O7";
type Analyte = "Fe" | "C2O4" | "H2O2";

const DROPS_PER_ML = 20;
const ANALYTES: Record<Analyte, { label: string; reductant: { from: string; to: string }; start: string | null; end: string | null; molarMass: number; species: string }> = {
  Fe: { label: "iron(II) sulfate", reductant: FE, start: COLOURS.fe2, end: COLOURS.fe3, molarMass: 55.85, species: "Fe²⁺" },
  C2O4: { label: "oxalic acid (warm)", reductant: OX, start: null, end: null, molarMass: 90.03, species: "H₂C₂O₄" },
  H2O2: { label: "hydrogen peroxide", reductant: { from: "H2O2", to: "O2" }, start: null, end: null, molarMass: 34.01, species: "H₂O₂" },
};
const toHex = (rgb: string) => {
  if (rgb.startsWith("#")) return rgb;
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

/**
 * The flask after `ml` of titrant: the analyte colour shifting as it reacts,
 * a brief flash of titrant at each drop (stronger while the reaction is slow),
 * and the excess titrant colour once past the end point.
 */
function flaskColour(r: TitrationResult, ml: number, start: string | null, end: string | null, titrant: Titrant, opts: { slowStart?: boolean; indicator?: boolean; dripping?: boolean } = {}) {
  const base = blendSolution(start, end, r.progress(ml));
  const ex = r.excessM(ml);
  if (titrant === "K2Cr2O7") {
    const green = blendSolution(toHex(base.colour), COLOURS.green, 0.5 * r.progress(ml));
    if (ex > 0 && opts.indicator) return { colour: COLOURS.violet, opacity: 0.8 };
    if (ex > 0) return { colour: toHex(blendSolution(toHex(green.colour), COLOURS.orange, Math.min(0.5, ex / 2e-3)).colour), opacity: 0.55 };
    return { colour: toHex(green.colour), opacity: Math.max(green.opacity, 0.3) };
  }
  if (ex > 0) {
    const k = Math.min(1, ex / 4e-4);
    const c = blendSolution(COLOURS.pink, COLOURS.purple, k);
    return { colour: toHex(c.colour), opacity: 0.35 + 0.5 * k };
  }
  const phase = (ml * DROPS_PER_ML) % 1;
  const flash = opts.dripping && phase < 0.3 ? (opts.slowStart && ml < 3 ? 0.7 : 0.2) * (1 - phase / 0.3) : 0;
  const c = blendSolution(toHex(base.colour), COLOURS.purple, flash);
  return { colour: toHex(c.colour), opacity: Math.max(c.opacity, flash > 0 ? 0.4 : base.opacity) };
}

/** Volume added at animation time t: fast to 1 mL short of the end point, then drop by drop to one drop past it. */
const addedAt = (endpoint: number, t: number) => (t < 0.8 ? (t / 0.8) * (endpoint - 1) : endpoint - 1 + ((t - 0.8) / 0.2) * 1.05);

/** Lesson 7.6 — Redox titrations. */
export function TitrationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("iron");
  const run = useRun(6000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [titrant, setTitrant] = useState<Titrant>("KMnO4");
  const [analyte, setAnalyte] = useState<Analyte>("Fe");
  const [titrantM, setTitrantM] = useState(0.02);
  const [analyteM, setAnalyteM] = useState(0.1);
  const [analyteMl, setAnalyteMl] = useState(25);
  const [added, setAdded] = useState(20);
  const [indicator, setIndicator] = useState(true);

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
    setObs("iron");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const rig = (r: TitrationResult, ml: number, a: Analyte, label: string, running: boolean, slowStart = false) => (
    <TitrationRig addedMl={ml} titrantColour={COLOURS.purple} flask={flaskColour(r, ml, ANALYTES[a].start, ANALYTES[a].end, "KMnO4", { slowStart, dripping: running })} dripping={running} label={label} />
  );
  const chart = (r: TitrationResult, ml: number, a: string) => <EndpointChart maxMl={Math.ceil((r.endpointMl * 1.5) / 10) * 10} endpointMl={r.endpointMl} upToMl={ml} excessM={r.excessM} titrantLabel="MnO₄⁻" analyteLabel={a} />;
  const status = (r: TitrationResult, ml: number) => (ml >= r.endpointMl ? `${ml.toFixed(2)} mL: past the end point, pink stays` : `${ml.toFixed(2)} mL: drops still decolourise`);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  const particlesSub = "";
  let particlesTitle = "Used up, then in excess";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const r = obs === "iron" ? FE_TITRATION : OX_TITRATION;
    const ml = addedAt(r.endpointMl, t);
    see = rig(r, ml, obs === "iron" ? "Fe" : "C2O4", obs === "iron" ? "0.0200 M KMnO₄ into 25.0 mL of acidified Fe²⁺" : "0.0200 M KMnO₄ into 25.0 mL of warm oxalic acid", run.running, obs === "oxalic");
    seeSub = obs === "iron" ? "Permanganate into acidified iron(II)" : "Permanganate into warm, acidified oxalic acid";
    particles = chart(r, ml, obs === "iron" ? "Fe²⁺" : "C₂O₄²⁻");
    symbols = <WorkingLines lines={[{ text: status(r, ml) }, ...(t >= 1 ? [{ text: prettyEq(r.balanced.equation), strong: true }] : [])]} />;
  } else if (round?.id === "indicator" || round?.id === "volume") {
    const ml = acted ? addedAt(FE_TITRATION.endpointMl, prog) : 0;
    see = rig(FE_TITRATION, ml, "Fe", "0.0200 M KMnO₄ into 25.0 mL of 0.100 M Fe²⁺", acted && !done);
    seeSub = "Permanganate into acidified iron(II)";
    particles = chart(FE_TITRATION, ml, "Fe²⁺");
    symbols = (
      <WorkingLines
        lines={
          round.id === "volume" && done
            ? [{ text: "n(Fe²⁺) = 0.0250 × 0.100 = 2.50 × 10⁻³ mol" }, { text: "n(MnO₄⁻) = 2.50 × 10⁻³ / 5 = 5.00 × 10⁻⁴ mol" }, { text: `V = 5.00 × 10⁻⁴ / 0.0200 = ${(FE_TITRATION.endpointMl / 1000).toFixed(4)} L = ${FE_TITRATION.endpointMl.toFixed(1)} mL`, strong: true }]
            : [{ text: status(FE_TITRATION, ml) }, ...(done ? [{ text: prettyEq(FE_TITRATION.balanced.equation), strong: true }] : [])]
        }
      />
    );
  } else if (round?.id === "oxalic") {
    const ml = acted ? addedAt(OX_TITRATION.endpointMl, prog) : 0;
    see = rig(OX_TITRATION, ml, "C2O4", "0.0200 M KMnO₄ into 25.0 mL of warm 0.0500 M oxalic acid", acted && !done, true);
    seeSub = "Oxalic acid at about 60 °C";
    particles = chart(OX_TITRATION, ml, "C₂O₄²⁻");
    symbols = <WorkingLines lines={[{ text: ml < 3 && acted ? "first drops: slow to decolourise" : status(OX_TITRATION, ml) }, ...(done ? [{ text: prettyEq(OX_TITRATION.balanced.equation), strong: true }, { text: "Mn²⁺ catalyses the reaction it produces" }] : [])]} />;
  } else if (round?.id === "acid") {
    const ml = acted ? addedAt(FE_TITRATION.endpointMl, prog) : 0;
    // Illustrative: the extra titre with HCl (≈ 10 %) is illustrative; it depends on conditions.
    const hclMl = ml * 1.1;
    see = (
      <div className="grid w-full grid-cols-2 gap-1">
        {rig(FE_TITRATION, ml, "Fe", "acidified with H₂SO₄", acted && !done)}
        <TitrationRig addedMl={hclMl} titrantColour={COLOURS.purple} flask={flaskColour(FE_TITRATION, ml, COLOURS.fe2, COLOURS.fe3, "KMnO4", { dripping: acted && !done })} dripping={acted && !done} label="acidified with HCl (Cl₂ given off)" />
      </div>
    );
    seeSub = "The same iron(II) solution, two acids";
    particles = done ? <p className="text-sm">With HCl, some permanganate is used up oxidising chloride instead of iron: about 10 % more titre here (illustrative), and a smell of chlorine.</p> : <p className="text-sm text-foreground-muted">Watch both burettes.</p>;
    particlesTitle = "Where the extra went";
    symbols = <WorkingLines lines={done ? [{ text: prettyEq(CHLORIDE.equation), strong: true }, { text: "sulfate (S +6) can't be oxidised further" }] : [{ text: "same iron, same permanganate" }]} />;
  } else if (step.kind === "explore") {
    const a = ANALYTES[analyte];
    const oxidant = titrant === "KMnO4" ? PERM : { from: "Cr2O7^2-", to: "Cr^3+" };
    const r = titrate({ oxidant, reductant: a.reductant, medium: "acid", titrantM, analyteM, analyteMl });
    const fc = flaskColour(r, added, a.start, a.end, titrant, { indicator });
    see = <TitrationRig addedMl={added} titrantColour={titrant === "KMnO4" ? COLOURS.purple : COLOURS.orange} flask={fc} dripping={false} label={`${titrantM.toFixed(3)} M ${titrant === "KMnO4" ? "KMnO₄" : "K₂Cr₂O₇"} into ${analyteMl} mL of ${analyteM.toFixed(2)} M ${a.label}`} />;
    seeSub = `${titrant === "KMnO4" ? "Permanganate" : "Dichromate"} into ${a.label}`;
    particles = <EndpointChart maxMl={50} endpointMl={r.endpointMl} upToMl={added} excessM={r.excessM} titrantLabel={titrant === "KMnO4" ? "MnO₄⁻" : "Cr₂O₇²⁻"} analyteLabel={a.species} />;
    symbols = (
      <WorkingLines
        lines={[
          { text: prettyEq(r.balanced.equation) },
          { text: `ratio titrant : analyte = ${r.ratio.titrant} : ${r.ratio.analyte}` },
          { text: `end point: ${r.endpointMl.toFixed(2)} mL${r.endpointMl > 50 ? " (more than one burette-full: dilute or use less)" : ""}`, strong: true },
          { text: `analyte in the flask: ${sci((analyteM * analyteMl) / 1000, 2)} mol = ${(analyteM * analyteMl * a.molarMass).toFixed(1)} mg of ${a.species}` },
          ...(titrant === "K2Cr2O7" ? [{ text: indicator ? "diphenylamine turns violet at the end point" : "without an indicator the orange-to-green change hides the end point", muted: true }] : []),
        ]}
      />
    );
  } else {
    see = rig(FE_TITRATION, FE_TITRATION.endpointMl + 0.05, "Fe", "The end point: the first lasting pink", false);
    seeSub = "One drop past the end point";
    particles = chart(FE_TITRATION, 32, "Fe²⁺");
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "moles ratio from the balanced equation", strong: true }, { text: "KMnO₄: self-indicator (pink)" }, { text: "K₂Cr₂O₇: needs diphenylamine" }, { text: "acidify with dilute H₂SO₄" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Potassium permanganate from a burette into two different flasks. Watch for the drop that changes everything.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["iron", "Into acidified iron(II)"],
                ["oxalic", "Into warm oxalic acid"],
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
                see: "The purple vanishes, drop after drop, until one drop leaves a faint pink that stays. With oxalic acid, the first drops linger.",
                particles: "Permanganate is used up as fast as it arrives, while there is something to oxidise.",
                symbols: "The volume at that point, with the balanced equation, gives the amount in the flask.",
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
          prompt={<p>How does a redox titration work?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Redox titrations">
            <ul className="list-disc space-y-1 pl-5">
              <li>A measured volume of a reducing agent is titrated with an oxidising agent of known concentration (or the other way round). The balanced redox equation gives the mole ratio.</li>
              <li>Permanganate is its own indicator: the first excess drop turns the flask pink. Acidify with dilute H₂SO₄ (not HCl, which is oxidised; not HNO₃, an oxidising agent itself).</li>
              <li>Dichromate needs an indicator (diphenylamine turns violet), because orange Cr₂O₇²⁻ and green Cr³⁺ hide the end point.</li>
              <li>Iodine titrations use starch, which is blue-black with iodine: the blue appears (or vanishes) at the end point.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Titrant">
            {(["KMnO4", "K2Cr2O7"] as const).map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={titrant === x}
                onClick={() => {
                  setTitrant(x);
                  if (x === "K2Cr2O7") setAnalyte("Fe");
                }}
                className={pill(titrant === x)}
              >
                {x === "KMnO4" ? "KMnO₄ (burette)" : "K₂Cr₂O₇ (burette)"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Analyte">
            {(Object.keys(ANALYTES) as Analyte[]).map((x) => (
              <button key={x} type="button" aria-pressed={analyte === x} disabled={titrant === "K2Cr2O7" && x !== "Fe"} onClick={() => setAnalyte(x)} className={pill(analyte === x)}>
                {ANALYTES[x].label}
              </button>
            ))}
          </div>
          {(
            [
              ["Titrant, M", titrantM, setTitrantM, 0.005, 0.05, 0.005, "Titrant concentration, M"],
              ["Analyte, M", analyteM, setAnalyteM, 0.01, 0.2, 0.01, "Analyte concentration, M"],
              ["Analyte, mL", analyteMl, setAnalyteMl, 10, 50, 5, "Analyte volume, mL"],
              ["Added, mL", added, setAdded, 0, 50, 0.05, "Titrant added, mL"],
            ] as const
          ).map(([label, value, set, min, max, stepV, aria]) => (
            <label key={label} className="flex items-center gap-2">
              <span className="w-24 text-foreground-muted">{label}</span>
              <input type="range" min={min} max={max} step={stepV} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label={aria} />
              <span className="w-14 text-right font-mono">{Number(value.toFixed(3))}</span>
            </label>
          ))}
          {titrant === "K2Cr2O7" && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={indicator} onChange={(e) => setIndicator(e.target.checked)} />
              <span>Diphenylamine indicator</span>
            </label>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 7 Redox Reactions" }, { label: "7.6" }]}
      title="Redox titrations"
      chips={[{ label: "Syllabus · Unit 7: “applications of redox reactions”" }, { label: "NCERT Class XI · Ch. 7" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Moles from the equation" }}
      pulseKey={pulseKey}
    />
  );
}
