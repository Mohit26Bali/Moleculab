"use client";

import { useEffect, useMemo, useState } from "react";
import { checkQuantumNumbers, nodeCounts, orbitalName, orbitalsOfL, realOrbital, toPm } from "@/chem-engine/structure/orbitals";
import { allowedEnergies, shoot } from "@/chem-engine/structure/schrodinger";
import { OrbitalCloud, PhaseKey, cloudExtent } from "@/components/chem/OrbitalCloud";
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
import { CHECK_QUESTIONS, FOUND_TOLERANCE_EV, LESSON_STEPS, NODE_2S_PM, PEAK_1S_PM, QUANTUM_SETS, R90_1S } from "./lessonScript";
import { PsiAlongAxis, QuantumSets, ShootingChart, SternGerlachSee } from "./Scenes";

type Stage = "idle" | "running" | "done";
const SHOW_A0 = 30;
const BOHR = (n: number) => -13.6 / (n * n);

/** Hydrogen's subshells: energy depends on n only. */
const H_SUBSHELLS: SubshellLevel[] = [1, 2, 3].flatMap((n) => Array.from({ length: n }, (_, l) => ({ name: orbitalName(n, l), l, energy: BOHR(n) })));

function ShootingPanel({ l, energy, onEnergy, allowed, found }: { l: number; energy: number; onEnergy: (e: number) => void; allowed: number[]; found: Set<number> }) {
  const shot = useMemo(() => shoot(energy, l, SHOW_A0), [energy, l]);
  const hit = allowed.findIndex((a) => Math.abs(a - energy) < FOUND_TOLERANCE_EV);
  const nudge = (d: number) => onEnergy(Math.round(Math.min(-0.5, Math.max(-15, energy + d)) * 100) / 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm">
        <label htmlFor={`E-${l}`} className="text-foreground-muted">
          Trial energy
        </label>
        <input id={`E-${l}`} type="range" min={-15} max={-0.5} step={0.01} value={energy} onChange={(e) => onEnergy(Number(e.target.value))} className="flex-1" />
        <span className="w-20 text-right font-mono">{energy.toFixed(2)} eV</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[-0.1, -0.01, 0.01, 0.1].map((d) => (
          <button key={d} type="button" onClick={() => nudge(d)} className="rounded border border-panel-border px-2 py-0.5 font-mono text-xs hover:border-accent">
            {d > 0 ? "+" : "−"}
            {Math.abs(d)} eV
          </button>
        ))}
      </div>
      <p className="text-xs text-foreground-muted">
        {hit >= 0 ? `Allowed energy found: ${allowed[hit].toFixed(2)} eV.` : `Not allowed: ψ blows up ${shot.tail === "up" ? "upwards" : "downwards"}. Find where the direction flips; an allowed energy lies between.`}{" "}
        Found {found.size} of {allowed.length}.
      </p>
    </div>
  );
}

/** Lesson 2.6 — Orbitals and quantum numbers. */
export function OrbitalsLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [energy, setEnergy] = useState(-10);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"explorer" | "shooting" | "checker">("explorer");
  const [benchN, setBenchN] = useState(3);
  const [benchL, setBenchL] = useState(2);
  const [benchOrbital, setBenchOrbital] = useState("dz2");
  const [benchShootL, setBenchShootL] = useState(1);
  const [benchEnergy, setBenchEnergy] = useState(-5);
  const [benchFound, setBenchFound] = useState<Set<number>>(new Set());
  const [qn, setQn] = useState({ n: "2", l: "1", ml: "-1", ms: "0.5" });

  const allowed0 = useMemo(() => allowedEnergies(0, 3), []);
  const allowed1 = useMemo(() => allowedEnergies(1, 2), []);
  const benchAllowed = useMemo(() => allowedEnergies(benchShootL, 3 - benchShootL), [benchShootL]);

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;
  const pulse = () => setPulseKey((k) => k + 1);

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
  if (step.kind === "observe") canNext = found.size === allowed0.length;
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
    setEnergy(-10);
    setFound(new Set());
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };
  const tryEnergy = (e: number, allowed: number[], setF: (f: (s: Set<number>) => Set<number>) => void, setE: (e: number) => void) => {
    setE(e);
    const i = allowed.findIndex((a) => Math.abs(a - e) < FOUND_TOLERANCE_EV);
    if (i >= 0) {
      setF((s) => new Set(s).add(i));
      pulse();
    }
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "Hydrogen's electron";
  let particlesSub = "The quantum mechanical model";

  const shotVerdict = (e: number, l: number, allowed: number[]) => (allowed.some((a) => Math.abs(a - e) < FOUND_TOLERANCE_EV) ? "settles" : shoot(e, l, SHOW_A0).tail);

  if (step.kind === "observe") {
    const shot = shoot(energy, 0, SHOW_A0);
    const latest = [...found].sort((a, b) => b - a)[0];
    see = <ShootingChart shot={shot} rShowA0={SHOW_A0} verdict={shotVerdict(energy, 0, allowed0)} />;
    seeSub = `A trial solution at E = ${energy.toFixed(2)} eV (l = 0)`;
    particles =
      latest !== undefined ? (
        <>
          <OrbitalCloud n={latest + 1} orbital="s" size={240} caption={`The state you found at ${allowed0[latest].toFixed(2)} eV: the ${latest + 1}s orbital`} />
          <PhaseKey />
        </>
      ) : (
        <p className="text-sm text-foreground-muted">When you find an allowed energy, its electron cloud appears here.</p>
      );
    particlesSub = "ψ²: where the electron may be found";
    symbols = (
      <WorkingLines
        lines={[
          { text: "Ĥψ = Eψ" },
          { text: "In words: the wave's energy, worked out from its shape and the nucleus's pull, must be one number E everywhere.", muted: true },
          ...allowed0.map((a, i) => ({ text: found.has(i) ? `found: ${a.toFixed(2)} eV   Bohr: −13.6/${i + 1}² = ${BOHR(i + 1).toFixed(2)} eV` : `allowed energy ${i + 1}: ?`, strong: found.has(i) })),
        ]}
      />
    );
  } else if (round?.id === "peak") {
    see = (
      <>
        <OrbitalCloud n={1} orbital="s" extent={5} boundaryA0={acted ? R90_1S : undefined} caption={acted ? `1s, with the boundary holding 90 % of the dots (${toPm(R90_1S).toFixed(0)} pm)` : "1s"} />
        <PhaseKey />
      </>
    );
    particles = (
      <RadialChart
        rMaxA0={5}
        curves={[{ n: 1, l: 0, colour: "#9a9ca3", kind: "density" }, ...(acted ? [{ n: 1, l: 0, colour: "#38bdf8", kind: "P" as const, showPeak: true }] : [])]}
        caption={acted ? "ψ² is highest at the nucleus; the chance per unit distance peaks further out" : "ψ²: the chance per unit volume"}
      />
    );
    particlesSub = "Two ways of counting";
    symbols = (
      <WorkingLines
        lines={[
          { text: "ψ² = chance per unit volume (greatest at r = 0)" },
          ...(acted ? [{ text: `P(r) = 4πr²ψ² = r²R²: greatest at r = ${PEAK_1S_PM.toFixed(1)} pm = a₀`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "2s") {
    const ext = cloudExtent(2);
    see = (
      <>
        <div className="grid grid-cols-2 gap-2">
          <OrbitalCloud n={1} orbital="s" extent={ext} size={200} />
          {acted ? <OrbitalCloud n={2} orbital="s" extent={ext} size={200} /> : <div />}
        </div>
        <PhaseKey />
      </>
    );
    seeSub = "Drawn to the same scale";
    particles = <RadialChart rMaxA0={14} curves={[{ n: 1, l: 0, colour: "#9a9ca3" }, ...(acted ? [{ n: 2, l: 0, colour: "#38bdf8", showNodes: true }] : [])]} />;
    symbols = (
      <WorkingLines
        lines={[
          { text: "radial nodes = n − l − 1" },
          { text: `1s: 0` },
          ...(acted ? [{ text: `2s: 1, at ${NODE_2S_PM.toFixed(1)} pm (2a₀)`, strong: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "nine") {
    const all = [0, 1, 2].flatMap((l) => orbitalsOfL(l).map((o) => o.id));
    see = acted ? (
      <>
        <div className="grid grid-cols-3 gap-1">
          {all.map((id) => (
            <OrbitalCloud key={id} n={3} orbital={id} size={110} dots={1100} showPlane={false} />
          ))}
        </div>
        <PhaseKey />
      </>
    ) : (
      <p className="text-sm text-foreground-muted">How many different orbitals fit in the third shell?</p>
    );
    seeSub = "Every orbital of the n = 3 shell";
    particles = (
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">l</th>
            <th className="py-1 font-normal">subshell</th>
            <th className="py-1 font-normal">m_l</th>
            <th className="py-1 font-normal">orbitals</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2].map((l) => (
            <tr key={l} className="border-t border-panel-border">
              <td className="py-1">{l}</td>
              <td>{orbitalName(3, l)}</td>
              <td className="font-mono">{Array.from({ length: 2 * l + 1 }, (_, i) => i - l).join(", ")}</td>
              <td>{acted ? 2 * l + 1 : "?"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    particlesSub = "Counting the orientations";
    symbols = <WorkingLines lines={[{ text: "l = 0 … n − 1;  m_l = −l … +l" }, ...(acted ? [{ text: "1 + 3 + 5 = 9 = n² orbitals; 2n² = 18 electrons", strong: true }] : [])]} />;
  } else if (round?.id === "lobes") {
    see = (
      <>
        <OrbitalCloud n={2} orbital="pz" extent={12} />
        {acted && <PhaseKey />}
      </>
    );
    particles = acted ? <PsiAlongAxis n={2} orbital="pz" axis="z" extentA0={12} /> : <p className="text-sm text-foreground-muted">Is the electron in the top lobe, the bottom lobe, or neither?</p>;
    particlesSub = "ψ along the z axis";
    symbols = (
      <WorkingLines
        lines={[
          { text: "nodal plane: the xy plane, where z = 0 and ψ = 0" },
          ...(acted ? [{ text: "ψ(top) = −ψ(bottom);  ψ² the same in both", strong: true }, { text: "overlap of same signs → bonding; opposite signs → antibonding (Unit 4)", muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "check") {
    see = <QuantumSets sets={QUANTUM_SETS} shown={acted} />;
    seeSub = "Six sets of (n, l, m_l)";
    particles = <SubshellDiagram levels={H_SUBSHELLS} title="Hydrogen's orbitals up to n = 3" caption="There is no 2d: the n = 2 shell has only s and p" />;
    particlesSub = "What exists";
    symbols = <WorkingLines lines={[{ text: "n = 1, 2, 3, …" }, { text: "l = 0, 1, …, n − 1" }, { text: "m_l = −l, …, 0, …, +l" }, { text: "m_s = +½ or −½" }]} />;
  } else if (round?.id === "sg") {
    see = <SternGerlachSee progress={p} showClassical />;
    seeSub = "Silver atoms through a non-uniform magnet";
    particles = done ? (
      <div className="flex justify-center gap-10 py-4 text-center text-sm">
        <div>
          <div className="text-4xl text-sky-400">↑</div>
          m_s = +½
        </div>
        <div>
          <div className="text-4xl text-orange-400">↓</div>
          m_s = −½
        </div>
      </div>
    ) : (
      <p className="text-sm text-foreground-muted">Watch the screen.</p>
    );
    particlesSub = "The outer electron's spin";
    symbols = <WorkingLines lines={[{ text: `Atoms arrived: ${Math.round(p * 260)}` }, ...(done ? [{ text: "two values only → spin quantum number m_s = ±½", strong: true }] : [])]} />;
  } else if (round?.id === "degenerate") {
    see = (
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-foreground-muted">
          <tr>
            <th className="py-1 font-normal">Orbital</th>
            <th className="py-1 font-normal">Allowed energy from Schrödinger&apos;s equation</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {[
            ["1s", allowed0[0]],
            ["2s", allowed0[1]],
            ["2p", allowed1[0]],
            ["3s", allowed0[2]],
            ["3p", allowed1[1]],
          ].map(([name, e]) => (
            <tr key={name as string} className="border-t border-panel-border">
              <td className="py-1">{name}</td>
              <td>{acted ? `${(e as number).toFixed(2)} eV` : "?"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Solved by shooting, for l = 0 and l = 1";
    particles = <SubshellDiagram levels={H_SUBSHELLS} title="Hydrogen" highlight={acted ? ["2s", "2p"] : []} />;
    symbols = <WorkingLines lines={[{ text: "Hydrogen: E = −13.6/n² eV, whatever l is" }, ...(done ? [{ text: "2s and 2p are degenerate (equal energy)", strong: true }] : [])]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "explorer") {
      const o = realOrbital(benchOrbital);
      const nodes = nodeCounts(benchN, benchL);
      see = (
        <>
          <OrbitalCloud n={benchN} orbital={benchOrbital} size={280} />
          <PhaseKey />
        </>
      );
      seeSub = `${orbitalName(benchN, benchL)}: ${o.l === 0 ? "s" : o.label}`;
      particles = <RadialChart rMaxA0={cloudExtent(benchN)} curves={[{ n: benchN, l: benchL, colour: "#38bdf8", showNodes: true, showPeak: true }]} />;
      particlesSub = "Radial probability, with nodes";
      symbols = (
        <WorkingLines
          lines={[
            { text: `n = ${benchN}, l = ${benchL}: ${orbitalName(benchN, benchL)}` },
            { text: `radial nodes ${nodes.radial}, angular nodes ${nodes.angular}, total ${nodes.total}`, strong: true },
            { text: o.ml === null ? `${o.label} is a real orbital: a mix of m_l = +m and −m, so it is labelled by its shape, not by one m_l.` : `${o.l === 0 ? "s" : o.label} has m_l = 0.`, muted: true },
          ]}
        />
      );
    } else if (benchMode === "shooting") {
      const shot = shoot(benchEnergy, benchShootL, SHOW_A0);
      see = <ShootingChart shot={shot} rShowA0={SHOW_A0} verdict={shotVerdict(benchEnergy, benchShootL, benchAllowed)} />;
      seeSub = `Trial solution, l = ${benchShootL}`;
      particles = (
        <SubshellDiagram
          levels={H_SUBSHELLS}
          title="Found so far"
          highlight={[...benchFound].map((i) => orbitalName(i + 1 + benchShootL, benchShootL))}
        />
      );
      symbols = <WorkingLines lines={benchAllowed.map((a, i) => ({ text: benchFound.has(i) ? `${orbitalName(i + 1 + benchShootL, benchShootL)}: ${a.toFixed(2)} eV` : `${orbitalName(i + 1 + benchShootL, benchShootL)}: ?`, strong: benchFound.has(i) }))} />;
    } else {
      const r = checkQuantumNumbers(Number(qn.n), Number(qn.l), Number(qn.ml), Number(qn.ms));
      see = (
        <p className={`text-lg ${r.ok ? "text-green-400" : "text-red-400"}`}>
          {r.ok ? `✓ Allowed: an electron in a ${r.name} orbital, spin ${Number(qn.ms) > 0 ? "up" : "down"}` : `✗ ${r.reason}`}
        </p>
      );
      seeSub = "Your set of quantum numbers";
      particles = <SubshellDiagram levels={H_SUBSHELLS} highlight={r.ok ? [r.name] : []} title="Where it would be (n ≤ 3)" />;
      symbols = <WorkingLines lines={[{ text: "n ≥ 1;  0 ≤ l ≤ n − 1;  −l ≤ m_l ≤ l;  m_s = ±½" }]} />;
    }
  } else {
    see = (
      <>
        <div className="grid grid-cols-3 gap-1">
          {[
            [1, "s"],
            [2, "pz"],
            [2, "px"],
            [3, "dz2"],
            [3, "dxy"],
            [3, "dx2y2"],
          ].map(([n, id]) => (
            <OrbitalCloud key={`${n}${id}`} n={n as number} orbital={id as string} size={110} dots={1100} showPlane={false} />
          ))}
        </div>
        <PhaseKey />
      </>
    );
    seeSub = "s, p and d shapes";
    particles = <RadialChart rMaxA0={22} curves={[{ n: 3, l: 0, colour: "#38bdf8", showNodes: true }, { n: 3, l: 1, colour: "#a78bfa", showNodes: true }, { n: 3, l: 2, colour: "#34d399" }]} caption="3s, 3p and 3d: n − l − 1 radial nodes each" />;
    particlesSub = "Nodes";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <table className="w-full text-left text-xs">
          <thead className="text-foreground-muted">
            <tr>
              <th className="py-1 font-normal">Number</th>
              <th className="py-1 font-normal">Values</th>
              <th className="py-1 font-normal">Tells you</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["n (principal)", "1, 2, 3, …", "shell: size and (in H) energy"],
              ["l (azimuthal)", "0 … n − 1 (s, p, d, f)", "subshell: shape; l angular nodes"],
              ["m_l (magnetic)", "−l … +l", "orientation; 2l + 1 orbitals"],
              ["m_s (spin)", "+½, −½", "spin direction (Stern–Gerlach)"],
            ].map((r) => (
              <tr key={r[0]} className="border-t border-panel-border align-top">
                <td className="py-1 font-semibold">{r[0]}</td>
                <td className="font-mono">{r[1]}</td>
                <td>{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the summary to see the four quantum numbers.</p>
      );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>
            Treat hydrogen&apos;s electron as a wave, ψ, and Schrödinger&apos;s equation, <strong>Ĥψ = Eψ</strong>, says what shape it must have for a given
            energy E. Pick a trial energy: the engine builds the wave outwards from the nucleus.
          </p>
          <p className="text-xs text-foreground-muted">
            ψ is an amplitude: it can be positive or negative. ψ² is the chance per unit volume of finding the electron there, so ψ must die away far from
            the atom, or the total chance would be infinite. Find the energies where it does.
          </p>
          <ShootingPanel l={0} energy={energy} onEnergy={(e) => tryEnergy(e, allowed0, setFound, setEnergy)} allowed={allowed0} found={found} />
          {found.size === allowed0.length && (
            <LevelLines
              levels={{
                see: "Only three energies (so far) give a wave that settles: everywhere else it runs off the chart.",
                particles: "Each allowed wave is an orbital: a cloud of where the electron may be, with no orbit anywhere in it.",
                symbols: "They are exactly Bohr's −13.6/n² eV. Quantisation isn't assumed, as Bohr had to; it is the only way the wave can fit.",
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
          prompt={<p>Every orbital you met was labelled by a few whole numbers. What are they, what values can they take, and what does each one tell you?</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="The quantum mechanical model">
            <ul className="list-disc space-y-1 pl-5">
              <li>Solutions of Ĥψ = Eψ exist only for certain energies; each is an orbital, described by n, l and m_l. Spin adds m_s.</li>
              <li>
                Orbitals per subshell: <strong>2l + 1</strong>; per shell: <strong>n²</strong>; electrons per shell: <strong>2n²</strong>.
              </li>
              <li>
                Nodes: radial <strong>n − l − 1</strong>, angular <strong>l</strong>, total <strong>n − 1</strong>.
              </li>
              <li>ψ² is the probability density; the sign of ψ (the phase) matters when orbitals overlap.</li>
            </ul>
          </Principle>
          <p>
            One more difference from Bohr: an s orbital has l = 0, so <strong>zero</strong> orbital angular momentum. Bohr&apos;s ground state had h/2π. Bohr
            wasn&apos;t just incomplete; on this point he was wrong.
          </p>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bench mode">
            {(
              [
                ["explorer", "Orbital explorer"],
                ["shooting", "Solve by trial"],
                ["checker", "Quantum-number checker"],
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
          {benchMode === "explorer" && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="bn">n</label>
                <select
                  id="bn"
                  value={benchN}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    const l = Math.min(benchL, n - 1);
                    setBenchN(n);
                    setBenchL(l);
                    setBenchOrbital(orbitalsOfL(l)[0].id);
                  }}
                  className="rounded border border-panel-border bg-background px-2 py-1"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <label htmlFor="bl">l</label>
                <select
                  id="bl"
                  value={benchL}
                  onChange={(e) => {
                    const l = Number(e.target.value);
                    setBenchL(l);
                    setBenchOrbital(orbitalsOfL(l)[0].id);
                  }}
                  className="rounded border border-panel-border bg-background px-2 py-1"
                >
                  {Array.from({ length: benchN }, (_, l) => (
                    <option key={l} value={l}>
                      {l} ({"spdf"[l]})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {orbitalsOfL(benchL).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={benchOrbital === o.id}
                    onClick={() => setBenchOrbital(o.id)}
                    className={`rounded-full border px-2.5 py-1 text-xs ${benchOrbital === o.id ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    {benchN}
                    {o.l === 0 ? "s" : o.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-foreground-muted">
                Chemists draw <em>real</em> orbitals (pₓ, d_xy …). Except for the m_l = 0 ones, each is a mix of m_l = +m and −m, so its label is its shape.
              </p>
            </div>
          )}
          {benchMode === "shooting" && (
            <>
              <div className="flex gap-2">
                {[0, 1, 2].map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={benchShootL === l}
                    onClick={() => {
                      setBenchShootL(l);
                      setBenchFound(new Set());
                    }}
                    className={`rounded-full border px-3 py-1 text-xs ${benchShootL === l ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`}
                  >
                    l = {l} ({"spd"[l]})
                  </button>
                ))}
              </div>
              <ShootingPanel l={benchShootL} energy={benchEnergy} onEnergy={(e) => tryEnergy(e, benchAllowed, setBenchFound, setBenchEnergy)} allowed={benchAllowed} found={benchFound} />
            </>
          )}
          {benchMode === "checker" && (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(["n", "l", "ml"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2">
                  <span className="w-8 font-mono">{k === "ml" ? "m_l" : k}</span>
                  <input type="number" step={1} value={qn[k]} onChange={(e) => setQn((q) => ({ ...q, [k]: e.target.value }))} className="w-16 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
                </label>
              ))}
              <label className="flex items-center gap-2">
                <span className="w-8 font-mono">m_s</span>
                <select value={qn.ms} onChange={(e) => setQn((q) => ({ ...q, ms: e.target.value }))} className="rounded border border-panel-border bg-background px-2 py-1">
                  <option value="0.5">+½</option>
                  <option value="-0.5">−½</option>
                </select>
              </label>
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 2 Structure of Atom" }, { label: "2.6" }]}
      title="Orbitals and quantum numbers"
      chips={[{ label: "Syllabus · Unit 2: “Quantum Mechanical Model of Atom”" }, { label: "NCERT Class XI · Ch. 2" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: "What the atom does" }}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The mathematics" }}
      pulseKey={pulseKey}
    />
  );
}
