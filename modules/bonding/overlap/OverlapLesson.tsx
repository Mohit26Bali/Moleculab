"use client";

import { useEffect, useState } from "react";
import { lewis } from "@/chem-engine/bonding/lewis";
import { BROMINE_TESTS, H2, HYBRID_LABEL, h2Energy, hybridOf, leftoverP, sigmaPi } from "@/chem-engine/bonding/hybrid";
import type { Vec } from "@/chem-engine/bonding/vsepr";
import type { Box } from "@/chem-engine/structure/configuration";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { Model3D } from "@/components/chem/Model3D";
import { Molecule3D } from "@/components/chem/Molecule3D";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { SHAPE_LIBRARY, modelFor } from "../shapes/model";
import { HYDROCARBONS } from "./hydrocarbons";
import { CHECK_QUESTIONS, LESSON_STEPS, SIGMA_PI_LIBRARY } from "./lessonScript";
import { EnergyCurve, OverlapScene } from "./Scenes";

type Stage = "idle" | "running" | "done";
type BenchMode = "hybrid" | "count" | "bromine" | "h2";

const pretty = (f: string) => formatFormula(f.replace("^", ""));
const BROWN = "#f2a33a";

const b = (up: number, down = 0): Box => ({ up, down });
const CARBON_BOXES: { title: string; order: string[]; boxes: Record<string, Box[]> }[] = [
  { title: "C, ground state: 2s² 2p²", order: ["2s", "2p"], boxes: { "2s": [b(1, 1)], "2p": [b(1), b(1), b(0)] } },
  { title: "Promoted: 2s¹ 2p³", order: ["2s", "2p"], boxes: { "2s": [b(1)], "2p": [b(1), b(1), b(1)] } },
  { title: "Mixed: four sp³ hybrids", order: ["sp³"], boxes: { "sp³": [b(1), b(1), b(1), b(1)] } },
];

/** Leftover p orbitals on a central atom, matching the VSEPR frame (sp² in the xy plane; sp along x). */
const pFor = (h: string): Vec[] => (h === "sp2" ? [[0, 0, 1]] : h === "sp" ? [[0, 1, 0], [0, 0, 1]] : []);

/** Ethane, ethene or ethyne in 3D, showing the p orbitals apart, or the π bonds they make. */
function Hydro({ f, show = "none", size = "md", caption }: { f: keyof typeof HYDROCARBONS; show?: "none" | "p" | "pi"; size?: "sm" | "md"; caption?: string }) {
  const h = HYDROCARBONS[f]();
  const lobes = show === "p" ? h.pOrbitals : show === "pi" ? h.piBonds : [];
  const pi = h.piBonds.length / 2;
  return (
    <Model3D
      atoms={h.atoms}
      bonds={h.bonds}
      lobes={lobes}
      scale={58}
      size={size}
      caption={caption ?? pretty(f)}
      label={`${pretty(f)}${show === "p" ? ", with its unhybridised p orbitals" : show === "pi" ? `, with ${pi} π bond${pi === 1 ? "" : "s"} shown as lobes above and below the C–C axis` : ""}`}
    />
  );
}

/** Lesson 4.5 — Orbitals overlap. */
export function OverlapLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [tested, setTested] = useState<Set<number>>(new Set());
  const [shown, setShown] = useState(0);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("hybrid");
  const [benchF, setBenchF] = useState("BF3");
  const [benchCount, setBenchCount] = useState<string>("CH2CHCN");
  const [benchR, setBenchR] = useState(120);
  const [benchTested, setBenchTested] = useState<Set<number>>(new Set());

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
  if (step.kind === "observe") canNext = tested.size === BROMINE_TESTS.length;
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
    setTested(new Set());
    setShown(0);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const rack = (set: Set<number>) => (
    <TestTubes
      cols={4}
      caption="Bromine water, shaken with each hydrocarbon in the dark"
      tubes={BROMINE_TESTS.map((t, i) => ({ label: t.name, sub: set.has(i) ? (t.decolourises ? "decolourised" : "stays orange") : "not yet", water: set.has(i) && t.decolourises ? null : BROWN }))}
    />
  );
  const rackButtons = (set: Set<number>, add: (i: number) => void) => (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Hydrocarbon to add">
      {BROMINE_TESTS.map((t, i) => (
        <button key={t.name} type="button" aria-pressed={set.has(i)} onClick={() => add(i)} className={pill(set.has(i))}>
          Add {t.name}
          {set.has(i) ? " ✓" : ""}
        </button>
      ))}
    </div>
  );
  const bromineLines = (set: Set<number>) =>
    BROMINE_TESTS.filter((_, i) => set.has(i)).map((t) => ({ text: t.equation ? formatFormula(t.equation.replace("->", "→")) : `${pretty(t.formula)}: no reaction in the dark`, strong: !!t.equation }));

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "A model you can turn";
  let particlesSub = "Orbitals meeting";

  if (step.kind === "observe") {
    const t = BROMINE_TESTS[shown];
    see = rack(tested);
    seeSub = "Orange bromine water: does it lose its colour?";
    particles = t.formula in HYDROCARBONS ? <Hydro f={t.formula as keyof typeof HYDROCARBONS} size="sm" /> : <p className="text-sm text-foreground-muted">Cyclohexane, C₆H₁₂: a ring of six carbons, each with four single bonds, like ethane.</p>;
    particlesSub = `${t.name}: ${t.note}`;
    symbols = tested.size ? <WorkingLines lines={bromineLines(tested)} /> : <p className="text-sm text-foreground-muted">Add a hydrocarbon.</p>;
  } else if (round?.id === "h2") {
    const r = !acted ? 250 : prog < 0.5 ? 250 - (prog / 0.5) * (250 - H2.rePm) : prog < 0.75 ? H2.rePm - ((prog - 0.5) / 0.25) * (H2.rePm - 45) : 45 + ((prog - 0.75) / 0.25) * (H2.rePm - 45);
    see = <EnergyCurve rPm={r} />;
    seeSub = "Energy against distance";
    particles = <OverlapScene kind="ss" gap={Math.min(1, Math.max(0, (250 - r) / 205))} />;
    particlesSub = "Two 1s orbitals";
    symbols = <WorkingLines lines={[{ text: `r = ${Math.round(r)} pm` }, { text: `E = ${Math.round(h2Energy(r)).toString().replace("-", "−")} kJ mol⁻¹`, strong: true }, ...(done ? [{ text: `minimum: ${H2.rePm} pm, −${H2.deKJ} kJ mol⁻¹ = the H–H bond` }] : [])]} />;
  } else if (round?.id === "sp3") {
    const stageIx = done ? 2 : acted ? Math.min(2, Math.floor(prog * 3)) : 0;
    const m = modelFor("CH4");
    see = <Molecule3D centre="C" outer={m.outer} lonePairs={[]} hybrids={stageIx === 2} caption={stageIx === 2 ? "CH₄: four sp³–1s σ bonds" : "CH₄"} label={`Methane, tetrahedral${stageIx === 2 ? ", with four sp³ hybrid lobes along the bonds" : ""}`} />;
    seeSub = "Purple: the hybrid orbitals";
    const c = CARBON_BOXES[stageIx];
    particles = <OrbitalBoxes order={c.order} boxes={c.boxes} title={c.title} highlight={c.order} />;
    particlesSub = "Carbon's valence orbitals";
    symbols = <WorkingLines lines={CARBON_BOXES.slice(0, stageIx + 1).map((x, i) => ({ text: x.title, strong: i === stageIx }))} />;
  } else if (round?.id === "sp2" || round?.id === "sp") {
    const f = round.id === "sp2" ? "C2H4" : "C2H2";
    see = <Hydro f={f} show={!acted ? "p" : prog < 0.5 ? "p" : "pi"} caption={done ? `${pretty(f)}: ${round.id === "sp2" ? "σ + 1π" : "σ + 2π"}` : `${pretty(f)}: the leftover p orbitals`} />;
    seeSub = "Orange: the unhybridised p orbitals";
    particles = <OverlapScene kind="pi" gap={prog} />;
    particlesSub = "Side-on overlap";
    const s = lewis(f);
    const sp = sigmaPi(s);
    symbols = (
      <WorkingLines
        lines={[
          { text: `each C: ${HYBRID_LABEL[hybridOf(s, 0)]}, ${leftoverP(hybridOf(s, 0))} p orbital${leftoverP(hybridOf(s, 0)) > 1 ? "s" : ""} left over` },
          { text: `${pretty(f)}: ${sp.sigma} σ, ${sp.pi} π`, strong: done },
          ...(done ? [{ text: formatFormula((BROMINE_TESTS.find((t) => t.formula === f)?.equation ?? "").replace("->", "→")) }] : []),
        ]}
      />
    );
  } else if (round?.id === "expanded") {
    see = (
      <div className="flex flex-wrap justify-center gap-2">
        {["PCl5", "SF6"].map((x) => {
          const m = modelFor(x);
          return <Molecule3D key={x} centre={m.centre} outer={m.outer} lonePairs={[]} hybrids={acted} size="sm" caption={`${pretty(x)}: ${HYBRID_LABEL[hybridOf(m.structure, m.structure.centre)]}`} label={`${pretty(x)}, ${m.shape.shape}${acted ? ", with hybrid lobes along each bond" : ""}`} />;
        })}
      </div>
    );
    seeSub = "Five and six hybrids";
    particles = <p className="text-sm">{done ? "NCERT: 3s + 3p + 3d mix. Modern calculations: the 3d share is tiny. Treat the label as bookkeeping for the shape." : "P: 3s² 3p³, with empty 3d orbitals close by."}</p>;
    particlesSub = "Where do the extra orbitals come from?";
    symbols = <WorkingLines lines={[{ text: "PCl₅: s + 3p + d → 5 sp³d (trigonal bipyramidal)" }, { text: "SF₆: s + 3p + 2d → 6 sp³d² (octahedral)" }, ...(done ? [{ text: "steric number 2 3 4 5 6 → sp sp² sp³ sp³d sp³d²", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "hybrid") {
      const m = modelFor(benchF);
      const h = hybridOf(m.structure, m.structure.centre);
      see = <Molecule3D centre={m.centre} outer={m.outer} lonePairs={m.lonePairs} hybrids pOrbitals={pFor(h)} caption={`${pretty(benchF)}: ${m.centre} is ${HYBRID_LABEL[h]}`} label={`${pretty(benchF)}, central ${m.centre} ${HYBRID_LABEL[h]} hybridised, ${m.shape.shape}`} />;
      seeSub = "Purple hybrids, orange leftover p";
      particles = <LewisDiagram s={m.structure} size="sm" />;
      particlesSub = "The Lewis structure";
      symbols = <WorkingLines lines={[{ text: `steric number ${m.shape.steric} → ${HYBRID_LABEL[h]}`, strong: true }, { text: `shape: ${m.shape.shape}` }, { text: `${leftoverP(h)} unhybridised p orbital${leftoverP(h) === 1 ? "" : "s"} on ${m.centre}${leftoverP(h) ? " (free to make π bonds)" : ""}`, muted: !leftoverP(h) }]} />;
    } else if (benchMode === "count") {
      const s = lewis(benchCount);
      const sp = sigmaPi(s);
      see = <LewisDiagram s={s} />;
      seeSub = pretty(benchCount);
      particles = benchCount in HYDROCARBONS ? <Hydro f={benchCount as keyof typeof HYDROCARBONS} show="pi" size="sm" /> : <p className="text-sm text-foreground-muted">Every bond is one σ; each extra line in a double or triple bond is a π.</p>;
      particlesSub = "σ along the axis, π beside it";
      const heavy = s.atoms.map((a, i) => ({ a, i })).filter(({ a }) => a.el !== "H");
      symbols = <WorkingLines lines={[{ text: `${sp.sigma} σ, ${sp.pi} π`, strong: true }, ...heavy.map(({ a, i }) => ({ text: `${a.el}${heavy.filter((x) => x.a.el === a.el).length > 1 ? ` (${heavy.filter((x) => x.a.el === a.el).findIndex((x) => x.i === i) + 1})` : ""}: ${HYBRID_LABEL[hybridOf(s, i)]}` }))]} />;
    } else if (benchMode === "bromine") {
      see = rack(benchTested);
      seeSub = "Bromine water, in the dark";
      particles = <p className="text-sm">Only molecules with π bonds decolourise it quickly: Br₂ adds across the double or triple bond.</p>;
      particlesSub = "Addition";
      symbols = benchTested.size ? <WorkingLines lines={bromineLines(benchTested)} /> : <p className="text-sm text-foreground-muted">Add a hydrocarbon.</p>;
    } else {
      see = <EnergyCurve rPm={benchR} />;
      seeSub = "Two H atoms";
      particles = <OverlapScene kind="ss" gap={Math.min(1, Math.max(0, (250 - benchR) / 205))} />;
      symbols = <WorkingLines lines={[{ text: `r = ${benchR} pm` }, { text: `E = ${Math.round(h2Energy(benchR)).toString().replace("-", "−")} kJ mol⁻¹`, strong: true }]} />;
    }
  } else {
    see = (
      <div className="flex flex-wrap justify-center gap-1">
        <Hydro f="C2H6" size="sm" caption="C₂H₆: sp³, σ only" />
        <Hydro f="C2H4" show="pi" size="sm" caption="C₂H₄: sp², σ + π" />
        <Hydro f="C2H2" show="pi" size="sm" caption="C₂H₂: sp, σ + 2π" />
      </div>
    );
    seeSub = "Single, double, triple";
    particles = (
      <div className="flex flex-wrap justify-center gap-2">
        <OverlapScene kind="sigma" gap={1} />
        <OverlapScene kind="pi" gap={1} />
      </div>
    );
    particlesSub = "Head-on and side-on";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "bond = overlap of half-filled orbitals; more overlap, stronger bond" }, { text: "σ: head-on, along the axis · π: side-on, weaker", strong: true }, { text: "2 sp · 3 sp² · 4 sp³ · 5 sp³d · 6 sp³d²" }, { text: "π bonds react: Br₂ adds across C=C and C≡C" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  function pill(active: boolean) {
    return `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Four tubes of orange bromine water. Shake each with a different hydrocarbon, in the dark, and watch the colour.</p>
          {rackButtons(tested, (i) => {
            setTested((s) => new Set(s).add(i));
            setShown(i);
            pulse();
          })}
          {tested.size === BROMINE_TESTS.length && (
            <LevelLines
              levels={{
                see: "Ethene and ethyne take the colour out at once; ethane and cyclohexane leave it orange.",
                particles: "All four are hydrocarbons. What the two reactive ones have is a double or triple bond: something about those bonds is easy to attack.",
                symbols: "C₂H₄ + Br₂ → C₂H₄Br₂. To see why, we need to know what a bond is made of: overlapping orbitals.",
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
          prompt={<p>From two H atoms to bromine water: what are the rules of valence bond theory?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Valence bond theory">
            <ul className="list-disc space-y-1 pl-5">
              <li>A covalent bond forms when two half-filled orbitals overlap and the pair of electrons is shared. Energy falls to a minimum at the bond length.</li>
              <li>
                <strong>σ</strong>: head-on overlap along the axis (s–s, s–p, p–p, hybrids). <strong>π</strong>: side-on overlap of parallel p orbitals, above and below the axis; less overlap, so weaker.
              </li>
              <li>Single bond = 1σ; double = 1σ + 1π; triple = 1σ + 2π.</li>
              <li>Hybridisation mixes an atom&apos;s orbitals into equal ones pointing where VSEPR says: 2 sp (180°), 3 sp² (120°), 4 sp³ (109.5°), 5 sp³d, 6 sp³d² (NCERT; the d share is a caveat).</li>
              <li>Exposed π electrons are where reagents attack: alkenes and alkynes decolourise bromine water; alkanes don&apos;t.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bench tool">
            {(
              [
                ["hybrid", "Hybrid viewer"],
                ["count", "σ/π counter"],
                ["bromine", "Bromine water"],
                ["h2", "H₂ curve"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "hybrid" && (
            <div className="flex items-center gap-2">
              <label htmlFor="hyb-formula" className="text-foreground-muted">
                Molecule
              </label>
              <select id="hyb-formula" value={benchF} onChange={(e) => setBenchF(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {SHAPE_LIBRARY.map((f) => (
                  <option key={f} value={f}>
                    {pretty(f)}
                  </option>
                ))}
              </select>
            </div>
          )}
          {benchMode === "count" && (
            <div className="flex items-center gap-2">
              <label htmlFor="count-formula" className="text-foreground-muted">
                Molecule
              </label>
              <select id="count-formula" value={benchCount} onChange={(e) => setBenchCount(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {SIGMA_PI_LIBRARY.map((f) => (
                  <option key={f} value={f}>
                    {f === "CH2CHCN" ? "CH₂=CH–C≡N" : pretty(f)}
                  </option>
                ))}
              </select>
            </div>
          )}
          {benchMode === "bromine" && (
            <>
              {rackButtons(benchTested, (i) => setBenchTested((s) => new Set(s).add(i)))}
              <button type="button" onClick={() => setBenchTested(new Set())} className={pill(false)}>
                Fresh tubes
              </button>
            </>
          )}
          {benchMode === "h2" && (
            <label className="flex items-center gap-2">
              <span className="text-foreground-muted">Distance</span>
              <input type="range" min={40} max={300} value={benchR} onChange={(e) => setBenchR(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Distance between the H nuclei, pm" />
              <span className="w-14 text-right font-mono">{benchR} pm</span>
            </label>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 4 Chemical Bonding" }, { label: "4.5" }]}
      title="Orbitals overlap"
      chips={[{ label: "Syllabus · Unit 4: “valence bond theory, concept of hybridization involving s, p and d orbitals”" }, { label: "NCERT Class XI · Ch. 4" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the electrons are" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Bonds, counted" }}
      pulseKey={pulseKey}
    />
  );
}
