"use client";

import { useEffect, useState } from "react";
import { OZONE_PM } from "@/chem-data/bonds";
import { LEWIS_LIBRARY, electronsAround, formalCharges, lewis, lewisSteps, octetException, resonanceForms, type LewisStructure } from "@/chem-engine/bonding/lewis";
import { ringFraction } from "@/chem-engine/bonding/smokeRing";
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
import { CHECK_QUESTIONS, CO2_STEPS, LESSON_STEPS, RING } from "./lessonScript";
import { SmokeRingTube } from "./Scenes";

type Stage = "idle" | "running" | "done";

const pretty = (f: string) => formatFormula(f.replace("^", ""));
const sign = (q: number) => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : "0");

/** A hand-built structure (for the O≡C–O comparison), in the engine's format. */
const CO2_TRIPLE: LewisStructure = {
  formula: "CO2",
  charge: 0,
  totalElectrons: 16,
  centre: 0,
  atoms: [
    { el: "C", lone: 0, terminal: false },
    { el: "O", lone: 2, terminal: true },
    { el: "O", lone: 6, terminal: true },
  ],
  bonds: [
    { a: 0, b: 1, order: 3 },
    { a: 0, b: 2, order: 1 },
  ],
};

function chargesLine(s: LewisStructure): string {
  const q = formalCharges(s);
  return s.atoms.map((a, i) => `${a.el} ${sign(q[i])}`).join(", ");
}

/** Lesson 4.2 — Drawing molecules. */
export function LewisLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"build" | "ring">("build");
  const [formula, setFormula] = useState("NO3-");
  const [benchStep, setBenchStep] = useState<number | null>(null);
  const [form, setForm] = useState(0);
  const [acid, setAcid] = useState("HCl");
  const obs = useRun(5000);
  const ring = useRun(5000);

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
  if (step.kind === "observe") canNext = obs.t >= 1;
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
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "The Lewis structures";

  const nh3 = lewis("NH3");
  const nh4 = lewis("NH4+");

  if (step.kind === "observe") {
    see = <SmokeRingTube progress={obs.t} meet={RING} />;
    seeSub = "A fume-cupboard demonstration";
    particles = (
      <div className="flex flex-wrap items-center justify-center gap-4">
        <LewisDiagram s={nh3} caption="NH₃: full octet, one lone pair" size="sm" />
        <LewisDiagram s={lewis("HCl")} caption="HCl: full octets" size="sm" />
      </div>
    );
    particlesSub = "Both already have full octets";
    symbols = <WorkingLines lines={[{ text: "NH₃(g) + HCl(g) → NH₄Cl(s)" }, { text: "How can two molecules with full octets join?", muted: true }]} />;
  } else if (round?.id === "draw") {
    const k = done ? CO2_STEPS.length - 1 : acted ? Math.min(CO2_STEPS.length - 1, Math.floor(prog * CO2_STEPS.length)) : 0;
    const st = CO2_STEPS[k];
    see = <LewisDiagram s={st.structure} caption={st.label} highlight={[st.structure.centre]} />;
    seeSub = `Step ${k + 1} of ${CO2_STEPS.length}`;
    particles = <p className="text-sm">Carbon: {electronsAround(st.structure, 0)} electrons around it. Each oxygen: {electronsAround(st.structure, 1)}.</p>;
    particlesSub = "Who has an octet?";
    symbols = <WorkingLines lines={CO2_STEPS.slice(0, k + 1).map((x, i) => ({ text: `${i + 1}. ${x.label}`, strong: i === k }))} />;
  } else if (round?.id === "dative") {
    see = <SmokeRingTube progress={prog} meet={RING} />;
    particles = (
      <div className="flex flex-wrap items-center justify-center gap-3">
        {prog < 0.7 ? <LewisDiagram s={nh3} caption="NH₃ + H⁺" size="sm" /> : <LewisDiagram s={nh4} caption="NH₄⁺ (arrow: the pair came from N)" size="sm" dative={{ from: 0, to: 4 }} />}
        {prog >= 0.7 && <LewisDiagram s={lewis("Cl-")} caption="Cl⁻" size="sm" />}
      </div>
    );
    particlesSub = "A lone pair makes the bond";
    symbols = <WorkingLines lines={[{ text: "NH₃ + H⁺ → NH₄⁺" }, ...(done ? [{ text: `NH₄⁺: ${chargesLine(nh4)}`, strong: true }, { text: "H₂O + H⁺ → H₃O⁺ works the same way", muted: true }] : [])]} />;
  } else if (round?.id === "formal") {
    const best = lewis("CO2");
    see = (
      <div className="flex flex-wrap items-center justify-center gap-6">
        <LewisDiagram s={best} caption="O=C=O" showCharges={acted} highlight={done ? [0, 1, 2] : []} />
        <LewisDiagram s={CO2_TRIPLE} caption="O≡C–O" showCharges={acted} />
      </div>
    );
    seeSub = "Two candidates, both with octets";
    particles = <p className="text-sm">Formal charge = valence electrons − lone-pair electrons − ½ × bonding electrons. It is bookkeeping for comparing structures, not a real charge.</p>;
    particlesSub = "Counting each atom's share";
    symbols = <WorkingLines lines={acted ? [{ text: `O=C=O: ${chargesLine(best)}`, strong: done }, { text: `O≡C–O: ${chargesLine(CO2_TRIPLE)}` }] : [{ text: "V − L − ½B for each atom" }]} />;
  } else if (round?.id === "resonance") {
    const forms = resonanceForms(lewis("O3"));
    see = (
      <div className="flex flex-wrap items-center justify-center gap-2">
        <LewisDiagram s={forms[0]} size="sm" />
        <span className="text-xl">↔</span>
        <LewisDiagram s={forms[1]} size="sm" />
      </div>
    );
    seeSub = "Two ways to draw ozone";
    particles = (
      <div className="w-full space-y-1.5 text-sm">
        {[
          { label: "O–O single (H₂O₂)", pm: OZONE_PM.single, at: 0.3 },
          { label: "O=O double (O₂)", pm: OZONE_PM.double, at: 0.6 },
          { label: "both bonds in O₃", pm: OZONE_PM.ozone, at: 0.9 },
        ].map((b) => (
          <div key={b.label} className={`flex items-center gap-2 ${prog >= b.at ? "" : "opacity-20"}`}>
            <span className="w-36 text-xs">{b.label}</span>
            <span className="h-2 rounded bg-sky-400" style={{ width: `${b.pm * 1.2}px` }} />
            <span className="font-mono text-xs">{prog >= b.at ? `${b.pm} pm` : "?"}</span>
          </div>
        ))}
      </div>
    );
    particlesSub = "Measured bond lengths (NCERT)";
    symbols = <WorkingLines lines={done ? [{ text: "O₃: resonance hybrid of two forms", strong: true }, { text: `${resonanceForms(lewis("CO3^2-")).length} forms for CO₃²⁻; ${resonanceForms(lewis("NO3-")).length} for NO₃⁻`, muted: true }] : [{ text: "structure ↔ structure" }]} />;
  } else if (round?.id === "exceptions") {
    const list = ["BF3", "PCl5", "NO"];
    const n = done ? 3 : acted ? Math.ceil(prog * 3) : 0;
    see = (
      <div className="flex flex-wrap items-center justify-center gap-3">
        {list.map((f, i) => {
          const s = lewis(f);
          return <LewisDiagram key={f} s={s} size="sm" caption={i < n ? `${pretty(f)}: ${electronsAround(s, s.centre)} around ${s.atoms[s.centre].el}` : pretty(f)} highlight={i < n ? [s.centre] : []} showCharges={false} />;
        })}
      </div>
    );
    seeSub = "Counting around the central atom";
    particles = <p className="text-sm">{done ? "Too few (B), too many (P, period 3), or an odd total (NO): the octet is a strong tendency, not a law." : "Count the bonds ×2 plus the lone electrons."}</p>;
    particlesSub = "Three ways to break the rule";
    symbols = <WorkingLines lines={list.slice(0, n).map((f) => ({ text: `${pretty(f)}: ${octetException(lewis(f))} octet` }))} />;
  } else if (step.kind === "explore") {
    if (benchMode === "build") {
      const steps = lewisSteps(formula);
      const final = steps[steps.length - 1].structure;
      const forms = resonanceForms(final);
      const shownStep = benchStep ?? steps.length - 1;
      const s = benchStep === null ? forms[Math.min(form, forms.length - 1)] : steps[shownStep].structure;
      const exc = octetException(final);
      see = <LewisDiagram s={s} caption={benchStep === null ? `${pretty(formula)}${forms.length > 1 ? `: resonance form ${Math.min(form, forms.length - 1) + 1} of ${forms.length}` : ""}` : steps[shownStep].label} highlight={[final.centre]} />;
      seeSub = pretty(formula);
      particles = <WorkingLines lines={[{ text: `${final.totalElectrons} valence electrons` }, { text: `${electronsAround(final, final.centre)} around ${final.atoms[final.centre].el}${exc ? ` (${exc} octet)` : ""}` }, { text: `formal charges: ${chargesLine(s)}` }]} />;
      particlesSub = "Electron bookkeeping";
      symbols = <WorkingLines lines={steps.map((x, i) => ({ text: `${i + 1}. ${x.label}`, strong: benchStep === i }))} />;
    } else {
      const meet = ringFraction("NH3", acid);
      see = <SmokeRingTube progress={ring.t} meet={meet} acid={acid} salt={acid === "HCl" ? "NH₄Cl" : acid === "HBr" ? "NH₄Br" : "NH₄I"} />;
      seeSub = `NH₃ against ${acid}`;
      particles = <p className="text-sm">The same coordinate bond forms each time: NH₃ + H⁺ → NH₄⁺. A heavier acid gas diffuses more slowly, so the ring forms closer to its end.</p>;
      particlesSub = "Graham's law (named; Class XII)";
      symbols = <WorkingLines lines={[{ text: `ring at √M(${acid}) / (√M(NH₃) + √M(${acid})) = ${(meet * 100).toFixed(1)} % from the NH₃ end`, strong: true }]} />;
    }
  } else {
    see = <LewisDiagram s={lewis("NO3-")} caption="NO₃⁻: one of three resonance forms" />;
    seeSub = "Putting it together";
    particles = <LewisDiagram s={nh4} caption="NH₄⁺: a coordinate bond" dative={{ from: 0, to: 4 }} />;
    particlesSub = "A lone pair shared";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "count → bond → fill outer → leftovers → promote" }, { text: "formal charge = V − L − ½B; best structure: smallest charges", strong: true }, { text: "resonance when one structure isn't enough" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Cotton wool soaked in concentrated ammonia at one end of a long glass tube, and in concentrated hydrochloric acid at the other. Stopper both ends and watch.</p>
          <button
            type="button"
            disabled={obs.running}
            onClick={() => {
              obs.start();
              pulse();
            }}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
          >
            {obs.t >= 1 ? "Watch again" : "Start the demonstration"}
          </button>
          {obs.t >= 1 && (
            <LevelLines
              levels={{
                see: "A white ring of solid forms inside the tube, nearer the hydrochloric acid end.",
                particles: "Ammonia and hydrogen chloride molecules meet and join, though each already has full octets.",
                symbols: "To see how, we need a way to draw where every valence electron is: Lewis structures.",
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
          prompt={<p>You have drawn molecules, a coordinate bond, compared structures and met resonance. Summarise the rules.</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Lewis structures">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Draw:</strong> count valence electrons (± the charge); single bonds from the least electronegative central atom; complete outer octets (H: 2); leftovers on the centre; lone pairs into multiple bonds until the centre has an octet.
              </li>
              <li>
                <strong>Coordinate bond:</strong> both electrons from one atom (NH₄⁺, H₃O⁺). Once formed, it is like any other covalent bond.
              </li>
              <li>
                <strong>Formal charge</strong> = V − L − ½B. The best structure has formal charges nearest zero, with any negative charge on the more electronegative atom.
              </li>
              <li>
                <strong>Resonance:</strong> when several structures fit, the molecule is one hybrid of them (O₃, CO₃²⁻, NO₃⁻), with equal bonds.
              </li>
              <li>
                <strong>Octet exceptions:</strong> incomplete (BF₃), expanded from period 3 (PCl₅, SF₆), odd electron (NO).
              </li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["build", "Lewis builder"],
                ["ring", "Smoke rings"],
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
          {benchMode === "build" ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <label htmlFor="lewis-formula" className="text-foreground-muted">
                  Molecule
                </label>
                <select
                  id="lewis-formula"
                  value={formula}
                  onChange={(e) => {
                    setFormula(e.target.value);
                    setBenchStep(null);
                    setForm(0);
                  }}
                  className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1"
                >
                  {LEWIS_LIBRARY.map((f) => (
                    <option key={f} value={f}>
                      {pretty(f)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setBenchStep((s) => (s === null ? 0 : Math.max(0, s - 1)))} className={pill(false)}>
                  ◀ Step
                </button>
                <button type="button" onClick={() => setBenchStep((s) => (s === null ? 0 : s + 1 >= lewisSteps(formula).length ? null : s + 1))} className={pill(false)}>
                  Step ▶
                </button>
                <button type="button" onClick={() => setBenchStep(null)} className={pill(benchStep === null)}>
                  Final
                </button>
                {resonanceForms(lewis(formula)).length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBenchStep(null);
                      setForm((f) => (f + 1) % resonanceForms(lewis(formula)).length);
                    }}
                    className={pill(false)}
                  >
                    Next resonance form
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {["HCl", "HBr", "HI"].map((a) => (
                <button key={a} type="button" aria-pressed={acid === a} onClick={() => setAcid(a)} className={pill(acid === a)}>
                  NH₃ + {a}
                </button>
              ))}
              <button
                type="button"
                disabled={ring.running}
                onClick={() => {
                  ring.start();
                  pulse();
                }}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                Run
              </button>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.2" }]}
      title="Drawing molecules"
      chips={[{ label: "Syllabus · Unit 4: “Lewis structure, covalent bond, resonance”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the electrons are" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The bookkeeping" }}
      pulseKey={pulseKey}
    />
  );
}
