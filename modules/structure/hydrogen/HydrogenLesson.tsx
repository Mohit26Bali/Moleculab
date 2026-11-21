"use client";

import { useEffect, useMemo, useState } from "react";
import { MERCURY_EXCITATION_EV, currentMinima, franckHertzReadings, seriesLimitNm, seriesLines, transition } from "@/chem-engine/structure/bohr";
import { EV } from "@/chem-engine/structure/constants";
import { seededRng } from "@/chem-engine/structure/noise";
import { FLAME_TESTS } from "@/chem-data/flameTests";
import { EnergyLadder } from "@/components/chem/EnergyLadder";
import { SpectrumStrip, type SpectrumLine } from "@/components/chem/SpectrumStrip";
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
  BALMER,
  BALMER_LIMIT,
  CHECK_QUESTIONS,
  COLD_ABSORPTION,
  HE_32,
  HE_R1,
  H_ALPHA,
  H_BETA,
  ION_1,
  ION_2,
  LESSON_STEPS,
  LYMAN,
  LYMAN_ALPHA,
  LYMAN_LIMIT,
  MERCURY_IONISATION_EV,
  MERCURY_LEVELS,
  MERCURY_UV_NM,
  PASCHEN,
  PHOTON_NOTE,
  SOURCES,
  arrowFor,
  hydrogenLevels,
  type Source,
} from "./lessonScript";
import { BohrOrbits, FlameSee, FranckHertzPlot, PrismBench, RutherfordAtom, SeriesTable } from "./Scenes";

type Stage = "idle" | "running" | "done";
const H_LEVELS = hydrogenLevels(1, 6);
const H_AXIS = H_LEVELS[0].energy * 1.04;
const FH_MAX_V = 30;
const FH_VOLTS = Array.from({ length: 150 }, (_, i) => 0.2 * (i + 1));
const Z_NAMES: Record<number, string> = { 1: "H", 2: "He⁺", 3: "Li²⁺" };

const lineOf = (nm: number, label?: string, highlight?: boolean): SpectrumLine => ({ nm, label: label ?? nm.toFixed(1), highlight });
const SERIES_TABLE = [1, 2, 3, 4, 5].map((n) => ({ name: seriesLines(n, n + 1)[0].series, ends: n, first: transition(n + 1, n), limitNm: seriesLimitNm(n) }));

/** Lesson 2.4 — Hydrogen's spectrum and Bohr's model. */
export function HydrogenLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [source, setSource] = useState<Source>("lamp");
  const [visited, setVisited] = useState<Set<Source>>(new Set(["lamp"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"ladder" | "flame">("ladder");
  const [benchZ, setBenchZ] = useState(1);
  const [picks, setPicks] = useState<string[]>(["4", "2"]);
  const [flame, setFlame] = useState<string | null>(null);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);
  const fhReadings = useMemo(() => franckHertzReadings(FH_VOLTS, seededRng(2024)), []);
  const fhMinima = useMemo(() => currentMinima(fhReadings), [fhReadings]);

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
  if (step.kind === "observe") canNext = SOURCES.every((s) => visited.has(s.id));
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
    setSource("lamp");
    setVisited(new Set(["lamp"]));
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
  let seeSub = "A prism spreads the light out";
  let particlesSub = "Bohr's model: the energy ladder";
  const balmerLines = BALMER.map((t) => lineOf(t.wavelengthNm));
  const hLadder = (arrows: ReturnType<typeof arrowFor>[], electron?: string, title = "Hydrogen") => <EnergyLadder levels={H_LEVELS} axisMin={H_AXIS} arrows={arrows} electron={electron} title={title} />;

  if (step.kind === "observe") {
    see = (
      <div className="flex w-full flex-col items-center gap-2">
        <PrismBench source={source} />
        {source === "lamp" && <SpectrumStrip mode="continuous" caption="White lamp: a continuous rainbow" />}
        {source === "tube" && <SpectrumStrip mode="emission" lines={balmerLines} caption="Hydrogen tube: four bright lines on black" />}
        {source === "sun" && (
          <SpectrumStrip mode="absorption" lines={BALMER.map((t) => lineOf(t.wavelengthNm, ""))} caption="Sunlight: a rainbow crossed by dark lines (only hydrogen's are drawn; the real Sun shows many more)" />
        )}
      </div>
    );
    particles = <RutherfordAtom />;
    particlesSub = "Rutherford's model";
    symbols = visited.has("tube") ? (
      <WorkingLines
        lines={[
          { text: `Hydrogen's lines: ${BALMER.map((t) => t.wavelengthNm.toFixed(1)).join(", ")} nm` },
          ...(visited.has("sun") ? [{ text: "Sunlight's dark lines sit at exactly the same places.", strong: true }] : []),
          { text: "In 1885 Balmer found a formula that fits these four numbers. Nobody knew why.", muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Look at hydrogen&apos;s light.</p>
    );
  } else if (round?.id === "lines") {
    see = <SpectrumStrip mode="emission" lines={balmerLines} />;
    particles = acted ? hLadder(BALMER.map((t) => arrowFor(t))) : <RutherfordAtom />;
    particlesSub = acted ? "Bohr's model: the energy ladder" : "Rutherford's model";
    symbols = acted ? (
      <WorkingLines
        lines={[
          ...H_LEVELS.slice(0, 4).map((l) => ({ text: `E${"₁₂₃₄"[Number(l.id) - 1]} = ${sci(l.energy, 2)} J` })),
          { text: "E(photon) = E(upper) − E(lower) = hν", strong: true },
          { text: PHOTON_NOTE, muted: true },
        ]}
      />
    ) : (
      <p className="text-sm text-foreground-muted">Why only these four wavelengths?</p>
    );
  } else if (round?.id === "red") {
    see = <SpectrumStrip mode="emission" lines={BALMER.map((t) => lineOf(t.wavelengthNm, undefined, done && (t === BALMER[0] || t === BALMER[1])))} />;
    particles = hLadder(acted ? [arrowFor(H_ALPHA), ...(done ? [arrowFor(H_BETA)] : [])] : [], acted ? "2" : "3");
    symbols = (
      <WorkingLines
        lines={[
          { text: `E₃ − E₂ = ${sci(H_ALPHA.energyJ, 2)} J` },
          ...(acted ? [{ text: `λ = hc/ΔE = ${H_ALPHA.wavelengthNm.toFixed(1)} nm (red)`, strong: true }] : []),
          ...(done ? [{ text: `E₄ − E₂ = ${sci(H_BETA.energyJ, 2)} J → ${H_BETA.wavelengthNm.toFixed(1)} nm (blue-green)` }] : []),
        ]}
      />
    );
  } else if (round?.id === "lyman") {
    see = (
      <SpectrumStrip
        mode="emission"
        scale="full"
        lines={[...BALMER.map((t) => lineOf(t.wavelengthNm, "")), ...(acted ? LYMAN.slice(0, 3).map((t, i) => lineOf(t.wavelengthNm, i === 0 ? t.wavelengthNm.toFixed(1) : "", i === 0)) : [])]}
        caption="The whole spectrum, ultraviolet to infrared"
      />
    );
    seeSub = "Beyond what the eye can see";
    particles = hLadder(acted ? [arrowFor(LYMAN_ALPHA, `${LYMAN_ALPHA.wavelengthNm.toFixed(1)} nm (UV)`)] : [], acted ? "1" : "2");
    symbols = done ? <SeriesTable series={SERIES_TABLE.slice(0, 3)} /> : <WorkingLines lines={[{ text: `E₂ − E₁ = ${sci(LYMAN_ALPHA.energyJ, 2)} J: about ${(LYMAN_ALPHA.energyJ / H_ALPHA.energyJ).toFixed(1)} times the 3 → 2 photon` }]} />;
  } else if (round?.id === "cold") {
    see = (
      <SpectrumStrip
        mode={acted ? "absorption" : "continuous"}
        scale="full"
        lines={acted ? COLD_ABSORPTION.slice(0, 4).map((t, i) => lineOf(t.wavelengthNm, i === 0 ? t.wavelengthNm.toFixed(1) : "")) : []}
        caption={acted ? "What a UV-and-visible detector records after the light passes through cold hydrogen" : "White light, before the gas"}
      />
    );
    seeSub = "Light through cold hydrogen";
    particles = hLadder(acted ? COLD_ABSORPTION.slice(0, 3).map((t) => arrowFor(t, "")) : [], "1", "Cold hydrogen: every atom starts in n = 1");
    symbols = (
      <WorkingLines
        lines={[
          { text: "Absorption lifts the electron up from where it already is." },
          ...(acted ? [{ text: `From n = 1: ${COLD_ABSORPTION.slice(0, 3).map((t) => `${t.wavelengthNm.toFixed(1)} nm`).join(", ")}, … all UV`, strong: true }] : []),
          ...(done ? [{ text: `From n = 2 (only in hot gas, like the Sun's outer layers): ${BALMER.map((t) => t.wavelengthNm.toFixed(1)).join(", ")} nm`, muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "fh") {
    const shown = fhReadings.slice(0, Math.round(p * fhReadings.length));
    const gaps = fhMinima.slice(1).map((v, i) => v - fhMinima[i]);
    const meanGap = gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
    see = <FranckHertzPlot readings={shown} maxV={FH_MAX_V} minima={done ? fhMinima : undefined} />;
    seeSub = "Electrons through mercury vapour";
    particles = (
      <EnergyLadder
        levels={MERCURY_LEVELS}
        axisMin={-MERCURY_IONISATION_EV * EV * 1.05}
        unit="eV"
        title="A mercury atom"
        arrows={done ? [{ key: "up", from: "g", to: "x", colour: "#38bdf8", label: "hit by an electron" }, { key: "down", from: "x", to: "g", colour: null, label: `${MERCURY_UV_NM.toFixed(1)} nm (UV)` }] : []}
      />
    );
    particlesSub = "Mercury's two lowest levels";
    symbols = (
      <WorkingLines
        lines={[
          { text: `Readings: ${shown.length} of ${fhReadings.length} (measured, simulated with noise)` },
          ...(done
            ? [
                { text: `Drops at ${fhMinima.map((m) => m.toFixed(1)).join(", ")} V` },
                { text: `Average spacing ${meanGap.toFixed(2)} V → each atom takes ${meanGap.toFixed(2)} eV`, strong: true },
                { text: `λ = hc/E = ${MERCURY_UV_NM.toFixed(1)} nm for the accepted ${MERCURY_EXCITATION_EV} eV`, muted: true },
              ]
            : []),
        ]}
      />
    );
  } else if (round?.id === "ionise") {
    const lymanMany = seriesLines(1, 14);
    see = (
      <SpectrumStrip
        mode="emission"
        scale="full"
        lines={[...lymanMany.map((t, i) => lineOf(t.wavelengthNm, i === 0 ? t.wavelengthNm.toFixed(1) : "")), ...(done ? [lineOf(LYMAN_LIMIT, `limit ${LYMAN_LIMIT.toFixed(1)}`, true)] : [])]}
        caption="The Lyman lines crowd together towards a limit"
      />
    );
    seeSub = "The Lyman series";
    particles = hLadder(
      acted
        ? [
            { key: "i1", from: "1", to: "inf", colour: null, label: `${sci(ION_1.joules, 2)} J` },
            ...(done ? [{ key: "i2", from: "2", to: "inf", colour: null, label: `${sci(ION_2.joules, 2)} J` }] : []),
          ]
        : [],
      acted ? "inf" : "1",
    );
    symbols = (
      <WorkingLines
        lines={[
          { text: `From n = 1: 0 − E₁ = ${sci(ION_1.joules, 2)} J per atom` },
          ...(acted ? [{ text: `× Nₐ = ${ION_1.kJPerMol.toFixed(0)} kJ mol⁻¹ (= ${ION_1.eV.toFixed(1)} eV)`, strong: true }] : []),
          ...(done ? [{ text: `From n = 2: ${sci(ION_2.joules, 2)} J, exactly ¼ (Eₙ ∝ 1/n²)`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "he") {
    const heLevels = hydrogenLevels(2, 6);
    const axis = heLevels[0].energy * 1.04;
    see = (
      <div className="flex w-full flex-col items-center gap-2">
        <SpectrumStrip mode="emission" scale="full" lines={[lineOf(H_ALPHA.wavelengthNm, "H 656.5"), ...(acted ? [lineOf(HE_32.wavelengthNm, `He⁺ ${HE_32.wavelengthNm.toPrecision(3)}`, true)] : [])]} caption="The 3 → 2 line of each" />
        {done && <BohrOrbits atoms={[{ label: "H", Z: 1 }, { label: "He⁺", Z: 2 }]} />}
      </div>
    );
    particles = (
      <div className="grid grid-cols-2 gap-1">
        <EnergyLadder levels={H_LEVELS} axisMin={axis} arrows={[arrowFor(H_ALPHA, "")]} title="H (Z = 1)" />
        <EnergyLadder levels={heLevels} axisMin={axis} arrows={acted ? [arrowFor(HE_32, "")] : []} title="He⁺ (Z = 2)" />
      </div>
    );
    particlesSub = "Both ladders on the same scale";
    symbols = (
      <WorkingLines
        lines={[
          { text: "Eₙ = −2.18 × 10⁻¹⁸ Z²/n² J;  rₙ = 52.9 n²/Z pm" },
          ...(acted ? [{ text: `He⁺ 3 → 2: gap × 2² = 4, so λ = 656.5 ÷ 4 ≈ ${HE_32.wavelengthNm.toPrecision(3)} nm`, strong: true }] : []),
          ...(done ? [{ text: `r₁(He⁺) = 52.9 ÷ 2 = ${HE_R1.toFixed(2)} pm. Shown to 3 s.f.: R_H belongs to hydrogen, and He⁺'s heavier nucleus shifts the real line slightly (164.0 nm).`, muted: true }] : []),
        ]}
      />
    );
  } else if (step.kind === "explore") {
    if (benchMode === "ladder") {
      const levels = hydrogenLevels(benchZ, 6);
      const t = picks.length === 2 ? transition(Number(picks[0]), Number(picks[1]), benchZ) : null;
      see = <SpectrumStrip mode={t && !t.emission ? "absorption" : "emission"} scale="full" lines={t ? [lineOf(t.wavelengthNm, undefined, true)] : []} caption={t ? `${t.emission ? "Emission" : "Absorption"}: ${t.series} series, ${t.region}` : "Tap two levels"} />;
      seeSub = `${Z_NAMES[benchZ]}: the line your jump makes`;
      particles = (
        <EnergyLadder
          levels={levels}
          axisMin={levels[0].energy * 1.04}
          arrows={t ? [arrowFor(t)] : []}
          picked={picks[picks.length - 1]}
          electron={picks[picks.length - 1]}
          title={`${Z_NAMES[benchZ]}: tap a level, then another`}
          onPick={(id) => {
            setPicks((ps) => (ps.length === 1 && ps[0] !== id ? [ps[0], id] : [id]));
            pulse();
          }}
        />
      );
      particlesSub = "Tap to jump";
      symbols = t ? (
        <WorkingLines
          lines={[
            { text: `n = ${t.from} → n = ${t.to} (${t.emission ? "photon given out" : "photon absorbed"})` },
            { text: `ΔE = ${sci(t.energyJ, 3)} J` },
            { text: `ṽ = 109 677 × ${benchZ}² × (1/${Math.min(t.from, t.to)}² − 1/${Math.max(t.from, t.to)}²) = ${t.wavenumberCm.toFixed(0)} cm⁻¹` },
            { text: `λ = ${t.wavelengthNm.toPrecision(benchZ === 1 ? 4 : 3)} nm; ν = ${sci(t.frequencyHz, 2)} Hz`, strong: true },
          ]}
        />
      ) : (
        <p className="text-sm text-foreground-muted">Pick the level the electron starts on, then the one it jumps to.</p>
      );
    } else {
      const f = FLAME_TESTS.find((x) => x.symbol === flame);
      see = <FlameSee colour={f?.flame ?? null} label={f ? `${f.name}: ${f.colourName} flame` : "A clean Bunsen flame"} />;
      seeSub = "Practical F.1: flame test";
      particles = f ? (
        <div className="flex w-full flex-col items-center gap-2">
          <SpectrumStrip mode="emission" lines={(f.lines ?? []).map((nm) => lineOf(nm, nm.toFixed(0)))} bands={(f.bands ?? []).map(([from, to]) => ({ from, to }))} caption={f.emitter === "atom" ? "Sharp lines: light from the metal atoms" : "Broad bands: light from small molecules in the flame"} />
          <p className="text-center text-xs">
            Light from: <strong>{f.source}</strong>
          </p>
        </div>
      ) : (
        <p className="text-sm text-foreground-muted">Dip a clean wire in a salt and hold it in the flame.</p>
      );
      particlesSub = "What gives out the light";
      symbols = f ? (
        <WorkingLines
          lines={[
            { text: `${f.name}: ${f.colourName}`, strong: true },
            { text: f.emitter === "atom" ? "Atomic lines: jumps between the metal atom's own levels (too many electrons for Bohr's formula to predict them)." : "Mostly molecular bands: the colour still identifies the metal, but not purely through its atomic levels." },
            ...(f.note ? [{ text: f.note, muted: true }] : []),
          ]}
        />
      ) : (
        <p className="text-sm text-foreground-muted">Pick a metal salt.</p>
      );
    }
  } else {
    const all = [...LYMAN.slice(0, 4), ...BALMER, ...PASCHEN.slice(0, 3)];
    see = <SpectrumStrip mode="emission" scale="full" lines={all.map((t) => lineOf(t.wavelengthNm, ""))} caption="Hydrogen's spectrum: Lyman (UV), Balmer (visible), Paschen (IR)" />;
    seeSub = "Every line comes from the same ladder";
    particles = hLadder([transition(2, 1), transition(3, 1), transition(3, 2), transition(4, 2), transition(4, 3), transition(5, 3)].map((t) => arrowFor(t, "")));
    symbols = patternRevealed || step.kind !== "pattern" ? <SeriesTable series={SERIES_TABLE} /> : <p className="text-sm text-foreground-muted">Reveal the model to see the series table.</p>;
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Shine three kinds of light through the same slit and prism, and compare what reaches the screen.</p>
          <div className="flex flex-wrap gap-2">
            {SOURCES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={source === s.id}
                onClick={() => {
                  setSource(s.id);
                  setVisited((v) => new Set(v).add(s.id));
                  pulse();
                }}
                className={`rounded-full border px-3 py-1 text-xs ${source === s.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
              >
                {s.name}
                {visited.has(s.id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {SOURCES.every((s) => visited.has(s.id)) && (
            <LevelLines
              levels={{
                see: "A lamp gives every colour. Hydrogen gives four sharp colours. The Sun gives every colour except at those same four places.",
                particles: "Rutherford's atom has no rule fixing the electron's energy, so it can't explain why only these colours appear.",
                symbols: `${BALMER.map((t) => t.wavelengthNm.toFixed(1)).join(", ")} nm: four numbers waiting for an explanation.`,
              }}
            />
          )}
        </>
      )}

      {round && (
        <>
          {round.beyond && <p className="text-[10px] uppercase tracking-wide text-foreground-muted">Beyond NCERT: the experiment behind the idea</p>}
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
          prompt={<p>Every line you saw, visible or not, came from one ladder of energies. What rules make the ladder, and where does the model stop working?</p>}
          buttonLabel="Reveal Bohr's model"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Bohr's model (1913)">
            <ul className="list-disc space-y-1 pl-5">
              <li>The electron moves only in certain orbits (stationary states), without radiating.</li>
              <li>
                Their energies: <strong>Eₙ = −2.18 × 10⁻¹⁸ Z²/n² J</strong>; their radii: <strong>rₙ = 52.9 n²/Z pm</strong>.
              </li>
              <li>
                Light is given out or absorbed only in a jump: <strong>ΔE = hν</strong>. For hydrogen, <strong>ṽ = 109 677 (1/n₁² − 1/n₂²) cm⁻¹</strong>.
              </li>
              <li>Angular momentum is quantised: mvr = nh/2π.</li>
            </ul>
          </Principle>
          <p>
            <strong>Where it fails:</strong> any atom with two or more electrons; lines splitting in electric and magnetic fields (Stark, Zeeman effects); and
            it gives the electron an exact path, which lesson 2.5 shows is impossible. It is even wrong for hydrogen&apos;s ground state: it gives angular
            momentum h/2π, where the quantum model (2.6) gives zero.
          </p>
          <p className="text-xs text-foreground-muted">The Balmer series ends at its limit, {BALMER_LIMIT.toFixed(1)} nm, just inside the UV.</p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex gap-2" role="group" aria-label="Bench mode">
            {(["ladder", "flame"] as const).map((m) => (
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
                {m === "ladder" ? "Energy ladder" : "Flame tests"}
              </button>
            ))}
          </div>
          {benchMode === "ladder" ? (
            <>
              <p>Choose an atom, then tap two levels on the ladder. Down is emission, up is absorption.</p>
              <div className="flex gap-2">
                {[1, 2, 3].map((z) => (
                  <button
                    key={z}
                    type="button"
                    aria-pressed={benchZ === z}
                    onClick={() => {
                      setBenchZ(z);
                      pulse();
                    }}
                    className={`rounded-full border px-3 py-1 text-xs ${benchZ === z ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {Z_NAMES[z]} (Z = {z})
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="from" className="text-foreground-muted">
                  Or choose: from n =
                </label>
                <select id="from" value={picks[0]} onChange={(e) => setPicks([e.target.value, picks[1] ?? (e.target.value === "1" ? "2" : "1")])} className="rounded border border-panel-border bg-background px-1 py-0.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <label htmlFor="to" className="text-foreground-muted">
                  to n =
                </label>
                <select id="to" value={picks[1] ?? ""} onChange={(e) => setPicks([picks[0], e.target.value])} className="rounded border border-panel-border bg-background px-1 py-0.5">
                  {[1, 2, 3, 4, 5, 6]
                    .filter((n) => String(n) !== picks[0])
                    .map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <p>Dip a clean platinum (or nichrome) wire into each salt and hold it in the flame. The colour is a first clue in salt analysis.</p>
              <div className="flex flex-wrap gap-2">
                {FLAME_TESTS.map((f) => (
                  <button
                    key={f.symbol}
                    type="button"
                    aria-pressed={flame === f.symbol}
                    onClick={() => {
                      setFlame(f.symbol);
                      pulse();
                    }}
                    className={`rounded-full border px-3 py-1 text-xs ${flame === f.symbol ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.4" }]}
      title="Hydrogen's spectrum and Bohr's model"
      chips={[{ label: "Syllabus · Unit 2: “Bohr's Model for Hydrogen Atom”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the atom does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "Energies and wavelengths" }}
      pulseKey={pulseKey}
    />
  );
}
