"use client";

import { AnimatePresence, motion } from "motion/react";
import { K_FESCN, predictedShift, reactionQuotient, solutionColor, speciesOf, type Shift } from "@/chem-engine/equilibrium/thiocyanate";
import { QUANTITY_COLOR, rgbString } from "@/constants/theme";
import { CHECK_QUESTIONS, LE_CHATELIER_STATEMENT, LESSON_STEPS, STRESSES, type LessonStep } from "./lessonScript";
import type { SimEvent, SimSnapshot, StressKind } from "./useThiocyanateEquilibrium";

export interface ResultRow {
  stress: StressKind;
  prediction: string;
  correct: boolean;
  qAfter: number;
  shift: Shift;
  colourBefore: string;
  colourAfter: string;
  /** "Dilution only" colour — the state right after the change, before any shift. */
  colourNoShift: string;
  settled: boolean;
}

interface NarrationPanelProps {
  step: LessonStep;
  stepIndex: number;
  snapshot: SimSnapshot;
  mixEvent?: SimEvent;
  mixSettled: boolean;
  predictions: Partial<Record<StressKind, string>>;
  onPredict: (stress: StressKind, optionId: string) => void;
  results: ResultRow[];
  principleRevealed: boolean;
  onRevealPrinciple: () => void;
  answers: Record<string, string>;
  onAnswer: (questionId: string, optionId: string) => void;
  canNext: boolean;
  onNext: () => void;
  onMix: () => void;
  onRestart: () => void;
  onResetBench: () => void;
}

const LEVEL = {
  lab: { label: "See", colour: "#e5e5e7" },
  particle: { label: "Particles", colour: QUANTITY_COLOR.particle },
  symbolic: { label: "Symbols", colour: QUANTITY_COLOR.Q },
} as const;

function LevelLine({ level, children }: { level: keyof typeof LEVEL; children: React.ReactNode }) {
  const { label, colour } = LEVEL[level];
  return (
    <li className="flex gap-2">
      <span className="mt-0.5 h-fit shrink-0 rounded px-1.5 py-px text-[10px] font-bold uppercase tracking-wide" style={{ color: colour, border: `1px solid ${colour}55` }}>
        {label}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Swatch({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span className="inline-block h-5 w-8 rounded border border-white/30" style={{ background: colour }} />
      {label}
    </span>
  );
}

/**
 * The teacher's voice. Drives predict → observe → explain: the learner
 * commits to a prediction, the reagent unlocks only after that, and the
 * explanation (across all three levels) appears only once the system has
 * actually settled.
 */
export function NarrationPanel(props: NarrationPanelProps) {
  const { step, stepIndex, canNext, onNext } = props;
  const nextStep = LESSON_STEPS[stepIndex + 1];

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence mode="wait">
        <motion.section
          key={stepIndex}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="rounded-xl border border-panel-border bg-panel p-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-muted">
            Step {stepIndex + 1} of {LESSON_STEPS.length}
          </p>
          <h2 className="mb-3 text-lg font-bold">{step.title}</h2>
          <StepBody {...props} />
        </motion.section>
      </AnimatePresence>

      {nextStep && (
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition disabled:cursor-not-allowed disabled:bg-panel disabled:text-foreground-muted"
        >
          {canNext ? `Next: ${nextStep.title} →` : "Finish this step to continue"}
        </button>
      )}

      {props.results.length > 0 && step.kind !== "principle" && <ResultsTable rows={props.results} />}

      <button type="button" onClick={props.onRestart} className="self-start text-xs text-foreground-muted underline-offset-2 hover:underline">
        Restart lesson
      </button>
    </div>
  );
}

function StepBody(props: NarrationPanelProps) {
  const { step } = props;
  switch (step.kind) {
    case "observe":
      return <ObserveBody {...props} />;
    case "predict":
      return <PredictBody {...props} stress={step.stress} />;
    case "principle":
      return <PrincipleBody {...props} />;
    case "check":
      return <CheckBody {...props} />;
    case "explore":
      return <ExploreBody {...props} />;
  }
}

function ObserveBody({ snapshot, mixSettled, onMix }: NarrationPanelProps) {
  if (!snapshot.mixed) {
    return (
      <div className="space-y-3 text-sm">
        <p>
          On the bench: <strong>iron(III) chloride</strong> solution (pale yellow, it contains Fe³⁺ ions) and{" "}
          <strong>potassium thiocyanate</strong> solution (colourless, it contains SCN⁻ ions).
        </p>
        <p className="text-foreground-muted">Mix them and keep an eye on all three panels at once.</p>
        <button type="button" onClick={onMix} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
          Mix the two solutions
        </button>
      </div>
    );
  }
  if (!mixSettled) {
    return <p className="text-sm">Watch the colour develop. In the particle lens, Fe³⁺ and SCN⁻ ions are pairing up into a new ion…</p>;
  }
  return (
    <div className="space-y-3 text-sm">
      <p>
        A <strong>red</strong> colour: a new ion, [Fe(SCN)]²⁺, has formed. But look closer:
      </p>
      <ul className="space-y-2">
        <LevelLine level="particle">Not every ion reacted. Plenty of free Fe³⁺ and SCN⁻ are still there.</LevelLine>
        <LevelLine level="particle">
          Complexes keep forming (pink flashes) <em>and</em> breaking apart (cyan flashes), even now.
        </LevelLine>
        <LevelLine level="lab">Yet the colour stays steady, because both happen at the same rate (check the rate bars).</LevelLine>
        <LevelLine level="symbolic">Q has reached K and stays there. This is a dynamic equilibrium.</LevelLine>
      </ul>
      <p className="text-foreground-muted">Now let&apos;s disturb it, four different ways. Predict first, every time.</p>
    </div>
  );
}

function PredictBody({ stress: kind, predictions, onPredict, results }: NarrationPanelProps & { stress: StressKind }) {
  const stress = STRESSES[kind];
  const chosen = predictions[kind];
  const row = results.find((r) => r.stress === kind);

  return (
    <div className="space-y-3 text-sm">
      <p className="font-semibold">{stress.question}</p>
      <div className="grid gap-1.5" role="radiogroup" aria-label="Your prediction">
        {stress.options.map((o) => {
          const isChosen = chosen === o.id;
          const locked = Boolean(row);
          const isCorrect = o.id === stress.correct;
          let cls = "border-panel-border hover:border-accent";
          if (isChosen) cls = "border-accent bg-accent/15";
          if (row?.settled && isCorrect) cls = "border-emerald-400 bg-emerald-400/10";
          else if (row?.settled && isChosen && !isCorrect) cls = "border-red-400 bg-red-400/10";
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={isChosen}
              disabled={locked}
              onClick={() => onPredict(kind, o.id)}
              className={`rounded-lg border px-3 py-2 text-left transition ${cls} disabled:cursor-default`}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {chosen && !row && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg bg-accent/10 px-3 py-2 font-semibold text-accent">
          Prediction locked in. {stress.action}
        </motion.p>
      )}
      {!chosen && <p className="text-xs text-foreground-muted">The reagent unlocks once you&apos;ve made a prediction.</p>}

      {row && !row.settled && (
        <p className="text-foreground-muted">
          Watching… Q jumped to <span style={{ color: QUANTITY_COLOR.Q }}>{row.qAfter.toFixed(0)}</span>, so the system is
          shifting <strong>{row.shift}</strong>. Wait for Q to settle back on K.
        </p>
      )}

      {row?.settled && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <p className={`font-semibold ${row.correct ? "text-emerald-400" : "text-red-400"}`}>
            {row.correct ? "✓ Your prediction was right." : "✗ Not what happened. Here's why:"}
          </p>
          <ul className="space-y-2">
            <LevelLine level="lab">{stress.explain.lab}</LevelLine>
            <LevelLine level="particle">{stress.explain.particle}</LevelLine>
            <LevelLine level="symbolic">{stress.explain.symbolic(row.qAfter.toFixed(0), String(K_FESCN))}</LevelLine>
          </ul>
          <div className="flex flex-wrap gap-3">
            <Swatch colour={row.colourBefore} label="before" />
            {kind === "add-water" && <Swatch colour={row.colourNoShift} label="dilution only" />}
            <Swatch colour={row.colourAfter} label="after" />
          </div>
        </motion.div>
      )}
    </div>
  );
}

function PrincipleBody({ results, principleRevealed, onRevealPrinciple }: NarrationPanelProps) {
  return (
    <div className="space-y-3 text-sm">
      <p>Here&apos;s everything you did. Read across each row: what did you change, and which way did the system move?</p>
      <ResultsTable rows={results} />
      {!principleRevealed ? (
        <>
          <p className="text-foreground-muted">
            What&apos;s the pattern? Think about it before you reveal it. Hint: each time, did the shift undo your change or
            add to it?
          </p>
          <button type="button" onClick={onRevealPrinciple} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
            Reveal the principle
          </button>
        </>
      ) : (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <ul className="space-y-1.5 text-foreground-muted">
            <li>You added SCN⁻ or Fe³⁺ → it shifted forward, <em>using up</em> what you added.</li>
            <li>You removed Fe³⁺ → it shifted backward, <em>making some back</em>.</li>
            <li>You diluted (fewer particles per mL) → it shifted toward the side with <em>more</em> particles.</li>
          </ul>
          <blockquote className="rounded-lg border-l-4 border-accent bg-accent/10 px-3 py-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-accent">Le Chatelier&apos;s principle</p>
            <p className="mt-1">{LE_CHATELIER_STATEMENT}</p>
          </blockquote>
          <p>
            <strong>The same thing in Q–K language:</strong> a change that pushes Q below K makes it shift forward, and one
            that pushes Q above K makes it shift backward. And <strong>K itself never moved</strong> (check the dashed
            marker). Concentration changes can&apos;t change K; only a temperature change can.
          </p>
        </motion.div>
      )}
    </div>
  );
}

function CheckBody({ answers, onAnswer }: NarrationPanelProps) {
  return (
    <div className="space-y-5 text-sm">
      {CHECK_QUESTIONS.map((q, i) => {
        const answer = answers[q.id];
        return (
          <div key={q.id} className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-foreground-muted">
              Q{i + 1} · {q.format}
            </p>
            {q.prompt.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <div className="grid gap-1.5">
              {q.options.map((o) => {
                let cls = "border-panel-border hover:border-accent";
                if (answer) {
                  if (o.id === q.correct) cls = "border-emerald-400 bg-emerald-400/10";
                  else if (o.id === answer) cls = "border-red-400 bg-red-400/10";
                  else cls = "border-panel-border opacity-60";
                }
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={Boolean(answer)}
                    onClick={() => onAnswer(q.id, o.id)}
                    className={`rounded-lg border px-3 py-1.5 text-left text-[13px] transition ${cls}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {answer && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-foreground-muted">
                <span className={answer === q.correct ? "font-semibold text-emerald-400" : "font-semibold text-red-400"}>
                  {answer === q.correct ? "Correct. " : "Not quite. "}
                </span>
                {q.explanation}
              </motion.p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ExploreBody({ snapshot, onMix, onResetBench }: NarrationPanelProps) {
  return (
    <div className="space-y-3 text-sm">
      <p>Every reagent is unlocked. Run your own experiments, and predict before each drop.</p>
      <ul className="list-disc space-y-1 pl-5 text-foreground-muted">
        <li>Dilute twice, then add KSCN. Can you get the colour back?</li>
        <li>Remove Fe³⁺, then add Fe³⁺. Does it return to the same red?</li>
        <li>Watch Q on the gauge each time: which changes push it left, which push it right?</li>
      </ul>
      {snapshot.mixed ? (
        <button type="button" onClick={onResetBench} className="rounded-lg border border-panel-border px-4 py-2 text-sm font-semibold hover:border-accent">
          Empty the flask and start over
        </button>
      ) : (
        <button type="button" onClick={onMix} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
          Mix a fresh flask
        </button>
      )}
    </div>
  );
}

function ResultsTable({ rows }: { rows: ResultRow[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-panel-border bg-panel">
      <table className="w-full text-left text-xs">
        <thead className="text-foreground-muted">
          <tr className="border-b border-panel-border">
            <th className="px-2 py-1.5 font-semibold">Change</th>
            <th className="px-2 py-1.5 font-semibold">Q right after</th>
            <th className="px-2 py-1.5 font-semibold">Shift</th>
            <th className="px-2 py-1.5 font-semibold">Colour</th>
            <th className="px-2 py-1.5 font-semibold">You</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.stress} className="border-b border-panel-border/50 last:border-0">
              <td className="px-2 py-1.5">{STRESSES[r.stress].change}</td>
              <td className="px-2 py-1.5 font-mono" style={{ color: QUANTITY_COLOR.Q }}>
                {r.qAfter.toFixed(0)} {r.qAfter < K_FESCN ? "< K" : "> K"}
              </td>
              <td className="px-2 py-1.5">{r.shift === "forward" ? "→ forward" : r.shift === "backward" ? "← backward" : "none"}</td>
              <td className="px-2 py-1.5">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-4 rounded-sm" style={{ background: r.colourBefore }} />→
                  <span className="inline-block h-3 w-4 rounded-sm" style={{ background: r.settled ? r.colourAfter : "transparent" }} />
                </span>
              </td>
              <td className="px-2 py-1.5">{r.settled ? (r.correct ? "✓" : "✗") : "…"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Builds one results row per lesson disturbance from the event log. */
export function buildResults(events: SimEvent[], snapshot: SimSnapshot, predictions: Partial<Record<StressKind, string>>, isSettled: (e: SimEvent, next?: SimEvent) => boolean): ResultRow[] {
  const rows: ResultRow[] = [];
  for (const [kind, prediction] of Object.entries(predictions) as [StressKind, string][]) {
    const index = events.findIndex((e) => e.kind === kind);
    if (index === -1) continue;
    const ev = events[index];
    const next = events[index + 1];
    const settled = isSettled(ev, next);
    const finalState = next ? next.before : snapshot.state;
    const qAfter = reactionQuotient(speciesOf(ev.after));
    rows.push({
      stress: kind,
      prediction,
      correct: prediction === STRESSES[kind].correct,
      qAfter,
      shift: predictedShift(qAfter),
      colourBefore: rgbString(solutionColor(speciesOf(ev.before))),
      colourAfter: rgbString(solutionColor(speciesOf(finalState))),
      colourNoShift: rgbString(solutionColor(speciesOf(ev.after))),
      settled,
    });
  }
  const order = ["add-scn", "add-fe", "add-oxalate", "add-water"];
  return rows.sort((a, b) => order.indexOf(a.stress) - order.indexOf(b.stress));
}
