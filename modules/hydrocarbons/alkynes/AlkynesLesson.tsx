"use client";

import { useEffect, useState } from "react";
import { AdditionError, type Reagent } from "@/chem-engine/hydrocarbons/addition";
import { SmilesError, type Molecule } from "@/chem-engine/organic/molecule";
import { MoleculeCard, ReactionScheme, nameOf } from "@/components/chem/ReactionScheme";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { ALKYNE_REAGENTS, BASES, CC_BONDS, CHECK_QUESTIONS, LESSON_STEPS, PRESETS, SILVER_ETHYNIDE, addTimes, carbide, deprotonates, mol, terminalAlkyneH } from "./lessonScript";
import { AcidityBars, CarbideScene, Flames } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "carbide" | "flame" | "silver";

const CARBIDE_G = 6.4;

/** Lesson 9.5 — Alkynes. */
export function AlkynesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("carbide");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [smiles, setSmiles] = useState("C#CC");
  const [reagent, setReagent] = useState<Reagent>("HBr");
  const [times, setTimes] = useState<1 | 2>(2);
  const [baseIx, setBaseIx] = useState(1);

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
    setObs("carbide");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const chain = (start: Molecule, r: Reagent, label: string, n: 1 | 2, show2 = true) => {
    const out = addTimes(start, r, n);
    return (
      <div className="flex w-full flex-col gap-2">
        <ReactionScheme reactant={start} reagent={label} products={out.steps[0].products} />
        {n === 2 && <ReactionScheme reactant={out.steps[0].products[0]} reagent={label} products={out.steps[1].products} show={show2} />}
      </div>
    );
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "The molecules";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    const c = carbide(CARBIDE_G);
    if (obs === "carbide") {
      see = <CarbideScene t={t} />;
      seeSub = `${CARBIDE_G} g of calcium carbide dropped into water`;
      particles = <div className="w-40"><MoleculeCard molecule={mol("C#C")} /></div>;
      symbols = <WorkingLines lines={[{ text: "CaC₂ + 2H₂O → HC≡CH + Ca(OH)₂", strong: t > 0.3 }, ...(t > 0.9 ? [{ text: `${CARBIDE_G} g ÷ 64.1 g mol⁻¹ = ${c.mol.toFixed(3)} mol → ≈ ${c.litres.toFixed(1)} L of ethyne` }] : [])]} />;
    } else if (obs === "flame") {
      see = <Flames t={t} />;
      seeSub = "Burning the gas";
      particles = <p className="text-sm">C₂H₂ has one H per C (methane has four): not enough O reaches all the carbon, so some is left as glowing soot.</p>;
      particlesTitle = "Carbon to hydrogen";
      symbols = <WorkingLines lines={[{ text: "2C₂H₂ + 5O₂ → 4CO₂ + 2H₂O (with enough air)" }, { text: "oxy-acetylene torch: about 3000 °C, for welding" }]} />;
    } else {
      see = (
        <TestTubes
          tubes={[
            { label: "ethyne", sub: "HC≡CH", water: null, precipitate: SILVER_ETHYNIDE, precipitateAmount: Math.min(1, t * 1.6) },
            { label: "propyne", sub: "CH₃C≡CH", water: null, precipitate: SILVER_ETHYNIDE, precipitateAmount: Math.min(0.8, t * 1.3) },
            { label: "but-2-yne", sub: "CH₃C≡CCH₃", water: null },
          ]}
          cols={3}
          caption="Bubbled through ammoniacal silver nitrate"
        />
      );
      seeSub = "A test for ≡C–H";
      particles = <p className="text-sm">Only alkynes with an H on a triple-bonded carbon give a precipitate: but-2-yne has none.</p>;
      particlesTitle = "Which H?";
      symbols = <WorkingLines lines={t > 0.5 ? [{ text: "HC≡CH + 2[Ag(NH₃)₂]⁺ → AgC≡CAg↓ + 2NH₄⁺ + 2NH₃", strong: true }] : [{ text: "bubbling…" }]} />;
    }
  } else if (round?.id === "triple") {
    const upTo = !acted ? 0 : Math.ceil(prog * 3);
    see = (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-foreground-muted">
            <th className="py-1">bond</th>
            <th>carbons</th>
            <th>angle</th>
            <th>length</th>
            <th>enthalpy</th>
          </tr>
        </thead>
        <tbody>
          {CC_BONDS.map((b, i) => (
            <tr key={b.bond} className={`border-t border-panel-border font-mono transition-opacity ${i < upTo ? "" : "opacity-20"}`}>
              <td className="py-1 font-sans font-semibold">{b.bond}</td>
              <td>{b.hybrid}</td>
              <td>{b.angle}</td>
              <td>{b.pm} pm</td>
              <td>{b.kJ} kJ mol⁻¹</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Single, double, triple";
    particles = <p className="text-center font-mono text-2xl">H–C≡C–H</p>;
    particlesTitle = done ? "Linear: 180°" : "Ethyne";
    symbols = <WorkingLines lines={done ? [{ text: "C≡C = 1 σ (sp–sp) + 2 π (p–p)", strong: true }, { text: "shorter and stronger, but each π bond is still easy to attack" }] : [{ text: "…" }]} />;
  } else if (round?.id === "acid") {
    see = <AcidityBars upTo={!acted ? 0 : Math.ceil(prog * 3)} />;
    seeSub = "How easily each C–H gives up H⁺";
    particles = (
      <ul className="w-full space-y-1 text-xs">
        {BASES.slice(0, 2).map((b) => (
          <li key={b.name}>
            {b.name} + ethyne: {deprotonates(25, b.pKaH) ? <span className="text-emerald-300">reacts</span> : <span className="text-foreground-muted">no reaction</span>} (pKa of {b.conjugate} = {b.pKaH})
          </li>
        ))}
      </ul>
    );
    particlesTitle = "Which base is strong enough?";
    symbols = <WorkingLines lines={done ? [{ text: "HC≡CH + NaNH₂ → HC≡C⁻Na⁺ + NH₃", strong: true }, { text: "acid strength: ethyne > ethene > ethane" }] : [{ text: "…" }]} />;
  } else if (round?.id === "twice") {
    see = chain(mol("C#C"), "HBr", "HBr", 2, prog > 0.5);
    seeSub = "Ethyne and excess HBr";
    particles = <p className="text-sm">{prog > 0.5 ? "Second mole: H⁺ to the CH₂ end; the + lands on the C–Br carbon, steadied by bromine's lone pairs." : "First mole: Markovnikov on a symmetrical alkyne: bromoethene."}</p>;
    particlesTitle = "Where the + goes";
    symbols = <WorkingLines lines={[{ text: "HC≡CH + HBr → CH₂=CHBr" }, ...(prog > 0.5 ? [{ text: "CH₂=CHBr + HBr → CH₃CHBr₂", strong: done }] : [])]} />;
  } else if (round?.id === "hydration") {
    const p = addTimes(mol("C#CC"), "H2O", 1).steps[0].products[0];
    see = (
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        <div className="w-[9rem]">
          <MoleculeCard molecule={mol("C#CC")} />
        </div>
        <span className="text-xl">→</span>
        <div className={`w-[9rem] transition-opacity ${prog > 0.3 ? "" : "opacity-0"}`}>
          <MoleculeCard molecule={mol("C=C(O)C")} tag="enol (unstable)" />
        </div>
        <span className="text-xl">→</span>
        <div className={`w-[9rem] transition-opacity ${prog > 0.65 ? "" : "opacity-0"}`}>
          <MoleculeCard molecule={p} tag="product" highlight />
        </div>
      </div>
    );
    seeSub = "Propyne + H₂O (Hg²⁺, H₂SO₄)";
    particles = <p className="text-sm">The enol&apos;s O–H hydrogen moves to the CH₂ carbon and the C–O becomes C=O: keto form, far more stable.</p>;
    particlesTitle = "Tautomerism";
    symbols = <WorkingLines lines={[{ text: "CH₃C≡CH + H₂O → CH₃C(OH)=CH₂" }, ...(prog > 0.65 ? [{ text: `→ ${nameOf(p)}, CH₃COCH₃`, strong: done }] : [])]} />;
  } else if (step.kind === "explore") {
    let chainOut: { start: Molecule; steps: ReturnType<typeof addTimes>["steps"] } | null = null;
    let err = "";
    const once = reagent === "H2O" || reagent === "H2-lindlar" || reagent === "H2";
    const n: 1 | 2 = once ? 1 : times;
    try {
      const start = mol(smiles);
      chainOut = { start, steps: addTimes(start, reagent, n).steps };
    } catch (e) {
      if (e instanceof SmilesError || e instanceof AdditionError) err = e.message;
      else throw e;
    }
    const base = BASES[baseIx];
    if (chainOut) {
      const label = ALKYNE_REAGENTS.find((r) => r.id === reagent)!.label;
      see = (
        <div className="flex w-full flex-col gap-2">
          {chainOut.steps.map((s, i) => (
            <ReactionScheme key={i} reactant={i === 0 ? chainOut!.start : chainOut!.steps[i - 1].products[0]} reagent={label} products={s.products} />
          ))}
        </div>
      );
      seeSub = `${nameOf(chainOut.start)} + ${n === 2 ? "2 × " : ""}${label}`;
      const termH = terminalAlkyneH(chainOut.start);
      particles = (
        <WorkingLines
          lines={[
            { text: termH ? `terminal alkyne: ${termH} acidic ≡C–H` : "no ≡C–H: not acidic", strong: true },
            { text: `${base.name}: ${termH && deprotonates(25, base.pKaH) ? "removes H⁺ (salt forms)" : "no reaction"}` },
          ]}
        />
      );
      particlesTitle = "Acidity";
      symbols = <WorkingLines lines={chainOut.steps.flatMap((s) => [...(s.note ? [{ text: s.note }] : []), { text: `→ ${s.products.map(nameOf).join(" + ")}`, strong: true }])} />;
    } else {
      see = <p className="text-sm text-amber-300">{err}</p>;
      particles = null;
      symbols = null;
    }
  } else {
    see = chain(mol("C#CC"), "HBr", "HBr", 2);
    seeSub = "Two moles add to a triple bond";
    particles = <AcidityBars />;
    particlesTitle = "Acidity of C–H";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "C≡C: sp, linear, 1 σ + 2 π", strong: true }, { text: "≡C–H is weakly acidic (pKa 25)" }, { text: "adds 2 H₂, 2 X₂, 2 HX (Markovnikov)" }, { text: "+ H₂O (Hg²⁺) → aldehyde or ketone" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Calcium carbide, a grey solid, was once the fuel of miners&apos; lamps: add water and it gives a gas that burns brightly.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["carbide", "Carbide into water"],
                ["flame", "Burn the gas"],
                ["silver", "Ammoniacal AgNO₃"],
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
          {seen.size === 3 && !run.running && (
            <LevelLines
              levels={{
                see: "Carbide fizzes in water; the gas burns with a bright, smoky flame; terminal alkynes precipitate with ammoniacal silver nitrate, but-2-yne doesn't.",
                particles: "Ethyne, HC≡CH: a triple bond, and hydrogens on it that are slightly acidic.",
                symbols: "CaC₂ + 2H₂O → C₂H₂ + Ca(OH)₂.",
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
          prompt={<p>What does the triple bond add to what you know about alkenes?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Alkynes">
            <ul className="list-disc space-y-1 pl-5">
              <li>C≡C: sp carbons, linear (180°), one σ and two π bonds; shorter and stronger than C=C.</li>
              <li>Terminal alkynes (≡C–H) are weakly acidic (pKa ≈ 25, from 50 % s character): sodamide or sodium remove the H; water and NaOH don&apos;t.</li>
              <li>Addition happens twice: H₂ (Lindlar stops at the alkene), X₂ (to tetrahalides), HX (Markovnikov both times, giving geminal dihalides).</li>
              <li>Water adds with Hg²⁺/H₂SO₄ via an enol: ethyne → ethanal; other alkynes → ketones.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="w-16 text-foreground-muted">SMILES</span>
            <input value={smiles} onChange={(e) => setSmiles(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label="Alkyne SMILES" />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alkyne">
            {PRESETS.map((p) => (
              <button key={p.smiles} type="button" aria-pressed={smiles === p.smiles} onClick={() => setSmiles(p.smiles)} className={pill(smiles === p.smiles)}>
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reagent">
            {ALKYNE_REAGENTS.map((r) => (
              <button key={r.id} type="button" aria-pressed={reagent === r.id} onClick={() => setReagent(r.id)} className={pill(reagent === r.id)}>
                {r.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Moles">
            {([1, 2] as const).map((k) => (
              <button key={k} type="button" aria-pressed={times === k} onClick={() => setTimes(k)} className={pill(times === k)} disabled={reagent === "H2O" || reagent === "H2-lindlar" || reagent === "H2"}>
                {k} mole{k === 2 ? "s" : ""}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Base">
            {BASES.map((b, i) => (
              <button key={b.name} type="button" aria-pressed={baseIx === i} onClick={() => setBaseIx(i)} className={pill(baseIx === i)}>
                {b.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground-muted">H₂/Ni goes all the way to the alkane in one step; water adds once.</p>
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 9 Hydrocarbons" }, { label: "9.5" }]}
      title="Alkynes"
      chips={[{ label: "Syllabus · Unit 9: “alkynes… acidic character… addition”" }, { label: "NCERT Class XI · Ch. 9" }]}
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
