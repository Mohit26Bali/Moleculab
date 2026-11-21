"use client";

import { useEffect, useMemo, useState } from "react";
import { ELECTRON_MASS } from "@/chem-engine/structure/constants";
import { seededRng } from "@/chem-engine/structure/noise";
import { deBroglie, diffractionPeakDeg, doubleSlitIntensity, electronWavelength, findPeakAngle, minSpeedSpread, packetWidth, sampleArrivals, wavePacket } from "@/chem-engine/structure/waves";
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
  ANGLES,
  BALL_LAMBDA,
  CHECK_QUESTIONS,
  DG_VOLTS,
  DV_PINNED,
  ELECTRON_LAMBDA,
  FAST_VOLTS,
  GOLF_DX,
  LAMBDA_54_A,
  LAMBDA_100_A,
  LESSON_STEPS,
  MEASURED_LAMBDA_A,
  ORBIT_SPEED,
  PEAK_54,
  PEAK_100,
  PREDICT_54,
  PREDICT_100,
  PRESETS,
  SCAN_54,
  SCAN_100,
  ballCounts,
  dgScan,
} from "./lessonScript";
import { CountsPlot, CrystalRays, DGApparatus, LogLengths, MomentumMix, OrbitWave, PacketPlot, SlitScreen, SpeedBars } from "./Scenes";

type Stage = "idle" | "running" | "done";
const XS = Array.from({ length: 401 }, (_, i) => -40 + i * 0.2);
const K0 = 3;

/** Lesson 2.5 — Matter waves and uncertainty. */
export function WavesLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [scanned, setScanned] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"wavelength" | "packet" | "slits" | "dg">("wavelength");
  const [preset, setPreset] = useState("electron");
  const [spread, setSpread] = useState(0.15);
  const [arrivals, setArrivals] = useState(200);
  const [benchVolts, setBenchVolts] = useState(54);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

  // The observe step: the detector swings through 90° one degree at a time.
  useEffect(() => {
    if (!scanning) return;
    const t = setInterval(() => {
      setScanned((s) => {
        if (s >= ANGLES.length) {
          setScanning(false);
          return s;
        }
        return s + 1;
      });
    }, 35);
    return () => clearInterval(t);
  }, [scanning]);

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
  const scanDone = scanned >= ANGLES.length;

  let canNext = false;
  if (step.kind === "observe") canNext = scanDone;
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
    setScanned(0);
    setScanning(false);
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const benchScan = useMemo(() => dgScan(benchVolts, 4000 + benchVolts), [benchVolts]);
  const slitHits = useMemo(() => sampleArrivals(3000, seededRng(1961), (u) => doubleSlitIntensity(u * 0.35, 1, 10, 1.5)), []);

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "In the laboratory";
  let particlesSub = "The electron as a wave";

  if (step.kind === "observe") {
    const shown = SCAN_54.slice(0, scanned);
    const angle = scanDone ? PEAK_54 : shown.length ? shown[shown.length - 1][0] : 0;
    see = (
      <div className="flex w-full flex-col items-center gap-1">
        <DGApparatus angleDeg={angle} volts={DG_VOLTS} />
        <CountsPlot readings={shown} smooth={ballCounts} peakDeg={scanDone ? PEAK_54 : undefined} predictedDeg={scanDone ? PREDICT_54 : undefined} />
      </div>
    );
    seeSub = "Davisson and Germer, 1927";
    particles = <CrystalRays angleDeg={scanDone ? PEAK_54 : 30} constructive={scanDone} />;
    particlesSub = "Why a peak means waves";
    symbols = (
      <WorkingLines
        lines={
          scanDone
            ? [
                { text: `peak at θ = ${PEAK_54}°: λ = d sin θ = 2.15 × sin ${PEAK_54}° = ${MEASURED_LAMBDA_A.toFixed(2)} Å (measured)` },
                { text: `de Broglie: λ = h/√(2meV) = ${LAMBDA_54_A.toFixed(2)} Å for ${DG_VOLTS} V electrons`, strong: true },
                { text: "Electrons diffract like waves, with exactly the wavelength de Broglie predicted.", muted: true },
              ]
            : [{ text: `${shown.length} of ${ANGLES.length} angles measured` }]
        }
      />
    );
  } else if (round?.id === "ball") {
    see = acted ? (
      <LogLengths
        items={[
          { label: "ball's λ", metres: BALL_LAMBDA, colour: "#f97316" },
          { label: "proton", metres: 1.7e-15, colour: "#9a9ca3" },
          { label: "electron's λ", metres: ELECTRON_LAMBDA, colour: "#38bdf8" },
          { label: "atom", metres: 1e-10, colour: "#9a9ca3" },
          { label: "the ball", metres: 0.07, colour: "#9a9ca3" },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Which has a wavelength you could ever detect?</p>
    );
    seeSub = "Wavelengths against sizes";
    particles = done ? <OrbitWave /> : <p className="text-sm text-foreground-muted">λ = h/mv</p>;
    symbols = <WorkingLines lines={acted ? [{ text: `ball: λ = ${sci(BALL_LAMBDA, 3)} m` }, { text: `electron: λ = ${sci(ELECTRON_LAMBDA, 2)} m = ${(ELECTRON_LAMBDA * 1e12).toFixed(0)} pm`, strong: true }] : [{ text: "λ = h/mv" }]} />;
  } else if (round?.id === "faster") {
    const shown = SCAN_100.slice(0, Math.round(p * SCAN_100.length));
    see = (
      <CountsPlot
        readings={acted ? shown : SCAN_54}
        peakDeg={done ? PEAK_100 : acted ? undefined : PEAK_54}
        predictedDeg={done ? PREDICT_100 : undefined}
      />
    );
    seeSub = acted ? `Scanning at ${FAST_VOLTS} V` : `The ${DG_VOLTS} V scan`;
    particles = <CrystalRays angleDeg={done ? PEAK_100 : PEAK_54} constructive />;
    symbols = (
      <WorkingLines
        lines={[
          { text: `${DG_VOLTS} V: λ = ${LAMBDA_54_A.toFixed(2)} Å, peak ${PREDICT_54!.toFixed(0)}°` },
          ...(done ? [{ text: `${FAST_VOLTS} V: λ = ${LAMBDA_100_A.toFixed(2)} Å, peak ${PREDICT_100!.toFixed(0)}° (measured ${PEAK_100}°)`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "packet") {
    const sk = 0.04 + p * 0.5;
    const pk = wavePacket(XS, K0, sk, 121);
    const w = packetWidth(XS, pk.envelope);
    see = <PacketPlot xs={XS} wave={pk.wave} envelope={pk.envelope} label={`The sum of the waves: width Δx ≈ ${w.toFixed(1)}`} />;
    seeSub = "Adding waves of slightly different wavelength";
    particles = <MomentumMix k0={K0} spreadK={sk} />;
    particlesSub = "The mix of momenta in the packet";
    symbols = (
      <WorkingLines
        lines={[
          { text: `spread of wavenumbers Δk ≈ ${(sk / Math.SQRT2).toFixed(2)};  width Δx ≈ ${w.toFixed(2)}` },
          { text: `Δx · Δk ≈ ${((w * sk) / Math.SQRT2).toFixed(2)} (it stays at ½, whatever the spread)`, strong: done },
          ...(done ? [{ text: "p = hk/2π, so Δx · Δp ≥ h/4π", strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "pin") {
    see = acted ? (
      <SpeedBars
        bars={[
          { label: "electron's orbital speed", value: ORBIT_SPEED, colour: "#9a9ca3" },
          { label: "least uncertainty in speed", value: DV_PINNED, colour: "#f97316" },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Δx = 10⁻¹¹ m. How big is Δv?</p>
    );
    seeSub = "Speeds compared";
    particles = acted ? <PacketPlot xs={XS} {...wavePacket(XS, K0, 0.6, 121)} label="A tightly located electron: many momenta mixed in" /> : <p className="text-sm text-foreground-muted">A narrow packet needs a wide spread of momenta.</p>;
    symbols = <WorkingLines lines={[{ text: "Δv ≥ h / (4π m Δx)" }, ...(acted ? [{ text: `= ${sci(DV_PINNED, 2)} m s⁻¹ > ${sci(ORBIT_SPEED, 2)} m s⁻¹`, strong: true }] : [])]} />;
  } else if (round?.id === "golf") {
    see = acted ? (
      <LogLengths
        items={[
          { label: "golf ball's Δx", metres: GOLF_DX, colour: "#f97316" },
          { label: "proton", metres: 1.7e-15, colour: "#9a9ca3" },
          { label: "atom", metres: 1e-10, colour: "#9a9ca3" },
          { label: "golf ball", metres: 0.043, colour: "#9a9ca3" },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">m = 0.040 kg, Δv = 0.9 m s⁻¹</p>
    );
    particles = <p className="text-sm text-foreground-muted">{acted ? "For heavy objects the limit is real but undetectable." : ""}</p>;
    symbols = <WorkingLines lines={[{ text: "Δv = 0.02 × 45 = 0.9 m s⁻¹" }, ...(acted ? [{ text: `Δx ≥ h/(4π × 0.040 × 0.9) = ${sci(GOLF_DX, 2)} m`, strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "wavelength") {
      const pr = PRESETS.find((x) => x.id === preset)!;
      const l = deBroglie(pr.mass, pr.speed);
      see = (
        <LogLengths
          items={[
            { label: "its wavelength", metres: l, colour: "#38bdf8" },
            { label: pr.sizeLabel, metres: pr.size, colour: "#9a9ca3" },
          ]}
        />
      );
      seeSub = pr.label;
      particles = <p className="text-sm">{l > pr.size / 100 ? "Comparable with the things it meets: it will show wave behaviour." : "Far smaller than anything it meets: it behaves like a particle."}</p>;
      particlesSub = "Wave or particle?";
      symbols = <WorkingLines lines={[{ text: `λ = h/mv = 6.626 × 10⁻³⁴ / (${sci(pr.mass, 3)} × ${sci(pr.speed, 2)})` }, { text: `= ${sci(l, 3)} m`, strong: true }, { text: `Δv for Δx = its own wavelength: ${sci(minSpeedSpread(pr.mass, l), 2)} m s⁻¹`, muted: true }]} />;
    } else if (benchMode === "packet") {
      const pk = wavePacket(XS, K0, spread, 121);
      const w = packetWidth(XS, pk.envelope);
      see = <PacketPlot xs={XS} wave={pk.wave} envelope={pk.envelope} label={`Δx ≈ ${w.toFixed(2)}`} />;
      seeSub = "Your wave packet";
      particles = <MomentumMix k0={K0} spreadK={spread} />;
      particlesSub = "Its momenta";
      symbols = <WorkingLines lines={[{ text: `Δx ≈ ${w.toFixed(2)};  Δk ≈ ${(spread / Math.SQRT2).toFixed(3)}` }, { text: `Δx · Δk ≈ ${((w * spread) / Math.SQRT2).toFixed(2)}`, strong: true }]} />;
    } else if (benchMode === "slits") {
      see = <SlitScreen hits={slitHits.slice(0, arrivals)} label={`${arrivals} electrons, sent one at a time`} />;
      seeSub = "Electrons through two slits";
      particles = <p className="text-sm">{arrivals < 60 ? "Each electron lands at a single spot, like a particle." : "Bands build up: each electron passed through both slits as a wave."}</p>;
      particlesSub = "Particle and wave";
      symbols = <WorkingLines lines={[{ text: "Each arrival is one dot (particle); the pattern of many is interference (wave)." }, { text: "The wave tells you where an electron is likely to land.", strong: true }]} />;
    } else {
      const peak = findPeakAngle(benchScan);
      const pred = diffractionPeakDeg(electronWavelength(benchVolts) * 1e10);
      see = <CountsPlot readings={benchScan} smooth={ballCounts} predictedDeg={pred} peakDeg={pred === null ? undefined : peak} />;
      seeSub = `Davisson–Germer at ${benchVolts} V`;
      particles = <CrystalRays angleDeg={pred ?? 80} constructive={pred !== null} />;
      symbols = (
        <WorkingLines
          lines={[
            { text: `λ = h/√(2meV) = ${(electronWavelength(benchVolts) * 1e10).toFixed(3)} Å` },
            { text: pred === null ? "λ > d: no angle satisfies d sin θ = λ, so there is no peak" : `predicted peak: sin θ = λ/2.15 → ${pred.toFixed(1)}°; measured ≈ ${peak}°`, strong: true },
          ]}
        />
      );
    }
  } else {
    see = <CountsPlot readings={SCAN_54} smooth={ballCounts} peakDeg={PEAK_54} predictedDeg={PREDICT_54} />;
    seeSub = "Electrons diffract";
    particles = <PacketPlot xs={XS} {...wavePacket(XS, K0, 0.25, 121)} label="A particle is a packet of waves" />;
    particlesSub = "Position and momentum share a limit";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "λ = h/mv = h/p  (de Broglie, 1924)", strong: true }, { text: "Δx · Δp ≥ h/4π  (Heisenberg, 1927)", strong: true }, { text: `e.g. an electron in an atom: ${sci(ELECTRON_MASS, 2)} kg; Δx = 10⁻¹¹ m → Δv ≥ ${sci(DV_PINNED, 2)} m s⁻¹`, muted: true }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the summary to see the two relations.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            In 1924 de Broglie suggested that if light waves behave like particles, particles might behave like waves. Davisson and Germer fired electrons at a
            nickel crystal and counted how many bounced off at each angle.
          </p>
          <p className="text-xs text-foreground-muted">If electrons were tiny balls, the count would fall smoothly as the detector swings round (the dashed curve).</p>
          <button
            type="button"
            disabled={scanning || scanDone}
            onClick={() => {
              setScanning(true);
              pulse();
            }}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-40"
          >
            {scanDone ? "Scan complete" : scanning ? "Scanning…" : "Swing the detector from 1° to 90°"}
          </button>
          {scanDone && (
            <LevelLines
              levels={{
                see: `A strong peak at about ${PEAK_54}° that tiny balls could never make.`,
                particles: "Waves scattered by neighbouring rows of atoms add up only where their paths differ by a whole wavelength: diffraction.",
                symbols: `The peak gives λ = ${MEASURED_LAMBDA_A.toFixed(2)} Å; de Broglie's λ = h/mv gives ${LAMBDA_54_A.toFixed(2)} Å.`,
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
          prompt={<p>Electrons diffract, and a packet can&apos;t be narrow in both position and momentum. Put both ideas into equations, and say what they mean for Bohr&apos;s orbits.</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Matter waves">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Every moving particle has a wavelength <strong>λ = h/mv</strong>. It matters only for very light particles such as electrons.
              </li>
              <li>
                <strong>Δx · Δp ≥ h/4π</strong>: position and momentum can&apos;t both be known exactly. This comes from the wave nature itself.
              </li>
              <li>So an electron in an atom has no definite path. The quantum model describes where it is likely to be: orbitals (lesson 2.6).</li>
            </ul>
          </Principle>
          <p className="text-xs text-foreground-muted">
            Historical note: Heisenberg first argued this with a thought experiment, a &ldquo;microscope&rdquo; whose light kicks the electron it looks at. The
            principle is deeper than that: it holds even when nothing disturbs the electron, as the wave packet shows.
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["wavelength", "de Broglie wavelength"],
                ["packet", "Wave packet"],
                ["slits", "Double slit"],
                ["dg", "Davisson–Germer"],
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
          {benchMode === "wavelength" && (
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  aria-pressed={preset === pr.id}
                  onClick={() => setPreset(pr.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs ${preset === pr.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          )}
          {benchMode === "packet" && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="spread" className="text-foreground-muted">
                Spread of wavelengths
              </label>
              <input id="spread" type="range" min={0.03} max={0.8} step={0.01} value={spread} onChange={(e) => setSpread(Number(e.target.value))} className="flex-1" />
            </div>
          )}
          {benchMode === "slits" && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="arr" className="text-foreground-muted">
                Electrons sent
              </label>
              <input id="arr" type="range" min={1} max={3000} step={1} value={arrivals} onChange={(e) => setArrivals(Number(e.target.value))} className="flex-1" />
              <span className="w-12 text-right font-mono text-xs">{arrivals}</span>
            </div>
          )}
          {benchMode === "dg" && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="dgv" className="text-foreground-muted">
                Accelerating voltage
              </label>
              <input id="dgv" type="range" min={10} max={300} step={1} value={benchVolts} onChange={(e) => setBenchVolts(Number(e.target.value))} className="flex-1" />
              <span className="w-12 text-right font-mono text-xs">{benchVolts} V</span>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.5" }]}
      title="Matter waves and uncertainty"
      chips={[{ label: "Syllabus · Unit 2: “Towards Quantum Mechanical Model of the Atom”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the electron does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The equations" }}
      pulseKey={pulseKey}
    />
  );
}
