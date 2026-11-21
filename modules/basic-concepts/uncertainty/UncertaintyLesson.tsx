"use client";

import { useEffect, useState } from "react";
import { significantDigitMask } from "@/chem-engine/basic-concepts/sigFigs";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { SigFigCalculator } from "../tools/SigFigCalculator";
import { UnitChainBuilder } from "../tools/UnitChainBuilder";
import { CylinderSee, CylinderSymbols, CylinderUpClose } from "./CylinderScene";
import { CHECK_QUESTIONS, CYLINDER, DIGIT_NUMBERS, LESSON_STEPS, LEVEL_LABELS, STUDENTS, cellFor, readingFor, type Cell, type RoundId } from "./lessonScript";
import {
  BalancesSee,
  BalancesSymbols,
  BalancesUpClose,
  DigitHighlighter,
  DigitsSee,
  DigitsSymbols,
  DigitsUpClose,
  RectangleSee,
  RectangleSymbols,
  RectangleUpClose,
  RoundingSee,
  RoundingSymbols,
  RoundingUpClose,
} from "./NumbersScenes";
import { StudentGrid, StudentsSee, StudentsSymbols, StudentsUpClose } from "./StudentsScene";

const START_EYE = 12;
const WATCH_MS: Record<RoundId, number> = { parallax: 1400, students: 700, digits: 900, multiply: 1200, add: 1000, when: 2300 };

/** Lesson 1.3 — How sure is a measurement? */
export function UncertaintyLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [trueLevel, setTrueLevel] = useState<number>(CYLINDER.trueLevel);
  const [eyeLevel, setEyeLevel] = useState(START_EYE);
  const [predictions, setPredictions] = useState<Partial<Record<RoundId, string>>>({});
  const [placements, setPlacements] = useState<Record<string, Cell | undefined>>({});
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [digits, setDigits] = useState<Record<string, number[]>>({});
  const [acted, setActed] = useState<Partial<Record<RoundId, boolean>>>({});
  const [revealed, setRevealed] = useState<Partial<Record<RoundId, boolean>>>({});
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchGuess, setBenchGuess] = useState("");

  const step = LESSON_STEPS[stepIndex];
  const round = step.kind === "predict" ? step.round : null;

  // Reveal a round a moment after its experiment starts, so the animation plays first.
  const actedId = round && acted[round.id] && !revealed[round.id] ? round.id : null;
  useEffect(() => {
    if (!actedId) return;
    const t = setTimeout(() => setRevealed((r) => ({ ...r, [actedId]: true })), WATCH_MS[actedId]);
    return () => clearTimeout(t);
  }, [actedId]);

  const eyeIsLevel = Math.abs(eyeLevel - trueLevel) <= 0.3;

  const studentsComplete = STUDENTS.every((s) => placements[s.id]);
  const studentsCorrect = STUDENTS.every((s) => placements[s.id] === cellFor(s.summary));
  const digitsCorrect = DIGIT_NUMBERS.every((n) => {
    const mask = significantDigitMask(n.text);
    const chosen = new Set(digits[n.text] ?? []);
    return mask.every((m, i) => m === null || m === chosen.has(i));
  });

  const hasPrediction = (id: RoundId) => (id === "students" ? studentsComplete : id === "digits" ? true : Boolean(predictions[id]));
  const phaseOf = (id: RoundId): RoundPhase => (revealed[id] ? "revealed" : acted[id] ? "watching" : hasPrediction(id) ? "ready" : "choosing");

  let canNext = false;
  if (step.kind === "observe") canNext = eyeIsLevel;
  else if (round) canNext = Boolean(revealed[round.id]);
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((q) => answers[q.id]);

  const act = (id: RoundId) => {
    setActed((a) => ({ ...a, [id]: true }));
    setPulseKey((k) => k + 1);
    if (id === "parallax") setEyeLevel(trueLevel + CYLINDER.lookFromAboveBy);
  };

  const restart = () => {
    setStepIndex(0);
    setTrueLevel(CYLINDER.trueLevel);
    setEyeLevel(START_EYE);
    setPredictions({});
    setPlacements({});
    setSelectedStudent(null);
    setDigits({});
    setActed({});
    setRevealed({});
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  const newSample = () => {
    setTrueLevel(Math.round((8 + Math.random() * 38) * 10) / 10);
    setBenchGuess("");
    setPulseKey((k) => k + 1);
  };

  // ── Which scene the three panes show ──
  const sceneId = step.kind === "predict" ? step.round.id : step.kind === "observe" || step.kind === "explore" ? "parallax" : "pattern";
  const cylinderProps = { trueLevel, eyeLevel, onEyeLevel: step.kind === "observe" || step.kind === "explore" || (round?.id === "parallax" && revealed.parallax) ? setEyeLevel : undefined };
  let see, upClose, symbols;
  switch (sceneId) {
    case "students":
      see = <StudentsSee />;
      upClose = <StudentsUpClose />;
      symbols = <StudentsSymbols revealed={Boolean(revealed.students)} />;
      break;
    case "digits":
      see = <DigitsSee />;
      upClose = <DigitsUpClose revealed={Boolean(revealed.digits)} />;
      symbols = <DigitsSymbols revealed={Boolean(revealed.digits)} />;
      break;
    case "multiply":
      see = <RectangleSee showBand={Boolean(acted.multiply)} />;
      upClose = <RectangleUpClose showBand={Boolean(acted.multiply)} />;
      symbols = <RectangleSymbols done={Boolean(acted.multiply)} />;
      break;
    case "add":
      see = <BalancesSee done={Boolean(acted.add)} />;
      upClose = <BalancesUpClose done={Boolean(acted.add)} />;
      symbols = <BalancesSymbols done={Boolean(acted.add)} />;
      break;
    case "when":
      see = <RoundingSee />;
      upClose = <RoundingUpClose done={Boolean(acted.when)} />;
      symbols = <RoundingSymbols done={Boolean(acted.when)} />;
      break;
    case "pattern":
      see = <RectangleSee showBand />;
      upClose = <BalancesUpClose done />;
      symbols = <RoundingSymbols done />;
      break;
    default:
      see = <CylinderSee {...cylinderProps} />;
      upClose = <CylinderUpClose {...cylinderProps} />;
      symbols =
        step.kind === "explore" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <section>
              <h4 className="mb-2 text-sm font-semibold">Significant-figure calculator</h4>
              <SigFigCalculator />
            </section>
            <section>
              <h4 className="mb-2 text-sm font-semibold">Unit-factor chain</h4>
              <UnitChainBuilder />
            </section>
          </div>
        ) : (
          <CylinderSymbols {...cylinderProps} />
        );
  }

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={() => setStepIndex((i) => i + 1)} onRestart={restart}>
      {step.kind === "observe" &&
        (!eyeIsLevel ? (
          <>
            <p>
              A measuring cylinder holds some water. Its scale is printed on the front of the glass. Drag the <strong>eye</strong> up or down
              until it is level with the <strong>bottom of the curved surface</strong> (the meniscus), then read the volume.
            </p>
            <p className="text-foreground-muted">Watch the dashed line of sight, and where it crosses the scale.</p>
          </>
        ) : (
          <>
            <p>
              Eye level. The reading is <strong className="font-mono">{readingFor(trueLevel, eyeLevel).toFixed(1)} mL</strong>. Now look closer:
            </p>
            <LevelLines
              labels={LEVEL_LABELS}
              levels={{
                see: "The line of sight is horizontal, so it meets the scale exactly at the bottom of the meniscus.",
                particles: `The marks are 1 mL apart. You can count up to ${Math.floor(trueLevel)} for certain; the last digit is your estimate of how far it is between two marks.`,
                symbols: `So the reading ${trueLevel.toFixed(1)} mL has ${trueLevel.toFixed(1).replace(".", "").length} significant figures: the certain digits plus one estimated digit. That's what "significant figures" means.`,
              }}
            />
          </>
        ))}

      {round && (
        <PredictionCard
          question={round.question}
          phase={phaseOf(round.id)}
          options={round.options}
          correct={round.correct}
          chosen={predictions[round.id]}
          onChoose={(id) => setPredictions((p) => ({ ...p, [round.id]: id }))}
          chooser={
            round.id === "students" ? (
              <StudentGrid
                placements={placements}
                selected={selectedStudent}
                onSelect={setSelectedStudent}
                onPlace={(cell) => {
                  if (!selectedStudent) return;
                  setPlacements((p) => ({ ...p, [selectedStudent]: cell }));
                  setSelectedStudent(null);
                }}
                locked={Boolean(acted.students)}
                revealed={Boolean(revealed.students)}
              />
            ) : round.id === "digits" ? (
              <DigitHighlighter
                selections={digits}
                onToggle={(text, i) =>
                  setDigits((d) => {
                    const set = new Set(d[text] ?? []);
                    if (set.has(i)) set.delete(i);
                    else set.add(i);
                    return { ...d, [text]: [...set] };
                  })
                }
                locked={Boolean(acted.digits)}
                revealed={Boolean(revealed.digits)}
              />
            ) : undefined
          }
          isCorrect={round.id === "students" ? studentsCorrect : round.id === "digits" ? digitsCorrect : undefined}
          action={
            <button type="button" onClick={() => act(round.id)} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
              {round.actLabel}
            </button>
          }
          watching={round.watching}
          explanation={round.explanation}
          levelLabels={LEVEL_LABELS}
          after={round.id === "parallax" ? <p className="text-xs text-foreground-muted">The eye is yours again: drag it below the meniscus to see the reading go low.</p> : undefined}
        />
      )}

      {step.kind === "pattern" && (
        <RevealCard
          prompt={<p>Every round was about the same question: how many digits of a number can you actually trust? Think about what decided it each time, then reveal.</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => setPatternRevealed(true)}
        >
          <Principle label="Precision and accuracy">
            <strong>Precision</strong> is how closely repeated measurements agree with each other. <strong>Accuracy</strong> is how close they are to the
            true value. You can have either without the other.
          </Principle>
          <Principle label="Significant figures">
            A measurement records every certain digit plus <strong>one estimated digit</strong>. Leading zeros never count; trailing zeros count only
            with a decimal point; exact numbers (counts, defined conversions) have unlimited significant figures.
          </Principle>
          <Principle label="Calculating">
            × and ÷: keep the <strong>fewest significant figures</strong>. + and −: keep the <strong>fewest decimal places</strong>. Carry guard
            digits and <strong>round once, at the end</strong>. If the part you drop is exactly 5, NCERT keeps an even digit and raises an odd one
            (6.25 → 6.2, 6.35 → 6.4).
          </Principle>
          <Principle label="Dimensional analysis">
            To convert units, multiply by fractions worth exactly 1 (100 cm / 1 m) until the units you don&apos;t want cancel. Defined factors are exact,
            so the answer keeps the measurement&apos;s significant figures. Try it in the Tools step.
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />}

      {step.kind === "explore" && (
        <>
          <p>Practise reading: get a new sample, level your eye, and type your reading.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={newSample} className="rounded-lg border border-panel-border px-3 py-1.5 text-xs hover:border-accent">
              New sample
            </button>
            <label htmlFor="bench-guess" className="text-xs text-foreground-muted">
              Your reading (mL)
            </label>
            <input id="bench-guess" value={benchGuess} onChange={(e) => setBenchGuess(e.target.value)} className="w-20 rounded border border-panel-border bg-background px-2 py-1 font-mono text-sm" />
          </div>
          {benchGuess !== "" && Number.isFinite(Number(benchGuess)) && (
            <p className="text-xs">
              {Math.abs(Number(benchGuess) - trueLevel) <= 0.1
                ? `✓ ${trueLevel.toFixed(1)} mL: within one estimated digit.`
                : `✗ Too ${Number(benchGuess) > trueLevel ? "high" : "low"}: look again${!eyeIsLevel ? ", with your eye level with the bottom of the meniscus" : ""}.`}
              {!/\.\d$/.test(benchGuess.trim()) && " Record one estimated decimal place, e.g. 23.6."}
            </p>
          )}
          <p className="text-foreground-muted">The sig-fig calculator and the unit-factor chain are in the &quot;How we write it&quot; pane, and on the Unit 1 Toolbox page.</p>
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 1 Basic Concepts" }, { label: "1.3" }]}
      title="How sure is a measurement?"
      chips={[{ label: "Syllabus · Unit 1: “Uncertainty in Measurement”" }, { label: "NCERT Class XI · Ch. 1" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      titles={{ particles: "Up close" }}
      subtitles={{
        see: "The instrument or measurement — what you'd see at the bench",
        particles: "Magnified — where the uncertainty lives",
        symbols: "How we write it — digits, rules and working",
      }}
      see={see}
      particles={upClose}
      symbols={symbols}
      pulseKey={pulseKey}
    />
  );
}
