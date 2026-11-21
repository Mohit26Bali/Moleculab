"use client";

import { useEffect, useState } from "react";
import { NACL_CYCLE } from "@/chem-data/lattice";
import { COMBUSTION_KJ, C_WATER, H2SO4_DILUTION, WATER_PHASE } from "@/chem-data/thermo";
import { lewis } from "@/chem-engine/bonding/lewis";
import { FUELS, burnUnderCan, calorificValue, type Fuel } from "@/chem-engine/thermo/enthalpies";
import { LewisDiagram } from "@/components/chem/LewisDiagram";
import { NACL_STEPS } from "@/chem-engine/bonding/ionic";
import { EnthalpyStairs } from "@/components/chem/HessCycle";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { kJ } from "@/lib/thermoFormat";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { BornHaberChart } from "../../bonding/ionic/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BOND_REACTIONS, CH4_BONDS, CHECK_QUESTIONS, FUEL_LABEL, GLOSSARY, LATTICE, LESSON_STEPS, OBS_DT, OBS_GRAMS, OBS_WATER, PER_GRAM, PER_MOL, SUB_H, bondRow } from "./lessonScript";
import { BondLedger, CanScene, DilutionCurve, FuelBars } from "./Scenes";

type Stage = "idle" | "running" | "done";

/** Heat taken in by the can's water, kJ: q = m c ΔT. */
const heatToWater = (dT: number, waterG: number) => (waterG * C_WATER * dT) / 1000;
type BenchMode = "burner" | "bonds" | "glossary";

/** Lesson 5.5 — A family of enthalpies. */
export function EnthalpiesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [burnt, setBurnt] = useState<Set<Fuel>>(new Set());
  const [fuel, setFuel] = useState<Fuel>("CH4");
  const run = useRun(4000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<BenchMode>("burner");
  const [benchFuel, setBenchFuel] = useState<Fuel>("C2H5OH");
  const [grams, setGrams] = useState(1.0);
  const [seed, setSeed] = useState(10);
  const [benchRan, setBenchRan] = useState(false);
  const [rid, setRid] = useState("nh3");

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
  if (step.kind === "observe") canNext = burnt.size === FUELS.length && !run.running;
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
    setBurnt(new Set());
    setFuel("CH4");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const measuredPerGram = (dT: number, g: number, water: number) => heatToWater(dT, water) / g;
  const upTo = (n: number) => (done ? n : acted ? Math.min(n, Math.floor(prog * n) + 1) : 0);

  const latticeStairs = (solved: boolean) => (
    <BornHaberChart steps={NACL_STEPS.map((st) => (st.id === "lattice" ? { ...st, kJ: LATTICE } : st))} shown={solved ? NACL_STEPS.length : NACL_STEPS.length - 1} formation={NACL_CYCLE.formation} />
  );
  const phaseStairs = (solved: boolean) => (
    <EnthalpyStairs
      levels={[
        { id: "s", label: "ice", value: 0, col: 0 },
        { id: "l", label: "water", value: WATER_PHASE.fusH, col: 1 },
        { id: "g", label: "vapour", value: SUB_H, col: 2 },
      ]}
      arrows={[
        { from: "s", to: "l", label: `+${WATER_PHASE.fusH}` },
        { from: "l", to: "g", label: `+${WATER_PHASE.vapH273}` },
        { from: "s", to: "g", label: solved ? `+${SUB_H}` : "?", unknown: !solved },
      ]}
    />
  );

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "On the bench";
  let particlesSub = "Where the energy comes from";

  if (step.kind === "observe") {
    const t = burnt.has(fuel) ? (run.running ? run.t : 1) : 0;
    see = <CanScene fuel={fuel} t={t} dT={OBS_DT[fuel]} grams={OBS_GRAMS} waterG={OBS_WATER} />;
    seeSub = `${OBS_GRAMS} g of ${FUEL_LABEL[fuel]} under ${OBS_WATER} g of water`;
    particles = burnt.size ? <FuelBars perMol={PER_MOL.filter((p) => [...burnt].some((f) => FUEL_LABEL[f] === p.label))} perGram={FUELS.filter((f) => burnt.has(f)).map((f) => ({ label: FUEL_LABEL[f], value: measuredPerGram(OBS_DT[f], OBS_GRAMS, OBS_WATER) }))} /> : <p className="text-sm text-foreground-muted">Burn a fuel.</p>;
    particlesSub = "Per mole (data) and per gram (measured)";
    symbols = burnt.size ? <WorkingLines lines={FUELS.filter((f) => burnt.has(f)).map((f) => ({ text: `${FUEL_LABEL[f]}: +${OBS_DT[f].toFixed(1)} °C → measured ${measuredPerGram(OBS_DT[f], OBS_GRAMS, OBS_WATER).toFixed(1)} kJ g⁻¹ (data ${calorificValue(COMBUSTION_KJ[f], f).toFixed(1)})` }))} /> : <p className="text-sm text-foreground-muted">q = m c ΔT for the water.</p>;
  } else if (round?.id === "fuels") {
    see = <FuelBars perMol={PER_MOL} perGram={done ? PER_GRAM : PER_GRAM.map((p) => ({ ...p, value: p.value * Math.min(1, prog * 1.4) || 0.001 }))} highlight={done ? "hydrogen" : undefined} />;
    seeSub = "Data values";
    particles = <CanScene fuel="H2" t={prog} dT={OBS_DT.H2} grams={OBS_GRAMS} waterG={OBS_WATER} />;
    particlesSub = "Hydrogen under the can";
    symbols = <WorkingLines lines={(["H2", "CH4", "C2H5OH"] as Fuel[]).map((f, i) => ({ text: `${FUEL_LABEL[f]}: ${-COMBUSTION_KJ[f]} kJ mol⁻¹ ÷ M = ${PER_GRAM[i].value.toFixed(1)} kJ g⁻¹`, strong: done && f === "H2" }))} />;
  } else if (round?.id === "bonds") {
    const shown = upTo(3);
    see = <BondLedger broken={CH4_BONDS.estimate.brokenList} made={CH4_BONDS.estimate.madeList} shown={shown} />;
    seeSub = "Bonds broken (in) and made (out)";
    particles = (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {["CH4", "O2", "CO2", "H2O"].map((f) => (
          <LewisDiagram key={f} s={lewis(f)} size="sm" />
        ))}
      </div>
    );
    particlesSub = "CH₄ + 2O₂ → CO₂ + 2H₂O";
    symbols = <WorkingLines lines={[...CH4_BONDS.estimate.brokenList.map((b) => ({ text: `break ${b.n} × ${b.bond} (${b.kJ}) = +${b.n * b.kJ}` })), ...(shown >= 2 ? CH4_BONDS.estimate.madeList.map((b) => ({ text: `make ${b.n} × ${b.bond} (${b.kJ}) = −${b.n * b.kJ}` })) : []), ...(done ? [{ text: `ΔH ≈ ${kJ(CH4_BONDS.estimate.dH)} kJ mol⁻¹ (from ΔfH: ${kJ(CH4_BONDS.real)})`, strong: true }] : [])]} />;
  } else if (round?.id === "phase") {
    see = phaseStairs(done);
    seeSub = "Two routes from ice to vapour (0 °C)";
    particles = <p className="text-sm">Frost on a window can disappear on a cold, dry morning without ever turning to water.</p>;
    particlesSub = "Sublimation";
    symbols = <WorkingLines lines={[{ text: `ΔfusH = +${WATER_PHASE.fusH}` }, { text: `ΔvapH = +${WATER_PHASE.vapH273}` }, ...(done ? [{ text: `ΔsubH = +${SUB_H} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "lattice") {
    see = latticeStairs(done);
    seeSub = "NaCl's Born–Haber cycle";
    particles = <p className="text-sm">All the arrows but one are measured. The formation arrow (−411) and the staircase must end at the same place.</p>;
    particlesSub = "Hess's law again";
    symbols = <WorkingLines lines={[{ text: `−411 = +108 + 121 + 496 − 349 + ΔH(lattice formation)` }, ...(done ? [{ text: `ΔH = ${kJ(LATTICE)} → lattice enthalpy +${(-LATTICE).toFixed(0)} kJ mol⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "dilution") {
    see = <DilutionCurve upTo={acted ? Math.max(1, Math.round(prog * H2SO4_DILUTION.length)) : 1} />;
    seeSub = "Diluting H₂SO₄";
    particles = <p className="text-sm">Acid into water, a little at a time, with stirring: the water soaks up the heat. Water into acid: the first drops boil on the acid&apos;s surface and spit.</p>;
    particlesSub = "Why acid goes into water";
    symbols = <WorkingLines lines={H2SO4_DILUTION.slice(0, acted ? Math.max(1, Math.round(prog * H2SO4_DILUTION.length)) : 1).map((p) => ({ text: `${p.n >= 1000 ? p.n.toExponential(0) : p.n} mol H₂O: ${kJ(p.dH)} kJ mol⁻¹` }))} />;
  } else if (step.kind === "explore") {
    if (benchMode === "burner") {
      const dT = burnUnderCan(benchFuel, grams, 200, seed);
      const t = benchRan ? (run.running ? run.t : 1) : 0;
      see = <CanScene fuel={benchFuel} t={t} dT={dT} grams={grams} waterG={200} />;
      seeSub = `${grams.toFixed(1)} g of ${FUEL_LABEL[benchFuel]}`;
      particles = <FuelBars perMol={PER_MOL} perGram={PER_GRAM} highlight={FUEL_LABEL[benchFuel]} />;
      particlesSub = "Data values";
      symbols = benchRan && !run.running ? <WorkingLines lines={[{ text: `q (water) = 200 × 4.18 × ${dT.toFixed(1)} = ${heatToWater(dT, 200).toFixed(2)} kJ` }, { text: `measured: ${measuredPerGram(dT, grams, 200).toFixed(1)} kJ g⁻¹`, strong: true }, { text: `data: ${calorificValue(COMBUSTION_KJ[benchFuel], benchFuel).toFixed(1)} kJ g⁻¹ (the rest heated the air)`, muted: true }]} /> : <p className="text-sm text-foreground-muted">Light it and wait.</p>;
    } else if (benchMode === "bonds") {
      const r = bondRow(rid);
      see = <BondLedger broken={r.estimate.brokenList} made={r.estimate.madeList} shown={3} />;
      seeSub = r.label;
      particles = (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[...new Set([...r.reactants, ...r.products].map((x) => x.formula))].map((f) => (
            <LewisDiagram key={f} s={lewis(f)} size="sm" />
          ))}
        </div>
      );
      particlesSub = "The molecules";
      symbols = <WorkingLines lines={[{ text: `broken +${r.estimate.broken} · made −${r.estimate.made}` }, { text: `estimate ${kJ(r.estimate.dH)} kJ`, strong: true }, { text: `from ΔfH (gases): ${kJ(r.real)} kJ` }]} />;
    } else {
      see = (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-foreground-muted">
              <th className="py-1 pr-2">enthalpy of…</th>
              <th className="pr-2">for</th>
              <th>example, kJ mol⁻¹</th>
            </tr>
          </thead>
          <tbody>
            {GLOSSARY.map((g) => (
              <tr key={g.name} className="border-t border-panel-border align-top">
                <td className="py-1 pr-2 font-semibold">{g.name}</td>
                <td className="pr-2 text-foreground-muted">{g.what}</td>
                <td className="font-mono">{g.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
      seeSub = "The named enthalpies";
      particles = latticeStairs(true);
      particlesSub = "Several of them in one cycle";
      symbols = <WorkingLines lines={[{ text: "every one is a ΔH for a defined change, per mole" }, { text: "Hess's law links them", strong: true }]} />;
    }
  } else {
    see = latticeStairs(true);
    seeSub = "Many enthalpies, one cycle";
    particles = <FuelBars perMol={PER_MOL} perGram={PER_GRAM} />;
    particlesSub = "Combustion";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "calorific value = −ΔcH / M" }, { text: "ΔrH ≈ Σ bonds broken − Σ bonds made", strong: true }, { text: "ΔsubH = ΔfusH + ΔvapH" }, { text: "ΔsolH = ΔlatticeH + ΔhydH" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the rules.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            Burn {OBS_GRAMS} g of each fuel under a can holding {OBS_WATER} g of water and read the thermometer.
          </p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fuel">
            {FUELS.map((f) => (
              <button
                key={f}
                type="button"
                disabled={run.running}
                aria-pressed={fuel === f}
                onClick={() => {
                  setFuel(f);
                  setBurnt((s) => new Set(s).add(f));
                  run.start();
                  pulse();
                }}
                className={pill(fuel === f)}
              >
                Burn {FUEL_LABEL[f]}
                {burnt.has(f) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {burnt.size === FUELS.length && !run.running && (
            <LevelLines
              levels={{
                see: "Gram for gram, hydrogen heats the water far more than methane, and methane more than ethanol. Every measurement is well below the data value.",
                particles: "Each burns by breaking bonds and making stronger ones in CO₂ and H₂O.",
                symbols: "Combustion is one of a whole family of named enthalpy changes, all linked by Hess's law.",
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
          prompt={<p>Fuels, bonds, frost, salt and acid: what ties them together?</p>}
          buttonLabel="Reveal the rules"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="A family of enthalpies">
            <ul className="list-disc space-y-1 pl-5">
              <li>Each named enthalpy (combustion, formation, atomisation, bond dissociation, fusion, vaporisation, sublimation, ionisation, electron gain, lattice, solution, dilution, neutralisation) is ΔH for one defined change, per mole.</li>
              <li>Calorific value = −ΔcH / M: per gram, hydrogen is the best fuel.</li>
              <li>ΔrH ≈ Σ(bonds broken) − Σ(bonds made), for gases: an estimate, because bond enthalpies are averages.</li>
              <li>Hess&apos;s law links them: ΔsubH = ΔfusH + ΔvapH; the Born–Haber cycle gives lattice enthalpy; ΔsolH = ΔlatticeH + ΔhydH.</li>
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
                ["burner", "Fuel burner"],
                ["bonds", "Bond estimator"],
                ["glossary", "Glossary"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={benchMode === id} onClick={() => setBenchMode(id)} className={pill(benchMode === id)}>
                {l}
              </button>
            ))}
          </div>
          {benchMode === "burner" && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bench fuel">
                {FUELS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={benchFuel === f}
                    onClick={() => {
                      setBenchFuel(f);
                      setBenchRan(false);
                    }}
                    className={pill(benchFuel === f)}
                  >
                    {FUEL_LABEL[f]}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="w-20 text-foreground-muted">Mass, g</span>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.1}
                  value={grams}
                  onChange={(e) => {
                    setGrams(Number(e.target.value));
                    setBenchRan(false);
                  }}
                  className="w-full accent-[var(--accent)]"
                  aria-label="Mass of fuel burnt, g"
                />
                <span className="w-10 text-right font-mono">{grams.toFixed(1)}</span>
              </label>
              <button
                type="button"
                disabled={run.running}
                onClick={() => {
                  setSeed((x) => x + 1);
                  setBenchRan(true);
                  run.start();
                  pulse();
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
              >
                Light it
              </button>
            </div>
          )}
          {benchMode === "bonds" && (
            <label className="flex items-center gap-2">
              <span className="text-foreground-muted">Reaction</span>
              <select id="bond-reaction" value={rid} onChange={(e) => setRid(e.target.value)} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {BOND_REACTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 5 Thermodynamics" }, { label: "5.5" }]}
      title="A family of enthalpies"
      chips={[{ label: "Syllabus · Unit 5: “enthalpy of bond dissociation, combustion, formation, atomization, sublimation, phase transition, ionization, solution and dilution”" }, { label: "NCERT Class XI · Ch. 5" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "Where the energy goes" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Adding up ΔH" }}
      pulseKey={pulseKey}
    />
  );
}
