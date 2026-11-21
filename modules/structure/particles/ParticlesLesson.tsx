"use client";

import { useEffect, useMemo, useState } from "react";
import { ELEMENTARY_CHARGE } from "@/chem-engine/structure/constants";
import { seededRng } from "@/chem-engine/structure/noise";
import { ALPHA, ELECTRON, PROTON, G, PLATE_GAP, beamPath, chargeToMass, dropMass, eOverMFromBalance, fitUnitCharge, makeDrops, measuredCharge, positiveIon, speedFromVolts, type Charged } from "@/chem-engine/structure/particles";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import {
  CANAL,
  CHECK_QUESTIONS,
  E_FIELD,
  H_BEAM,
  LESSON_STEPS,
  MILLIKAN,
  MILLIKAN_UNIT,
  PARTICLE_TABLE,
  PLATES_ON,
  RUNS,
  RUN_MEAN,
  STRAIGHT,
  tubeState,
} from "./lessonScript";
import { BeamView, ChargeTable, DischargeTube, DropView, UnitFitPlot } from "./Scenes";

type Stage = "idle" | "running" | "done";
const BENCH_PARTICLES: Charged[] = [ELECTRON, PROTON, ALPHA, positiveIon("Ne")];
const BENCH_DROPS = makeDrops(6, seededRng(1910));

/** Lesson 2.1 — Finding the particles. */
export function ParticlesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [logP, setLogP] = useState(Math.log10(760));
  const [seenRays, setSeenRays] = useState(false);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"beam" | "millikan">("beam");
  const [particle, setParticle] = useState("e");
  const [volts, setVolts] = useState(1000);
  const [eKv, setEKv] = useState(0);
  const [bMt, setBMt] = useState(0);
  const [drop, setDrop] = useState(0);
  const [dropV, setDropV] = useState(100);
  const [recorded, setRecorded] = useState<number[]>([]);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const mmHg = 10 ** logP;

  useEffect(() => {
    if (stage !== "running" || !round) return;
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / round.runMs));
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(loop);
      else setStage("done");
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage, round]);

  const phase: RoundPhase = !round || !predictions[round.id] ? "choosing" : stage === "idle" ? "ready" : stage === "done" ? "revealed" : "watching";
  const p = stage === "idle" ? 0 : stage === "done" ? 1 : progress;
  const acted = stage !== "idle";
  const done = stage === "done";

  let canNext = false;
  if (step.kind === "observe") canNext = seenRays;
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
    setLogP(Math.log10(760));
    setSeenRays(false);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const benchFit = useMemo(() => (recorded.length >= 3 ? fitUnitCharge(recorded) : null), [recorded]);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "In the laboratory";
  let particlesSub = "What the beam is made of";

  if (step.kind === "observe") {
    const st = tubeState(mmHg);
    see = <DischargeTube state={st} mmHg={mmHg} />;
    seeSub = "A gas discharge tube at 10 000 V";
    particles = <p className="text-sm text-foreground-muted">{st === "rays" ? "Something leaves the cathode, travels in straight lines, and carries enough energy to make the screen glow." : "Pump the gas out and watch."}</p>;
    symbols = <WorkingLines lines={[{ text: `pressure: ${mmHg.toPrecision(2)} mm Hg (1 atm = 760 mm Hg)` }, { text: st === "dark" ? "no discharge" : st === "glow" ? "glow discharge" : "cathode rays", strong: st === "rays" }]} />;
  } else if (round?.id === "same") {
    const shown = RUNS.slice(0, Math.round(p * RUNS.length));
    see = (
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">Cathode</th>
            <th className="py-1 font-normal">Gas</th>
            <th className="py-1 font-normal">e/m measured (C kg⁻¹)</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {shown.map((r) => (
            <tr key={`${r.metal}${r.gas}`} className="border-t border-panel-border">
              <td className="py-1 font-sans">{r.metal}</td>
              <td className="font-sans">{r.gas}</td>
              <td>{sci(r.eOverM, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Six tubes, measured with noise";
    particles = done ? (
      <p className="text-sm">One particle, in every atom: the <strong>electron</strong>.</p>
    ) : (
      <p className="text-sm text-foreground-muted">Do the numbers differ by more than the measurement error?</p>
    );
    symbols = <WorkingLines lines={[{ text: `runs so far: ${shown.length}` }, ...(done ? [{ text: `mean e/m = ${sci(RUN_MEAN, 3)} C kg⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "plates") {
    see = <BeamView beams={[{ key: "e", points: (acted ? PLATES_ON : STRAIGHT).points, colour: "#38bdf8", label: "cathode rays" }]} topPlate={acted ? "+" : null} magnet={false} />;
    seeSub = acted ? `Plates charged: ${E_FIELD / 1000} kV m⁻¹` : "Plates off";
    particles = acted ? <p className="text-sm">Pulled towards + : the particles are <strong>negative</strong>.</p> : <p className="text-sm text-foreground-muted">Positive above, negative below.</p>;
    symbols = <WorkingLines lines={[{ text: "F = qE" }, ...(acted ? [{ text: "q < 0, so F points against E: towards the positive plate", strong: true }] : [])]} />;
  } else if (round?.id === "compare") {
    see = (
      <BeamView
        beams={[
          { key: "e", points: (acted ? PLATES_ON : STRAIGHT).points, colour: "#38bdf8", label: "electron" },
          { key: "h", points: (acted ? H_BEAM : STRAIGHT).points, colour: "#f97316", label: "H⁺ (same speed)" },
        ]}
        topPlate={acted ? "+" : null}
        magnet={false}
      />
    );
    seeSub = "Same plates, same speed";
    particles = acted ? <p className="text-sm">Same force (same size of charge), but the electron is 1836 times lighter, so it is bent 1836 times more.</p> : <p className="text-sm text-foreground-muted">Same charge size. What else matters?</p>;
    symbols = <WorkingLines lines={[{ text: `e/m (electron) = ${sci(Math.abs(chargeToMass(ELECTRON)), 3)} C kg⁻¹` }, ...(acted ? [{ text: `e/m (H⁺) = ${sci(chargeToMass(positiveIon("H")), 3)} C kg⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "millikan") {
    const shown = MILLIKAN.slice(0, Math.round(p * MILLIKAN.length));
    see = (
      <div className="grid w-full grid-cols-[1fr_1.4fr] gap-3">
        <ChargeTable charges={shown} />
        <DropView drift={acted && !done ? 0 : -0.6} label={acted ? "Balancing each drop: qV/d = mg" : "A falling oil drop"} />
      </div>
    );
    seeSub = "Charges worked out from the balancing voltage (with error)";
    particles = <UnitFitPlot charges={done ? MILLIKAN : shown} chosen={done ? MILLIKAN_UNIT : null} />;
    particlesSub = "Is there one unit that fits every drop?";
    symbols = <WorkingLines lines={[{ text: "q = mg d / V   (m from the drop's size and the oil's density)" }, ...(done && MILLIKAN_UNIT ? [{ text: `unit charge = ${sci(MILLIKAN_UNIT, 3)} C`, strong: true }, { text: `m(electron) = e ÷ (e/m) = ${sci(ELEMENTARY_CHARGE / Math.abs(chargeToMass(ELECTRON)), 3)} kg`, muted: true }] : [])]} />;
  } else if (round?.id === "canal") {
    const shown = CANAL.slice(0, Math.round(p * CANAL.length));
    see = (
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">Gas</th>
            <th className="py-1 font-normal">Positive-ray e/m (C kg⁻¹)</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {shown.map((r) => (
            <tr key={r.gas} className="border-t border-panel-border">
              <td className="py-1">{r.gas}</td>
              <td>{sci(r.eOverM, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Canal rays, measured with noise";
    particles = done ? <p className="text-sm">Different for every gas: they are the gas&apos;s own atoms, minus an electron. The lightest, H⁺, is the <strong>proton</strong>.</p> : <p className="text-sm text-foreground-muted">Same for every gas, or not?</p>;
    symbols = <WorkingLines lines={[{ text: "e/m = e ÷ (mass of the ion)" }, ...(done ? [{ text: `H⁺: ${sci(chargeToMass(positiveIon("H")), 3)} C kg⁻¹, the largest`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "beam") {
      const pt = BENCH_PARTICLES.find((x) => x.id === particle)!;
      const E = eKv * 1000;
      const B = bMt / 1000;
      const path = beamPath(pt, { volts, Ey: -E, Bz: -B });
      const balanced = E > 0 && B > 0 && path.screenY !== null && Math.abs(path.screenY) < 0.0005;
      see = <BeamView beams={[{ key: pt.id, points: path.points, colour: pt.charge < 0 ? "#38bdf8" : "#f97316", label: pt.name, hitPlate: path.hitPlate }]} topPlate={E > 0 ? "+" : null} magnet={B > 0} />;
      seeSub = `${pt.name} accelerated through ${volts} V`;
      particles = balanced ? <p className="text-sm text-green-400">Balanced: the electric and magnetic pushes cancel, so the beam runs straight.</p> : <p className="text-sm text-foreground-muted">Turn up E and B until the spot returns to the centre.</p>;
      particlesSub = "Thomson's balance";
      symbols = (
        <WorkingLines
          lines={[
            { text: `speed v = √(2qV/m) = ${sci(speedFromVolts(pt, volts), 2)} m s⁻¹` },
            { text: path.hitPlate ? "the beam hits a plate" : `spot ${((path.screenY ?? 0) * 1000).toFixed(1)} mm from the centre` },
            ...(balanced ? [{ text: `v = E/B = ${sci(E / B, 3)} m s⁻¹;  q/m = v²/2V = ${sci(eOverMFromBalance(E, B, volts), 3)} C kg⁻¹`, strong: true }] : []),
          ]}
        />
      );
    } else {
      const d = BENCH_DROPS[drop];
      const weight = dropMass(d.radiusM) * G;
      const up = (d.n * ELEMENTARY_CHARGE * dropV) / PLATE_GAP;
      const drift = (up - weight) / weight;
      const still = Math.abs(drift) < 0.02;
      see = <DropView drift={drift} label={`Drop ${drop + 1} at ${dropV} V`} />;
      seeSub = "Hold a drop still";
      particles = <UnitFitPlot charges={recorded} chosen={benchFit} />;
      particlesSub = "Your recorded charges";
      symbols = (
        <WorkingLines
          lines={[
            { text: `drop radius ≈ ${(d.radiusM * 1e6).toFixed(2)} µm (from its fall speed)` },
            { text: still ? "held still: qV/d = mg" : drift > 0 ? "rising: lower the voltage" : "falling: raise the voltage", strong: still },
            { text: `charges recorded: ${recorded.map((q) => (q / 1e-19).toFixed(2)).join(", ") || "none"} (× 10⁻¹⁹ C)` },
            ...(benchFit ? [{ text: `unit charge ≈ ${sci(benchFit, 3)} C`, strong: true }] : []),
          ]}
        />
      );
    }
  } else {
    see = (
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">Particle</th>
            <th className="py-1 font-normal">Charge (C)</th>
            <th className="py-1 font-normal">Relative</th>
            <th className="py-1 font-normal">Mass (kg)</th>
            <th className="py-1 font-normal">Mass (u)</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {PARTICLE_TABLE.map((r) => (
            <tr key={r.name} className="border-t border-panel-border">
              <td className="py-1 font-sans">
                {r.name} ({r.symbol})
              </td>
              <td>{r.charge === 0 ? "0" : sci(r.charge, 3)}</td>
              <td>{r.rel}</td>
              <td>{sci(r.massKg, 4)}</td>
              <td>{r.massU.toFixed(5)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "NCERT Table 2.1";
    particles = <BeamView beams={[{ key: "e", points: PLATES_ON.points, colour: "#38bdf8", label: "electrons" }, { key: "h", points: H_BEAM.points, colour: "#f97316", label: "protons (same speed)" }, { key: "n", points: STRAIGHT.points, colour: "#9a9ca3", label: "neutrons" }]} topPlate="+" magnet={false} />;
    particlesSub = "The same plates, three particles";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "electron: −1, 1/1836 u" }, { text: "proton: +1, ≈ 1 u" }, { text: "neutron: 0, ≈ 1 u" }]} /> : <p className="text-sm text-foreground-muted">Reveal the summary.</p>;
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>A sealed glass tube with a metal plate at each end and a high voltage across them. At normal pressure nothing happens. Pump the gas out.</p>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="press" className="text-foreground-muted">
              Pressure
            </label>
            <input
              id="press"
              type="range"
              min={-3}
              max={Math.log10(760)}
              step={0.01}
              value={logP}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLogP(v);
                if (tubeState(10 ** v) === "rays") setSeenRays(true);
              }}
              className="flex-1"
              aria-valuetext={`${(10 ** logP).toPrecision(2)} mm Hg`}
            />
          </div>
          {seenRays && (
            <LevelLines
              levels={{
                see: "At very low pressure the glass at the far end glows green, and the cross casts a sharp shadow.",
                particles: "Something streams from the cathode in straight lines: cathode rays.",
                symbols: "What are they? Fields and measurements will tell: e/m, then e.",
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
          prompt={<p>Cathode rays, canal rays, oil drops and one late arrival. Sum up the particles atoms are built from.</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Sub-atomic particles">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Electron</strong> (Thomson, 1897): negative, in every atom, e/m = 1.76 × 10¹¹ C kg⁻¹; charge e = 1.602 × 10⁻¹⁹ C (Millikan); mass
                9.11 × 10⁻³¹ kg.
              </li>
              <li>
                <strong>Proton</strong>: the H⁺ of canal rays, charge +e, about 1836 times the electron&apos;s mass.
              </li>
              <li>
                <strong>Neutron</strong> (Chadwick, 1932): no charge, slightly heavier than the proton.
              </li>
              <li>Electric charge comes in whole multiples of e.</li>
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
                ["beam", "Beam tube"],
                ["millikan", "Oil drops"],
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
          {benchMode === "beam" ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {BENCH_PARTICLES.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    aria-pressed={particle === pt.id}
                    onClick={() => setParticle(pt.id)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${particle === pt.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {pt.name}
                  </button>
                ))}
              </div>
              {(
                [
                  ["bv", "Accelerating voltage", volts, setVolts, 100, 2000, 10, `${volts} V`],
                  ["be", "Electric field", eKv, setEKv, 0, 20, 0.1, `${eKv.toFixed(1)} kV m⁻¹`],
                  ["bb", "Magnetic field", bMt, setBMt, 0, 1, 0.01, `${bMt.toFixed(2)} mT`],
                ] as const
              ).map(([id, label, value, set, min, max, stepSize, shown]) => (
                <div key={id} className="flex items-center gap-2">
                  <label htmlFor={id} className="w-36 text-foreground-muted">
                    {label}
                  </label>
                  <input id={id} type="range" min={min} max={max} step={stepSize} value={value} onChange={(e) => set(Number(e.target.value))} className="flex-1" />
                  <span className="w-20 text-right font-mono text-xs">{shown}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {BENCH_DROPS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={drop === i}
                    onClick={() => setDrop(i)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${drop === i ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    Drop {i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="dv" className="w-24 text-foreground-muted">
                  Plate voltage
                </label>
                <input id="dv" type="range" min={0} max={3000} step={1} value={dropV} onChange={(e) => setDropV(Number(e.target.value))} className="flex-1" />
                <span className="w-14 text-right font-mono text-xs">{dropV} V</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const d = BENCH_DROPS[drop];
                  const weight = dropMass(d.radiusM) * G;
                  const drift = ((d.n * ELEMENTARY_CHARGE * dropV) / PLATE_GAP - weight) / weight;
                  if (Math.abs(drift) < 0.02) {
                    setRecorded((r) => [...r, measuredCharge(d, seededRng(700 + r.length))]);
                    pulse();
                  }
                }}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground"
              >
                Record this drop&apos;s charge
              </button>
              <p className="text-xs text-foreground-muted">Only a drop held still can be recorded. Each recording carries a little measurement error.</p>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.1" }]}
      title="Finding the particles"
      chips={[{ label: "Syllabus · Unit 2: “Discovery of Sub-atomic Particles”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the particles do" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The numbers" }}
      pulseKey={pulseKey}
    />
  );
}
