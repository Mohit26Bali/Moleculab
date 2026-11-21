"use client";

import { useEffect, useState } from "react";
import { cariusHalogen, cariusSulfur, combustionProducts, dumasN, empiricalFromCombustion, fromCombustion, kjeldahlN, M_AGX, type Halogen } from "@/chem-engine/organic/quantitative";
import { CheckQuestions } from "@/components/lesson/CheckQuestions";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LevelLines } from "@/components/lesson/LevelLines";
import { PredictionCard } from "@/components/lesson/PredictionCard";
import { Principle, RevealCard } from "@/components/lesson/RevealCard";
import { StepPanel } from "@/components/lesson/StepPanel";
import type { RoundPhase } from "@/components/lesson/types";
import { formatFormula } from "@/lib/formatFormula";
import { WorkingLines } from "../../basic-concepts/concentration/Scenes";
import { useRun } from "../../periodic/ionisation/Scenes";
import { BENCH_COMPOUNDS, CHECK_QUESTIONS, CO2_G, COMB, DUMAS, DUMAS_R, EMP, H2O_G, LESSON_STEPS, MOLAR_MASS, SAMPLE_G } from "./lessonScript";
import { CombustionTrain, Nitrometer } from "./Scenes";

type Stage = "idle" | "running" | "done";
type ObsId = "combustion" | "nitrogen";
type BenchMode = "combustion" | "dumas" | "kjeldahl" | "carius";

const g3 = (x: number) => x.toFixed(3);
const pc = (x: number) => `${x.toFixed(2)} %`;

const num = (s: string) => {
  const v = Number(s);
  return Number.isFinite(v) ? v : NaN;
};

/** Lesson 8.8 — Quantitative analysis. */
export function QuantitativeLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const [seen, setSeen] = useState<Set<ObsId>>(new Set());
  const [obs, setObs] = useState<ObsId>("combustion");
  const run = useRun(5000);
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [patternRevealed, setPatternRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pulseKey, setPulseKey] = useState(0);
  const [mode, setMode] = useState<BenchMode>("combustion");
  const [comb, setComb] = useState(() => {
    const p = combustionProducts("C6H12O6", 0.2);
    return { m: "0.200", co2: g3(p.co2G), h2o: g3(p.h2oG), from: "C6H12O6" };
  });
  const [dum, setDum] = useState({ m: "0.300", v: "50", T: "300", p: "715", aq: "15" });
  const [kj, setKj] = useState({ m: "0.500", M: "1", v: "10", acid: "2" });
  const [car, setCar] = useState({ m: "0.150", w: "0.120", x: "Br" });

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
  const done = stage === "done";

  let canNext = false;
  if (step.kind === "observe") canNext = seen.size === 2 && !run.running;
  else if (round) canNext = done;
  else if (step.kind === "pattern") canNext = patternRevealed;
  else if (step.kind === "check") canNext = CHECK_QUESTIONS.every((qq) => answers[qq.id]);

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
    setSeen(new Set());
    setObs("combustion");
    setPredictions({});
    setStage("idle");
    setPatternRevealed(false);
    setAnswers({});
    setPulseKey(0);
  };

  /** Fill the combustion bench with the masses a pure sample of a compound would give. */
  const generate = (formula: string, m = num(comb.m) || 0.2) => {
    const p = combustionProducts(formula, m);
    setComb({ m: g3(m), co2: g3(p.co2G), h2o: g3(p.h2oG), from: formula });
  };

  const pill = (active: boolean) => `rounded-full border px-2.5 py-1 text-xs disabled:opacity-40 ${active ? "border-accent bg-accent/20" : "border-panel-border hover:border-accent"}`;
  const empLines = (e: ReturnType<typeof empiricalFromCombustion>) => (e.ok ? [...e.rows.map((r) => ({ text: `${r.element}: ${r.percent.toFixed(2)} ÷ ${(r.percent / r.moles).toFixed(0)} = ${r.moles.toFixed(3)} mol → ÷ smallest = ${r.ratio.toFixed(2)}` })), { text: `empirical formula: ${formatFormula(e.formula)}`, strong: true }] : [{ text: e.message, muted: true }]);

  /** The empirical formula, or the engine's reason it can't give one (e.g. no carbon found). */
  const empiricalOrMessage = (r: ReturnType<typeof fromCombustion>) => {
    try {
      return empLines(empiricalFromCombustion(r));
    } catch (e) {
      return [{ text: e instanceof Error ? e.message : String(e), muted: true }];
    }
  };

  // ── panes ──
  let see: React.ReactNode;
  let particles: React.ReactNode;
  let symbols: React.ReactNode;
  let seeSub = "";
  let particlesTitle = "Where the atoms go";

  if (step.kind === "observe") {
    const t = seen.has(obs) ? (run.running ? run.t : 1) : 0;
    if (obs === "combustion") {
      see = <CombustionTrain t={t} sampleG={SAMPLE_G} co2G={CO2_G} h2oG={H2O_G} />;
      seeSub = `${g3(SAMPLE_G)} g of a compound of C, H and O, burned in oxygen over CuO`;
      particles = <p className="text-sm">Every C atom leaves as CO₂, every H atom as H₂O. Each is caught in its own tube, which is weighed before and after.</p>;
      symbols = <WorkingLines lines={[{ text: `CaCl₂ tube: +${g3(H2O_G * t)} g (water)` }, { text: `KOH bulbs: +${g3(CO2_G * t)} g (CO₂)` }]} />;
    } else {
      see = <Nitrometer vML={DUMAS.vML} t={t} />;
      seeSub = `${DUMAS.sampleG} g of a nitrogen compound heated with CuO in CO₂`;
      particles = <p className="text-sm">The nitrogen leaves as N₂ gas. The CO₂ that carries it through is absorbed by the KOH, so only nitrogen collects in the tube.</p>;
      symbols = <WorkingLines lines={[{ text: `${(DUMAS.vML * t).toFixed(1)} mL of N₂ at ${DUMAS.tK} K, ${DUMAS.pMm} mm Hg` }]} />;
    }
  } else if (round?.id === "carbon" || round?.id === "hydrogen") {
    see = <CombustionTrain t={1} sampleG={SAMPLE_G} co2G={CO2_G} h2oG={H2O_G} />;
    seeSub = "Masses gained";
    const bars = [
      { el: "C", pct: COMB.pctC, colour: "#a3e635", shown: round.id === "carbon" ? prog > 0.4 : true },
      { el: "H", pct: COMB.pctH, colour: "#38bdf8", shown: round.id === "hydrogen" ? prog > 0.3 : false },
      { el: "O", pct: COMB.pctO, colour: "#f87171", shown: round.id === "hydrogen" && prog > 0.7 },
    ];
    particles = (
      <div className="w-full space-y-1.5" role="img" aria-label={`Composition: ${bars.filter((b) => b.shown).map((b) => `${b.el} ${b.pct.toFixed(2)} %`).join(", ")}`}>
        {bars.map((b) => (
          <div key={b.el} className="flex items-center gap-2 text-xs">
            <span className="w-4 font-semibold">{b.el}</span>
            <div className="h-4 flex-1 rounded bg-panel-border/40">
              <div className="h-4 rounded transition-all duration-700" style={{ width: b.shown ? `${b.pct}%` : "0%", background: b.colour }} />
            </div>
            <span className="w-14 text-right font-mono">{b.shown ? pc(b.pct) : "?"}</span>
          </div>
        ))}
      </div>
    );
    particlesTitle = "Percentage by mass";
    symbols =
      round.id === "carbon" ? (
        <WorkingLines lines={[{ text: `C = ${g3(CO2_G)} × 12/44 = ${g3(COMB.cG)} g` }, ...(prog > 0.4 ? [{ text: `%C = ${g3(COMB.cG)} ÷ ${g3(SAMPLE_G)} × 100 = ${pc(COMB.pctC)}`, strong: true }] : [])]} />
      ) : (
        <WorkingLines lines={[{ text: `H = ${g3(H2O_G)} × 2/18 = ${g3(COMB.hG)} g → ${pc(COMB.pctH)}` }, ...(prog > 0.7 ? [{ text: `%O = 100 − ${COMB.pctC.toFixed(2)} − ${COMB.pctH.toFixed(2)} = ${pc(COMB.pctO)}`, strong: true }] : [])]} />
      );
  } else if (round?.id === "formula") {
    const rows = EMP.rows;
    const upTo = Math.ceil(prog * (rows.length + 1.5));
    see = (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-foreground-muted">
            <th className="py-1">element</th>
            <th>% (= g in 100 g)</th>
            <th>÷ Ar = mol</th>
            <th>÷ smallest</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.element} className="border-t border-panel-border font-mono">
              <td className="py-1 font-sans font-semibold">{r.element}</td>
              <td>{r.percent.toFixed(2)}</td>
              <td>{i < upTo ? r.moles.toFixed(3) : ""}</td>
              <td className="text-amber-300">{i < upTo - 1 || done ? r.ratio.toFixed(2) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Percentages to the simplest ratio";
    particles = <p className="text-sm">{done && EMP.ok ? `For every O atom: ${EMP.subscripts.C} C and ${EMP.subscripts.H} H.` : "Counting atoms by dividing mass by atomic mass…"}</p>;
    particlesTitle = "Atoms, not grams";
    symbols = <WorkingLines lines={done && EMP.ok ? [{ text: `empirical formula: ${formatFormula(EMP.formula)} = 46 g mol⁻¹` }, { text: `n = ${MOLAR_MASS} ÷ 46 = 1 → ${formatFormula(EMP.formula)}`, strong: true }] : [{ text: "…" }]} />;
  } else if (round?.id === "dumas") {
    see = <Nitrometer vML={DUMAS.vML} t={Math.min(1, prog * 1.6)} />;
    seeSub = "Nitrogen over KOH";
    particles = (
      <WorkingLines
        lines={[
          { text: `p(dry N₂) = ${DUMAS.pMm} − ${DUMAS.aqMm} = ${DUMAS_R.pDryMm} mm` },
          ...(prog > 0.5 ? [{ text: `V at STP = ${DUMAS_R.pDryMm} × ${DUMAS.vML} × 273 / (760 × ${DUMAS.tK}) = ${DUMAS_R.vStpML.toFixed(1)} mL` }] : []),
        ]}
      />
    );
    particlesTitle = "Correcting the gas";
    symbols = <WorkingLines lines={done ? [{ text: `mass of N₂ = 28 × ${DUMAS_R.vStpML.toFixed(1)} / 22400 = ${DUMAS_R.nG.toFixed(4)} g` }, { text: `%N = ${DUMAS_R.nG.toFixed(4)} ÷ ${DUMAS.sampleG} × 100 = ${pc(DUMAS_R.pct)}`, strong: true }] : [{ text: "collecting…" }]} />;
  } else if (step.kind === "explore") {
    particlesTitle = "Working";
    if (mode === "combustion") {
      const m = num(comb.m);
      const co2 = num(comb.co2);
      const h2o = num(comb.h2o);
      if (m > 0 && co2 >= 0 && h2o >= 0) {
        const r = fromCombustion(m, co2, h2o);
        const bad = r.pctO < -0.5;
        see = <CombustionTrain t={1} sampleG={m} co2G={co2} h2oG={h2o} />;
        seeSub = bad ? "C + H come to more than 100 %: check the masses" : `C ${pc(r.pctC)}, H ${pc(r.pctH)}, O ${pc(Math.max(0, r.pctO))}`;
        particles = <WorkingLines lines={[{ text: `C = ${co2} × 12/44 = ${g3(r.cG)} g → ${pc(r.pctC)}` }, { text: `H = ${h2o} × 2/18 = ${g3(r.hG)} g → ${pc(r.pctH)}` }, { text: `O (by difference) = ${pc(r.pctO)}` }]} />;
        symbols = <WorkingLines lines={bad ? [{ text: "percentages over 100 %", muted: true }] : empiricalOrMessage(r)} />;
      } else {
        see = <p className="text-sm text-foreground-muted">Enter the masses, or pick a compound to generate them.</p>;
        particles = null;
        symbols = null;
      }
    } else if (mode === "dumas") {
      const r = dumasN(num(dum.m), num(dum.v), num(dum.T), num(dum.p), num(dum.aq));
      see = <Nitrometer vML={num(dum.v) || 0} t={1} maxML={Math.max(60, Math.ceil((num(dum.v) || 0) / 10) * 10)} />;
      seeSub = `%N = ${pc(r.pct)}`;
      particles = <WorkingLines lines={[{ text: `p(dry) = ${dum.p} − ${dum.aq} = ${r.pDryMm} mm` }, { text: `V(STP) = ${r.pDryMm} × ${dum.v} × 273 / (760 × ${dum.T}) = ${r.vStpML.toFixed(2)} mL` }]} />;
      symbols = <WorkingLines lines={[{ text: `N₂ = 28 × ${r.vStpML.toFixed(2)} / 22400 = ${r.nG.toFixed(4)} g` }, { text: `%N = ${pc(r.pct)}`, strong: true }]} />;
    } else if (mode === "kjeldahl") {
      const basicity = kj.acid === "1" ? 1 : 2;
      const r = kjeldahlN(num(kj.m), num(kj.M), num(kj.v), basicity);
      see = <p className="py-6 text-center font-mono text-2xl">%N = {pc(r.pct)}</p>;
      seeSub = "Nitrogen → (NH₄)₂SO₄ → NH₃, caught in acid";
      particles = <WorkingLines lines={[{ text: `acid: ${kj.M} M × ${kj.v} mL = ${r.acidMmol.toFixed(2)} mmol ${basicity === 2 ? "H₂SO₄" : "HCl"}` }, { text: `NH₃ = ${basicity} × ${r.acidMmol.toFixed(2)} = ${r.nh3Mmol.toFixed(2)} mmol` }]} />;
      symbols = <WorkingLines lines={[{ text: `N = ${r.nh3Mmol.toFixed(2)} × 14 / 1000 = ${((r.nh3Mmol * 14) / 1000).toFixed(4)} g` }, { text: `%N = ${pc(r.pct)}`, strong: true }]} />;
    } else {
      const isS = car.x === "S";
      const m = num(car.m);
      const w = num(car.w);
      const r = isS ? cariusSulfur(m, w) : cariusHalogen(m, w, car.x as Halogen);
      const ppt = isS ? "BaSO₄" : `Ag${car.x}`;
      const M = isS ? 233 : M_AGX[car.x as Halogen];
      const Ar = isS ? 32 : { Cl: 35.5, Br: 80, I: 127 }[car.x as Halogen];
      see = <p className="py-6 text-center font-mono text-2xl">%{car.x} = {pc(r.pct)}</p>;
      seeSub = `Heated with fuming HNO₃${isS ? ", then BaCl₂" : " and AgNO₃"} in a sealed Carius tube`;
      particles = <WorkingLines lines={[{ text: `M(${ppt}) = ${M}` }, { text: `${car.x} in it: ${Ar} / ${M}` }]} />;
      symbols = <WorkingLines lines={[{ text: `${car.x} = ${w} × ${Ar}/${M} = ${(("xG" in r ? r.xG : r.sG) as number).toFixed(4)} g` }, { text: `%${car.x} = ${pc(r.pct)}`, strong: true }]} />;
    }
  } else {
    see = (
      <table className="w-full text-xs">
        <tbody>
          {[
            ["C, H", "combustion (Liebig)", "C = 12/44 × CO₂;  H = 2/18 × H₂O"],
            ["N", "Dumas", "N₂ volume → STP → 28/22400"],
            ["N", "Kjeldahl", "%N = 1.4 × M × basicity × V / m"],
            ["Cl, Br, I", "Carius", "X = Ar(X)/M(AgX) × mass of AgX"],
            ["S", "Carius", "S = 32/233 × mass of BaSO₄"],
            ["O", "by difference", "100 − the rest"],
          ].map(([e, m, f]) => (
            <tr key={m + e} className="border-t border-panel-border align-top">
              <td className="py-1 pr-2 font-semibold text-amber-300">{e}</td>
              <td className="pr-2">{m}</td>
              <td className="font-mono text-foreground-muted">{f}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    seeSub = "Each element turned into something weighable";
    particles = <p className="text-sm">Each method converts one element completely into a pure substance of known formula (CO₂, H₂O, N₂, NH₃, AgX, BaSO₄) and measures how much there is.</p>;
    particlesTitle = "The idea";
    symbols =
      patternRevealed || step.kind !== "pattern" ? (
        <WorkingLines lines={[{ text: "% element = mass of element ÷ sample × 100", strong: true }, { text: "mass of element = (its share of the product) × product" }, { text: "then: % → empirical formula (Unit 1)" }]} />
      ) : (
        <p className="text-sm text-foreground-muted">Reveal the pattern.</p>
      );
  }

  const field = (label: string, value: string, set: (v: string) => void, aria: string) => (
    <label key={aria} className="flex items-center gap-2">
      <span className="w-28 text-foreground-muted">{label}</span>
      <input value={value} onChange={(e) => set(e.target.value)} inputMode="decimal" className="w-full rounded border border-panel-border bg-panel px-2 py-1 font-mono" aria-label={aria} />
    </label>
  );

  const narration = (
    <StepPanel stepIndex={stepIndex} totalSteps={LESSON_STEPS.length} title={step.title} nextTitle={LESSON_STEPS[stepIndex + 1]?.title} canNext={canNext} onNext={next} onRestart={restart}>
      {step.kind === "observe" && (
        <>
          <p>Qualitative analysis (8.7) says which elements are there. Now: how much of each?</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Experiment">
            {(
              [
                ["combustion", "Burn it in oxygen"],
                ["nitrogen", "Collect the nitrogen"],
              ] as const
            ).map(([id, l]) => (
              <button
                key={id}
                type="button"
                disabled={run.running}
                aria-pressed={obs === id}
                onClick={() => {
                  setObs(id);
                  setSeen((s) => new Set(s).add(id));
                  run.start();
                  pulse();
                }}
                className={pill(obs === id)}
              >
                {l}
                {seen.has(id) ? " ✓" : ""}
              </button>
            ))}
          </div>
          {seen.size === 2 && !run.running && (
            <LevelLines
              levels={{
                see: `The CaCl₂ tube gained ${g3(H2O_G)} g and the KOH bulbs ${g3(CO2_G)} g. ${DUMAS.vML} mL of nitrogen collected.`,
                particles: "Every atom of the element ends up in one product that can be caught and measured.",
                symbols: "From the product's formula, the share that is the element; from that, the percentage.",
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
          prompt={<p>What do all these methods have in common?</p>}
          buttonLabel="Reveal the pattern"
          revealed={patternRevealed}
          onReveal={() => {
            setPatternRevealed(true);
            pulse();
          }}
        >
          <Principle label="Estimating the elements">
            <ul className="list-disc space-y-1 pl-5">
              <li>Carbon and hydrogen: burn in O₂ over CuO; weigh the CO₂ (KOH) and H₂O (anhydrous CaCl₂). %C = 12/44 × m(CO₂) / m × 100; %H = 2/18 × m(H₂O) / m × 100.</li>
              <li>Nitrogen: Dumas (N₂ volume, corrected to STP) works for all compounds; Kjeldahl (ammonia into acid) is quicker but fails for nitro, azo and ring nitrogen.</li>
              <li>Halogens and sulfur: Carius (sealed tube, fuming HNO₃): weigh AgX or BaSO₄.</li>
              <li>Oxygen: usually by difference. Then the percentages give the empirical formula, and the molar mass the molecular formula.</li>
            </ul>
          </Principle>
        </RevealCard>
      )}

      {step.kind === "check" && <CheckQuestions questions={CHECK_QUESTIONS} answers={answers} onAnswer={(qq, o) => setAnswers((a) => ({ ...a, [qq]: o }))} />}

      {step.kind === "explore" && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Method">
            {(
              [
                ["combustion", "Combustion"],
                ["dumas", "Dumas"],
                ["kjeldahl", "Kjeldahl"],
                ["carius", "Carius"],
              ] as const
            ).map(([id, l]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={pill(mode === id)}>
                {l}
              </button>
            ))}
          </div>
          {mode === "combustion" && (
            <>
              <label className="flex items-center gap-2">
                <span className="w-28 text-foreground-muted">Generate from</span>
                <select value={comb.from} onChange={(e) => generate(e.target.value)} className="w-full rounded border border-panel-border bg-panel px-2 py-1" aria-label="Generate from compound">
                  <option value="">(type your own masses)</option>
                  {BENCH_COMPOUNDS.map((c) => (
                    <option key={c.formula} value={c.formula}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {field("Sample, g", comb.m, (v) => setComb((c) => ({ ...c, m: v, from: "" })), "Sample mass, g")}
              {field("CO₂, g", comb.co2, (v) => setComb((c) => ({ ...c, co2: v, from: "" })), "CO2 mass, g")}
              {field("H₂O, g", comb.h2o, (v) => setComb((c) => ({ ...c, h2o: v, from: "" })), "Water mass, g")}
            </>
          )}
          {mode === "dumas" &&
            (
              [
                ["Sample, g", "m", "Dumas sample mass, g"],
                ["N₂ volume, mL", "v", "Nitrogen volume, mL"],
                ["Temperature, K", "T", "Temperature, K"],
                ["Pressure, mm Hg", "p", "Pressure, mm Hg"],
                ["Aqueous tension", "aq", "Aqueous tension, mm Hg"],
              ] as const
            ).map(([l, k, aria]) => field(l, dum[k], (v) => setDum((d) => ({ ...d, [k]: v })), aria))}
          {mode === "kjeldahl" && (
            <>
              {field("Sample, g", kj.m, (v) => setKj((d) => ({ ...d, m: v })), "Kjeldahl sample mass, g")}
              {field("Acid, M", kj.M, (v) => setKj((d) => ({ ...d, M: v })), "Acid molarity")}
              {field("Acid used, mL", kj.v, (v) => setKj((d) => ({ ...d, v })), "Acid volume, mL")}
              <div className="flex gap-1.5" role="group" aria-label="Acid">
                {(
                  [
                    ["2", "H₂SO₄"],
                    ["1", "HCl"],
                  ] as const
                ).map(([id, l]) => (
                  <button key={id} type="button" aria-pressed={kj.acid === id} onClick={() => setKj((d) => ({ ...d, acid: id }))} className={pill(kj.acid === id)}>
                    {l}
                  </button>
                ))}
              </div>
            </>
          )}
          {mode === "carius" && (
            <>
              <div className="flex gap-1.5" role="group" aria-label="Element">
                {["Cl", "Br", "I", "S"].map((x) => (
                  <button key={x} type="button" aria-pressed={car.x === x} onClick={() => setCar((d) => ({ ...d, x }))} className={pill(car.x === x)}>
                    {x}
                  </button>
                ))}
              </div>
              {field("Sample, g", car.m, (v) => setCar((d) => ({ ...d, m: v })), "Carius sample mass, g")}
              {field(car.x === "S" ? "BaSO₄, g" : `Ag${car.x}, g`, car.w, (v) => setCar((d) => ({ ...d, w: v })), "Precipitate mass, g")}
            </>
          )}
        </div>
      )}
    </StepPanel>
  );

  return (
    <LessonShell
      breadcrumb={[{ label: "Chemistry", href: "/" }, { label: "Class XI" }, { label: "Unit 8 Organic Chemistry" }, { label: "8.8" }]}
      title="Quantitative analysis"
      chips={[{ label: "Syllabus · Unit 8: “quantitative analysis”" }, { label: "NCERT Class XI · Ch. 8" }]}
      steps={LESSON_STEPS}
      stepIndex={stepIndex}
      narration={narration}
      see={see}
      particles={particles}
      symbols={symbols}
      titles={{ particles: particlesTitle }}
      subtitles={{ see: seeSub, particles: "", symbols: "Calculation" }}
      pulseKey={pulseKey}
    />
  );
}
