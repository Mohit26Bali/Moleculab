"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { PRACTICAL_ACCENT } from "@/constants/theme";
import { CHECK_QUESTIONS, LESSON_STEPS, STRESS_ORDER } from "./lessonScript";
import { LabView } from "./LabView";
import { NarrationPanel, buildResults } from "./NarrationPanel";
import { ParticleView } from "./ParticleView";
import { SymbolicView } from "./SymbolicView";
import { isSettled, useThiocyanateEquilibrium, type StressKind } from "./useThiocyanateEquilibrium";

/**
 * Lesson 6.5 — Factors Affecting Equilibria (Le Chatelier's principle),
 * built on the Class XI practical with Fe³⁺ and SCN⁻.
 *
 * Structure: the narration panel guides predict → observe → explain; the
 * three views (flask, particle lens, symbols) render one shared simulation,
 * so whatever happens is seen at all three levels at once.
 */
export function LeChatelierLesson() {
  const sim = useThiocyanateEquilibrium();
  const [stepIndex, setStepIndex] = useState(0);
  const [predictions, setPredictions] = useState<Partial<Record<StressKind, string>>>({});
  const [principleRevealed, setPrincipleRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const step = LESSON_STEPS[stepIndex];
  const { snapshot, events } = sim;

  const settledFor = (e: (typeof events)[number], next?: (typeof events)[number]) => isSettled(snapshot, e, next);
  const mixIndex = events.findIndex((e) => e.kind === "mix");
  const mixEvent = mixIndex === -1 ? undefined : events[mixIndex];
  const mixSettled = mixEvent ? settledFor(mixEvent, events[mixIndex + 1]) : false;
  const results = buildResults(events, snapshot, predictions, settledFor);

  let enabled: StressKind[] = [];
  let spotlight: StressKind | undefined;
  if (step.kind === "predict") {
    spotlight = step.stress;
    const done = events.some((e) => e.kind === step.stress);
    if (predictions[step.stress] && !done) enabled = [step.stress];
  } else if (step.kind === "explore") {
    enabled = STRESS_ORDER.filter(sim.canApply);
  }

  let canNext = false;
  if (step.kind === "observe") canNext = mixSettled;
  else if (step.kind === "predict") canNext = results.some((r) => r.stress === step.stress && r.settled);
  else if (step.kind === "principle") canNext = principleRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const restart = () => {
    sim.reset();
    setStepIndex(0);
    setPredictions({});
    setPrincipleRevealed(false);
    setAnswers({});
  };

  const lastEventId = events.at(-1)?.id ?? 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-panel-border px-4 py-3 lg:px-6">
        <nav className="text-xs text-foreground-muted">
          <Link href="/" className="hover:text-foreground">
            Chemistry
          </Link>{" "}
          › Class XI › Unit 6 Equilibrium › <span className="text-foreground">6.5</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-xl font-bold">Factors Affecting Equilibria: Le Chatelier&apos;s principle</h1>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <Chip>Syllabus · Unit 6: “Factors Affecting Equilibria”</Chip>
            <Chip colour={PRACTICAL_ACCENT}>Practical D · Fe³⁺ / SCN⁻ equilibrium shift</Chip>
            <Chip>NCERT Class XI · Ch. 6</Chip>
          </div>
        </div>
        <ol className="mt-3 flex gap-1 overflow-x-auto pb-1" aria-label="Lesson steps">
          {LESSON_STEPS.map((s, i) => (
            <li
              key={s.title}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] ${
                i === stepIndex ? "bg-accent text-accent-foreground" : i < stepIndex ? "bg-panel text-foreground" : "text-foreground-muted"
              }`}
              aria-current={i === stepIndex ? "step" : undefined}
            >
              <span className="font-mono">{i < stepIndex ? "✓" : i + 1}</span>
              {s.title}
            </li>
          ))}
        </ol>
      </header>

      <main className="grid flex-1 gap-4 px-4 py-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:px-6">
        <NarrationPanel
          step={step}
          stepIndex={stepIndex}
          snapshot={snapshot}
          mixEvent={mixEvent}
          mixSettled={mixSettled}
          predictions={predictions}
          onPredict={(stress, id) => setPredictions((p) => ({ ...p, [stress]: id }))}
          results={results}
          principleRevealed={principleRevealed}
          onRevealPrinciple={() => setPrincipleRevealed(true)}
          answers={answers}
          onAnswer={(qid, oid) => setAnswers((a) => ({ ...a, [qid]: oid }))}
          canNext={canNext}
          onNext={() => setStepIndex((i) => Math.min(i + 1, LESSON_STEPS.length - 1))}
          onMix={sim.mix}
          onRestart={restart}
          onResetBench={sim.reset}
        />

        <div className="grid min-w-0 content-start gap-4 xl:grid-cols-2">
          <Pane title="What you see" subtitle="In the flask, the macroscopic level" pulseKey={lastEventId}>
            <LabView snapshot={snapshot} enabled={enabled} spotlight={spotlight} onStress={sim.applyStress} />
          </Pane>
          <Pane title="What the ions do" subtitle="Zoomed into the flask, the particle level" pulseKey={lastEventId}>
            <ParticleView simRef={sim.simRef} snapshot={snapshot} />
          </Pane>
          <Pane title="How we write it" subtitle="Equation, Q and K, rates: the symbolic level" pulseKey={lastEventId} className="xl:col-span-2">
            <SymbolicView snapshot={snapshot} events={events} />
          </Pane>
        </div>
      </main>
    </div>
  );
}

function Chip({ children, colour }: { children: ReactNode; colour?: string }) {
  return (
    <span
      className="rounded-full border px-2 py-0.5"
      style={colour ? { borderColor: `${colour}80`, color: colour, background: `${colour}14` } : { borderColor: "var(--panel-border)", color: "var(--foreground-muted)" }}
    >
      {children}
    </span>
  );
}

/** A labelled view panel. On every disturbance all three panels pulse together, tying the levels to one event. */
function Pane({ title, subtitle, pulseKey, className = "", children }: { title: string; subtitle: string; pulseKey: number; className?: string; children: ReactNode }) {
  return (
    <section className={`relative flex min-w-0 flex-col rounded-xl border border-panel-border bg-panel p-3 ${className}`}>
      {pulseKey > 0 && (
        <motion.div
          key={pulseKey}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl border-2 border-accent"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2 }}
        />
      )}
      <div className="mb-2">
        <h3 className="text-sm font-bold uppercase tracking-wide">{title}</h3>
        <p className="text-[11px] text-foreground-muted">{subtitle}</p>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}
