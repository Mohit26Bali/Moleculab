"use client";

import { useEffect, useState } from "react";
import { LENS_COLOR } from "@/constants/theme";
import { locateFromConfig, PERIOD_LENGTHS, subshellsOfPeriod } from "@/chem-engine/periodic/locate";
import { permanentName, systematicName, systematicSymbol } from "@/chem-engine/periodic/nomenclature";
import { ELEMENTS, groundState, shellCounts, type Element } from "@/chem-engine/periodic/table";
import { metalWithWater } from "@/chem-engine/reactions/metalWater";
import { boxDiagram, configure, coreNotation } from "@/chem-engine/structure/configuration";
import { OrbitalBoxes } from "@/components/chem/OrbitalBoxes";
import { ReactionRack, extentAt } from "@/components/chem/ReactionRack";
import { TableMap } from "@/components/chem/TableMap";
import { ShellAtom } from "@/components/home/ShellAtom";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { BR, CHECK_QUESTIONS, LESSON_STEPS } from "./lessonScript";

type Stage = "idle" | "running" | "done";

const PERIOD_COLOURS = ["#38bdf8", "#a78bfa"];
const BLOCK_ORDER = ["s", "p", "d", "f"] as const;
const BLOCK_LEGEND = BLOCK_ORDER.map((b) => ({ label: `${b}-block`, colour: LENS_COLOR.block[b] }));
const CHAR_LEGEND = (["metal", "metalloid", "non-metal", "unknown"] as const).map((c) => ({ label: c === "unknown" ? "not measured" : c, colour: LENS_COLOR.character[c] }));
const FAMILY: Record<number, { colour: string; label: string }> = {
  1: { colour: "#f87171", label: "group 1: soft metals, fizz in water" },
  17: { colour: "#a3e635", label: "group 17: coloured, reactive non-metals" },
  18: { colour: "#facc15", label: "group 18: gases that barely react" },
};
const ROOTS = ["nil", "un", "bi", "tri", "quad", "pent", "hex", "sept", "oct", "enn"];
const bySymbol = (s: string) => ELEMENTS.find((e) => e.symbol === s)!;
const pretty = (eq: string) => eq.replace(/([A-Za-z)])(\d)/g, (_m, a: string, d: string) => `${a}${"₀₁₂₃₄₅₆₇₈₉"[Number(d)]}`).replace("->", "→");

/** Lesson 3.2 — The modern table. */
export function ModernTableLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<"plain" | "families">("plain");
  const [seen, setSeen] = useState<Set<string>>(new Set(["plain"]));
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [benchMode, setBenchMode] = useState<"locate" | "names">("locate");
  const [benchZ, setBenchZ] = useState(46);
  const [nameZ, setNameZ] = useState("120");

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
  if (step.kind === "observe") canNext = seen.size === 2;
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
    setView("plain");
    setSeen(new Set(["plain"]));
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
  let seeSub = "The long form of the periodic table (NCERT layout)";
  let particlesSub = "Inside the atoms";

  const blockColour = (e: Element, upTo = 4) => (BLOCK_ORDER.indexOf(e.block) < upTo ? LENS_COLOR.block[e.block] : null);

  if (step.kind === "observe") {
    see = view === "plain" ? <TableMap colourOf={() => null} caption="118 elements, in order of atomic number" /> : <TableMap colourOf={(e) => (e.group && FAMILY[e.group] ? FAMILY[e.group].colour : null)} legend={Object.values(FAMILY).map((f) => ({ label: f.label, colour: f.colour }))} />;
    seeSub = view === "plain" ? "Ordered by Z" : "Families with shared chemistry";
    particles = <p className="text-sm text-foreground-muted">{view === "plain" ? "Each step to the right adds one proton and one electron. The rows are uneven: 2, 8, 8, 18, 18, 32, 32. Why those numbers?" : "Elements in the same column behave alike. Why should a column share its chemistry?"}</p>;
    particlesSub = "Questions to answer";
    symbols = <WorkingLines lines={[{ text: "Modern periodic law: the properties of the elements are a periodic function of their atomic numbers." }]} />;
  } else if (round?.id === "period") {
    const lit = done ? 7 : acted ? Math.min(7, Math.floor(prog * 7.999) + 1) : 0;
    see = <TableMap colourOf={(e) => (e.period <= lit ? PERIOD_COLOURS[(e.period - 1) % 2] : null)} ring={["Na"]} caption={lit ? `Periods 1 to ${lit}` : "Sodium is ringed"} />;
    particles = <ShellAtom Z={11} shells={shellCounts(groundState(11))} className="h-36 w-36" />;
    particlesSub = "Sodium: 2, 8, 1";
    symbols = <WorkingLines lines={[...Array.from({ length: lit }, (_, i) => ({ text: `period ${i + 1}: ${subshellsOfPeriod(i + 1).join(" ")} → ${PERIOD_LENGTHS[i]} elements` })), ...(done ? [{ text: `Pd: [Kr] 4d¹⁰, no 5s electron, yet in period 5 (the one exception)`, muted: true }] : [])]} />;
  } else if (round?.id === "group") {
    see = <ReactionRack vessels={["Li", "Na", "K"].map((m) => { const r = metalWithWater(m); return { label: m, sub: "cold water", vigour: r.vigour, extent: extentAt(r.vigour, prog), floats: r.floats, melts: r.melts, alkali: r.alkali, cloudy: r.cloudy, flame: r.flame }; })} caption="Group 1 in water with phenolphthalein" />;
    seeSub = "Group 1 on the bench";
    particles = (
      <div className="flex flex-wrap justify-center gap-2">
        {[3, 11, 19].map((Z) => (
          <figure key={Z} className="flex flex-col items-center">
            <ShellAtom Z={Z} shells={shellCounts(groundState(Z))} className="h-24 w-24" />
            <figcaption className="text-[11px] text-foreground-muted">
              {ELEMENTS[Z - 1].symbol}: {coreNotation(configure(Z))}
            </figcaption>
          </figure>
        ))}
      </div>
    );
    particlesSub = "One outer electron each";
    symbols = <WorkingLines lines={["Li", "Na", "K"].map((m) => ({ text: pretty(metalWithWater(m).equation), strong: done }))} />;
  } else if (round?.id === "blocks") {
    const upTo = done ? 4 : acted ? Math.min(4, Math.floor(prog * 4) + 1) : 0;
    see = <TableMap colourOf={(e) => blockColour(e, upTo)} legend={BLOCK_LEGEND.slice(0, upTo)} ring={acted ? [] : ["Ca", "Ga"]} />;
    particles = <OrbitalBoxes order={["4s", "3d", "4p"]} boxes={boxDiagram(configure(30))} title="Zinc: 3d full after Sc to Zn" highlight={acted ? ["3d"] : []} />;
    particlesSub = "Ten d electrons, ten columns";
    symbols = (
      <WorkingLines
        lines={[
          { text: "s-block: ns¹⁻²" },
          { text: "p-block: ns² np¹⁻⁶" },
          { text: "d-block: (n−1)d¹⁻¹⁰ ns⁰⁻²" },
          { text: "f-block: (n−2)f¹⁻¹⁴ (n−1)d⁰⁻¹ ns²" },
          ...(done ? [{ text: "exceptions to these: Cr, Cu, Pd and others in d; Th (6d²), Lr (7p¹) in f", muted: true }] : []),
        ]}
      />
    );
  } else if (round?.id === "locate") {
    const br = bySymbol("Br");
    see = <TableMap colourOf={(e) => (acted && (e.period === br.period || e.group === br.group) ? (e.symbol === "Br" ? "#facc15" : "#38bdf8") : null)} ring={done ? ["Br"] : []} caption={done ? "Period 4 × group 17 = bromine" : "Where is it?"} />;
    particles = <OrbitalBoxes order={["4s", "3d", "4p"]} boxes={boxDiagram(configure(35))} title="[Ar] 3d¹⁰ 4s² 4p⁵" highlight={acted ? ["4p"] : []} />;
    particlesSub = "The last electron went into 4p";
    symbols = <WorkingLines lines={acted ? BR.working.map((w, i) => ({ text: w, strong: done && i === BR.working.length - 1 })) : [{ text: "[Ar] 3d¹⁰ 4s² 4p⁵" }]} />;
  } else if (round?.id === "metals") {
    see = <TableMap colourOf={(e) => (acted ? LENS_COLOR.character[e.character] : null)} legend={acted ? CHAR_LEGEND : undefined} ring={done ? ["B", "Si", "Ge", "As", "Sb", "Te"] : []} />;
    particles = <p className="text-sm">{acted ? "Moving right, atoms hold their electrons harder (less metallic); moving down, less hard (more metallic). The two effects cancel along a diagonal." : "Where do the metals stop?"}</p>;
    particlesSub = "Why a diagonal";
    symbols = <WorkingLines lines={done ? [{ text: "metalloids: B, Si, Ge, As, Sb, Te", strong: true }, { text: "borderline: Po, At", muted: true }, { text: "Z ≥ 104: too few atoms made to tell", muted: true }] : [{ text: "metallic character: ↓ across a period, ↑ down a group" }]} />;
  } else if (round?.id === "names") {
    const digits = "120".split("").map(Number);
    const shown = done ? 3 : acted ? Math.min(3, Math.ceil(prog * 3)) : 0;
    see = (
      <div className="flex flex-wrap items-center justify-center gap-2 py-6">
        {digits.map((d, i) => (
          <div key={i} className={`flex w-16 flex-col items-center rounded-lg border p-2 ${i < shown ? "border-accent" : "border-panel-border opacity-50"}`}>
            <span className="font-mono text-2xl">{d}</span>
            <span className="text-sm">{i < shown ? ROOTS[d] : "?"}</span>
          </div>
        ))}
        <span className="text-2xl">+</span>
        <div className="flex w-16 flex-col items-center rounded-lg border border-panel-border p-2">
          <span className="font-mono text-sm text-foreground-muted">ending</span>
          <span className="text-sm">ium</span>
        </div>
      </div>
    );
    seeSub = "One root per digit";
    particles = (
      <table className="w-full text-xs">
        <tbody>
          {[113, 114, 115, 116, 117, 118].map((Z) => (
            <tr key={Z} className="border-t border-panel-border">
              <td className="py-0.5 font-mono">{Z}</td>
              <td className="py-0.5 text-foreground-muted">
                {systematicName(Z)} ({systematicSymbol(Z)})
              </td>
              <td className="py-0.5">
                → {permanentName(Z)!.name} ({permanentName(Z)!.symbol})
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    particlesSub = "Old systematic names → permanent names";
    symbols = <WorkingLines lines={done ? [{ text: `120 → un + bi + nil + ium = ${systematicName(120)}`, strong: true }, { text: `symbol: ${systematicSymbol(120)}` }] : [{ text: "0 nil · 1 un · 2 bi · 3 tri · 4 quad · 5 pent · 6 hex · 7 sept · 8 oct · 9 enn" }]} />;
  } else if (step.kind === "explore") {
    if (benchMode === "locate") {
      const e = ELEMENTS[benchZ - 1];
      const c = groundState(benchZ);
      const loc = locateFromConfig(c);
      const agrees = loc.period === e.period && loc.group === e.group && loc.block === e.block;
      see = <TableMap colourOf={(x) => (x.period === e.period || (e.group !== null && x.group === e.group) ? "#38bdf8" : null)} ring={[e.symbol]} onSelect={(s) => setBenchZ(bySymbol(s).Z)} caption={`${e.name}: period ${e.period}, ${e.group ? `group ${e.group}` : "f-block row"}, ${e.block}-block`} />;
      seeSub = "Tap any element";
      particles = <ShellAtom Z={benchZ} shells={shellCounts(c)} className="h-36 w-36" />;
      particlesSub = `${e.name}: shells ${shellCounts(c).join(", ")}`;
      symbols = (
        <WorkingLines
          lines={[
            { text: coreNotation(c), strong: true },
            ...loc.working.map((w) => ({ text: w })),
            {
              text: agrees ? "✓ matches the table" : `✗ the rule disagrees with the table here: ${e.symbol === "He" ? "helium is placed over the noble gases (full shell)" : e.symbol === "Pd" ? "palladium has no 5s electron but is in period 5" : "its real configuration doesn't match the f-row place NCERT gives it"}`,
              muted: agrees,
            },
          ]}
        />
      );
    } else {
      const Z = Number(nameZ);
      const ok = Number.isInteger(Z) && Z >= 101 && Z <= 999;
      see = ok ? <p className="py-8 text-center text-3xl font-semibold">{systematicName(Z)}</p> : <p className="text-sm text-red-400">Enter a whole number from 101 to 999.</p>;
      seeSub = "Systematic name";
      particles = ok ? <p className="py-8 text-center font-mono text-4xl">{systematicSymbol(Z)}</p> : null;
      particlesSub = "Symbol";
      symbols = ok ? <WorkingLines lines={[{ text: `${String(Z).split("").map((d) => ROOTS[Number(d)]).join(" + ")} + ium` }, { text: permanentName(Z) ? `permanent name: ${permanentName(Z)!.name} (${permanentName(Z)!.symbol})` : "no permanent name yet: the systematic name is the one in use", strong: true }]} /> : null;
    }
  } else {
    see = <TableMap colourOf={(e) => blockColour(e)} legend={BLOCK_LEGEND} />;
    seeSub = "Blocks, periods and groups";
    particles = <p className="text-sm">Rows are shells filling; columns are shared outer configurations; blocks are the subshell being filled. The table is the Aufbau order of lesson 2.7, laid out flat.</p>;
    particlesSub = "Why the table looks like this";
    symbols = patternRevealed || step.kind !== "pattern" ? <WorkingLines lines={[{ text: "period = shell being filled (Pd the exception)" }, { text: "group = shared valence configuration", strong: true }, { text: "block = subshell being filled" }]} /> : <p className="text-sm text-foreground-muted">Reveal the summary.</p>;
  }

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>The modern table orders the elements by atomic number. Look at it bare, then with three families picked out.</p>
          <div className="flex gap-2">
            {(
              [
                ["plain", "Ordered by Z"],
                ["families", "Three families"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  setSeen((s) => new Set(s).add(v));
                  pulse();
                }}
                className={pill(view === v)}
              >
                {label}
                {seen.has(v) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && (
            <LevelLines
              levels={{
                see: "Rows of uneven length; columns of elements that behave alike.",
                particles: "Lesson 2.7's configurations explain both.",
                symbols: "Properties repeat with atomic number: the modern periodic law.",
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
          prompt={<p>Periods, groups and blocks all come from the configurations. Summarise how.</p>}
          buttonLabel="Reveal the summary"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="The modern table">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Modern periodic law:</strong> properties are a periodic function of atomic number.
              </li>
              <li>
                <strong>Period</strong> = the shell being filled; lengths 2, 8, 8, 18, 18, 32, 32 are the capacities of the subshells filled in each. (Palladium is the one exception to &quot;highest n in use&quot;.)
              </li>
              <li>
                <strong>Group</strong> = shared valence configuration, so shared chemistry: every group-1 metal reacts with water to give MOH and H₂.
              </li>
              <li>
                <strong>Blocks</strong> s, p, d, f are named for the subshell being filled. NCERT puts La and Ac in group 3, with Ce–Lu and Th–Lr below.
              </li>
              <li>
                <strong>Metals, metalloids, non-metals</strong>: the border is the staircase B, Si, Ge, As, Sb, Te.
              </li>
              <li>
                <strong>Names for Z &gt; 100:</strong> one root per digit + ium; permanent names now exist up to 118.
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
                ["locate", "Locate any element"],
                ["names", "Name generator"],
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
          {benchMode === "locate" ? (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="locate-z" className="text-foreground-muted">
                Element
              </label>
              <select id="locate-z" value={benchZ} onChange={(e) => setBenchZ(Number(e.target.value))} className="w-full min-w-0 rounded border border-panel-border bg-background px-2 py-1">
                {ELEMENTS.map((e) => (
                  <option key={e.Z} value={e.Z}>
                    {e.Z} · {e.symbol} · {e.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="name-z" className="text-foreground-muted">
                Atomic number
              </label>
              <input id="name-z" value={nameZ} inputMode="numeric" onChange={(e) => setNameZ(e.target.value)} className="w-24 rounded border border-panel-border bg-background px-2 py-1 font-mono" />
            </div>
          )}
        </>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 3 Classification and Periodicity" }, { label: "3.2" }]}
      title="The modern table"
      chips={[{ label: "Syllabus · Unit 3: “modern periodic law and the present form of periodic table; nomenclature for Z > 100”" }, { label: "NCERT Class XI · Ch. 3" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      subtitles={{ see: seeSub, particles: particlesSub, symbols: "The rules" }}
      pulseKey={pulseKey}
    />
  );
}
