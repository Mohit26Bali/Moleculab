"use client";

import { useEffect, useState } from "react";
import { METALS, metal } from "@/chem-data/workFunctions";
import { EV, PLANCK } from "@/chem-engine/structure/constants";
import { emRegion, frequencyFromNm, molarPhotonEnergyKJ, photonEnergyJ, wavenumberFromNm } from "@/chem-engine/structure/light";
import { seededRng } from "@/chem-engine/structure/noise";
import { fitPlanckConstant, measureStoppingPotential, photocurrent, stoppingPotential, thresholdNm, wienPeakNm } from "@/chem-engine/structure/photo";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { sci } from "@/lib/formatScientific";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { CHECK_QUESTIONS, ENERGY_MARKERS, H_MEAN, LAB_COLOURS, LAB_FITS, LAB_POINTS, LESSON_STEPS, POTASSIUM, RED_NM, ROD_T, UV_NM, VIOLET_NM, ev } from "./lessonScript";
import { BlackBodyChart, EmBar, GlowingRod, IVPlot, PhotoTube, PhotonEnergyScale, V0Plot, WaveView, lightColour, type V0Point } from "./Scenes";

type Stage = "idle" | "running" | "done";

function lengthText(nm: number): string {
  if (nm < 1) return `${(nm * 1000).toPrecision(3)} pm`;
  if (nm < 1000) return `${nm.toPrecision(3)} nm`;
  if (nm < 1e6) return `${(nm / 1000).toPrecision(3)} µm`;
  if (nm < 1e9) return `${(nm / 1e6).toPrecision(3)} mm`;
  return `${(nm / 1e9).toPrecision(3)} m`;
}

/** Horizontal energy bars (eV), each with its own colour. */
function EnergyBars({ bars, max }: { bars: { label: string; ev: number; colour: string }[]; max: number }) {
  return (
    <div className="w-full space-y-1.5 text-xs">
      {bars.map((b) => (
        <div key={b.label} className="flex items-center gap-2">
          <span className="w-36 shrink-0 text-right">{b.label}</span>
          <div className="h-4 flex-1 rounded bg-background/60">
            <div className="h-4 rounded" style={{ width: `${Math.min(100, (b.ev / max) * 100)}%`, background: b.colour }} />
          </div>
          <span className="w-16 font-mono">{b.ev.toFixed(2)} eV</span>
        </div>
      ))}
    </div>
  );
}

/** Lesson 2.3 — Light: waves and packets. */
export function LightLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [lg, setLg] = useState(Math.log10(550));
  const [visited, setVisited] = useState<Set<string>>(new Set(["visible"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"lab" | "converter">("lab");
  const [labMetal, setLabMetal] = useState("Na");
  const [labNm, setLabNm] = useState(300);
  const [labI, setLabI] = useState(1);
  const [labV, setLabV] = useState(0);
  const [records, setRecords] = useState<V0Point[]>([]);
  const [convNm, setConvNm] = useState("580");

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const nm = 10 ** lg;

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
  if (step.kind === "observe") canNext = visited.size >= 4;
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
    setLg(Math.log10(550));
    setVisited(new Set(["visible"]));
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
  let seeSub = "Light as a wave";
  let particlesSub = "Light as photons";

  if (step.kind === "observe") {
    see = (
      <div className="flex w-full flex-col items-center gap-2">
        <EmBar nm={nm} />
        <WaveView nm={nm} label={`${emRegion(nm)}: λ = ${lengthText(nm)}`} />
      </div>
    );
    seeSub = "The electromagnetic spectrum";
    particles = <PhotonEnergyScale ev={ev(nm)} markers={ENERGY_MARKERS} />;
    particlesSub = "The energy of one photon";
    symbols = (
      <WorkingLines
        lines={[
          { text: `λ = ${lengthText(nm)}` },
          { text: `ν = c/λ = ${sci(frequencyFromNm(nm), 2)} Hz` },
          { text: `ṽ = 1/λ = ${sci(wavenumberFromNm(nm), 2)} cm⁻¹` },
          { text: `E = hν = ${sci(photonEnergyJ(nm), 2)} J (${ev(nm).toPrecision(3)} eV) per photon`, strong: true },
          { text: `per mole of photons: ${sci(molarPhotonEnergyKJ(nm), 2)} kJ mol⁻¹`, muted: true },
        ]}
      />
    );
  } else if (round?.id === "race") {
    see = (
      <div className="flex w-full flex-col gap-1">
        <WaveView nm={RED_NM} moving={acted} label={`red, ${RED_NM} nm`} />
        <WaveView nm={VIOLET_NM} moving={acted} label={`violet, ${VIOLET_NM} nm`} />
        {acted && <p className="text-center text-xs text-green-400">Same speed: c ≈ 3.00 × 10⁸ m s⁻¹ for both</p>}
      </div>
    );
    seeSub = "Two waves in a vacuum";
    particles = done ? (
      <EnergyBars
        max={ev(VIOLET_NM) * 1.1}
        bars={[
          { label: `red: ${sci(frequencyFromNm(RED_NM), 2)} Hz`, ev: ev(RED_NM), colour: lightColour(RED_NM) },
          { label: `violet: ${sci(frequencyFromNm(VIOLET_NM), 2)} Hz`, ev: ev(VIOLET_NM), colour: lightColour(VIOLET_NM) },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Which wave has more crests passing each second?</p>
    );
    particlesSub = "Frequency and photon energy";
    symbols = <WorkingLines lines={[{ text: "c = νλ" }, ...(acted ? [{ text: `ν(red) = ${sci(frequencyFromNm(RED_NM), 2)} Hz;  ν(violet) = ${sci(frequencyFromNm(VIOLET_NM), 2)} Hz`, strong: true }] : [])]} />;
  } else if (round?.id === "glow") {
    const T = Math.round(300 + p * (ROD_T - 300));
    see = <GlowingRod T={T} />;
    seeSub = "An iron rod being heated";
    particles = <BlackBodyChart temps={[T]} showClassical={done} />;
    particlesSub = "What it gives out, at every wavelength";
    symbols = (
      <WorkingLines
        lines={[
          { text: `T = ${T} K: peak at λ_max = 2.898 × 10⁻³ / T = ${(wienPeakNm(T) / 1000).toFixed(2)} µm` },
          ...(done ? [{ text: "the peak is in the infrared; only the short-wavelength tail is visible", strong: true }, { text: "classical theory: brightness → ∞ at short λ. Planck: E = hν packets.", muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "redUv") {
    const W = POTASSIUM.workFunctionEv;
    see = (
      <div className="grid grid-cols-2 gap-2">
        <PhotoTube nm={RED_NM} plateColour={POTASSIUM.look} rate={acted ? photocurrent(RED_NM, W, 3, 0) : 0} keFraction={1} label="Very bright red on potassium" />
        <PhotoTube nm={UV_NM} plateColour={POTASSIUM.look} rate={acted ? photocurrent(UV_NM, W, 1, 0) : 0} keFraction={1} label="Dim UV on potassium" />
      </div>
    );
    seeSub = "Two photocells";
    particles = acted ? (
      <EnergyBars
        max={ev(UV_NM) * 1.1}
        bars={[
          { label: "red photon", ev: ev(RED_NM), colour: lightColour(RED_NM) },
          { label: "needed to free an electron", ev: W, colour: "#6c6f76" },
          { label: "UV photon", ev: ev(UV_NM), colour: lightColour(UV_NM) },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">More light, or more energetic light?</p>
    );
    particlesSub = "One photon, one electron";
    symbols = <WorkingLines lines={acted ? [{ text: `E(red) = ${ev(RED_NM).toFixed(2)} eV < W(K) = ${W} eV: no electrons` }, { text: `E(UV) = ${ev(UV_NM).toFixed(2)} eV > W: electrons`, strong: true }, { text: `threshold: λ < ${thresholdNm(W).toFixed(0)} nm for potassium`, muted: true }] : [{ text: "E = hν: does brightness change it?" }]} />;
  } else if (round?.id === "brighter") {
    const W = POTASSIUM.workFunctionEv;
    const v0 = stoppingPotential(UV_NM, W)!;
    see = <PhotoTube nm={UV_NM} plateColour={POTASSIUM.look} rate={acted ? 2 : 1} keFraction={1} label={acted ? "UV, twice as bright" : "UV on potassium"} />;
    particles = (
      <IVPlot
        curves={[
          { label: "UV", colour: "#a78bfa", at: (v) => photocurrent(UV_NM, W, 1, v) },
          ...(acted ? [{ label: "UV, twice as bright", colour: "#38bdf8", at: (v: number) => photocurrent(UV_NM, W, 2, v) }] : []),
        ]}
      />
    );
    particlesSub = "Current against collector voltage";
    symbols = <WorkingLines lines={[{ text: `stopping potential V₀ = ${v0.toFixed(2)} V` }, ...(done ? [{ text: "current ×2; V₀ unchanged, so KE_max = eV₀ unchanged", strong: true }] : [])]} />;
  } else if (round?.id === "v0") {
    const shown = LAB_POINTS.slice(0, Math.round(p * LAB_POINTS.length));
    see = <V0Plot points={shown} fits={done ? LAB_FITS : []} colours={LAB_COLOURS} />;
    seeSub = "V₀ against frequency";
    particles = (
      <EnergyBars
        max={ev(150) * 1.05}
        bars={LAB_FITS.map((f) => ({ label: `${metal(f.series).name}: W = ${metal(f.series).workFunctionEv} eV`, ev: metal(f.series).workFunctionEv, colour: LAB_COLOURS[f.series] }))}
      />
    );
    particlesSub = "Work functions: what each photon must pay first";
    symbols = (
      <WorkingLines
        lines={[
          { text: "hν = W + KE_max;  KE_max = eV₀" },
          ...(done
            ? [
                ...LAB_FITS.map((f) => ({ text: `${f.series}: slope → h = ${sci(f.h, 2)} J s; intercept → W = ${f.workEv.toFixed(2)} eV` })),
                { text: `mean h = ${sci(H_MEAN, 2)} J s (accepted ${sci(PLANCK, 3)})`, strong: true },
              ]
            : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    if (benchMode === "lab") {
      const m = metal(labMetal);
      const I = photocurrent(labNm, m.workFunctionEv, labI, labV);
      const above = stoppingPotential(labNm, m.workFunctionEv) !== null;
      const mine = records.filter((r) => r.series === labMetal);
      const fit = new Set(mine.map((r) => r.hz)).size >= 3 ? fitPlanckConstant(mine) : null;
      see = (
        <div className="flex w-full flex-col items-center gap-1">
          <PhotoTube nm={labNm} plateColour={m.look} rate={labI > 0 && above ? labI * Math.max(0.15, I / labI) : 0} keFraction={above && labI > 0 ? (I > 0 ? (labV >= 0 ? 1 : 0.6) : 0.35) : 0} label={`${m.name}, ${labNm} nm`} />
          <p className="font-mono text-sm">current: {(I * 10).toFixed(2)} µA</p>
        </div>
      );
      seeSub = "Your photocell";
      particles = <V0Plot points={mine} fits={fit ? [{ series: labMetal, slopeVperHz: fit.h / EV, interceptV: -fit.workEv }] : []} colours={{ [labMetal]: "#38bdf8" }} />;
      particlesSub = "Your measurements";
      symbols = (
        <WorkingLines
          lines={[
            { text: `photon: ${ev(labNm).toFixed(2)} eV (${sci(frequencyFromNm(labNm), 2)} Hz)` },
            { text: `${m.name}'s work function: ${m.workFunctionEv} eV${above ? "" : " → below threshold: no electrons at any brightness"}` },
            { text: `recorded V₀ points: ${mine.length}` },
            ...(fit ? [{ text: `fit: h = ${sci(fit.h, 2)} J s; W = ${fit.workEv.toFixed(2)} eV; threshold ${sci(fit.thresholdHz, 2)} Hz`, strong: true }] : [{ text: "record at least three frequencies to fit a line", muted: true }]),
          ]}
        />
      );
    } else {
      const x = Number(convNm);
      const ok = x > 0;
      see = ok ? (
        <div className="flex w-full flex-col items-center gap-2">
          <EmBar nm={x} />
          <WaveView nm={x} label={emRegion(x)} />
        </div>
      ) : (
        <p className="text-red-400">Enter a wavelength above zero.</p>
      );
      seeSub = "Where it sits";
      particles = ok ? <PhotonEnergyScale ev={ev(x)} markers={ENERGY_MARKERS} /> : null;
      symbols = ok ? (
        <WorkingLines
          lines={[
            { text: `λ = ${lengthText(x)} (${emRegion(x)})` },
            { text: `ν = ${sci(frequencyFromNm(x), 3)} Hz` },
            { text: `ṽ = ${sci(wavenumberFromNm(x), 3)} cm⁻¹` },
            { text: `E = ${sci(photonEnergyJ(x), 3)} J = ${ev(x).toPrecision(4)} eV per photon`, strong: true },
            { text: `${sci(molarPhotonEnergyKJ(x), 3)} kJ per mole of photons` },
          ]}
        />
      ) : null;
    }
  } else {
    see = <V0Plot points={LAB_POINTS} fits={LAB_FITS} colours={LAB_COLOURS} />;
    seeSub = "The photoelectric effect";
    particles = <BlackBodyChart temps={[1000, 1500, 2000]} showClassical={false} />;
    particlesSub = "Black bodies at 1000, 1500, 2000 K";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines
          lines={[
            { text: "c = νλ;  ṽ = 1/λ" },
            { text: "E = hν = hc/λ  (h = 6.626 × 10⁻³⁴ J s)", strong: true },
            { text: "hν = W + KE_max;  KE_max = eV₀;  ν₀ = W/h" },
            { text: "λ_max T = 2.898 × 10⁻³ m K (Wien)", muted: true },
          ]}
        />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the summary to see the equations.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Light is one member of a family: electromagnetic waves, from γ rays to radio. Slide along the family and watch what changes, and what doesn&apos;t.</p>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="lam" className="text-foreground-muted">
              Wavelength
            </label>
            <input
              id="lam"
              type="range"
              min={-3}
              max={11}
              step={0.01}
              value={lg}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLg(v);
                setVisited((s) => (s.has(emRegion(10 ** v)) ? s : new Set(s).add(emRegion(10 ** v))));
              }}
              className="flex-1"
              aria-valuetext={`${lengthText(10 ** lg)}, ${emRegion(10 ** lg)}`}
            />
          </div>
          <p className="text-xs text-foreground-muted">Regions visited: {[...visited].join(", ")} ({visited.size} of 7; visit at least 4)</p>
          {visited.size >= 4 && (
            <LevelLines
              levels={{
                see: "Only a thin slice, 380 to 750 nm, is visible. The rest is the same kind of wave, too long or too short for our eyes.",
                particles: "Each photon's energy grows as the wavelength shrinks: radio photons are harmless, X-ray photons can knock electrons out of atoms.",
                symbols: "All travel at c = νλ, about 3.00 × 10⁸ m s⁻¹, so a shorter λ means a higher ν. E = hν.",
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
          prompt={<p>Light spread through a prism like a wave, yet it knocked out electrons one packet at a time. Write down the rules that cover both.</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Dual behaviour of light">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                As a wave: <strong>c = νλ</strong> (interference, diffraction, colour).
              </li>
              <li>
                As particles: energy comes in photons of <strong>E = hν</strong> (Planck, 1900; Einstein, 1905).
              </li>
              <li>
                Photoelectric effect: <strong>hν = W + KE_max</strong>. No electrons below the threshold frequency ν₀ = W/h, however bright; brightness sets how
                many, frequency sets how fast.
              </li>
              <li>A hot body glows with a spectrum whose peak shifts to shorter λ as it heats; Planck&apos;s packets explain its shape.</li>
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
                ["lab", "Photoelectric lab"],
                ["converter", "Light converter"],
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
          {benchMode === "lab" ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {METALS.map((m) => (
                  <button
                    key={m.symbol}
                    type="button"
                    aria-pressed={labMetal === m.symbol}
                    onClick={() => setLabMetal(m.symbol)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${labMetal === m.symbol ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
              {(
                [
                  ["lab-nm", "Wavelength", labNm, setLabNm, 100, 800, 1, `${labNm} nm`],
                  ["lab-i", "Brightness", labI, setLabI, 0, 3, 0.5, `×${labI}`],
                  ["lab-v", "Collector voltage", labV, setLabV, -8, 3, 0.05, `${labV.toFixed(2)} V`],
                ] as const
              ).map(([id, label, value, set, min, max, stepSize, shown]) => (
                <div key={id} className="flex items-center gap-2">
                  <label htmlFor={id} className="w-32 text-foreground-muted">
                    {label}
                  </label>
                  <input id={id} type="range" min={min} max={max} step={stepSize} value={value} onChange={(e) => set(Number(e.target.value))} className="flex-1" />
                  <span className="w-16 text-right font-mono text-xs">{shown}</span>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const v = measureStoppingPotential(labNm, metal(labMetal).workFunctionEv, seededRng(500 + records.length));
                    if (v !== null) setRecords((r) => [...r, { series: labMetal, hz: frequencyFromNm(labNm), volts: v }]);
                    pulse();
                  }}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground"
                >
                  Find and record V₀
                </button>
                <button type="button" onClick={() => setRecords((r) => r.filter((x) => x.series !== labMetal))} className="rounded-lg border border-panel-border px-3 py-1.5 text-sm hover:border-accent">
                  Clear this metal
                </button>
              </div>
              <p className="text-xs text-foreground-muted">Recording V₀ lowers the collector voltage until the current just stops, as you could by hand with the slider. Each reading has a little measurement error.</p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="conv" className="text-foreground-muted">
                Wavelength (nm)
              </label>
              <input id="conv" type="number" min={0} step="any" value={convNm} onChange={(e) => setConvNm(e.target.value)} className="w-32 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.3" }]}
      title="Light: waves and packets"
      chips={[{ label: "Syllabus · Unit 2: “Developments Leading to the Bohr's Model”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the light does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The equations" }}
      pulseKey={pulseKey}
    />
  );
}
