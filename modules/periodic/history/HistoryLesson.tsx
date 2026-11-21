"use client";

import { useEffect, useState } from "react";
import { ATOMIC_MASS } from "@/chem-data/atomicMasses";
import { DENSITY_G_CM3, DISCOVERED, KNOWN_1869 } from "@/chem-data/history";
import { neighbourAverage, octaves, triad } from "@/chem-engine/periodic/history";
import { ELEMENTS } from "@/chem-engine/periodic/table";
import { COLOUR, NAMES, SILVER } from "@/chem-engine/reactions/halogens";
import { LENS_COLOR } from "@/constants/theme";
import { TableMap } from "@/components/chem/TableMap";
import { TestTubes } from "@/components/chem/TestTubes";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CA_TRIAD, CHECK_QUESTIONS, EKA_SI, HALOGEN_TRIAD, INVERSIONS, LESSON_STEPS, PRED_SI, m } from "./lessonScript";

type Stage = "idle" | "running" | "done";

const KNOWN = new Set<string>(KNOWN_1869);
const NOBLE = ["He", "Ne", "Ar", "Kr", "Xe"];
const zOf = (s: string) => ELEMENTS.find((e) => e.symbol === s)!.Z;
const GAPS: Record<string, { name: string; neighbours: string[] }> = {
  Ga: { name: "eka-aluminium", neighbours: ["Al", "In"] },
  Ge: { name: "eka-silicon", neighbours: ["Si", "Sn", "As"] },
  Sc: { name: "eka-boron", neighbours: ["Ca", "Ti"] },
};
const TRIADS: [string, string, string][] = [
  ["Cl", "Br", "I"],
  ["Li", "Na", "K"],
  ["Ca", "Sr", "Ba"],
];

/** Newlands's octaves: rows of seven in mass order, with the column that works and the places it breaks marked. */
function Octaves({ rows }: { rows: number }) {
  const all = octaves().slice(0, rows);
  const good = new Set(["Li", "Na", "K"]);
  const bad = new Set(["Mn", "Fe", "Ni"]);
  return (
    <div className="w-full overflow-x-auto">
      <table className="mx-auto font-mono text-xs" aria-label="The elements of 1869 in order of mass, in rows of seven">
        <tbody>
          {all.map((row, i) => (
            <tr key={i}>
              {row.map((s) => (
                <td key={s} className={`border px-2 py-1 text-center ${good.has(s) ? "border-green-500/60 bg-green-500/15" : bad.has(s) ? "border-red-400/60 bg-red-400/15" : "border-panel-border"}`}>
                  {s}
                  <div className="text-[8px] text-foreground-muted">{ATOMIC_MASS[s]?.toFixed(1)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Lesson 3.1 — Sorting the elements. */
export function HistoryLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"triads" | "octaves">("triads");
  const [seen, setSeen] = useState<Set<string>>(new Set(["triads"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"gaps" | "sort">("gaps");
  const [gap, setGap] = useState("Ge");
  const [byZ, setByZ] = useState(false);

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
  if (step.kind === "observe") canNext = seen.size === 2;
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
    setView("triads");
    setSeen(new Set(["triads"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const known1869 = (e: { symbol: string }) => (KNOWN.has(e.symbol) ? "#9a9ca3" : null);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "What chemists of the 1800s had";
  let particlesSub = "The pattern so far";

  if (step.kind === "observe") {
    if (view === "triads") {
      see = <TestTubes tubes={TRIADS[0].map((x) => ({ label: `${x}₂`, sub: `${m(x)} u`, water: COLOUR[x as "Cl"].water }))} cols={3} caption="Döbereiner (1829): chlorine, bromine, iodine in water" />;
      seeSub = "A triad you can see";
      particles = <p className="text-sm">Bromine is in the middle in everything: its colour (orange, between pale green and brown), how reactive it is (lesson 3.5), and its mass.</p>;
      particlesSub = "Döbereiner's law of triads";
      symbols = <WorkingLines lines={TRIADS.map(([a, b, c]) => { const t = triad(a, b, c); return { text: `${a}, ${b}, ${c}: mean of outer two ${t.predicted.toFixed(1)}, ${b} = ${t.actual} (${t.errorPct > 0 ? "+" : "−"}${Math.abs(t.errorPct).toFixed(1)} %)` }; })} />;
    } else {
      see = <Octaves rows={4} />;
      seeSub = "Newlands (1865): the 1869 elements by mass, in rows of seven";
      particles = <p className="text-sm">Li, Na and K line up in one column (green): every eighth element repeats, like an octave in music. But past calcium it breaks (red): manganese lands under oxygen and sulfur, iron under fluorine and chlorine, and nickel under the alkali metals.</p>;
      particlesSub = "The law of octaves";
      symbols = <WorkingLines lines={[{ text: "works for the light elements, up to about calcium" }, { text: "fails beyond: properties stop repeating every eighth element", muted: true }]} />;
    }
  } else if (round?.id === "eka") {
    see = (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-foreground-muted">
            <th className="py-1 text-left font-normal" />
            <th className="py-1 text-right font-normal">mass (u)</th>
            <th className="py-1 text-right font-normal">density (g cm⁻³)</th>
            <th className="py-1 text-right font-normal">oxide</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {[
            { label: "average of Si, Sn, As", mass: EKA_SI.mass.toFixed(1), density: EKA_SI.density.toFixed(2), oxide: "EO₂ (like SiO₂)", at: 0.2 },
            { label: "Mendeleev, 1871", mass: String(PRED_SI.predicted.mass), density: String(PRED_SI.predicted.density), oxide: "EO₂", at: 0.5 },
            { label: `germanium, ${PRED_SI.foundYear}`, mass: String(PRED_SI.actual.mass), density: String(PRED_SI.actual.density), oxide: "GeO₂", at: 0.8 },
          ].map((r) => (
            <tr key={r.label} className={`border-t border-panel-border ${prog >= r.at ? "" : "opacity-20"}`}>
              <td className="py-1.5 font-sans text-xs">{r.label}</td>
              <td className="py-1.5 text-right">{prog >= r.at ? r.mass : "?"}</td>
              <td className="py-1.5 text-right">{prog >= r.at ? r.density : "?"}</td>
              <td className="py-1.5 text-right">{prog >= r.at ? r.oxide : "?"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Prediction against discovery";
    particles = <TableMap colourOf={known1869} ring={["Ga", "Ge", "Sc"]} caption="Grey: known in 1869. Ringed: three of Mendeleev's gaps" />;
    particlesSub = "The table in 1869";
    symbols = <WorkingLines lines={[{ text: `mass: (${m("Si")} + ${m("Sn")} + ${m("As")}) ÷ 3 = ${EKA_SI.mass.toFixed(1)}` }, { text: `density: (${DENSITY_G_CM3.Si} + ${DENSITY_G_CM3.Sn} + ${DENSITY_G_CM3.As}) ÷ 3 = ${EKA_SI.density.toFixed(2)}` }, ...(done ? [{ text: "group 14: valence 4 → EO₂, ECl₄; germanium made GeO₂ and GeCl₄", strong: true }] : [])]} />;
  } else if (round?.id === "tei") {
    see = <TestTubes tubes={(["Cl", "Br", "I"] as const).map((x) => ({ label: NAMES[x].salt, sub: "+ AgNO₃", water: null, precipitate: SILVER[x].colour, precipitateAmount: acted ? Math.min(1, prog * 1.5) : 0 }))} cols={3} caption={done ? "All three precipitate: iodide behaves like chloride and bromide" : "Silver nitrate added to three halide solutions"} />;
    seeSub = "Iodine's chemistry";
    particles = <TableMap colourOf={(e) => (["Te", "I"].includes(e.symbol) ? "#facc15" : e.group === 17 && KNOWN.has(e.symbol) ? "#a3e635" : known1869(e))} ring={["Te", "I"]} caption="Te placed before I, so I sits with F, Cl and Br" />;
    particlesSub = "Properties over mass";
    symbols = <WorkingLines lines={[{ text: `Te ${m("Te")}  >  I ${m("I")}  (mass order puts I first)` }, ...(done ? [{ text: "Ag⁺ + I⁻ → AgI (yellow), like AgCl (white) and AgBr (cream)", strong: true }, { text: "Mendeleev swapped them; Co (58.93) and Ni (58.69) too", muted: true }] : [])]} />;
  } else if (round?.id === "argon") {
    const lit = done ? 5 : acted ? Math.ceil(prog * 5) : 0;
    const newOnes = ["Ar", "He", "Ne", "Kr", "Xe"].slice(0, lit);
    see = <TableMap colourOf={(e) => (newOnes.includes(e.symbol) ? "#facc15" : known1869(e))} ring={acted ? ["Ar", "K"] : []} caption={lit ? `New: ${newOnes.join(", ")}` : "The table in 1894"} />;
    seeSub = "A new column appears";
    particles = <p className="text-sm">{acted ? "None of them forms an oxide or a chloride, so none fits any existing group. Together they make a group of their own." : "Argon: a gas from the air that reacts with nothing."}</p>;
    particlesSub = "A missing family";
    symbols = <WorkingLines lines={[{ text: `Ar ${m("Ar")}  >  K ${m("K")}: argon must still come first` }, ...NOBLE.filter((s) => newOnes.includes(s)).map((s) => ({ text: `${s}: found ${DISCOVERED[s]}`, muted: true }))]} />;
  } else if (round?.id === "order") {
    see = (
      <div className="w-full space-y-1.5 py-2">
        {INVERSIONS.map(([a, b]) => (
          <div key={a} className="flex items-center justify-center gap-3 font-mono text-sm">
            <span className="w-28 text-right">
              {a} {m(a)}
            </span>
            <span className="text-foreground-muted">{acted ? "→" : "?"}</span>
            <span className="w-28">
              {b} {m(b)}
            </span>
            <span className={`text-xs ${done ? "text-green-400" : "text-foreground-muted"}`}>{done ? `Z ${zOf(a)} → ${zOf(b)} ✓` : "mass says swap"}</span>
          </div>
        ))}
      </div>
    );
    seeSub = "The pairs mass order gets wrong";
    particles = <TableMap colourOf={(e) => (done ? LENS_COLOR.block[e.block] : known1869(e))} ring={INVERSIONS.flat()} />;
    particlesSub = done ? "Ordered by Z: no exceptions" : "Ordered by mass";
    symbols = <WorkingLines lines={[{ text: "Moseley, 1913: √ν of the X-rays ∝ (Z − 1), equal steps (lesson 2.2)" }, ...(done ? [{ text: "properties are a periodic function of atomic number", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "gaps") {
      const g = GAPS[gap];
      const mass = neighbourAverage(g.neighbours, "mass");
      const density = neighbourAverage(g.neighbours, "density");
      see = <TableMap colourOf={(e) => (g.neighbours.includes(e.symbol) ? "#38bdf8" : e.symbol === gap ? "#facc15" : known1869(e))} ring={[gap]} caption={`${g.name}: neighbours in blue`} />;
      seeSub = `Predicting ${g.name}`;
      particles = <p className="text-sm">Average the neighbours that were known at the time, then compare with the element when it was found ({DISCOVERED[gap]}).</p>;
      particlesSub = "Mendeleev's method";
      symbols = <WorkingLines lines={[{ text: `mass: average of ${g.neighbours.join(", ")} = ${mass.toFixed(1)}; found ${ATOMIC_MASS[gap]}` }, { text: `density: ${density.toFixed(2)}; found ${DENSITY_G_CM3[gap]} g cm⁻³`, strong: true }]} />;
    } else {
      const first = ELEMENTS.slice(0, 30).filter((e) => ATOMIC_MASS[e.symbol] !== undefined);
      const order = byZ ? first : [...first].sort((a, b) => ATOMIC_MASS[a.symbol] - ATOMIC_MASS[b.symbol]);
      const swapped = new Set(INVERSIONS.flat());
      see = (
        <div className="flex w-full flex-wrap justify-center gap-1 py-2">
          {order.map((e) => (
            <span key={e.symbol} className={`rounded border px-1.5 py-0.5 font-mono text-xs ${swapped.has(e.symbol) ? "border-yellow-400 text-yellow-300" : "border-panel-border"}`}>
              {e.symbol}
            </span>
          ))}
        </div>
      );
      seeSub = byZ ? "Z = 1 to 30, by atomic number" : "Z = 1 to 30, by atomic mass";
      particles = <p className="text-sm text-foreground-muted">Yellow: pairs that swap places between the two orders (Ar/K, Co/Ni in this range).</p>;
      particlesSub = "Mass order against Z order";
      symbols = <WorkingLines lines={INVERSIONS.map(([a, b]) => ({ text: `${a} (Z ${zOf(a)}, ${m(a)}) before ${b} (Z ${zOf(b)}, ${m(b)})` }))} />;
    }
  } else {
    see = <TableMap colourOf={(e) => LENS_COLOR.block[e.block]} />;
    seeSub = "The modern table";
    particles = <p className="text-sm">Triads were real but local; octaves worked only for light elements; Mendeleev&apos;s table predicted unknown elements and absorbed a missing group; atomic number removed every exception.</p>;
    particlesSub = "How we got here";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "Mendeleev (1869): properties are a periodic function of atomic mass, mostly" }, { text: "Modern (Moseley, 1913): …of atomic number", strong: true }]} /> : <p className="text-sm text-foreground-muted">Reveal the law.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Before Mendeleev, chemists noticed patterns among the elements they knew. Two of them, briefly.</p>
          <div className="flex gap-2">
            {(
              [
                ["triads", "Döbereiner's triads"],
                ["octaves", "Newlands's octaves"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  setSeen((s) => new Set(s).add(v));
                  pulse();
                }}
                className={pill(view === v)}
              >
                {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && (
            <LevelLines
              levels={{
                see: `Cl, Br, I: bromine is in the middle in colour and reactivity. Its mass (${HALOGEN_TRIAD.actual}) is close to the mean of the other two (${HALOGEN_TRIAD.predicted.toFixed(1)}); Ca, Sr, Ba: ${CA_TRIAD.predicted.toFixed(1)} against ${CA_TRIAD.actual}.`,
                particles: "Patterns that are real, but only local.",
                symbols: "Mendeleev's step (1869): order by mass, but let properties win, and leave gaps.",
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
          prompt={<p>From triads to the modern table: what is the law the table expresses?</p>}
          buttonLabel="Reveal the law"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Classification">
            <ul className="list-disc space-y-1 pl-5">
              <li>Döbereiner&apos;s triads (1829) and Newlands&apos;s octaves (1865): real patterns, but local.</li>
              <li>Mendeleev (1869): order by mass, let properties win (Te before I), and leave gaps. His predictions for eka-aluminium and eka-silicon (gallium, germanium) came true.</li>
              <li>The noble gases (from 1894) fitted as a whole new group.</li>
              <li>
                <strong>Modern periodic law:</strong> properties are a periodic function of <strong>atomic number</strong> (Moseley, 1913). Every mass-order exception (Ar/K, Co/Ni, Te/I) disappears.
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
                ["gaps", "Predict a gap"],
                ["sort", "Mass or Z?"],
              ] as const
            ).map(([mo, label]) => (
              <button
                key={mo}
                type="button"
                aria-pressed={benchMode === mo}
                onClick={() => {
                  setBenchMode(mo);
                  pulse();
                }}
                className={`rounded-full border px-3 py-1 text-xs ${benchMode === mo ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {benchMode === "gaps" ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gap">
              {Object.entries(GAPS).map(([s, g]) => (
                <button key={s} type="button" aria-pressed={gap === s} onClick={() => setGap(s)} className={pill(gap === s)}>
                  {g.name} ({s})
                </button>
              ))}
            </div>
          ) : (
            <button type="button" aria-pressed={byZ} onClick={() => setByZ((z) => !z)} className={pill(byZ)}>
              {byZ ? "Sorted by Z ✓ (tap for mass order)" : "Re-sort by Z"}
            </button>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.1" }]}
      title="Sorting the elements"
      chips={[{ label: "Syllabus · Unit 3: “significance of classification, brief history of the periodic table”" }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The numbers" }}
      pulseKey={pulseKey}
    />
  );
}
