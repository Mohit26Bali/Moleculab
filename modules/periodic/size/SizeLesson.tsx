"use client";

import { useEffect, useMemo, useState } from "react";
import { COVALENT_RADIUS_PM, NCERT_ATOMIC_RADIUS_PM, VAN_DER_WAALS_RADIUS_PM, ionRadius } from "@/chem-data/radii";
import { CLEMENTI_ZEFF } from "@/chem-data/zeffClementi";
import { slater, slaterWorking } from "@/chem-engine/periodic/slater";
import { ELEMENTS, groundState } from "@/chem-engine/periodic/table";
import { RADIUS_KIND_LABEL, compareRadii, orderByRadius, type RadiusKind } from "@/chem-engine/periodic/trends";
import { PeriodicHeatMap } from "@/components/chem/PeriodicHeatMap";
import { ScaleRow, type ScaleItem } from "@/components/chem/ScaleRow";
import { TrendChart } from "@/components/chem/TrendChart";
import { TugOfWar } from "@/components/chem/TugOfWar";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { QUANTITY_COLOR } from "@/constants/theme";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CHECK_QUESTIONS, GROUP_1, ISOELECTRONIC, ISO_ORDER, LESSON_STEPS, PERIOD_2, model, ncert } from "./lessonScript";

type Stage = "idle" | "running" | "done";

const atom = (s: string): ScaleItem => ({ label: s, pm: ncert(s).pm, kind: ncert(s).kind });
const ionItem = (id: string): ScaleItem => {
  const i = ionRadius(id);
  const sup = `${Math.abs(i.charge) > 1 ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.abs(i.charge)] : ""}${i.charge > 0 ? "⁺" : "⁻"}`;
  return { label: `${i.symbol}${sup}`, pm: i.pm, kind: "ionic", charge: i.charge };
};

/** The tug-of-war for one element, with its Slater and (where calculated) Hartree–Fock Z_eff. */
function tug(symbol: string, radiusPm: number, maxPm: number, radiusLabel: string) {
  const m = model(symbol);
  return <TugOfWar symbol={symbol} Z={m.Z} core={m.core} zeff={m.r.zeff} zeffCalc={CLEMENTI_ZEFF[symbol]?.zeff} radiusPm={radiusPm} maxPm={maxPm} radiusLabel={radiusLabel} />;
}

const Z_RANGE: [number, number] = [1, 36];
const covalentSeries = ELEMENTS.filter((e) => e.Z <= 36 && COVALENT_RADIUS_PM[e.symbol] !== undefined).map((e) => ({ Z: e.Z, symbol: e.symbol, value: COVALENT_RADIUS_PM[e.symbol] }));
const slaterSeries = ELEMENTS.filter((e) => e.Z <= 36).map((e) => ({ Z: e.Z, symbol: e.symbol, value: slater(e.Z, groundState(e.Z)).zeff }));
const hfSeries = ELEMENTS.filter((e) => e.Z <= 36).map((e) => ({ Z: e.Z, symbol: e.symbol, value: CLEMENTI_ZEFF[e.symbol].zeff }));

const BENCH_KINDS: { id: RadiusKind; label: string; values: Readonly<Record<string, number>> }[] = [
  { id: "covalent", label: "Covalent (Cordero)", values: COVALENT_RADIUS_PM },
  { id: "ncert", label: "NCERT atomic", values: Object.fromEntries(Object.entries(NCERT_ATOMIC_RADIUS_PM).map(([s, r]) => [s, r.pm])) },
  { id: "vanDerWaals", label: "van der Waals", values: VAN_DER_WAALS_RADIUS_PM },
];

const POOL = ["Li", "Na", "K", "Cs", "F", "Cl", "Br", "I", "Mg", "Al", "Ga", "Ar", "Na+", "K+", "Mg2+", "Al3+", "F-", "Cl-", "O2-", "S2-"];
const pretty = (id: string) => id.replace(/(\d?)([+-])$/, (_, d: string, s: string) => `${d ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)] : ""}${s === "+" ? "⁺" : "⁻"}`);

/** Lesson 3.3 — How big is an atom? */
export function SizeLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"period" | "group">("period");
  const [seen, setSeen] = useState<Set<string>>(new Set(["period"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"map" | "order">("map");
  const [benchKind, setBenchKind] = useState<RadiusKind>("covalent");
  const [benchEl, setBenchEl] = useState("Na");
  const [picked, setPicked] = useState<string[]>(["Mg2+", "Na+", "F-", "O2-"]);
  const [orderKind, setOrderKind] = useState<RadiusKind>("ionic");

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
    setView("period");
    setSeen(new Set(["period"]));
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const ordered = useMemo(() => orderByRadius(picked, orderKind), [picked, orderKind]);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "Atoms drawn to one scale";
  let particlesSub = "The tug-of-war on the outer electron";

  /** How many of a row to show while a round runs. */
  const revealCount = (n: number) => (done ? n : acted ? Math.max(1, Math.ceil(prog * n)) : 1);

  if (step.kind === "observe") {
    const list = view === "period" ? PERIOD_2 : GROUP_1;
    see = <ScaleRow items={list.map(atom)} maxPm={262} caption={view === "period" ? "Period 2, Li to F (NCERT radii)" : "Group 1, Li to Cs (NCERT radii)"} />;
    seeSub = view === "period" ? "Across period 2" : "Down group 1";
    particles = (
      <p className="text-sm text-foreground-muted">
        An atom has no edge: its electron cloud just thins out. So a radius is <strong className="text-foreground">half the distance between two nuclei</strong>: in a molecule (covalent radius) or in a metal crystal (metallic radius).
      </p>
    );
    particlesSub = "What a radius means";
    symbols = <WorkingLines lines={[{ text: "r = ½ × (distance between two neighbouring nuclei)" }, { text: "1 pm = 10⁻¹² m; atoms are 30 to 300 pm across", muted: true }]} />;
  } else if (round?.id === "across" || round?.id === "down") {
    const list = round.id === "across" ? PERIOD_2 : GROUP_1;
    const k = revealCount(list.length);
    const current = list[k - 1];
    const maxPm = round.id === "across" ? 160 : 262;
    see = <ScaleRow items={list.map((s, i) => ({ ...atom(s), hidden: i >= k }))} maxPm={262} caption={round.id === "across" ? "Period 2, Li to F" : "Group 1, Li to Cs"} />;
    particles = tug(current, ncert(current).pm, maxPm, ncert(current).kind);
    symbols = (
      <WorkingLines
        lines={[
          { text: `${current}: Z_eff = ${slaterWorking(model(current).r)} (Slater)`, strong: true },
          ...(done
            ? list.map((s) => ({ text: `${s}: Z_eff ${model(s).r.zeff.toFixed(2)}${CLEMENTI_ZEFF[s] ? ` (Hartree–Fock ${CLEMENTI_ZEFF[s].zeff})` : ""}, radius ${ncert(s).pm} pm`, muted: true }))
            : [{ text: "Slater: same group 0.35 each; shell n − 1: 0.85 each; deeper: 1.00 each", muted: true }]),
        ]}
      />
    );
  } else if (round?.id === "gallium") {
    const showGa = prog >= 0.5;
    see = (
      <div className="flex w-full flex-col gap-2">
        <ScaleRow items={[atom("Al"), { ...atom("Ga"), hidden: !showGa }]} maxPm={262} caption="NCERT (metallic radii)" />
        {done && <ScaleRow items={[atom("Zr"), atom("Hf")]} maxPm={262} caption="The same effect from 4f electrons: Zr and Hf (the lanthanoid contraction, Class XII)" />}
      </div>
    );
    seeSub = "Group 13, and a preview";
    particles = tug(showGa ? "Ga" : "Al", ncert(showGa ? "Ga" : "Al").pm, 160, "metallic");
    symbols = (
      <WorkingLines
        lines={[
          { text: `Al 3p: ${slaterWorking(model("Al").r)}` },
          { text: `Ga 4p: ${slaterWorking(model("Ga").r)}` },
          ...(done
            ? [
                { text: "model (Slater) predicts Ga larger: n*²/Z_eff 2.74 against 2.57. The rule misses this.", strong: true },
                { text: `calculated (Hartree–Fock): Al ${CLEMENTI_ZEFF.Al.zeff} → Ga ${CLEMENTI_ZEFF.Ga.zeff}, a much bigger jump`, strong: true },
              ]
            : []),
        ]}
      />
    );
  } else if (round?.id === "ions") {
    const ionsShown = prog >= 0.4;
    see = <ScaleRow items={[atom("Na"), { ...ionItem("Na+"), hidden: !ionsShown }, atom("Cl"), { ...ionItem("Cl-"), hidden: !ionsShown }]} maxPm={190} caption="Atoms (NCERT) and ions (Shannon, CN 6)" />;
    particles = (
      <p className="text-sm">
        {acted ? (
          <>
            <strong>Na → Na⁺ + e⁻:</strong> the whole n = 3 shell is gone; 11 protons hold 10 electrons. <strong>Cl + e⁻ → Cl⁻:</strong> 17 protons now hold 18 electrons, which crowd and repel.
          </>
        ) : (
          "Remove one electron from sodium; add one to chlorine."
        )}
      </p>
    );
    particlesSub = "What changed";
    symbols = <WorkingLines lines={[{ text: `Na ${ncert("Na").pm} pm → Na⁺ ${ionRadius("Na+").pm} pm` }, { text: `Cl ${ncert("Cl").pm} pm → Cl⁻ ${ionRadius("Cl-").pm} pm` }, ...(done ? [{ text: "cation < its atom < its anion", strong: true }] : [])]} />;
  } else if (round?.id === "isoelectronic") {
    const k = revealCount(4);
    see = <ScaleRow items={ISOELECTRONIC.map((id, i) => ({ ...ionItem(id), hidden: i >= k }))} maxPm={140} caption="10 electrons each (Shannon, CN 6)" />;
    particles = (
      <div className="w-full space-y-1 text-sm">
        {ISOELECTRONIC.slice(0, k).map((id) => {
          const i = ionRadius(id);
          const Z = ELEMENTS.find((e) => e.symbol === i.symbol)!.Z;
          return (
            <div key={id} className="flex items-center gap-2">
              <span className="w-10 font-mono">{pretty(id)}</span>
              <span className="h-2 rounded" style={{ width: `${Z * 7}px`, background: QUANTITY_COLOR.positive }} />
              <span className="text-xs text-foreground-muted">{Z} protons, 10 electrons</span>
            </div>
          );
        })}
      </div>
    );
    particlesSub = "Same electrons, more protons";
    symbols = <WorkingLines lines={done && ISO_ORDER ? ISO_ORDER.steps.map((s) => ({ text: `${pretty(s.big)} > ${pretty(s.small)}: ${s.reason}` })) : [{ text: "same electron count; nuclear charge 8, 9, 11, 12" }]} />;
  } else if (round?.id === "noble") {
    const fair = prog >= 0.5;
    see = (
      <ScaleRow
        items={[
          { label: "Cl", pm: ncert("Cl").pm, kind: "covalent" },
          ...(fair ? [{ label: "Cl", pm: VAN_DER_WAALS_RADIUS_PM.Cl, kind: "vanDerWaals" as const }] : []),
          { label: "Ar", pm: VAN_DER_WAALS_RADIUS_PM.Ar, kind: "vanDerWaals" },
        ]}
        maxPm={200}
        caption={fair ? "Like with like: both van der Waals" : "As the table lists them"}
      />
    );
    particles = (
      <p className="text-sm">
        {fair ? "Bonded atoms overlap, so half their separation is small. Atoms that only touch don't overlap. Same atom, two measurements, two very different numbers." : "Argon makes no bonds. So what was measured?"}
      </p>
    );
    particlesSub = "Two ways to measure";
    const refuse = compareRadii({ id: "Ar", kind: "vanDerWaals" }, { id: "Cl", kind: "ncert" });
    symbols = <WorkingLines lines={[{ text: refuse.ok ? "" : `Ar (van der Waals) vs Cl (covalent): ${refuse.reason}` }, ...(done ? [{ text: `van der Waals: Cl ${VAN_DER_WAALS_RADIUS_PM.Cl} < Ar ${VAN_DER_WAALS_RADIUS_PM.Ar} pm: the trend holds`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "map") {
      const k = BENCH_KINDS.find((x) => x.id === benchKind)!;
      const el = ELEMENTS.find((e) => e.symbol === benchEl)!;
      const r = k.values[benchEl] ?? COVALENT_RADIUS_PM[benchEl];
      see = <PeriodicHeatMap values={k.values} unit="pm" label={RADIUS_KIND_LABEL[benchKind]} selected={benchEl} onSelect={(s) => setBenchEl(s)} />;
      seeSub = "Tap an element";
      particles = el.Z <= 36 && r !== undefined ? tug(benchEl, r, 280, k.values[benchEl] !== undefined ? k.label.toLowerCase() : "covalent") : <p className="text-sm text-foreground-muted">The tug-of-war covers Z = 1–36 (Hydrogen to krypton).</p>;
      particlesSub = el.name;
      symbols =
        el.Z <= 36 ? (
          <WorkingLines
            lines={[
              { text: `Z_eff (Slater): ${slaterWorking(model(benchEl).r)}`, strong: true },
              { text: `Z_eff (Hartree–Fock): ${CLEMENTI_ZEFF[benchEl].zeff} for ${CLEMENTI_ZEFF[benchEl].orbital}` },
              { text: `covalent ${COVALENT_RADIUS_PM[benchEl] ?? "—"} · NCERT ${NCERT_ATOMIC_RADIUS_PM[benchEl] ? `${NCERT_ATOMIC_RADIUS_PM[benchEl].pm} (${NCERT_ATOMIC_RADIUS_PM[benchEl].kind})` : "—"} · van der Waals ${VAN_DER_WAALS_RADIUS_PM[benchEl] ?? "—"} pm`, muted: true },
            ]}
          />
        ) : (
          <WorkingLines lines={[{ text: `covalent ${COVALENT_RADIUS_PM[benchEl] ?? "—"} · NCERT ${NCERT_ATOMIC_RADIUS_PM[benchEl]?.pm ?? "—"} · van der Waals ${VAN_DER_WAALS_RADIUS_PM[benchEl] ?? "—"} pm` }]} />
        );
    } else {
      see = ordered.ok ? <ScaleRow items={ordered.order.map((o) => (o.id.match(/[+-]$/) ? ionItem(o.id) : { label: o.id, pm: o.pm, kind: orderKind === "vanDerWaals" ? ("vanDerWaals" as const) : orderKind === "ncert" ? NCERT_ATOMIC_RADIUS_PM[o.id].kind : ("covalent" as const) }))} caption="Largest first" /> : <p className="text-sm text-red-400">{ordered.reason}</p>;
      seeSub = RADIUS_KIND_LABEL[orderKind];
      particles = <p className="text-sm text-foreground-muted">Each step comes with its reason. Mixing kinds of radius, or atoms with ions, is refused.</p>;
      particlesSub = "Order checker";
      symbols = ordered.ok ? <WorkingLines lines={ordered.steps.map((s) => ({ text: `${pretty(s.big)} > ${pretty(s.small)}: ${s.reason}` }))} /> : <WorkingLines lines={[{ text: "Pick species of one sort and the matching kind of radius." }]} />;
    }
  } else {
    see = <TrendChart series={[{ label: "covalent radius", colour: QUANTITY_COLOR.particle, points: covalentSeries }]} unit="pm" title="Covalent radius (Cordero), H to Kr" zRange={Z_RANGE} notes={[{ Z: 19, text: "K" }, { Z: 31, text: "Ga" }]} />;
    seeSub = "The data: saw-teeth, one per period";
    particles = (
      <TrendChart
        series={[
          { label: "Slater (model)", colour: QUANTITY_COLOR.curlyArrow, points: slaterSeries, dashed: true },
          { label: "Hartree–Fock (calculated)", colour: QUANTITY_COLOR.product, points: hfSeries },
        ]}
        unit="Z_eff"
        title="Z_eff on the outer electron"
        zRange={Z_RANGE}
      />
    );
    particlesSub = "The pull: same Z axis, its own chart";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "across a period: Z_eff ↑, same shell → radius ↓" }, { text: "down a group: new shell, Z_eff ≈ steady → radius ↑", strong: true }, { text: "isoelectronic: more protons → smaller" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Here are real atoms drawn to one scale. Look across a period, then down a group, before we ask why.</p>
          <div className="flex gap-2">
            {(
              [
                ["period", "Across period 2"],
                ["group", "Down group 1"],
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
                className={`rounded-full border px-3 py-1 text-xs ${view === v ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && (
            <LevelLines
              levels={{
                see: "Across a period the atoms shrink; down a group they grow.",
                particles: "Two forces decide an atom's size: how hard the nucleus pulls on the outer electron, and how far out its shell is.",
                symbols: "Radii in picometres, each tagged with how it was measured.",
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
          prompt={<p>The charts show the whole first four periods: the radius data on the left, and the pull on the outer electron (two ways of estimating it) in the middle. What are the rules?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Atomic and ionic size">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Across a period</strong> the radius falls: same outer shell, rising effective nuclear charge Z_eff.
              </li>
              <li>
                <strong>Down a group</strong> it rises: a new shell each period, with the inner shells shielding almost all the extra charge.
              </li>
              <li>
                <strong>Poorly shielding d and f electrons</strong> make Ga ≈ Al and Hf ≈ Zr. Slater&apos;s rules miss this; the Hartree–Fock calculation and the data don&apos;t.
              </li>
              <li>
                <strong>Ions:</strong> a cation is smaller than its atom, an anion larger. In an isoelectronic series, more protons means a smaller ion.
              </li>
              <li>
                <strong>Compare like with like:</strong> covalent, metallic, ionic and van der Waals radii are different measurements. Noble-gas radii are van der Waals radii.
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
                ["map", "Radius map"],
                ["order", "Order checker"],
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
          {benchMode === "map" ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kind of radius">
              {BENCH_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={benchKind === k.id}
                  onClick={() => setBenchKind(k.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${benchKind === k.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                >
                  {k.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Species">
                {POOL.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={picked.includes(id)}
                    onClick={() => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))}
                    className={`rounded border px-1.5 py-0.5 font-mono text-xs ${picked.includes(id) ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {pretty(id)}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Compare by">
                {(["ionic", "ncert", "covalent", "vanDerWaals"] as RadiusKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={orderKind === k}
                    onClick={() => setOrderKind(k)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${orderKind === k ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {k === "ionic" ? "Ionic" : k === "ncert" ? "NCERT atomic" : k === "covalent" ? "Covalent" : "van der Waals"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.3" }]}
      title="How big is an atom?"
      chips={[{ label: "Syllabus · Unit 3: “atomic radii, ionic radii, inert gas radii”" }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the atom does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The numbers" }}
      pulseKey={pulseKey}
    />
  );
}
