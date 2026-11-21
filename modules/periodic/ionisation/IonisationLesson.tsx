"use client";

import { useEffect, useState } from "react";
import { FIRST_IONISATION_EV } from "@/chem-data/ionisation";
import { COVALENT_RADIUS_PM, NCERT_ATOMIC_RADIUS_PM, IONIC_RADIUS_PM } from "@/chem-data/radii";
import { CLEMENTI_ZEFF } from "@/chem-data/zeffClementi";
import { evToKJ, firstIonisation, groupFromJump, successiveIonisation, electronsBeforeJump } from "@/chem-engine/periodic/ionisation";
import { slaterWorking, slater } from "@/chem-engine/periodic/slater";
import { ELEMENTS, groundState, shellCounts } from "@/chem-engine/periodic/table";
import { metalWithWater, WATER_METALS, type Water } from "@/chem-engine/reactions/metalWater";
import { boxDiagram, configure, configureIon } from "@/chem-engine/structure/configuration";
import { ElectronTransferLens } from "@/components/chem/ElectronTransferLens";
import { IonisationBars } from "@/components/chem/IonisationBars";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { PeriodicHeatMap } from "@/components/chem/PeriodicHeatMap";
import { ReactionRack, extentAt, type Vessel } from "@/components/chem/ReactionRack";
import { TrendChart } from "@/components/chem/TrendChart";
import { ShellAtom } from "@/components/home/ShellAtom";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { QUANTITY_COLOR } from "@/constants/theme";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CHECK_QUESTIONS, DIPS_2, DIPS_3, GROUP_1_BENCH, LESSON_STEPS, LI_E0_TEXT, NA_SUCCESSIVE, NEON_PES, PERIOD_2, PERIOD_3_BENCH, ie, valenceCost } from "./lessonScript";
import { PesSpectrum, useRun } from "./Scenes";

type Stage = "idle" | "running" | "done";

const zOf = (s: string) => ELEMENTS.find((e) => e.symbol === s)!.Z;
const pretty = (eq: string) => eq.replace(/(\d)/g, (d, _x, i: number, all: string) => (i > 0 && /[A-Za-z)]/.test(all[i - 1]) ? "₀₁₂₃₄₅₆₇₈₉"[Number(d)] : d)).replace("->", "→");

function vessel(metal: string, t: number, water: Water = "cold"): Vessel {
  const r = metalWithWater(metal, water);
  return { label: metal, sub: `${water} water`, vigour: r.vigour, extent: extentAt(r.vigour, t), floats: r.floats, melts: r.melts, alkali: r.alkali, cloudy: r.cloudy, flame: r.flame, demoOnly: r.demoOnly };
}

/** Radii (pm) for drawing an atom and its ion in the electron-transfer lens. */
function radiiOf(metal: string, charge: number) {
  const atom = NCERT_ATOMIC_RADIUS_PM[metal]?.pm ?? COVALENT_RADIUS_PM[metal] ?? 150;
  const ion = IONIC_RADIUS_PM.find((i) => i.symbol === metal && i.charge === charge)?.pm ?? atom / 2;
  return { atom, ion };
}

function lens(metal: string, progress: number, water: Water = "cold") {
  const r = metalWithWater(metal, water);
  const { atom, ion } = radiiOf(metal, r.electrons);
  return <ElectronTransferLens metal={metal} electrons={Math.min(2, r.electrons)} atomPm={atom} ionPm={ion} progress={progress} blocked={r.vigour === 0 ? "An oxide layer (Al₂O₃) seals the metal: no electrons reach the water" : undefined} />;
}

const period2Series = PERIOD_2.map((s) => ({ Z: zOf(s), symbol: s, value: firstIonisation(s) }));
const ieSeries = ELEMENTS.filter((e) => e.Z <= 36).map((e) => ({ Z: e.Z, symbol: e.symbol, value: firstIonisation(e.symbol) }));
const slaterSeries = (zs: number[]) => zs.map((Z) => ({ Z, symbol: ELEMENTS[Z - 1].symbol, value: slater(Z, groundState(Z)).zeff }));
const hfSeries = (zs: number[]) => zs.map((Z) => ({ Z, symbol: ELEMENTS[Z - 1].symbol, value: CLEMENTI_ZEFF[ELEMENTS[Z - 1].symbol].zeff }));
const IE_MAP = Object.fromEntries(Object.entries(FIRST_IONISATION_EV).map(([s, v]) => [s, Math.round(evToKJ(v.ev))]));

/** Lesson 3.4 — Pulling an electron off. */
export function IonisationLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"group" | "period">("group");
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"rack" | "data">("rack");
  const [benchMetal, setBenchMetal] = useState("Na");
  const [benchWater, setBenchWater] = useState<Water>("cold");
  const [benchEl, setBenchEl] = useState("Mg");
  const obs = useRun(5000);
  const bench = useRun(5000);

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
    setView("group");
    setSeen(new Set());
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
  let seeSub = "On the bench: metal in water + phenolphthalein";
  let particlesSub = "Who gives electrons to whom";

  if (step.kind === "observe") {
    const metals = view === "group" ? GROUP_1_BENCH : PERIOD_3_BENCH;
    const t = seen.has(view) ? obs.t : 0;
    see = <ReactionRack vessels={metals.map((m) => vessel(m, t))} caption={view === "group" ? "Down group 1" : "Across period 3"} />;
    seeSub = view === "group" ? "Down group 1, in cold water" : "Across period 3, in cold water";
    particles = lens(view === "group" ? "Na" : "Mg", t);
    symbols = <WorkingLines lines={[...metals.map((m) => ({ text: pretty(metalWithWater(m).equation) + (metalWithWater(m).vigour === 0 ? "   (not seen: oxide layer)" : "") })), { text: "pink = an alkali (OH⁻) has formed", muted: true }]} />;
  } else if (round?.id === "jump") {
    const shown = done ? 4 : acted ? Math.max(1, Math.ceil(prog * 4)) : 0;
    see = <IonisationBars symbol="Na" values={NA_SUCCESSIVE.slice(0, 4)} shown={shown} jumpAfter={done ? 1 : undefined} />;
    seeSub = "Sodium's first four electrons, one at a time";
    particles = <ShellAtom Z={11} shells={shellCounts(configureIon(11, Math.min(shown, 4)))} className="h-40 w-40" />;
    particlesSub = `Na${shown ? `, ${shown} electron${shown > 1 ? "s" : ""} removed` : ""}: shells ${shellCounts(configureIon(11, Math.min(shown, 4))).join(", ")}`;
    symbols = (
      <WorkingLines
        lines={[
          ...NA_SUCCESSIVE.slice(0, shown).map((v, i) => ({ text: `Δ_i${"₁₂₃₄"[i]}H = ${Math.round(v).toLocaleString("en-IN")} kJ mol⁻¹`, strong: i === 1 && done })),
          ...(done ? [{ text: `Mg: jump after ${electronsBeforeJump("Mg")} → group ${groupFromJump("Mg")};  Al: after ${electronsBeforeJump("Al")} → group ${groupFromJump("Al")}`, muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "period") {
    const n = acted ? Math.max(1, Math.ceil(prog * 8)) : 0;
    see = n ? <TrendChart series={[{ label: "first ionisation enthalpy", colour: "#38bdf8", points: period2Series.slice(0, n) }]} unit="kJ mol⁻¹" title="Δ_i₁H, Li to Ne (NIST)" zRange={[3, 10]} notes={done ? DIPS_2.map((s) => ({ Z: zOf(s), text: `${s} dips` })) : []} /> : <p className="text-sm text-foreground-muted">Predict first, then plot.</p>;
    seeSub = "The data";
    particles = (
      <TrendChart
        series={[
          { label: "Slater (model)", colour: QUANTITY_COLOR.curlyArrow, points: slaterSeries([3, 4, 5, 6, 7, 8, 9, 10]), dashed: true },
          { label: "Hartree–Fock (calculated)", colour: QUANTITY_COLOR.product, points: hfSeries([3, 4, 5, 6, 7, 8, 9, 10]) },
        ]}
        unit="Z_eff"
        title="Z_eff on the outer electron: no dips"
        zRange={[3, 10]}
      />
    );
    particlesSub = "The model, in its own chart";
    symbols = <WorkingLines lines={period2Series.slice(0, n).map((p) => ({ text: `${p.symbol}: ${Math.round(p.value)} kJ mol⁻¹${DIPS_2.includes(p.symbol) && done ? "   ← dips" : ""}`, strong: DIPS_2.includes(p.symbol) && done }))} />;
  } else if (round?.id === "boron" || round?.id === "oxygen") {
    const [a, b] = round.id === "boron" ? ["Be", "B"] : ["N", "O"];
    see = (
      <div className="flex flex-wrap items-end justify-center gap-6">
        <OrbitalBoxes order={["1s", "2s", "2p"]} boxes={boxDiagram(configure(zOf(a)))} title={`${a} (${ie(a)} kJ mol⁻¹)`} />
        <OrbitalBoxes order={["1s", "2s", "2p"]} boxes={boxDiagram(configure(zOf(b)))} title={`${b} (${ie(b)} kJ mol⁻¹)`} highlight={acted ? ["2p"] : []} />
      </div>
    );
    seeSub = "Orbital boxes";
    particles = (
      <p className="text-sm">
        {!acted
          ? `Which electron leaves ${b}?`
          : round.id === "boron"
            ? "Boron's electron leaves from 2p. 2p penetrates the 1s² core less than 2s, so it feels less of the nucleus: shielded more, higher in energy, easier to remove."
            : "Oxygen's electron leaves from the 2p box that holds a pair. The two repel; removing one relieves that repulsion."}
      </p>
    );
    particlesSub = round.id === "boron" ? "Penetration (lesson 2.7)" : "Pairing (lesson 2.7)";
    symbols =
      round.id === "boron" ? (
        <WorkingLines lines={[{ text: `Be 2s: ${slaterWorking(slater(4, groundState(4)))}` }, { text: `B 2p: ${slaterWorking(slater(5, groundState(5)))}` }, ...(done ? [{ text: "Slater predicts B harder to ionise. The data says easier: the model misses penetration.", strong: true }] : [])]} />
      ) : (
        <WorkingLines lines={[{ text: `N ${ie("N")} > O ${ie("O")} kJ mol⁻¹` }, ...(done ? [{ text: `the same dips in period 3: ${DIPS_3.join(" and ")} (groups 13 and 16 again)`, strong: true }] : [])]} />
      );
  } else if (round?.id === "group1" || round?.id === "period3") {
    const metals = round.id === "group1" ? GROUP_1_BENCH : PERIOD_3_BENCH;
    see = <ReactionRack vessels={metals.map((m) => vessel(m, prog))} caption={round.id === "group1" ? "Down group 1, cold water + phenolphthalein" : "Across period 3, cold water + phenolphthalein"} />;
    particles = lens(round.id === "group1" ? "K" : "Mg", prog);
    symbols =
      round.id === "group1" ? (
        <WorkingLines lines={[{ text: `Δ_i₁H: Li ${ie("Li")} > Na ${ie("Na")} > K ${ie("K")} kJ mol⁻¹` }, { text: pretty(metalWithWater("K").equation) }, ...(done ? [{ text: `caveat: Li has the most negative E° (${LI_E0_TEXT} V) in water; "most vigorous" ≠ "most reducing"`, muted: true }] : [])]} />
      ) : (
        <WorkingLines lines={[{ text: `to give up all valence electrons: Na ${valenceCost("Na", 1)}, Mg ${valenceCost("Mg", 2)}, Al ${valenceCost("Al", 3)} kJ mol⁻¹` }, { text: pretty(metalWithWater("Mg").equation) + "  (slow; faster in hot water)" }, ...(done ? [{ text: "Al: no visible reaction; its oxide layer protects it", muted: true }] : [])]} />
      );
  } else if (round?.id === "pes") {
    const shown = done ? 3 : acted ? Math.ceil(prog * 3) : 0;
    see = <PesSpectrum peaks={NEON_PES} shown={shown} />;
    seeSub = "Neon's photoelectron spectrum";
    particles = <OrbitalBoxes order={["1s", "2s", "2p"]} boxes={boxDiagram(configure(10))} title="Ne: 1s² 2s² 2p⁶" highlight={done ? ["1s", "2s", "2p"] : []} />;
    particlesSub = "One peak per subshell";
    symbols = <WorkingLines lines={NEON_PES.slice(0, shown).map((p) => ({ text: `${p.subshell}: ${p.mj} MJ mol⁻¹, ${p.electrons} electrons` }))} />;
  } else if (step.kind === "explore") {
    if (benchMode === "rack") {
      const r = metalWithWater(benchMetal, benchWater);
      see = <ReactionRack vessels={[vessel(benchMetal, bench.t, benchWater)]} caption={r.observation} />;
      seeSub = `${benchMetal} in ${benchWater} water`;
      particles = lens(benchMetal, bench.t, benchWater);
      symbols = <WorkingLines lines={[{ text: pretty(r.equation), strong: true }, { text: `${benchMetal} gives ${r.electrons} electron${r.electrons > 1 ? "s" : ""} per atom; Δ_i₁H ${ie(benchMetal)} kJ mol⁻¹` }, ...(r.note ? [{ text: r.note, muted: true }] : [])]} />;
    } else {
      const Z = zOf(benchEl);
      see = <PeriodicHeatMap values={IE_MAP} unit="kJ mol⁻¹" label="First ionisation enthalpy (NIST)" selected={benchEl} onSelect={setBenchEl} />;
      seeSub = "Tap an element";
      if (Z <= 20 && Z >= 3) {
        const vals = successiveIonisation(benchEl);
        const n = electronsBeforeJump(benchEl);
        particles = <IonisationBars symbol={benchEl} values={vals.slice(0, Math.min(Z, n + 2))} shown={Math.min(Z, n + 2)} jumpAfter={n} />;
        particlesSub = `${benchEl}: successive ionisation`;
      } else {
        particles = <p className="text-sm text-foreground-muted">Successive values are shown for Li to Ca.</p>;
        particlesSub = "Successive ionisation";
      }
      let groupLine = "";
      try {
        groupLine = `group from the jump: ${groupFromJump(benchEl)}`;
      } catch (e) {
        groupLine = e instanceof Error ? e.message : String(e);
      }
      symbols = <WorkingLines lines={[{ text: `${benchEl}: Δ_i₁H = ${IE_MAP[benchEl] ?? "—"} kJ mol⁻¹`, strong: true }, ...(Z <= 20 ? [{ text: groupLine }] : []), { text: "source: NIST Atomic Spectra Database", muted: true }]} />;
    }
  } else {
    see = <TrendChart series={[{ label: "first ionisation enthalpy", colour: "#38bdf8", points: ieSeries }]} unit="kJ mol⁻¹" title="Δ_i₁H, H to Kr (NIST)" zRange={[1, 36]} notes={[{ Z: 2, text: "He" }, { Z: 10, text: "Ne" }, { Z: 18, text: "Ar" }]} />;
    seeSub = "The data";
    particles = (
      <TrendChart
        series={[
          { label: "Slater (model)", colour: QUANTITY_COLOR.curlyArrow, points: slaterSeries(ELEMENTS.filter((e) => e.Z <= 36).map((e) => e.Z)), dashed: true },
          { label: "Hartree–Fock (calculated)", colour: QUANTITY_COLOR.product, points: hfSeries(ELEMENTS.filter((e) => e.Z <= 36).map((e) => e.Z)) },
        ]}
        unit="Z_eff"
        title="Z_eff on the outer electron"
        zRange={[1, 36]}
      />
    );
    particlesSub = "The pull: same Z axis, its own chart";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "across a period: Δ_iH ↑ (Z_eff ↑, radius ↓)" }, { text: "down a group: Δ_iH ↓ (new shell, further out)", strong: true }, { text: "dips at groups 13 (penetration) and 16 (pairing)" }]} /> : <p className="text-sm text-foreground-muted">Reveal the rules.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Drop metals into water with a few drops of phenolphthalein, which turns pink when an alkali forms. Watch both racks.</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["group", "Li, Na, K"],
                ["period", "Na, Mg, Al"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                disabled={obs.running}
                onClick={() => {
                  setView(v);
                  setSeen((s) => new Set(s).add(v));
                  obs.start();
                  pulse();
                }}
                className={`${pill(view === v && seen.has(v))} disabled:opacity-50`}
              >
                Drop in {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && !obs.running && (
            <LevelLines
              levels={{
                see: "Down group 1 the reaction gets wilder; across period 3 it dies away.",
                particles: "Each metal atom gives its outer electrons to water molecules, making hydrogen and hydroxide ions.",
                symbols: "So how hard is it to pull an electron off each atom? That can be measured exactly, one atom at a time, in the gas.",
              }}
            />
          )}
        </>
      )}

      {round && (
        <>
          {round.beyond && <p className="text-[10px] tracking-wide text-foreground-muted uppercase">Beyond NCERT: the experiment behind the idea</p>}
          {round.id === "jump" && <p className="text-xs text-foreground-muted">Ionisation enthalpy, Δ_iH: the energy to remove an electron from an isolated gaseous atom in its ground state, per mole. Always positive.</p>}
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
        </>
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={<p>The data for H to Kr is on the left, and the pull on the outer electron (both estimates) in the middle. What are the rules, and where do they break?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Ionisation enthalpy">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Δ_iH</strong>: the energy to remove an electron from an isolated gaseous atom. Always positive.
              </li>
              <li>
                <strong>Across a period</strong> it rises (Z_eff up, radius down); <strong>down a group</strong> it falls (a new shell, further out).
              </li>
              <li>
                <strong>Dips</strong> at group 13 (the electron is in p, which penetrates less) and group 16 (the first paired p electron). Slater&apos;s rules miss both.
              </li>
              <li>
                <strong>Successive</strong> values always rise, with a huge jump when a new, inner shell is broken into. The jump counts the valence electrons: the group (+10 in the p-block).
              </li>
              <li>
                <strong>On the bench</strong>, metals that give up electrons easily react more vigorously with water: K &gt; Na &gt; Li, and Na &gt; Mg &gt; Al. (Li&apos;s E° is the reminder that solution chemistry has more to it: Unit 7.)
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
                ["rack", "Metal + water"],
                ["data", "Ionisation data"],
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
          {benchMode === "rack" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Metal">
                {WATER_METALS.map((m) => (
                  <button key={m} type="button" aria-pressed={benchMetal === m} onClick={() => setBenchMetal(m)} className={pill(benchMetal === m)}>
                    {m}
                    {metalWithWater(m).demoOnly ? " ⚠" : ""}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Water">
                {(["cold", "hot"] as Water[]).map((w) => (
                  <button key={w} type="button" aria-pressed={benchWater === w} onClick={() => setBenchWater(w)} className={pill(benchWater === w)}>
                    {w} water
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    bench.start();
                    pulse();
                  }}
                  disabled={bench.running}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
                >
                  Drop it in
                </button>
              </div>
              {metalWithWater(benchMetal).demoOnly && <p className="text-xs text-orange-400">⚠ Rubidium and caesium explode in water: never done in a school lab. Shown as an animation only.</p>}
            </div>
          ) : (
            <p className="text-sm text-foreground-muted">Tap any element from H to Ba. For Li to Ca, the successive values and the group read from the jump appear too.</p>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.4" }]}
      title="Pulling an electron off"
      chips={[{ label: "Syllabus · Unit 3: “ionization enthalpy”" }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Equations and energies" }}
      pulseKey={pulseKey}
    />
  );
}
