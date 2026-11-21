"use client";

import { useEffect, useState } from "react";
import { elementByZ } from "@/chem-data/elements";
import {
  AUFBAU_ORDER,
  boxDiagram,
  checkDiagram,
  configure,
  configureIon,
  coreNotation,
  electronCount,
  fullNotation,
  unpairedElectrons,
  type Box,
  type Configuration,
} from "@/chem-engine/structure/configuration";
import { probabilityWithin } from "@/chem-engine/structure/orbitals";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { OrbitalCloud } from "@/components/chem/OrbitalCloud";
import { RadialChart } from "@/components/chem/RadialChart";
import { SubshellDiagram, type SubshellLevel } from "@/components/chem/SubshellDiagram";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CHECK_QUESTIONS, CR, CR_AUFBAU, FE, FE2, LESSON_STEPS, OBSERVE_TARGET, P_2P, P_2S, P_3D, P_4S, pct } from "./lessonScript";

type Stage = "idle" | "running" | "done";
const ORDER_NAMES = AUFBAU_ORDER.map((s) => s.name);
const empty = (names: string[]): Record<string, Box[]> => Object.fromEntries(names.map((s) => [s, Array.from({ length: 2 * "spdf".indexOf(s.slice(-1)) + 1 }, () => ({ up: 0, down: 0 }))]));
const countOf = (d: Record<string, Box[]>) => Object.values(d).flat().reduce((a, b) => a + b.up + b.down, 0);
const sup = (k: number) => String(k).replace(/\d/g, (x) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(x)]);

/** Display rows for a configuration: occupied subshells (from `from`) in energy order, plus the next empty one. */
function rowsFor(c: Configuration, opts: { from?: string; swap3d?: boolean; extra?: number } = {}): string[] {
  const highest = Math.max(...Object.keys(c).map((s) => ORDER_NAMES.indexOf(s)));
  let rows = ORDER_NAMES.slice(opts.from ? ORDER_NAMES.indexOf(opts.from) : 0, highest + 1 + (opts.extra ?? 1));
  if (opts.swap3d && rows.includes("3d") && rows.includes("4s")) rows = rows.filter((s) => s !== "3d").flatMap((s) => (s === "4s" ? ["3d", "4s"] : [s]));
  return rows;
}

/** FLAG (verify): hydrogen's n = 2 energy, and lithium's 2s (−5.39 eV, its ionisation energy) and 2p (1.85 eV higher). */
const H_N2: SubshellLevel[] = [
  { name: "2s", l: 0, energy: -3.4 },
  { name: "2p", l: 1, energy: -3.4 },
];
const LI_N2: SubshellLevel[] = [
  { name: "2s", l: 0, energy: -5.39 },
  { name: "2p", l: 1, energy: -3.54 },
];
const ORDER_LEVELS: SubshellLevel[] = AUFBAU_ORDER.slice(0, 10).map((s, i) => ({ name: s.name, l: s.l, energy: i }));

/** Lesson 2.7 — Filling the orbitals. */
export function ConfigurationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [built, setBuilt] = useState<Record<string, Box[]>>(empty(["1s", "2s", "2p"]));
  const [buildMsg, setBuildMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"writer" | "quiz" | "penetration">("writer");
  const [benchZ, setBenchZ] = useState(26);
  const [benchQ, setBenchQ] = useState(0);
  const [quizZ, setQuizZ] = useState(8);
  const [quiz, setQuiz] = useState<Record<string, Box[]>>(() => empty(rowsFor(configure(8))));
  const [quizResult, setQuizResult] = useState<ReturnType<typeof checkDiagram> | null>(null);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const t = setTimeout(() => setStage("done"), round.runMs);
    return () => clearTimeout(t);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";
  const acted = stage !== "idle";
  const builtZ = countOf(built);

  let canNext = false;
  if (step.kind === "observe") canNext = builtZ === OBSERVE_TARGET;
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
    setBuilt(empty(["1s", "2s", "2p"]));
    setBuildMsg(null);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  /** Observe: the learner places the next electron; the engine accepts it only if no rule is broken. */
  const place = (s: string, i: number) => {
    if (builtZ >= OBSERVE_TARGET) return;
    const box = built[s][i];
    if (box.up + box.down === 2) {
      setBuildMsg({ ok: false, text: `Pauli: that ${s} box already holds two electrons with opposite spins. No two electrons in an atom can share all four quantum numbers, so a third has nowhere to go.` });
      return;
    }
    const nextBox = box.up ? { up: 1, down: 1 } : { up: 1, down: 0 };
    const trial = { ...built, [s]: built[s].map((b, k) => (k === i ? nextBox : b)) };
    const problems = checkDiagram(builtZ + 1, trial).filter((p) => p.rule !== "count");
    if (problems.length) {
      setBuildMsg({ ok: false, text: `${problems[0].rule}: ${problems[0].message}` });
      return;
    }
    setBuilt(trial);
    const el = elementByZ(builtZ + 1);
    setBuildMsg({ ok: true, text: `${el.name} (Z = ${builtZ + 1}): ${fullNotation(configure(builtZ + 1))}` });
    pulse();
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "Orbital boxes, lowest energy at the bottom";
  let particlesSub = "Why the order is what it is";

  const boxesOf = (c: Configuration, title: string, opts: Parameters<typeof rowsFor>[1] = {}, highlight: string[] = []) => (
    <OrbitalBoxes order={rowsFor(c, opts)} boxes={boxDiagram(c)} title={title} highlight={highlight} note={opts.from ? `inner subshells below ${opts.from} not drawn` : undefined} />
  );

  if (step.kind === "observe") {
    see = <OrbitalBoxes order={["1s", "2s", "2p"]} boxes={built} onTap={place} title={builtZ ? `${elementByZ(builtZ).name}: ${builtZ} electron${builtZ > 1 ? "s" : ""}` : "No electrons yet"} />;
    seeSub = "Tap a box to add the next electron";
    particles = <SubshellDiagram levels={[{ name: "1s", l: 0, energy: 0 }, { name: "2s", l: 0, energy: 1 }, { name: "2p", l: 1, energy: 1.4 }]} title="Energy order in a many-electron atom" caption="Order only, not to scale" />;
    particlesSub = "Lowest energy first";
    symbols = <WorkingLines lines={Array.from({ length: builtZ }, (_, k) => ({ text: `${elementByZ(k + 1).symbol}: ${fullNotation(configure(k + 1))}`, strong: k === builtZ - 1 }))} />;
  } else if (round?.id === "penetration") {
    see = (
      <div className="grid grid-cols-2 gap-2">
        <SubshellDiagram levels={H_N2} title="Hydrogen" caption="2s = 2p" />
        {acted ? <SubshellDiagram levels={LI_N2} title="Lithium" caption="2s below 2p (measured)" /> : <div className="flex items-center justify-center text-sm text-foreground-muted">Lithium: ?</div>}
      </div>
    );
    seeSub = "The n = 2 level, in eV";
    particles = (
      <RadialChart
        rMaxA0={14}
        curves={[{ n: 1, l: 0, colour: "#6c6f76" }, ...(acted ? [{ n: 2, l: 0, colour: "#38bdf8" }, { n: 2, l: 1, colour: "#a78bfa" }] : [])]}
        markers={[{ a0: 1, label: "the 1s core lies mostly in here", colour: "#6c6f76" }]}
        caption="Hydrogen-shaped orbitals: in lithium all are pulled in, but the shapes are the same"
      />
    );
    particlesSub = "Who gets inside the core?";
    symbols = <WorkingLines lines={acted ? [{ text: `within 1 a₀:  2s ${pct(P_2S)}   2p ${pct(P_2P)}` }, { text: "more penetration → less shielding → higher Z_eff → lower energy", strong: true }] : [{ text: "In H, energy depends only on n. What changes with a second electron?" }]} />;
  } else if (round?.id === "hund") {
    const c = configure(6);
    see = acted ? boxesOf(c, "Carbon", {}, ["2p"]) : <OrbitalBoxes order={["1s", "2s", "2p"]} boxes={{ ...boxDiagram(configure(4)), ...empty(["2p"]) }} title="Carbon, before its 2p electrons" note="two electrons still to place" />;
    particles = acted ? (
      <div className="grid grid-cols-2 gap-2">
        <OrbitalCloud n={2} orbital="px" size={150} dots={1400} showPlane={false} caption="one electron in 2pₓ" />
        <OrbitalCloud n={2} orbital="pz" size={150} dots={1400} showPlane={false} caption="one in 2p_z" />
      </div>
    ) : (
      <p className="text-sm text-foreground-muted">Same box, or different boxes?</p>
    );
    particlesSub = "Different orbitals keep them apart";
    symbols = <WorkingLines lines={[{ text: `C: ${fullNotation(c)}` }, ...(acted ? [{ text: `2p: ↑ ↑ _  →  ${unpairedElectrons(c)} unpaired electrons`, strong: true }] : [])]} />;
  } else if (round?.id === "k") {
    const c = configure(19);
    see = acted ? boxesOf(c, "Potassium", { from: "3s", extra: 2 }, ["4s"]) : boxesOf(configure(18), "Argon", { from: "3s", extra: 3 });
    particles = <RadialChart rMaxA0={30} curves={[{ n: 3, l: 2, colour: "#34d399" }, ...(acted ? [{ n: 4, l: 0, colour: "#38bdf8" }] : [])]} markers={[{ a0: 1, label: "inner core region", colour: "#6c6f76" }]} />;
    particlesSub = "4s vs 3d near the nucleus";
    symbols = <WorkingLines lines={acted ? [{ text: `within 1 a₀: 4s ${pct(P_4S)}, 3d ${pct(P_3D)}` }, { text: "K: [Ar] 4s¹", strong: true }, { text: "n + l: 4s → 4, 3d → 5 (the memory aid)", muted: true }] : [{ text: "Ar: [Ne] 3s² 3p⁶. Next: 3d or 4s?" }]} />;
  } else if (round?.id === "cr") {
    const real = configure(24);
    const aufbau: Configuration = { ...real, "4s": 2, "3d": 4 };
    see = (
      <div className="grid grid-cols-2 gap-2">
        {boxesOf(aufbau, `Expected: ${CR_AUFBAU}`, { from: "3p", swap3d: false, extra: 1 })}
        {acted ? boxesOf(real, `Measured: ${CR}`, { from: "3p" }, ["3d", "4s"]) : <div className="flex items-center justify-center text-sm text-foreground-muted">?</div>}
      </div>
    );
    particles = acted ? (
      <WorkingLines
        lines={[
          { text: "d⁴: 4 parallel spins → 6 exchange pairs" },
          { text: "d⁵: 5 parallel spins → 10 exchange pairs", strong: true },
          { text: "more ways to exchange → lower energy", muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Follow the order, or not?</p>
    );
    particlesSub = "Exchange energy";
    symbols = <WorkingLines lines={[{ text: `Aufbau order predicts ${CR_AUFBAU}` }, ...(acted ? [{ text: `Measured: ${CR}; likewise Cu: [Ar] 3d¹⁰ 4s¹`, strong: true }] : [])]} />;
  } else if (round?.id === "fe2") {
    const fe = configure(26);
    const fe2 = configureIon(26, 2);
    see = (
      <div className="grid grid-cols-2 gap-2">
        {boxesOf(fe, `Fe: ${FE}`, { from: "3p" })}
        {acted ? boxesOf(fe2, `Fe²⁺: ${FE2}`, { from: "3p", swap3d: true, extra: 1 }, ["3d"]) : <div className="flex items-center justify-center text-sm text-foreground-muted">Fe²⁺: ?</div>}
      </div>
    );
    seeSub = "Before and after";
    particles = <SubshellDiagram levels={acted ? [{ name: "3d", l: 2, energy: 0 }, { name: "4s", l: 0, energy: 1 }] : [{ name: "4s", l: 0, energy: 0 }, { name: "3d", l: 2, energy: 1 }]} title={acted ? "Once 3d is occupied" : "While K and Ca fill"} caption="Order only, not to scale" />;
    particlesSub = "The order depends on which electrons are present";
    symbols = <WorkingLines lines={[{ text: `Fe: ${FE}` }, ...(acted ? [{ text: `Fe²⁺: ${FE2}  (remove highest n first)`, strong: true }] : [])]} />;
  } else if (round?.id === "unpaired") {
    see = (
      <div className="grid grid-cols-2 gap-2">
        {acted ? boxesOf(configure(7), "Nitrogen", {}, ["2p"]) : <div />}
        {acted ? boxesOf(configure(8), "Oxygen", {}, ["2p"]) : <div />}
      </div>
    );
    particles = <p className="text-sm text-foreground-muted">{acted ? "Unpaired electrons are what make an atom attracted into a magnetic field (paramagnetic)." : "Count the single arrows."}</p>;
    particlesSub = "Unpaired electrons";
    symbols = <WorkingLines lines={acted ? [{ text: `N: ${fullNotation(configure(7))} → ${unpairedElectrons(configure(7))} unpaired` }, { text: `O: ${fullNotation(configure(8))} → ${unpairedElectrons(configure(8))} unpaired` }] : [{ text: "N has 7 electrons; O has 8." }]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "writer") {
      const q = Math.max(-3, Math.min(3, benchQ));
      let c: Configuration | null = null;
      let err = "";
      try {
        c = configureIon(benchZ, q);
        if (electronCount(c) > 36) throw new RangeError("Beyond Z = 36");
      } catch (e) {
        err = e instanceof Error ? e.message : String(e);
        c = null;
      }
      const el = elementByZ(benchZ);
      const label = `${el.symbol}${q === 0 ? "" : `${Math.abs(q) > 1 ? sup(Math.abs(q)) : ""}${q > 0 ? "⁺" : "⁻"}`}`;
      see = c ? boxesOf(c, label, { swap3d: (c["3d"] ?? 0) > 0, extra: 1 }) : <p className="text-red-400">{err}</p>;
      seeSub = `${el.name}${q ? `, charge ${q > 0 ? "+" : ""}${q}` : ""}`;
      particles = c ? <SubshellDiagram levels={ORDER_LEVELS} highlight={Object.keys(c)} title="Occupied subshells" caption="Order only, not to scale" /> : null;
      particlesSub = "Where the electrons are";
      symbols = c ? (
        <WorkingLines
          lines={[
            { text: fullNotation(c) },
            { text: coreNotation(c), strong: true },
            { text: `${electronCount(c)} electrons; ${unpairedElectrons(c)} unpaired (${unpairedElectrons(c) ? "paramagnetic" : "diamagnetic"})` },
          ]}
        />
      ) : null;
    } else if (benchMode === "quiz") {
      const rows = rowsFor(configure(quizZ));
      see = (
        <OrbitalBoxes
          order={rows}
          boxes={quiz}
          title={`Fill ${elementByZ(quizZ).name} (${quizZ} electrons)`}
          flagged={quizResult?.flatMap((p) => (p.subshell ? [p.subshell] : [])) ?? []}
          onTap={(s, i) => {
            setQuizResult(null);
            setQuiz((d) => ({ ...d, [s]: d[s].map((b, k) => (k !== i ? b : b.up && b.down ? { up: 0, down: 1 } : b.up ? { up: 1, down: 1 } : b.down ? { up: 0, down: 0 } : { up: 1, down: 0 })) }));
          }}
          note="Tap a box: ↑ → ↑↓ → ↓ → empty"
        />
      );
      seeSub = `You have placed ${countOf(quiz)} of ${quizZ}`;
      particles = quizResult ? (
        quizResult.length === 0 ? (
          <p className="text-lg text-green-400">✓ Correct: {coreNotation(configure(quizZ))}</p>
        ) : (
          <ul className="space-y-1 text-sm text-red-400">
            {quizResult.map((p, i) => (
              <li key={i}>
                ✗ <strong>{p.rule}</strong>: {p.message}
              </li>
            ))}
          </ul>
        )
      ) : (
        <p className="text-sm text-foreground-muted">Press Check when you&apos;re done.</p>
      );
      particlesSub = "The engine's marking";
      symbols = <WorkingLines lines={[{ text: "Aufbau: lowest energy first" }, { text: "Pauli: at most 2 per box, opposite spins" }, { text: "Hund: singles, parallel, before pairs" }]} />;
    } else {
      const fr = [0, 1, 2].map((l) => probabilityWithin(3, l, 1));
      see = <RadialChart rMaxA0={22} curves={[{ n: 3, l: 0, colour: "#38bdf8" }, { n: 3, l: 1, colour: "#a78bfa" }, { n: 3, l: 2, colour: "#34d399" }]} markers={[{ a0: 1, label: "core region", colour: "#6c6f76" }]} />;
      seeSub = "3s, 3p and 3d";
      particles = <SubshellDiagram levels={[{ name: "3s", l: 0, energy: 0 }, { name: "3p", l: 1, energy: 1 }, { name: "3d", l: 2, energy: 2.4 }]} title="In a many-electron atom" caption="Order only, not to scale" />;
      symbols = <WorkingLines lines={[{ text: `within 1 a₀: 3s ${pct(fr[0])}, 3p ${pct(fr[1])}, 3d ${pct(fr[2])}` }, { text: "most penetrating → least shielded → lowest: 3s < 3p < 3d", strong: true }]} />;
    }
  } else {
    see = <MadelungChart />;
    seeSub = "The Aufbau order";
    particles = <SubshellDiagram levels={ORDER_LEVELS} title="Filling order" caption="Order only, not to scale" />;
    particlesSub = "Lowest first";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines
          lines={[
            { text: "1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s", strong: true },
            { text: "Aufbau: fill the lowest-energy orbital available" },
            { text: "Pauli: ≤ 2 electrons per orbital, opposite spins" },
            { text: "Hund: one per orbital, parallel, before pairing" },
            { text: "Ions: remove from the highest n first (4s before 3d)", muted: true },
          ]}
        />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules to see them together.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            Build the first four elements, one electron at a time. Tap the box where each new electron should go. The engine only accepts a placement that
            obeys the rules, and tells you which rule a wrong one breaks.
          </p>
          {buildMsg && <p className={`text-sm ${buildMsg.ok ? "text-green-400" : "text-amber-400"}`}>{buildMsg.text}</p>}
          {builtZ === OBSERVE_TARGET && (
            <LevelLines
              levels={{
                see: "Hydrogen, helium, lithium, beryllium: 1s fills with two, then 2s.",
                particles: "A box holds two electrons at most, with opposite spins; the third electron had to go up to n = 2.",
                symbols: "1s¹, 1s², 1s² 2s¹, 1s² 2s². Why 2s and not 2p? That's the first round.",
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
          prompt={<p>You placed electrons by three rules and met two exceptions. State the rules, and say what really sets the order.</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Filling the orbitals">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Aufbau:</strong> electrons fill the lowest-energy orbitals first. The order comes from penetration and shielding; the (n + l) rule (lower
                first, then lower n) remembers it.
              </li>
              <li>
                <strong>Pauli exclusion:</strong> no two electrons in an atom have the same four quantum numbers, so an orbital holds at most two, with opposite
                spins.
              </li>
              <li>
                <strong>Hund&apos;s rule:</strong> within a subshell, one electron per orbital with parallel spins before any pairing.
              </li>
              <li>Half-filled and filled subshells are extra stable (Cr 3d⁵ 4s¹, Cu 3d¹⁰ 4s¹).</li>
              <li>For ions, electrons leave from the highest n first: Fe²⁺ is [Ar] 3d⁶.</li>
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
                ["writer", "Configuration writer"],
                ["quiz", "Quiz yourself"],
                ["penetration", "Penetration"],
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
          {benchMode === "writer" && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="wz">Element</label>
                <select id="wz" value={benchZ} onChange={(e) => setBenchZ(Number(e.target.value))} className="rounded border border-panel-border bg-background px-2 py-1">
                  {Array.from({ length: 36 }, (_, i) => i + 1).map((z) => (
                    <option key={z} value={z}>
                      {z} {elementByZ(z).symbol} ({elementByZ(z).name})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Charge">
                <span className="text-foreground-muted">Charge</span>
                {[-3, -2, -1, 0, 1, 2, 3].map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={benchQ === q}
                    onClick={() => setBenchQ(q)}
                    className={`rounded border px-2 py-0.5 font-mono text-xs ${benchQ === q ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {q > 0 ? `+${q}` : q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {benchMode === "quiz" && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="qz">Element</label>
                <select
                  id="qz"
                  value={quizZ}
                  onChange={(e) => {
                    const z = Number(e.target.value);
                    setQuizZ(z);
                    setQuiz(empty(rowsFor(configure(z))));
                    setQuizResult(null);
                  }}
                  className="rounded border border-panel-border bg-background px-2 py-1"
                >
                  {Array.from({ length: 36 }, (_, i) => i + 1).map((z) => (
                    <option key={z} value={z}>
                      {z} {elementByZ(z).symbol}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizResult(checkDiagram(quizZ, quiz));
                    pulse();
                  }}
                  className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground"
                >
                  Check
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuiz({ ...empty(rowsFor(configure(quizZ))), ...boxDiagram(configure(quizZ)) });
                    setQuizResult(null);
                  }}
                  className="rounded-lg border border-panel-border px-4 py-1.5 text-sm hover:border-accent"
                >
                  Show the answer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuiz(empty(rowsFor(configure(quizZ))));
                    setQuizResult(null);
                  }}
                  className="rounded-lg border border-panel-border px-4 py-1.5 text-sm hover:border-accent"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
          {benchMode === "penetration" && <p>Compare how much of each n = 3 orbital reaches in close to the nucleus, inside the inner electrons.</p>}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.7" }]}
      title="Filling the orbitals"
      chips={[{ label: "Syllabus · Unit 2: “Quantum Mechanical Model of Atom”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the atom does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Configurations" }}
      pulseKey={pulseKey}
    />
  );
}

/** The diagonal-arrow chart for the Aufbau order. */
function MadelungChart() {
  const rows = [1, 2, 3, 4, 5, 6, 7];
  const cell = (n: number, l: number) => ({ x: 40 + l * 52, y: 22 + (n - 1) * 26 });
  return (
    <svg viewBox="0 0 260 210" className="w-full max-w-xs" role="img" aria-label="Diagonal chart of the Aufbau order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s">
      {[...Array(8)].map((_, k) => {
        // Diagonal k: n + l = k + 1
        const cells = rows.flatMap((n) => [0, 1, 2, 3].filter((l) => l < n && n + l === k + 1).map((l) => cell(n, l)));
        if (cells.length < 1) return null;
        const first = cells[0];
        const last = cells[cells.length - 1];
        return <line key={k} x1={first.x + 12} y1={first.y - 10} x2={last.x - 12} y2={last.y + 10} stroke="#fbbf24" strokeOpacity={0.5} strokeWidth={1.5} />;
      })}
      {rows.map((n) =>
        [0, 1, 2, 3]
          .filter((l) => l < n)
          .map((l) => {
            const c = cell(n, l);
            return (
              <text key={`${n}${l}`} x={c.x} y={c.y + 4} fontSize={12} textAnchor="middle" fill="#e5e5e7" fontFamily="var(--font-geist-mono), monospace">
                {n}
                {"spdf"[l]}
              </text>
            );
          }),
      )}
      <text x={130} y={205} fontSize={8} textAnchor="middle" fill="#9a9ca3">
        follow each diagonal from top right to bottom left, top diagonal first
      </text>
    </svg>
  );
}
